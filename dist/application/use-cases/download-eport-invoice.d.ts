import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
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
/**
 * Use case: Tải hoá đơn điện tử từ ePort (Saigon Newport)
 * URL: https://eport.saigonnewport.com.vn/pages/Common/TaiHDDT
 */
export declare class DownloadEportInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadEportInvoiceInput): Promise<Result<DownloadEportInvoiceOutput>>;
}
//# sourceMappingURL=download-eport-invoice.d.ts.map