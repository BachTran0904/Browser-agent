import { Success, Failure } from '../../shared/types/result.js';
import { promises as fs } from 'fs';
import * as path from 'path';
/**
 * Use case: Tải hoá đơn điện tử từ ePort (Saigon Newport)
 * URL: https://eport.saigonnewport.com.vn/pages/Common/TaiHDDT
 */
export class DownloadEportInvoiceUseCase {
    browserAgent;
    s3Service;
    constructor({ browserAgent, s3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }
    async execute(input) {
        const { invoiceNumber = '00012181', site = 'TCTT', template = '1/003', code = 'C25TCC' } = input;
        try {
            // 1. Truy cập trang
            await this.browserAgent.navigateTo('https://eport.saigonnewport.com.vn/pages/Common/TaiHDDT');
            await this.browserAgent.waitForLoadState('networkidle');
            // 2. Chọn Site thanh toán bằng cách điền trực tiếp vào ô input hiển thị
            const siteInput = await this.browserAgent.locator('#ContentPlaceHolder2_cboSiteTT_I');
            await siteInput.fill(site);
            await siteInput.press?.('Tab');
            // đợi 2s để trang tải xong
            await this.browserAgent.waitForTimeout(2000);
            // 3. Chọn mẫu số hoá đơn (mẫu số)
            const templateInput = await this.browserAgent.locator('#ContentPlaceHolder2_cmbPattern_I');
            await templateInput.fill(template);
            await templateInput.press?.('Tab');
            // đợi 2s để trang tải xong
            await this.browserAgent.waitForTimeout(3000);
            // 4. Chọn ký hiệu
            const codeInput = await this.browserAgent.locator('#ContentPlaceHolder2_cmbSeri_I');
            await codeInput.fill(code);
            await codeInput.press?.('Tab');
            // 5. Nhập số hoá đơn
            const invoiceNumberInput = await this.browserAgent.locator('#tbxInvoiceNo_I');
            await invoiceNumberInput.fill(invoiceNumber);
            // 6. Click nút Tìm kiếm
            const searchBtn = await this.browserAgent.locator('#ContentPlaceHolder2_btnSearch');
            await searchBtn.click();
            // đợi trang tải xong
            await this.browserAgent.waitForTimeout(3000);
            const tableLocator = await this.browserAgent.locator("table");
            // 7. Tìm và chọn hóa đơn có tổng tiền mục tiêu
            const rows = tableLocator.locator("tbody tr");
            const rowCount = await rows.count();
            let targetRowIndex = null;
            for (let i = 0; i < rowCount; i++) {
                const row = rows.nth(i);
                if ((await row.locator(`text="${invoiceNumber}"`).count()) > 0) {
                    targetRowIndex = i;
                    break;
                }
            }
            if (targetRowIndex === null) {
                return Success({
                    success: false,
                    message: `Không tìm thấy hóa đơn phù hợp`,
                    downloadStarted: false,
                    invoiceFound: false,
                    invoiceNumber,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }
            // 8. Chọn checkbox của hóa đơn
            const targetRow = rows.nth(targetRowIndex);
            const checkbox = targetRow.locator('input[type="checkbox"]');
            await checkbox.check();
            // 9. Nhấn nút tải PDF
            const [download] = await Promise.all([
                this.browserAgent.waitForEvent("download"),
                this.browserAgent.act("click the button type=button 'Tải PDF (Download PDF)'"),
            ]);
            const filePath = "./downloads/" + download.suggestedFilename();
            await download.saveAs(filePath);
            // 10. Upload file lên S3
            let s3Key;
            let uploadedToS3 = false;
            try {
                if (await fs.access(filePath).then(() => true).catch(() => false)) {
                    const timestamp = Date.now();
                    const fileName = path.basename(filePath);
                    s3Key = `invoices/eport/${invoiceNumber}/${timestamp}_${fileName}`;
                    // Upload lên S3
                    const uploadResult = await this.s3Service.uploadFile({
                        filePath: filePath,
                        key: s3Key,
                        contentType: 'application/pdf',
                    });
                    if (uploadResult.success) {
                        uploadedToS3 = true;
                        // Cleanup local file
                        await fs.unlink(filePath);
                        return Success({
                            success: true,
                            message: `Đã tải và upload thành công PDF cho hoá đơn ${invoiceNumber}`,
                            downloadStarted: true,
                            invoiceFound: true,
                            invoiceNumber,
                            s3Key,
                            uploadedToS3,
                            presignedUrl: uploadResult.presignedUrl,
                            presignedUrlExpiresAt: uploadResult.presignedUrlExpiresAt,
                        });
                    }
                }
            }
            catch (uploadError) {
                console.error('S3 upload failed:', uploadError);
            }
            return Success({
                success: true,
                message: uploadedToS3
                    ? `Đã tải và upload thành công PDF cho hoá đơn ${invoiceNumber}`
                    : `Đã tải PDF cho hoá đơn ${invoiceNumber}, nhưng không upload được lên S3`,
                downloadStarted: true,
                invoiceFound: true,
                invoiceNumber,
                s3Key,
                uploadedToS3,
                presignedUrl: undefined,
                presignedUrlExpiresAt: undefined,
            });
        }
        catch (error) {
            return Failure(error instanceof Error ? error : new Error(String(error)));
        }
    }
}
//# sourceMappingURL=download-eport-invoice.js.map