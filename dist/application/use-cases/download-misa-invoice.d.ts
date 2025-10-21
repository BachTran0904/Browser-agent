import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
export interface DownloadMisaInvoiceInput {
    queryCode: string;
}
export interface DownloadMisaInvoiceOutput {
    success: boolean;
    message: string;
    downloadStarted: boolean;
    invoiceFound: boolean;
    queryCode: string;
    s3Key?: string | undefined;
    uploadedToS3?: boolean | undefined;
    presignedUrl?: string | undefined;
    presignedUrlExpiresAt?: string | undefined;
}
export declare class DownloadMisaInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadMisaInvoiceInput): Promise<Result<DownloadMisaInvoiceOutput>>;
}
//# sourceMappingURL=download-misa-invoice.d.ts.map