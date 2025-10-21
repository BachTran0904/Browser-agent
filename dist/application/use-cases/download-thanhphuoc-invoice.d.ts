import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
export interface DownloadThanhPhuocInvoiceInput {
    billOfLading: string;
}
export interface DownloadThanhPhuocInvoiceOutput {
    success: boolean;
    message: string;
    billOfLading: string;
    containers?: Array<{
        containerNumber: string;
        invoiceNumber: string;
    }>;
    s3Keys?: string[];
    uploadedToS3?: boolean;
    presignedUrls?: string[];
    presignedUrlsExpiresAt?: string[];
}
export declare class DownloadThanhPhuocInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadThanhPhuocInvoiceInput): Promise<Result<DownloadThanhPhuocInvoiceOutput>>;
}
//# sourceMappingURL=download-thanhphuoc-invoice.d.ts.map