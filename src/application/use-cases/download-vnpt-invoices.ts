import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface DownloadVNPTInvoiceInput {
  /** Mã tra cứu được cấp khi tạo hoá đơn */
  queryCode: string;
}

export interface DownloadVNPTInvoiceOutput {
  success: boolean;
  message: string;
  queryCode: string;
  s3Key?: string;
  uploadedToS3?: boolean;
  presignedUrl?: string | undefined;
  presignedUrlExpiresAt?: Date | undefined;
}

/**
 * Use case: Tải hoá đơn điện tử từ hệ thống VNPT
 * URL: https://gemalink-tt78.vnpt-invoice.com.vn/
 */
export class DownloadVNPTInvoiceUseCase {
  private browserAgent: IBrowserAgent;
  private s3Service: IS3Service;

  constructor({ browserAgent, s3Service }: { browserAgent: IBrowserAgent; s3Service: IS3Service }) {
    this.browserAgent = browserAgent;
    this.s3Service = s3Service;
  }

  async execute(input: DownloadVNPTInvoiceInput): Promise<Result<DownloadVNPTInvoiceOutput>> {
    const { queryCode } = input;

    const downloadsRoot = path.resolve('./downloads');
    const sessionId = `vnpt_${queryCode}_${Date.now()}`;
    const sessionDir = path.join(downloadsRoot, sessionId);
    await fs.mkdir(sessionDir, { recursive: true });

    try {
      await this.browserAgent.openNewTab('https://gemalink-tt78.vnpt-invoice.com.vn/');
      await this.browserAgent.waitForTimeout(3000);

      const page = this.browserAgent.getPage();
      page.setDefaultTimeout(5000);

      const queryInput = await page.locator('#strFkey').first();
      if (await queryInput.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy input mã tra cứu',
          queryCode,
        });
      }
      await queryInput.fill(queryCode);

      const captchaSelectors = [
        '#captch',
        'input[name="captch"]',
        'input[id*="captcha"]',
        'input[name*="captcha"]',
        'input[placeholder*="mã xác thực"]',
        'input[placeholder*="verification"]',
        '.captcha input',
        '.captchaBox input',
        'input[type="text"]:near(img[src*="Captcha"])',
        'input[type="text"]:near(img[alt*="captcha"])'
      ];

      let captchaInput = null;
      for (const selector of captchaSelectors) {
        const element = await page.locator(selector).first();
        if (await element.count() > 0) {
          captchaInput = element;
          break;
        }
      }

      if (!captchaInput) {
        return Success({
          success: false,
          message: 'Không tìm thấy captcha input với bất kỳ selector nào',
          queryCode,
        });
      }

      let captchaSolved = false;
      let captchaText = '';

      try {
        captchaText = await this.browserAgent.solveCaptchaImage();
        captchaText = captchaText.replace(/['"]/g, '').trim();
        await captchaInput.fill(captchaText);
        captchaSolved = true;
      } catch (error1) {
        try {
          const captchaImageSelectors = [
            'img[src*="Captcha"]',
            'img[alt*="captcha"]',
            '.captcha img',
            '.captchaBox img',
            'img:near(input[name*="captcha"])',
            'img:near(input[id*="captcha"])'
          ];

          for (const imgSelector of captchaImageSelectors) {
            const imgElement = await page.locator(imgSelector).first();
            if (await imgElement.count() > 0) {
              try {
                captchaText = await this.browserAgent.solveCaptchaImage(imgSelector);
                captchaText = captchaText.replace(/['"]/g, '').trim();
                await captchaInput.fill(captchaText);
                captchaSolved = true;
                break;
              } catch (error2) {
                continue;
              }
            }
          }
        } catch (error3) {
          try {
            captchaText = await this.browserAgent.solveCaptchaImage('img');
            captchaText = captchaText.replace(/['"]/g, '').trim();
            await captchaInput.fill(captchaText);
            captchaSolved = true;
          } catch (error4) {
          }
        }
      }

      if (!captchaSolved) {
        return Success({
          success: false,
          message: 'Không thể giải captcha với bất kỳ phương pháp nào',
          queryCode,
        });
      }

      const searchButton = await page.locator('button:has-text("Tìm kiếm")').first();
      if (await searchButton.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy nút tìm kiếm',
          queryCode,
        });
      }
      await searchButton.click();

      await page.waitForLoadState('networkidle');

      const pdfButton = await page.locator('[title="Tải file pdf"]').first();
      if (await pdfButton.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy hóa đơn tương ứng',
          queryCode,
        });
      }

      const filesBefore = await fs.readdir(downloadsRoot);
      const startTime = Date.now();

      await pdfButton.click();

      let candidatePdf: string | null = null;
      for (let i = 0; i < 15; i++) {
        await page.waitForTimeout(1000);
        const filesNow = await fs.readdir(downloadsRoot);
        const pdfNow = filesNow.filter(f => f.toLowerCase().endsWith('.pdf'));

        for (const f of pdfNow) {
          const p = path.join(downloadsRoot, f);
          const st = await fs.stat(p);
          if (st.mtimeMs >= startTime && (!filesBefore.includes(f) || st.mtimeMs > startTime)) {
            candidatePdf = f;
            break;
          }
        }
        if (candidatePdf) break;
      }

      if (!candidatePdf) {
        return Success({
          success: false,
          message: 'Không phát hiện được file PDF sau khi tải',
          queryCode,
        });
      }

      const srcPdfPath = path.join(downloadsRoot, candidatePdf);
      const fileName = `vnpt_invoice_${queryCode}_${Date.now()}.pdf`;
      const pdfPath = path.join(sessionDir, fileName);

      try {
        await fs.rename(srcPdfPath, pdfPath);
      } catch (error) {
        return Success({
          success: false,
          message: `Lỗi khi di chuyển file PDF: ${error instanceof Error ? error.message : 'Unknown error'}`,
          queryCode,
        });
      }

      const s3Key = `invoices/vnpt/${queryCode}/${Date.now()}_${path.basename(pdfPath)}`;
      const uploadResult = await this.s3Service.uploadFile({
        filePath: pdfPath,
        key: s3Key,
        contentType: 'application/pdf',
      });

      if (uploadResult.success) {
        await fs.unlink(pdfPath);

        return Success({
          success: true,
          message: 'Tải hóa đơn thành công',
          queryCode,
          s3Key,
          uploadedToS3: true,
          presignedUrl: uploadResult.presignedUrl || undefined,
          presignedUrlExpiresAt: uploadResult.presignedUrlExpiresAt ? new Date(uploadResult.presignedUrlExpiresAt) : undefined,
        });
      }

      return Success({ success: false, message: 'Upload lên S3 thất bại', queryCode });

    } catch (error) {
      return Failure(error instanceof Error ? error : new Error(String(error)));
    } finally {
      await fs.rmdir(sessionDir, { recursive: true });
    }
  }
} 