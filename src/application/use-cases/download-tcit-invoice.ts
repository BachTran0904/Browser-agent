import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import { promises as fs } from 'fs';
import * as path from 'path';

export interface DownloadTcitInvoiceInput {
    invoiceNumber: string;
    site?: string;
    template?: string;
    code?: string;
}

export interface DownloadTcitInvoiceOutput {
    success: boolean;
    message: string;
    downloadStarted: boolean;
    invoiceFound: boolean;
    invoiceNumber: string;
    s3Key?: string | undefined;
    uploadedToS3?: boolean | undefined;
    presignedUrl?: string | undefined;
    presignedUrlExpiresAt?: string | undefined;
}

export class DownloadTcitInvoiceUseCase {
    private browserAgent: IBrowserAgent;
    private s3Service: IS3Service;

    constructor({ browserAgent, s3Service }: { browserAgent: IBrowserAgent; s3Service: IS3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }

    async execute(input: DownloadTcitInvoiceInput): Promise<Result<DownloadTcitInvoiceOutput>> {
        const { invoiceNumber, code = 'C25THT' } = input;
        
        try {
            await this.browserAgent.openNewTab('https://eport.tcit.com.vn/DownloadInvoice');
            await this.browserAgent.waitForLoadState('networkidle');
            await this.browserAgent.waitForTimeout(2000);
            
            const page = this.browserAgent.getPage();
            page.setDefaultTimeout(10000);

            const ddlSerial = await this.browserAgent.locator('#ddlSerial');
            await ddlSerial.click();
            await this.browserAgent.waitForTimeout(2000);

            const text = await this.browserAgent.locator(`text="${code}"`);
            await text.click();
            await this.browserAgent.waitForTimeout(2000);

            const invoiceInput = await this.browserAgent.locator('#INVOICE_NO');
            await invoiceInput.fill(invoiceNumber);

            const searchBtn = await this.browserAgent.locator('#devextreme6');
            await searchBtn.click();

            await this.browserAgent.waitForTimeout(4000);

            const tableLocator = await this.browserAgent.locator('#grid-invoices');
            await tableLocator.waitFor({ state: 'visible', timeout: 10000 });
            
            const rows = tableLocator.locator('tbody tr');
            const rowCount = await rows.count();

            let targetRowIndex: number | null = null;
            for (let i = 0; i < rowCount; i++) {
                const row = rows.nth(i);
                if ((await row.locator(`text="${invoiceNumber}"`).count()) > 0) {
                    targetRowIndex = i;
                    break;
                }
            }

            if (targetRowIndex === null) {
                targetRowIndex = 0;
            }

            const targetRow = rows.nth(targetRowIndex);
            
            const downloadsRoot = path.resolve('./downloads');
            const sessionId = `tcit_${invoiceNumber}_${Date.now()}`;
            const filesBefore = await fs.readdir(downloadsRoot);
            const startTime = Date.now();

            const pdfButton = targetRow.locator('a:has-text("PDF")').first();
            if (await pdfButton.count() === 0) {
                return Success({
                    success: false,
                    message: 'Không tìm thấy nút PDF trong row',
                    downloadStarted: false,
                    invoiceFound: true,
                    invoiceNumber,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }
            await pdfButton.click();

            let candidatePdf: string | null = null;
            for (let i = 0; i < 15; i++) {
                await this.browserAgent.waitForTimeout(1000);
                const filesNow = await fs.readdir(downloadsRoot);
                const pdfNow = filesNow.filter(f => f.toLowerCase().endsWith('.pdf'));
                
                for (const f of pdfNow) {
                    const p = path.join(downloadsRoot, f);
                    const st = await fs.stat(p);
                    if (st.mtimeMs >= startTime && (!filesBefore.includes(f) || st.mtimeMs > startTime)) {
                        candidatePdf = f;
                        break;
                    }
                }
                if (candidatePdf) break;
            }
            
            if (!candidatePdf) {
                return Success({
                    success: false,
                    message: 'Không phát hiện được file PDF sau khi tải',
                    downloadStarted: false,
                    invoiceFound: true,
                    invoiceNumber,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }

            const sessionDir = path.join(downloadsRoot, sessionId);
            await fs.mkdir(sessionDir, { recursive: true });

            const srcPdfPath = path.join(downloadsRoot, candidatePdf);
            const fileName = `tcit_invoice_${invoiceNumber}_${sessionId}.pdf`;
            const filePath = path.join(sessionDir, fileName);

            try {
                await fs.rename(srcPdfPath, filePath);
            } catch (error) {
                return Success({
                    success: false,
                    message: `Lỗi khi di chuyển file PDF: ${error instanceof Error ? error.message : 'Unknown error'}`,
                    downloadStarted: false,
                    invoiceFound: true,
                    invoiceNumber,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }

            const s3Key = `invoices/tcit/${invoiceNumber}/${sessionId}_${path.basename(filePath)}`;
            const uploadResult = await this.s3Service.uploadFile({
                filePath: filePath,
                key: s3Key,
                contentType: 'application/pdf',
            });

            if (uploadResult.success) {
                await fs.unlink(filePath);
                await fs.rmdir(sessionDir, { recursive: true });

                return Success({
                    success: true,
                    message: 'Tải hóa đơn thành công',
                    downloadStarted: true,
                    invoiceFound: true,
                    invoiceNumber,
                    s3Key,
                    uploadedToS3: true,
                    presignedUrl: uploadResult.presignedUrl || undefined,
                    presignedUrlExpiresAt: uploadResult.presignedUrlExpiresAt || undefined,
                });
            }

            return Success({
                success: false,
                message: 'Upload lên S3 thất bại',
                downloadStarted: true,
                invoiceFound: true,
                invoiceNumber,
                s3Key: undefined,
                uploadedToS3: false,
            });
        } catch (error) {
            return Failure(error instanceof Error ? error : new Error(String(error)));
        }
    }
} 