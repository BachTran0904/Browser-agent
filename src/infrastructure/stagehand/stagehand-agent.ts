import { Page } from '@browserbasehq/stagehand';
import { IBrowserAgent, ActionPayload } from '@/application/interfaces/ibrowser-agent';
import { IObservabilityClient } from '@/application/interfaces/iobservability-client';
import { BrowserAutomationError, ExtractionError } from '@/shared/errors/base-error';
import { z } from 'zod';
import { Locator } from '@playwright/test';
import { actWithCache } from '@/shared/utils/stagehand-helpers';

export class StagehandAgent implements IBrowserAgent {
  private page: Page;
  private observabilityClient: IObservabilityClient | undefined;
  private currentTraceId?: string;
  private stagehand: any;

  constructor(page: Page, observabilityClient?: IObservabilityClient, stagehand?: any) {
    this.page = page;
    this.observabilityClient = observabilityClient;
    this.stagehand = stagehand;
  }

  // Set current trace ID để link các browser actions với trace
  setCurrentTraceId(traceId: string): void {
    this.currentTraceId = traceId;
  }

  getPage(): Page {
    return this.page;
  }

  async content(): Promise<string> {
    return await this.page.content();
  }

  async navigateTo(url: string): Promise<void> {
    const startTime = new Date();
    let spanId: string | undefined;

    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_navigation',
        input: { url },
        startTime,
        metadata: {
          action: 'navigate',
          target: url,
        },
      });
    }

    try {
      await this.page.goto(url);
      const endTime = new Date();

      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, currentUrl: this.page.url() },
          endTime,
          level: 'DEFAULT',
        });
      }
    } catch (error) {
      const endTime = new Date();

      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }

      throw new BrowserAutomationError(
        `Failed to navigate to ${url}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async openNewTab(url: string): Promise<void> {
    const startTime = new Date();
    let spanId: string | undefined;
    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_open_new_tab',
        input: { url },
        startTime,
        metadata: { action: 'openNewTab', target: url },
      });
    }

    const navigationTimeout = (parseInt(process.env.BROWSER_TIMEOUT || '60', 10)) * 1000;
    const gotoOptions = {
      timeout: navigationTimeout,
      waitUntil: 'domcontentloaded' as const
    };

    try {
      const context = this.stagehand?.context || (this.page.context && this.page.context());
      if (!context) throw new Error('No browser context available to open a new tab');

      const newPage = await context.newPage();

      // Set locale and timezoneId for the new page
      const locale = process.env.BROWSER_LOCALE || 'vi-ZVN';
      const timezoneId = process.env.BROWSER_TIMEZONE || 'Asia/Ho_Chi_Minh';
      await newPage.emulateTimezone(timezoneId);
      await newPage.emulateLocale(locale);
      await newPage.goto(url, gotoOptions);
      this.page = newPage as Page;

      const endTime = new Date();
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, currentUrl: this.page.url(), strategy: 'context.newPage' },
          endTime,
          level: 'DEFAULT',
        });
      }
    } catch (error) {
      let fallbackSucceeded = false;
      let lastError = error as unknown as Error;
      try {
        await this.page.goto(url, gotoOptions);
        fallbackSucceeded = true;
      } catch (fallbackErr) {
        lastError = fallbackErr as Error;
      }
      const endTime = new Date();
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: fallbackSucceeded
            ? { success: true, currentUrl: this.page.url(), strategy: 'fallback:navigate-current-page' }
            : { success: false, error: lastError?.message || String(lastError) },
          endTime,
          level: fallbackSucceeded ? 'DEFAULT' : 'ERROR',
          ...(fallbackSucceeded ? {} : { statusMessage: lastError?.message || String(lastError) }),
        });
      }

      if (!fallbackSucceeded) {
        console.log(error);
        throw new BrowserAutomationError(
          `Failed to open new tab and navigate to ${url}`,
          lastError instanceof Error ? lastError : new Error(String(lastError))
        );
      }
    }
  }

  async act(payload: ActionPayload | string): Promise<void> {
    const startTime = new Date();
    let spanId: string | undefined;
    const instruction = typeof payload === 'string' ? payload : payload.description || 'unknown action';

    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_action',
        input: {
          instruction,
          payload: typeof payload === 'string' ? payload : payload,
        },
        startTime,
        metadata: {
          action: 'act',
          type: typeof payload === 'string' ? 'instruction' : 'payload',
        },
      });
    }

    try {
      if (typeof payload === 'string') {
        try {
          await this.page.act(instruction);
        } catch (directErr) {
          await actWithCache(this.page, instruction);
        }
      } else {
        await this.page.act(payload as any);
      }

      const endTime = new Date();

      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, currentUrl: this.page.url() },
          endTime,
          level: 'DEFAULT',
        });
      }
    } catch (error) {
      const endTime = new Date();

      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }

      throw new BrowserAutomationError(
        `Failed to execute action: ${instruction}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async observe(instruction: string): Promise<ActionPayload[]> {
    const startTime = new Date();
    let spanId: string | undefined;

    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_observe',
        input: { instruction },
        startTime,
        metadata: {
          action: 'observe',
        },
      });
    }

    try {
      const results = await this.page.observe(instruction);
      const endTime = new Date();

      const actionPayloads = results.map(result => ({
        description: instruction,
        selector: result.selector,
        xpath: result.selector?.startsWith('xpath=') ? result.selector.substring(6) : undefined
      }));

      // Update span with success
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: {
            success: true,
            resultsCount: actionPayloads.length,
            results: actionPayloads,
          },
          endTime,
          level: 'DEFAULT',
        });
      }

      return actionPayloads;
    } catch (error) {
      const endTime = new Date();

      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }

      throw new BrowserAutomationError(
        `Failed to observe: ${instruction}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async extract<T extends z.ZodTypeAny>(instruction: string, schema: T, _selector?: string): Promise<z.infer<T>> {
    const startTime = new Date();
    let spanId: string | undefined;

    // Create span for extraction if observability is enabled
    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_extract',
        input: {
          instruction,
          schemaDescription: schema.description || 'data extraction',
        },
        startTime,
        metadata: {
          action: 'extract',
        },
      });
    }

    try {
      // Call extract method with instruction and schema
      const extractOpts: any = {
        instruction,
        schema: schema as unknown as z.ZodObject<z.ZodRawShape>,
      };

      if (_selector !== undefined) extractOpts.selector = _selector;

      const result = await this.page.extract(extractOpts);

      // Validate the result using our provided schema to ensure type safety
      const parsed = schema.parse(result);
      const endTime = new Date();

      // Update span with success
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, extractedData: parsed },
          endTime,
          level: 'DEFAULT',
        });
      }

      return parsed;
    } catch (error) {
      const endTime = new Date();

      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }

      if (error instanceof z.ZodError) {
        throw new ExtractionError(
          `Schema validation failed for extraction: ${instruction}`,
          error
        );
      }

      throw new ExtractionError(
        `Failed to extract data: ${instruction}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async waitForTimeout(ms: number): Promise<void> {
    const startTime = new Date();
    let spanId: string | undefined;

    // Create span for wait if observability is enabled
    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_wait_timeout',
        input: { timeoutMs: ms },
        startTime,
        metadata: {
          action: 'waitForTimeout',
        },
      });
    }

    try {
      await this.page.waitForTimeout(ms);
      const endTime = new Date();

      // Update span with success
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, waitedMs: ms },
          endTime,
          level: 'DEFAULT',
        });
      }
    } catch (error) {
      const endTime = new Date();

      // Update span with error
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }

      throw new BrowserAutomationError(
        `Failed to wait for timeout: ${ms}ms`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async waitForLoadState(ms: string): Promise<void> {
    const startTime = new Date();
    let spanId: string | undefined;

    // Create span for load state wait if observability is enabled
    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_wait_load_state',
        input: { loadState: ms },
        startTime,
        metadata: {
          action: 'waitForLoadState',
        },
      });
    }

    try {
      await this.page.waitForLoadState(ms as "load" | "domcontentloaded" | "networkidle");
      const endTime = new Date();

      // Update span with success
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, loadState: ms },
          endTime,
          level: 'DEFAULT',
        });
      }
    } catch (error) {
      const endTime = new Date();

      // Update span with error
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }

      throw new BrowserAutomationError(
        `Failed to wait for load state: ${ms}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async locator(selector: string): Promise<Locator> {
    return this.page.locator(selector) as any;
  }

  async waitForEvent(event: string): Promise<any> {
    return await this.page.waitForEvent(event as "download");
  }

  async solveCaptchaImage(target?: string): Promise<string> {
    let selector: string;

    if (!target) {
      const captchaSchema = z.object({
        hasCaptcha: z.boolean(),
        captchaType: z.string().optional(),
        captchaLocation: z.string().optional(),
        captchaId: z.string().optional(),
        isImageBased: z.boolean().optional(),
      });

      const raw: unknown = await (this.page as any).extract({
        instruction:
          'Check if there is a CAPTCHA image on this page. Look for image elements with captcha-related IDs, alt text, or src containing base64 image data. Extract the type and location details.',
        schema: captchaSchema as any,
      });

      const parsed = captchaSchema.safeParse(raw);
      if (!parsed.success || !parsed.data.hasCaptcha) {
        throw new Error('Trang không có CAPTCHA');
      }

      target = parsed.data.captchaLocation ?? 'captcha image';
    }

    // 2. Xác định selector
    const targetStr = target ?? 'captcha image';
    if (/^(#|\.|xpath=|\[|\/|\w+\[)/.test(targetStr)) {
      // Nếu target là selector hợp lệ, sử dụng trực tiếp
      console.log(`Using provided selector: ${targetStr}`);
      selector = targetStr;
    } else {
      const results = await this.page.observe(`find the ${targetStr}`);
      if (results.length === 0) {
        throw new Error(`Không tìm thấy phần tử khớp mô tả: '${targetStr}'`);
      }
      const first = results[0]!;
      selector = first.selector ?? '';
      if (!selector) {
        throw new Error('Quan sát được phần tử captcha nhưng không lấy được selector');
      }
    }

    let imgLocator = this.page.locator(selector);
    const count = await imgLocator.count();
    console.log(`Found ${count} elements matching selector: ${selector}`);
    if (count === 0) {
      throw new Error(`Không tìm thấy phần tử captcha với selector '${selector}'`);
    }

    /* Lấy src của hình ảnh CAPTCHA
    * Nếu src là base64, trả về trực tiếp
    * Nếu src là URL, tải xuống và lưu vào file
    * Nếu không tìm thấy src, thử lại với selector mặc định */
    const src = await imgLocator.first().getAttribute('src');
    console.log(`Captcha image source: ${src}`);
    let screenshot;
    try {
      console.log(`Attempting to get screenshot for selector: ${selector}`);
      if (src || (src && src.startsWith('data:image'))) {
        console.log('Captcha image is base64 encoded');
        // Nếu src là base64, trả về trực tiếp
        screenshot = await imgLocator.screenshot();
      }
      else if (!src) {
        console.log('Captcha image source not found, trying default selector');
        // Nếu không tìm thấy src, thử lại với selector mặc định
        imgLocator = this.page.locator('img[src="/Captcha/Show"]').first() || this.page.locator('img[src="https://www.csgt.vn/lib/captcha/captcha.class.php"] id="imgCaptcha"');
        screenshot = await imgLocator.screenshot();
      }
      else if (!src || !src.startsWith('data:image')) {
        throw new Error('Không tìm thấy dữ liệu hình ảnh CAPTCHA');
      }
    }
    catch (error) {
      throw new BrowserAutomationError(
        `Failed to get screenshot for selector: ${selector}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }

    // Truyền screenshot tới hàm giải CAPTCHA
    try {
      let prediction: string = await this.captchaBreaker(screenshot);
      console.log(`Captcha prediction: ${prediction}`);
      return prediction;
    }
    catch (error) {
      throw new BrowserAutomationError(
        `Failed to solve CAPTCHA for selector: ${selector}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  async captchaBreaker(screenshot: any): Promise<string> {
    // Gửi buffer tới API dưới dạng form-data với param 'captcha_image'
    const formData = new FormData();
    formData.append('captcha_image', new Blob([screenshot]), 'captcha.png');

    // Gửi yêu cầu tới API để giải CAPTCHA
    const apiResponse = await fetch('https://recaptcha.smartlogvn.com/get_pred', {
      method: 'POST',
      body: formData,
    });

    // Kiểm tra phản hồi từ API
    if (!apiResponse.ok) {
      throw new Error(`Failed to send captcha image to API: ${apiResponse.statusText}`);
    }

    // Trả về kết quả từ API
    const result = await apiResponse.text();
    return result;
  }

  getUnderlyingPage(): Page {
    return this.page;
  }

  getStagehand(): any {
    return this.stagehand;
  }

  // Function to wait for a selector with optional timeout
  async waitForSelector(selector: string, options?: { timeout?: number; }): Promise<void> {
    const startTime = new Date();
    let spanId: string | undefined;

    if (this.observabilityClient && this.currentTraceId) {
      spanId = await this.observabilityClient.createSpan({
        traceId: this.currentTraceId,
        name: 'browser_wait_for_selector',
        input: { selector, options },
        startTime,
        metadata: {
          action: 'waitForSelector',
        },
      });
    }

    try {
      await this.page.waitForSelector(selector, options);
      const endTime = new Date();
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: true, selector },
          endTime,
          level: 'DEFAULT',
        });
      }
    } catch (error) {
      const endTime = new Date();
      if (this.observabilityClient && spanId) {
        await this.observabilityClient.updateSpan(spanId, {
          output: { success: false, error: error instanceof Error ? error.message : String(error) },
          endTime,
          level: 'ERROR',
          statusMessage: error instanceof Error ? error.message : String(error),
        });
      }
      throw new BrowserAutomationError(
        `Failed to wait for selector: ${selector}`,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }
}