import { Success, Failure } from '../../shared/types/result.js';
import { promises as fs } from 'fs';
import * as path from 'path';
/**
 * Use case: Tải hoá đơn điện tử từ ePort TCIT
 * URL: https://eport.tcit.com.vn/DownloadInvoice
 */
export class DownloadTcitInvoiceUseCase {
    browserAgent;
    s3Service;
    constructor({ browserAgent, s3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }
    async execute(input) {
        const { invoiceNumber } = input;
        try {
            // 1. Truy cập trang
            await this.browserAgent.navigateTo('https://eport.tcit.com.vn/DownloadInvoice');
            await this.browserAgent.waitForLoadState('networkidle');
            await this.browserAgent.waitForTimeout(2000);
            // 2. Chọn ký hiệu
            // click div có id là ddlSerial
            const ddlSerial = await this.browserAgent.locator('#ddlSerial');
            await ddlSerial.click();
            // tìm kiếm text code trên trang
            const text = await this.browserAgent.locator(`text="${input.code || 'C25THT'}"`);
            await text.click();
            // 3. Nhập số hóa đơn
            const invoiceInput = await this.browserAgent.locator('#INVOICE_NO');
            await invoiceInput.fill(invoiceNumber);
            await invoiceInput.press?.('Tab');
            // 4. Click nút tìm kiếm
            const searchBtn = await this.browserAgent.locator('#devextreme6');
            await searchBtn.click();
            // Đợi trang tải kết quả
            await this.browserAgent.waitForLoadState('networkidle');
            // 5. Tìm bảng kết quả và chọn hóa đơn
            const tableLocator = await this.browserAgent.locator('table');
            const rows = tableLocator.locator('tbody tr');
            const rowCount = await rows.count();
            let targetRowIndex = null;
            for (let i = 0; i < rowCount; i++) {
                const row = rows.nth(i);
                console.log("row: " + row);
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
            // 6. Chọn checkbox của hóa đơn (giả sử có checkbox, selector là input[type="checkbox"])
            const targetRow = rows.nth(targetRowIndex);
            const checkbox = targetRow.locator('#btnPDF');
            console.log("checkbox: " + checkbox);
            await checkbox.click();
            // 7. Nhấn nút tải PDF (giả sử nút có text 'Tải PDF')
            const [download] = await Promise.all([
                this.browserAgent.waitForEvent('download'),
                this.browserAgent.act("click the button text='Tải PDF'")
            ]);
            const filePath = './downloads/' + download.suggestedFilename();
            await download.saveAs(filePath);
            // 8. Upload file lên S3
            let s3Key;
            let uploadedToS3 = false;
            try {
                if (await fs.access(filePath).then(() => true).catch(() => false)) {
                    const timestamp = Date.now();
                    const fileName = path.basename(filePath);
                    s3Key = `invoices/tcit/${invoiceNumber}/${timestamp}_${fileName}`;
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
//# sourceMappingURL=download-tcit-invoice.js.map