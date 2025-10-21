import { Success, Failure } from '../../shared/types/result.js';
import { promises as fs } from 'fs';
import * as path from 'path';
export class DownloadMisaInvoiceUseCase {
    browserAgent;
    s3Service;
    constructor({ browserAgent, s3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }
    async execute(input) {
        try {
            const { queryCode } = input;
            // 1. Truy cập trang hóa đơn điện tử Cai Mep
            await this.browserAgent.navigateTo("https://www.meinvoice.vn/tra-cuu");
            await this.browserAgent.waitForTimeout(2000);
            // 2. Điền mã tra cứu háo đơn
            await this.browserAgent.act(`fill in the id=txtCode with '${queryCode}'`);
            // 3. Nhấn nút kiếm
            await this.browserAgent.act("click the button with id=btnSearchInvoice");
            // 4. Tìm nút tải
            const DownloadButtonLocator = await this.browserAgent.locator("text='Tải hóa đơn'");
            const DownloadButtonCount = await DownloadButtonLocator.count();
            if (DownloadButtonCount > 0) {
                // 5. Nhấn nút tải nếu tìm thấy
                await this.browserAgent.act("click the div class=download 'Tải hóa đơn'");
                // 6. Nhấn nút tải pdf
                await this.browserAgent.waitForTimeout(1000);
                this.browserAgent.act("click the div with class=txt-download-pdf");
            }
            else {
                return Success({
                    success: false,
                    message: 'Không tìm thấy nút tải hoá đơn',
                    downloadStarted: false,
                    invoiceFound: false,
                    queryCode,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }
            // 7. Đợi tải pdf
            const [download] = await Promise.all([
                this.browserAgent.waitForEvent("download"),
            ]);
            const filePath = "./downloads/" + download.suggestedFilename();
            await download.saveAs(filePath);
            // Upload file lên S3
            let s3Key;
            let uploadedToS3 = false;
            try {
                if (await fs.access(filePath).then(() => true).catch(() => false)) {
                    const timestamp = Date.now();
                    const fileName = path.basename(filePath);
                    s3Key = `invoices/misa/${queryCode}/${timestamp}_${fileName}`;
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
//# sourceMappingURL=download-misa-invoice.js.map