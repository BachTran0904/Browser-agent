import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
export interface DownloadCaimepInvoiceInput {
    containerCode: string;
    taxCode?: string;
    targetAmount?: number;
}
export interface DownloadCaimepInvoiceOutput {
    success: boolean;
    message: string;
    downloadStarted: boolean;
    invoiceFound: boolean;
    containerCode: string;
    targetAmount: string;
    s3Key?: string | undefined;
    uploadedToS3?: boolean | undefined;
    presignedUrl?: string | undefined;
    presignedUrlExpiresAt?: string | undefined;
}
export declare class DownloadCaimepInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadCaimepInvoiceInput): Promise<Result<DownloadCaimepInvoiceOutput>>;
}
//# sourceMappingURL=download-caimep-invoice.d.ts.map