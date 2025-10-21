import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import { promises as fs } from 'fs';
import * as path from 'path';

export interface DownloadEportInvoiceInput {
    invoiceNumber: string;
    site?: string;
    template?: string;
    code?: string;
}

export interface DownloadEportInvoiceOutput {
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

export class DownloadEportInvoiceUseCase {
    private browserAgent: IBrowserAgent;
    private s3Service: IS3Service;

    constructor({ browserAgent, s3Service }: { browserAgent: IBrowserAgent; s3Service: IS3Service }) {
        this.browserAgent = browserAgent;
        this.s3Service = s3Service;
    }

    async execute(input: DownloadEportInvoiceInput): Promise<Result<DownloadEportInvoiceOutput>> {
        const { invoiceNumber, site = 'TCTT', template = '1/003', code = 'C25TCC' } = input;

        try {
            await this.browserAgent.openNewTab('https://eport.saigonnewport.com.vn/pages/Common/TaiHDDT');
            await this.browserAgent.waitForLoadState('networkidle');

            const siteInput = await this.browserAgent.locator('#ContentPlaceHolder2_cboSiteTT_I');
            await siteInput.fill(site);
            await siteInput.press?.('Tab');

            await this.browserAgent.waitForTimeout(2000);
            const templateInput = await this.browserAgent.locator('#ContentPlaceHolder2_cmbPattern_I');
            await templateInput.fill(template);
            await templateInput.press?.('Tab');

            await this.browserAgent.waitForTimeout(3000);
            const codeInput = await this.browserAgent.locator('#ContentPlaceHolder2_cmbSeri_I');
            await codeInput.fill(code);
            await codeInput.press?.('Tab');

            const invoiceNumberInput = await this.browserAgent.locator('#tbxInvoiceNo_I');
            await invoiceNumberInput.fill(invoiceNumber);

            const searchBtn = await this.browserAgent.locator('#ContentPlaceHolder2_btnSearch');
            await searchBtn.click();

            await this.browserAgent.waitForTimeout(5000);

            const tableLocator = await this.browserAgent.locator('#ContentPlaceHolder2_cplCallback_gvwData_DXMainTable');
            await tableLocator.waitFor({ state: 'visible', timeout: 10000 });
            
            await this.browserAgent.waitForTimeout(2000);
            const rows = tableLocator.locator("tbody tr");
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
            const checkbox = targetRow.locator('input[type="checkbox"]');
            const checkboxCount = await checkbox.count();
            
            if (checkboxCount === 0) {
                await this.browserAgent.waitForTimeout(3000);
                const checkboxCount2 = await checkbox.count();
                
                if (checkboxCount2 === 0) {
                    return Success({
                        success: false,
                        message: 'Không tìm thấy checkbox trong row sau khi đợi',
                        downloadStarted: false,
                        invoiceFound: true,
                        invoiceNumber,
                        s3Key: undefined,
                        uploadedToS3: false,
                    });
                }
            }
            
            let checkboxClicked = false;
            
            try {
                await checkbox.check({ timeout: 10000 });
                checkboxClicked = true;
            } catch (error) {
                try {
                    await checkbox.click({ force: true, timeout: 10000 });
                    checkboxClicked = true;
                } catch (error2) {
                    try {
                        await this.browserAgent.getPage().evaluate((index: number) => {
                            const rows = document.querySelectorAll('#ContentPlaceHolder2_cplCallback_gvwData_DXMainTable tbody tr');
                            if (rows[index]) {
                                const checkbox = rows[index].querySelector('input[type="checkbox"]') as HTMLInputElement;
                                if (checkbox) {
                                    checkbox.checked = true;
                                    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
                                }
                            }
                        }, targetRowIndex);
                        checkboxClicked = true;
                    } catch (error3) {
                        try {
                            await targetRow.click({ force: true, timeout: 10000 });
                            checkboxClicked = true;
                        } catch (error4) {
                        }
                    }
                }
            }

            if (!checkboxClicked) {
                return Success({
                    success: false,
                    message: 'Không thể chọn checkbox hóa đơn',
                    downloadStarted: false,
                    invoiceFound: true,
                    invoiceNumber,
                    s3Key: undefined,
                    uploadedToS3: false,
                });
            }

            const downloadsRoot = path.resolve('./downloads');
            const sessionId = `eport_${invoiceNumber}_${Date.now()}`;
            const filesBefore = await fs.readdir(downloadsRoot);
            const startTime = Date.now();

            const pdfButton = targetRow.locator('input[value="pdf"]').first();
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
            const fileName = `eport_invoice_${invoiceNumber}_${sessionId}.pdf`;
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

            const s3Key = `invoices/eport/${invoiceNumber}/${sessionId}_${path.basename(filePath)}`;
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