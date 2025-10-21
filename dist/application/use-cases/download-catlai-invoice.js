import { Success, Failure } from '../../shared/types/result.js';
import { promises as fs } from 'fs';
import * as path from 'path';
/**
 * Use case: Tải hoá đơn điện tử từ hệ thống CLEIR (Cát Lái – Saigon Newport)
 * URL: https://cleir.sinovnl.com/
 */
export class DownloadCatlaiInvoiceUseCase {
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
            await this.browserAgent.navigateTo('https://cleir.sinovnl.com/');
            await this.browserAgent.waitForLoadState('networkidle');
            // 2. Điền Mã tra cứu
            await this.browserAgent.act(`fill in the id edtEIRNO field with '${queryCode}'`);
            // 3. Giải CAPTCHA tự động
            try {
                const captcha = await this.browserAgent.solveCaptchaImage();
                await this.browserAgent.act(`fill in the id edtCaptcha field with '${captcha}'`);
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
            const pdfButtonLocator = await this.browserAgent.locator("text='Tải PDF'");
            const pdfButtonCount = await pdfButtonLocator.count();
            if (pdfButtonCount === 0) {
                return Success({
                    success: false,
                    message: 'Không tìm thấy hoá đơn tương ứng',
                    downloadStarted: false,
                    invoiceFound: false,
                    queryCode,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }
            // 7. Nhấn nút Tải PDF và đợi file tải xuống
            const [download] = await Promise.all([
                this.browserAgent.waitForEvent("download"),
                this.browserAgent.act("click the button text='Tải PDF'"),
            ]);
            const filePath = `./downloads/${download.suggestedFilename()}`;
            await download.saveAs(filePath);
            // 8. Upload file lên S3
            let s3Key;
            let uploadedToS3 = false;
            try {
                if (await fs.access(filePath).then(() => true).catch(() => false)) {
                    const timestamp = Date.now();
                    const fileName = path.basename(filePath);
                    s3Key = `invoices/catlai/${queryCode}/${timestamp}_${fileName}`;
                    // Upload lên S3
                    const uploadResult = await this.s3Service.uploadFile({
                        filePath,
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
//# sourceMappingURL=download-catlai-invoice.js.map