import { Success, Failure } from '../../shared/types/result.js';
import AdmZip from "adm-zip";
import * as fs from 'fs/promises';
import * as path from 'path';
export class DownloadCaimepInvoiceUseCase {
    browserAgent;
    s3Service;
    constructor({ browserAgent, s3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }
    async execute(input) {
        try {
            const { containerCode, taxCode = " ", targetAmount = 840000 } = input;
            const formattedAmount = targetAmount.toLocaleString('en-US') + '.00';
            // 1. Truy cập trang hóa đơn điện tử Cai Mep
            await this.browserAgent.navigateTo("https://einvoice.cmit.com.vn");
            await this.browserAgent.waitForLoadState("networkidle");
            // 2. Điền mã số thuế
            await this.browserAgent.act(`fill in the code field with '${taxCode}'`);
            // 3. Điền số container/booking/bill
            await this.browserAgent.act(`fill in the containercode field with '${containerCode}'`);
            // 4. Nhấn nút "T123123123
            await this.browserAgent.act("click the button type=submit");
            // 5. Chờ kết quả tải
            const tableLocator = await this.browserAgent.locator("table");
            await tableLocator.waitFor({ timeout: 10_000 });
            // 6. Kiểm tra xem có bảng kết quả hay không
            const table = await tableLocator.locator("tbody");
            const rowCount = await table.locator("tr").count();
            if (rowCount === 0) {
                return Success({
                    success: false,
                    message: `Không tìm thấy hóa đơn có tổng tiền ${formattedAmount}`,
                    downloadStarted: false,
                    invoiceFound: false,
                    containerCode,
                    targetAmount: formattedAmount,
                });
            }
            // 7. Tìm và chọn hóa đơn có tổng tiền mục tiêu
            const rows = tableLocator.locator("tbody tr");
            let targetRowIndex = null;
            for (let i = 0; i < rowCount; i++) {
                const row = rows.nth(i);
                if ((await row.locator(`text="840,000.00"`).count()) > 0) {
                    targetRowIndex = i;
                    break;
                }
            }
            if (targetRowIndex === null) {
                return Success({
                    success: false,
                    message: `Không tìm thấy hóa đơn có tổng tiền ${formattedAmount}`,
                    downloadStarted: false,
                    invoiceFound: false,
                    containerCode,
                    targetAmount: formattedAmount,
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
            const zipPath = "./downloads/" + download.suggestedFilename();
            await download.saveAs(zipPath);
            // Giải nén ZIP
            const unzipDir = "./downloads/unzipped";
            const zip = new AdmZip(zipPath);
            zip.extractAllTo(unzipDir, true);
            // Upload files lên S3
            let s3Key;
            let uploadedToS3 = false;
            let presignedUrl;
            let presignedUrlExpiresAt;
            try {
                const files = await fs.readdir(unzipDir);
                const pdfFiles = files.filter(file => file.toLowerCase().endsWith('.pdf'));
                if (pdfFiles.length > 0) {
                    const pdfFile = pdfFiles[0];
                    const pdfPath = path.join(unzipDir, pdfFile);
                    const timestamp = Date.now();
                    s3Key = `invoices/caimep/${containerCode}/${timestamp}_${pdfFile}`;
                    // Upload lên S3
                    const uploadResult = await this.s3Service.uploadFile({
                        filePath: pdfPath,
                        key: s3Key,
                        contentType: 'application/pdf',
                    });
                    if (uploadResult.success) {
                        uploadedToS3 = true;
                        presignedUrl = uploadResult.presignedUrl;
                        presignedUrlExpiresAt = uploadResult.presignedUrlExpiresAt;
                        // Cleanup local files
                        try {
                            await fs.unlink(zipPath);
                            await fs.unlink(pdfPath);
                        }
                        catch (cleanupError) {
                            console.error('Cleanup failed, but continuing:', cleanupError);
                        }
                        return Success({
                            success: true,
                            message: `Đã tải và upload thành công PDF cho container ${containerCode}`,
                            downloadStarted: true,
                            invoiceFound: true,
                            containerCode,
                            targetAmount: formattedAmount,
                            s3Key,
                            uploadedToS3,
                            presignedUrl,
                            presignedUrlExpiresAt,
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
                    ? `Đã tải và upload thành công PDF cho container ${containerCode}`
                    : `Đã tải PDF cho container ${containerCode}, nhưng không upload được lên S3`,
                downloadStarted: true,
                invoiceFound: true,
                containerCode,
                targetAmount: formattedAmount,
                s3Key,
                uploadedToS3,
                presignedUrl,
                presignedUrlExpiresAt,
            });
        }
        catch (error) {
            return Failure(error instanceof Error ? error : new Error(String(error)));
        }
    }
}
//# sourceMappingURL=download-caimep-invoice.js.map