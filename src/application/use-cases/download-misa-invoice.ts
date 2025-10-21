import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import { promises as fs } from 'fs';
import * as path from 'path';
import { chromium } from '@playwright/test';

export interface DownloadMisaInvoiceInput {
  queryCode: string;
}

export interface DownloadMisaInvoiceOutput {
  success: boolean;
  message: string;
  queryCode: string;
  s3Key?: string | undefined;
  uploadedToS3?: boolean | undefined;
  presignedUrl?: string | undefined;
  presignedUrlExpiresAt?: string | undefined;
}

export class DownloadMisaInvoiceUseCase {
  private s3Service: IS3Service;

  constructor({ s3Service }: { s3Service: IS3Service }) {
    this.s3Service = s3Service;
  }

  async execute(input: DownloadMisaInvoiceInput): Promise<Result<DownloadMisaInvoiceOutput>> {
    const { queryCode } = input;

    const downloadsRoot = path.resolve('./downloads');
    const sessionId = `misa_${queryCode}_${Date.now()}`;
    const sessionDir = path.join(downloadsRoot, sessionId);
    await fs.mkdir(sessionDir, { recursive: true });

    const launchOptions: Parameters<typeof chromium.launch>[0] = {
      headless: process.env.BROWSER_HEADLESS !== 'false',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
    };
    if (process.env.BROWSER_USE_CUSTOM_EXECUTABLE === 'true' && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
      (launchOptions as any).executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    }
    const browser = await chromium.launch(launchOptions);
    const context = await browser.newContext({
      acceptDownloads: true
    });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);

    try {
      await page.goto("https://meinvoice.vn/tra-cuu", { timeout: 10000 });
      await page.waitForLoadState('domcontentloaded', { timeout: 10000 });

      const codeInput = await page.locator('#txtCode').first();
      if (await codeInput.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy input mã tra cứu',
          queryCode,
        });
      }
      await codeInput.fill(queryCode);

      const searchButton = await page.locator('#btnSearchInvoice').first();
      if (await searchButton.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy nút tìm kiếm',
          queryCode,
        });
      }
      await searchButton.click();

      await page.waitForSelector('.ui-dialog, #showPopupInvoice', { timeout: 10000 });

      const errorMsgLocator = await page.locator('#lbldivError');
      const errorMsg = (await errorMsgLocator.textContent()) || '';
      if (errorMsg.trim()) {
        return Success({
          success: false,
          message: `Lỗi từ hệ thống: ${errorMsg}`,
          queryCode,
        });
      }

      const downloadButton = await page.locator('.download .download-invoice').first();
      if (await downloadButton.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy nút "Tải hóa đơn"',
          queryCode,
        });
      }
      await downloadButton.click();

      const downloadPromise = page.waitForEvent('download');

      const selectors = [
        '.dm-item.pdf',
        '.txt-download-pdf',
        '.download-menu .dm-item',
        'a[href*="pdf"]',
        'button:has-text("PDF")',
        'a:has-text("PDF")'
      ];

      let pdfDownloadClicked = false;
      for (const selector of selectors) {
        const element = page.locator(selector).first();
        const count = await element.count();

        if (count > 0) {
          await element.click();
          pdfDownloadClicked = true;
          break;
        }
      }

      if (!pdfDownloadClicked) {
        return Success({
          success: false,
          message: 'Không thể nhấn tùy chọn "Tải hóa đơn dạng PDF"',
          queryCode,
        });
      }

      const download = await downloadPromise;
      const fileName = `misa_invoice_${queryCode}_${Date.now()}.pdf`;
      const pdfFilePath = path.join(sessionDir, fileName);
      await download.saveAs(pdfFilePath);


      const s3Key = `invoices/misa/${queryCode}/${Date.now()}_${path.basename(pdfFilePath)}`;
      const uploadResult = await this.s3Service.uploadFile({
        filePath: pdfFilePath,
        key: s3Key,
        contentType: 'application/pdf',
      });

      if (uploadResult.success) {
        await fs.unlink(pdfFilePath);

        return Success({
          success: true,
          message: 'Tải hóa đơn thành công',
          queryCode,
          s3Key,
          uploadedToS3: true,
          presignedUrl: uploadResult.presignedUrl,
          presignedUrlExpiresAt: uploadResult.presignedUrlExpiresAt,
        });
      }

      return Success({ success: false, message: 'Upload lên S3 thất bại', queryCode });

    } catch (error) {
      return Failure(error instanceof Error ? error : new Error(String(error)));
    } finally {
      await browser.close();
      await fs.rmdir(sessionDir, { recursive: true });
    }
  }
}