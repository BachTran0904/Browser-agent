import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import { promises as fs } from 'fs';
import * as path from 'path';
import AdmZip from 'adm-zip';
import { chromium } from '@playwright/test';

export interface DownloadCatlaiInvoiceInput {
  customerCode: string;
  taxCode?: string;
}

export interface DownloadCatlaiInvoiceOutput {
  success: boolean;
  message: string;
  customerCode: string;
  s3Keys: string[];
  uploadedToS3: boolean;
  presignedUrls?: string[] | undefined;
  presignedUrlsExpiresAt?: Date[] | undefined;
}

export class DownloadCatlaiInvoiceUseCase {
  private s3Service: IS3Service;

  constructor({ s3Service }: { s3Service: IS3Service }) {
    this.s3Service = s3Service;
  }

  async execute(input: DownloadCatlaiInvoiceInput): Promise<Result<DownloadCatlaiInvoiceOutput>> {
    const { customerCode, taxCode = "0314618728" } = input;

    const downloadsRoot = path.resolve('./downloads');
    const sessionId = `catlai_${customerCode}_${Date.now()}`;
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
      await page.goto(`https://meinvoice.vn/tra-cuu/${taxCode}`, { timeout: 10000 });
      await page.waitForLoadState('domcontentloaded', { timeout: 10000 });

      const customerTab = await page.locator('input[typeBtn="customer"]').first();
      if (await customerTab.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy tab "Theo mã khách hàng"',
          s3Keys: [],
          uploadedToS3: false,
          customerCode,
        });
      }
      await customerTab.click();

      const codeInput = await page.locator('#txtCode').first();
      if (await codeInput.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy input mã khách hàng',
          s3Keys: [],
          uploadedToS3: false,
          customerCode,
        });
      }
      await codeInput.fill(customerCode);

      const searchButton = await page.locator('#btnSearchInvoice').first();
      if (await searchButton.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy nút tìm kiếm',
          s3Keys: [],
          uploadedToS3: false,
          customerCode,
        });
      }
      await searchButton.click();

      await page.waitForTimeout(1000);

      const invoiceTable = await page.locator('#grdListInvoice tbody tr');
      const invoiceCount = await invoiceTable.count();

      if (invoiceCount === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy hóa đơn nào cho mã khách hàng này',
          s3Keys: [],
          uploadedToS3: false,
          customerCode,
        });
      }

      let checkboxClicked = false;

      try {
        const checkbox = await page.locator('#grdListInvoice tbody tr:first-child .chk-record').first();
        await checkbox.click({ force: true });
        checkboxClicked = true;
      } catch (error) {
        try {
          const labelContainer = await page.locator('#grdListInvoice tbody tr:first-child .m-checkcontainer').first();
          await labelContainer.click({ force: true });
          checkboxClicked = true;
        } catch (error2) {
          try {
            const checkmark = await page.locator('#grdListInvoice tbody tr:first-child .checkmark').first();
            await checkmark.click({ force: true });
            checkboxClicked = true;
          } catch (error3) {
            try {
              await page.evaluate(() => {
                const checkbox = document.querySelector('#grdListInvoice tbody tr:first-child .chk-record') as HTMLInputElement;
                if (checkbox) {
                  checkbox.checked = true;
                  checkbox.dispatchEvent(new Event('change', { bubbles: true }));
                }
              });
              checkboxClicked = true;
            } catch (error4) {
              try {
                const row = await page.locator('#grdListInvoice tbody tr:first-child').first();
                await row.click({ force: true });
                checkboxClicked = true;
              } catch (error5) {
              }
            }
          }
        }
      }

      if (!checkboxClicked) {
        return Success({
          success: false,
          message: 'Không thể chọn checkbox hóa đơn đầu tiên',
          s3Keys: [],
          uploadedToS3: false,
          customerCode,
        });
      }

      const catlaiDir = path.join(sessionDir, 'catlai');
      await fs.mkdir(catlaiDir, { recursive: true });

      const filesBefore = await fs.readdir(catlaiDir);
      const startTime = Date.now();

      const downloadPromise = page.waitForEvent('download', { timeout: 10000 }).catch(() => null);

      await page.waitForTimeout(1000);

      const downloadButton = await page.locator('#btn-downloadInvoice').first();
      if (await downloadButton.count() === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy nút "Tải hóa đơn"',
          s3Keys: [],
          uploadedToS3: false,
          customerCode,
        });
      }
      await downloadButton.click();

      let zipPath: string;
      const download = await downloadPromise;

      if (download) {
        const zipFileName = `catlai_${customerCode}_${Date.now()}.zip`;
        zipPath = path.join(catlaiDir, zipFileName);
        await download.saveAs(zipPath);
      } else {
        let candidateZip: string | null = null;
        for (let i = 0; i < 15; i++) {
          await page.waitForTimeout(1000);
          const filesNow = await fs.readdir(catlaiDir);
          const zipNow = filesNow.filter(f => f.toLowerCase().endsWith('.zip'));

          for (const f of zipNow) {
            const p = path.join(catlaiDir, f);
            const st = await fs.stat(p);
            if (st.mtimeMs >= startTime && (!filesBefore.includes(f) || st.mtimeMs > startTime)) {
              candidateZip = f;
              break;
            }
          }
          if (candidateZip) break;
        }

        if (!candidateZip) {
          return Success({
            success: false,
            message: 'Không phát hiện được file ZIP sau khi tải',
            s3Keys: [],
            uploadedToS3: false,
            customerCode,
          });
        }

        const srcZipPath = path.join(catlaiDir, candidateZip);
        const zipFileName = `catlai_${customerCode}_${Date.now()}.zip`;
        zipPath = path.join(catlaiDir, zipFileName);

        try {
          await fs.rename(srcZipPath, zipPath);
        } catch (error) {
          return Success({
            success: false,
            message: `Lỗi khi đổi tên file ZIP: ${error instanceof Error ? error.message : 'Unknown error'}`,
            s3Keys: [],
            uploadedToS3: false,
            customerCode,
          });
        }
      }

      const extractDir = path.join(catlaiDir, `extracted_${customerCode}_${Date.now()}`);
      await fs.mkdir(extractDir, { recursive: true });

      const zip = new AdmZip(zipPath);
      zip.extractAllTo(extractDir, true);

      const extractedFiles = await fs.readdir(extractDir);
      const pdfFiles = extractedFiles.filter(f => f.toLowerCase().endsWith('.pdf'));

      if (pdfFiles.length === 0) {
        return Success({
          success: false,
          message: 'Không tìm thấy file PDF trong file ZIP',
          customerCode,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      const pdfFile = pdfFiles[0]!;
      const extractedPdfPath = path.join(extractDir, pdfFile);
      const fileName = `catlai_invoice_${customerCode}_${Date.now()}.pdf`;
      const pdfFilePath = path.join(catlaiDir, fileName);

      await fs.rename(extractedPdfPath, pdfFilePath);
      await fs.unlink(zipPath);
      await fs.rmdir(extractDir, { recursive: true });

      const s3Key = `invoices/catlai/${fileName}`;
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
          customerCode,
          s3Keys: [s3Key],
          uploadedToS3: true,
          presignedUrls: uploadResult.presignedUrl ? [uploadResult.presignedUrl] : undefined,
          presignedUrlsExpiresAt: uploadResult.presignedUrlExpiresAt ? [new Date(uploadResult.presignedUrlExpiresAt)] : undefined,
        });
      }

      return Success({
        success: false,
        message: 'Upload lên S3 thất bại',
        customerCode,
        s3Keys: [],
        uploadedToS3: false,
      });

    } catch (error) {
      return Failure(error instanceof Error ? error : new Error(String(error)));
    } finally {
      await browser.close();
      await fs.rmdir(sessionDir, { recursive: true });
    }
  }
} 