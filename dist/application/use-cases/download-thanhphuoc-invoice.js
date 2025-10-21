import { Success, Failure } from '../../shared/types/result.js';
import { z } from 'zod';
import * as fs from 'fs/promises';
import * as path from 'path';
export class DownloadThanhPhuocInvoiceUseCase {
    browserAgent;
    s3Service;
    constructor({ browserAgent, s3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }
    async execute(input) {
        try {
            const { billOfLading } = input;
            // 1. Truy cập trang tra cứu container ePort cangthanhphuoc
            await this.browserAgent.navigateTo("https://eport.cangthanhphuoc.com/InvoiceInquiry/Index");
            await this.browserAgent.waitForLoadState("networkidle");
            // 2. Nhập số lệnh vào trường "Số lệnh"
            const orderNoInput = await this.browserAgent.locator('#OrderNo');
            await orderNoInput.fill(billOfLading);
            await orderNoInput.press?.('Tab');
            // 3. Nhấn nút "Tìm"
            await this.browserAgent.act("click the search button 'Tìm'");
            // 4. Chờ kết quả tải
            await this.browserAgent.waitForLoadState("networkidle");
            // 5. Trích xuất dữ liệu từ bảng kết quả
            const containerData = await this.browserAgent.extract("Extract all container information from the search results table", z.object({
                containers: z.array(z.object({
                    containerNumber: z.string().optional().describe("Số Container"),
                    invoiceNumber: z.string().describe("Số hoá đơn"),
                }))
            }));
            // 6. Kiểm tra kết quả
            const containers = (containerData.containers ?? []).map(container => ({
                containerNumber: container.containerNumber || "",
                invoiceNumber: container.invoiceNumber,
            }));
            if (containers.length === 0) {
                return Success({
                    success: false,
                    message: `Không tìm thấy container nào với số lệnh ${billOfLading}`,
                    billOfLading,
                    containers: [],
                    s3Keys: [],
                    uploadedToS3: false,
                });
            }
            // 7. Click nút "Xem hóa đơn" của hoá đơn đầu tiên
            const targetInvoice = containers[0].invoiceNumber;
            if (!targetInvoice) {
                return Success({
                    success: false,
                    message: 'Không lấy được số hoá đơn để xem',
                    billOfLading,
                    containers: containers,
                    s3Keys: [],
                    uploadedToS3: false,
                });
            }
            const stagehand = this.browserAgent.getStagehand();
            const agent = stagehand.agent();
            try {
                await agent.execute(`Click on "Xem hóa đơn" link for invoice ${targetInvoice}`);
                console.log('Agent successfully clicked Xem hóa đơn');
            }
            catch (error) {
                console.log('Agent method failed, trying direct approach');
                try {
                    // Fallback: thử click trực tiếp bằng CSS selector
                    const linkLocator = await this.browserAgent.locator('a.info');
                    const linkCount = await linkLocator.count();
                    console.log('Found', linkCount, 'links with class info');
                    if (linkCount > 0) {
                        await linkLocator.first().click();
                        console.log('CSS selector click succeeded');
                    }
                    else {
                        throw new Error('No links found');
                    }
                }
                catch (directError) {
                    return Success({
                        success: false,
                        message: `Không tìm thấy nút "Xem hóa đơn" cho số hoá đơn ${targetInvoice}`,
                        billOfLading,
                        containers,
                        s3Keys: [],
                        uploadedToS3: false,
                    });
                }
            }
            // Đợi trang tải sau khi click "Xem hóa đơn"
            await this.browserAgent.waitForLoadState("networkidle");
            await this.browserAgent.waitForTimeout(2000);
            // Locate the embed tag and get the base64 PDF data
            const embedLocator = await this.browserAgent.locator('#previewInvoice embed');
            try {
                await embedLocator.waitFor({ state: 'visible', timeout: 10000 });
            }
            catch (e) {
                return Success({
                    success: false,
                    message: 'Không thể mở modal xem hoá đơn, hoặc modal không chứa PDF.',
                    billOfLading,
                    containers,
                    s3Keys: [],
                    uploadedToS3: false,
                });
            }
            const pdfSrc = await embedLocator.getAttribute('src');
            if (!pdfSrc || !pdfSrc.startsWith('data:application/pdf;base64,')) {
                return Success({
                    success: false,
                    message: 'Không tìm thấy dữ liệu PDF (base64) trong thẻ embed.',
                    billOfLading,
                    containers,
                    s3Keys: [],
                    uploadedToS3: false,
                });
            }
            const base64Data = pdfSrc.replace('data:application/pdf;base64,', '');
            const pdfBuffer = Buffer.from(base64Data, 'base64');
            // Tạo đường dẫn file và lưu
            const downloadDir = path.resolve('./downloads');
            await fs.mkdir(downloadDir, { recursive: true });
            const fileName = `thanhphuoc_invoice_${targetInvoice}_${Date.now()}.pdf`;
            const filePath = path.join(downloadDir, fileName);
            await fs.writeFile(filePath, pdfBuffer);
            // Upload file lên S3
            let s3Keys = [];
            let uploadedToS3 = false;
            let presignedUrls = [];
            let presignedUrlsExpiresAt = [];
            try {
                if (await fs.access(filePath).then(() => true).catch(() => false)) {
                    const timestamp = Date.now();
                    const s3Key = `invoices/thanhphuoc/${billOfLading}/${timestamp}_${fileName}`;
                    const uploadResult = await this.s3Service.uploadFile({
                        filePath,
                        key: s3Key,
                        contentType: 'application/pdf',
                    });
                    if (uploadResult.success) {
                        uploadedToS3 = true;
                        s3Keys.push(s3Key);
                        if (uploadResult.presignedUrl) {
                            presignedUrls.push(uploadResult.presignedUrl);
                        }
                        if (uploadResult.presignedUrlExpiresAt) {
                            presignedUrlsExpiresAt.push(uploadResult.presignedUrlExpiresAt);
                        }
                        // Cleanup local file
                        await fs.unlink(filePath);
                    }
                }
            }
            catch (uploadError) {
                console.error('S3 upload failed:', uploadError);
            }
            return Success({
                success: true,
                message: uploadedToS3
                    ? `Đã tải và upload thành công hóa đơn ${targetInvoice} cho ${containers.length} container(s) với số lệnh ${billOfLading}`
                    : `Đã tải hóa đơn ${targetInvoice} cho ${containers.length} container(s) với số lệnh ${billOfLading}, nhưng không upload được lên S3`,
                billOfLading,
                containers: containers,
                s3Keys,
                uploadedToS3,
                ...(presignedUrls.length > 0 && { presignedUrls }),
                ...(presignedUrlsExpiresAt.length > 0 && { presignedUrlsExpiresAt }),
            });
        }
        catch (error) {
            return Failure(error instanceof Error ? error : new Error(String(error)));
        }
    }
}
//# sourceMappingURL=download-thanhphuoc-invoice.js.map