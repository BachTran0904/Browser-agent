import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import * as fs from 'fs/promises';
import * as path from 'path';
import { ReliableElementFinder } from '../../shared/utils/reliable-element-finder';

export interface DownloadThanhPhuocInvoiceInput {
  /** Số lệnh để tra cứu */
  orderNo: string;
}

export interface DownloadThanhPhuocInvoiceOutput {
  success: boolean;
  message: string;
  orderNo: string;
  s3Keys?: string[] | undefined;
  uploadedToS3?: boolean | undefined;
  presignedUrls?: string[] | undefined;
  presignedUrlsExpiresAt?: string[] | undefined;
}

export class DownloadThanhPhuocInvoiceUseCase {
  private browserAgent: IBrowserAgent;
  private s3Service: IS3Service;

  constructor({ browserAgent, s3Service }: { browserAgent: IBrowserAgent; s3Service: IS3Service }) {
    this.browserAgent = browserAgent;
    this.s3Service = s3Service;
  }

  async execute(input: DownloadThanhPhuocInvoiceInput): Promise<Result<DownloadThanhPhuocInvoiceOutput>> {
    try {
      const { orderNo } = input;

      // 1. Truy cập trang tra cứu hóa đơn Thành Phước
      await this.browserAgent.openNewTab("https://eport.cangthanhphuoc.com/InvoiceInquiry/Index");
      await this.browserAgent.waitForLoadState("networkidle");

      // Khởi tạo ReliableElementFinder
      const elementFinder = new ReliableElementFinder(this.browserAgent.getPage());

      // 2. Điền số lệnh
      const orderNoFilled = await elementFinder.findAndFill([
        { name: 'OrderNo input', selector: '#OrderNo' }
      ], orderNo, { timeout: 5000, waitForVisible: true });

      if (!orderNoFilled) {
        return Success({
          success: false,
          message: 'Không thể điền số lệnh',
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      // 3. Nhấn nút "Tìm"
      const searchClicked = await elementFinder.findAndClick([
        { name: 'Search button', selector: 'button[type="submit"]' },
        { name: 'Search button by text', selector: 'button:has-text("Tìm")' }
      ], { timeout: 5000, waitForVisible: true });

      if (!searchClicked) {
        return Success({
          success: false,
          message: 'Không thể nhấn nút tìm kiếm',
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      // 4. Chờ kết quả tải
      await this.browserAgent.waitForLoadState("networkidle");
      await this.browserAgent.waitForTimeout(1000);

      // 5. Kiểm tra xem có kết quả tìm kiếm hay không
      const tableLocator = await this.browserAgent.locator('.mainRow');
      const rowCount = await tableLocator.count();

      if (rowCount === 0) {
        return Success({
          success: false,
          message: `Không tìm thấy hóa đơn nào với số lệnh ${orderNo}`,
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }


      // 6. Click nút "Xem hóa đơn" của hóa đơn đầu tiên
      const linkClicked = await elementFinder.findAndClick([
        { name: 'View invoice link', selector: 'a.info' },
        { name: 'View invoice link by text', selector: 'a:has-text("Xem hóa đơn")' },
        { name: 'View invoice link by class', selector: 'a[onclick*="invoicePreview"]' }
      ], { timeout: 5000, waitForVisible: true });

      if (!linkClicked) {
        return Success({
          success: false,
          message: 'Không tìm thấy nút "Xem hóa đơn" trong kết quả tìm kiếm',
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      // 7. Chờ modal hóa đơn xuất hiện
      await this.browserAgent.waitForLoadState("networkidle");
      await this.browserAgent.waitForTimeout(2000);

      // 8. Kiểm tra và mở modal PDF
      const embedLocator = await this.browserAgent.locator('#previewInvoice embed');
      try {
        await embedLocator.waitFor({ state: 'visible', timeout: 5000 });
      } catch (e) {
        return Success({
          success: false,
          message: 'Không thể mở modal xem hóa đơn, hoặc modal không chứa PDF',
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      // 9. Extract base64 PDF data từ embed tag
      let base64Data: string | null = null;
      try {
        const src = await embedLocator.getAttribute('src');
        if (src && src.startsWith('data:application/pdf;base64,')) {
          base64Data = src.replace('data:application/pdf;base64,', '');
        }
      } catch (e) {
        // Ignore extraction error
      }

      if (!base64Data) {
        return Success({
          success: false,
          message: 'Không thể extract PDF data từ modal',
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      // 10. Decode base64 và lưu file PDF
      const downloadsRoot = path.resolve('./downloads');
      await fs.mkdir(downloadsRoot, { recursive: true });

      const fileName = `thanhphuoc_invoice_${orderNo}_${Date.now()}.pdf`;
      const filePath = path.join(downloadsRoot, fileName);

      try {
        const pdfBuffer = Buffer.from(base64Data, 'base64');
        await fs.writeFile(filePath, pdfBuffer);
      } catch (error) {
        return Success({
          success: false,
          message: `Lỗi lưu file PDF: ${error instanceof Error ? error.message : 'Unknown error'}`,
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

      // 11. Upload lên S3
      const s3Key = `invoices/thanhphuoc/${fileName}`;
      const uploadResult = await this.s3Service.uploadFile({
        filePath,
        key: s3Key,
        contentType: 'application/pdf',
      });

      if (uploadResult.success) {
        try {
          await fs.unlink(filePath);
        } catch (deleteError) {
          // Ignore delete error
        }

        const presignedUrls: string[] = [];
        const presignedUrlsExpiresAt: string[] = [];
        if (uploadResult.presignedUrl) presignedUrls.push(uploadResult.presignedUrl);
        if (uploadResult.presignedUrlExpiresAt) presignedUrlsExpiresAt.push(uploadResult.presignedUrlExpiresAt);

        return Success({
          success: true,
          message: 'Tải hóa đơn thành công',
          orderNo,
          s3Keys: [s3Key],
          uploadedToS3: true,
          ...(presignedUrls.length > 0 && { presignedUrls }),
          ...(presignedUrlsExpiresAt.length > 0 && { presignedUrlsExpiresAt }),
        });
      } else {
        return Success({
          success: false,
          message: 'Upload lên S3 thất bại',
          orderNo,
          s3Keys: [],
          uploadedToS3: false,
        });
      }

    } catch (error) {
      return Failure(error instanceof Error ? error : new Error(String(error)));
    }
  }
} 