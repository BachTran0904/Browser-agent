import { Success, Failure } from '../../shared/types/result.js';
import * as fs from 'fs/promises';
import * as path from 'path';
/**
 * Use case: Tải hoá đơn điện tử từ hệ thống VNPT
 * URL: https://gemalink-tt78.vnpt-invoice.com.vn/
 */
export class DownloadVNPTInvoiceUseCase {
    browserAgent;
    s3Service;
    constructor({ browserAgent, s3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }
    async execute(input) {
        try {
            const { queryCode } = input;
            // 1. Truy cập trang tra cứu CLEIR
            await this.browserAgent.navigateTo('https://gemalink-tt78.vnpt-invoice.com.vn/');
            await this.browserAgent.waitForLoadState('networkidle');
            // 2. Điền Mã tra cứu
            await this.browserAgent.act(`fill in the id strFkey field with '${queryCode}'`);
            // 3. Giải CAPTCHA tự động
            try {
                const captcha = await this.browserAgent.solveCaptchaImage();
                console.log("captcha", captcha);
                await this.browserAgent.act(`fill in the id captch field with '${captcha}'`);
            }
            catch (error) {
                return Success({
                    success: false,
                    message: 'Không tìm thấy captcha: ' + String(error),
                    downloadStarted: false,
                    invoiceFound: false,
                    queryCode,
                });
            }
            // 4. Nhấn nút Tìm kiếm
            await this.browserAgent.act("click the button text='Tìm kiếm'");
            // 5. Đợi trang tải xong
            await this.browserAgent.waitForLoadState('networkidle');
            // 6. Kiểm tra sự tồn tại của nút Tải PDF
            const pdfButtonLocator = await this.browserAgent.locator('[title="Tải file pdf"]');
            console.log("pdfButtonLocator: " + pdfButtonLocator);
            const pdfButtonCount = await pdfButtonLocator.count();
            if (pdfButtonCount === 0) {
                return Success({
                    success: false,
                    message: 'Không tìm thấy hoá đơn tương ứng',
                    downloadStarted: false,
                    invoiceFound: false,
                    queryCode,
                });
            }
            else {
                await pdfButtonLocator.click();
            }
            // 7. Đợi tải pdf
            const [download] = await Promise.all([
                this.browserAgent.waitForEvent("download"),
            ]);
            const filePath = "./downloads/" + download.suggestedFilename();
            console.log("filePath: " + filePath);
            await download.saveAs(filePath);
            // Upload file lên S3
            let s3Key;
            let uploadedToS3 = false;
            try {
                if (await fs.access(filePath).then(() => true).catch(() => false)) {
                    const timestamp = Date.now();
                    const fileName = path.basename(filePath);
                    s3Key = `invoices/vnpt/gemalink/${queryCode}/${timestamp}_${fileName}`;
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
                            message: `Đã tải và upload thành công PDF cho mã tra cứu ${queryCode}`,
                            downloadStarted: true,
                            invoiceFound: true,
                            queryCode,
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
                    ? `Đã tải và upload thành công PDF cho mã tra cứu ${queryCode}`
                    : `Đã tải PDF cho mã tra cứu ${queryCode}, nhưng không upload được lên S3`,
                downloadStarted: true,
                invoiceFound: true,
                queryCode,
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
//# sourceMappingURL=download-vnpt-invoices.js.map