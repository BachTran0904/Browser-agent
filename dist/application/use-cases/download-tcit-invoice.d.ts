import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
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
/**
 * Use case: Tải hoá đơn điện tử từ ePort TCIT
 * URL: https://eport.tcit.com.vn/DownloadInvoice
 */
export declare class DownloadTcitInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadTcitInvoiceInput): Promise<Result<DownloadTcitInvoiceOutput>>;
}
//# sourceMappingURL=download-tcit-invoice.d.ts.map