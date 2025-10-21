import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
export interface DownloadCatlaiInvoiceInput {
    /** Mã tra cứu được cấp khi tạo hoá đơn */
    queryCode: string;
}
export interface DownloadCatlaiInvoiceOutput {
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
/**
 * Use case: Tải hoá đơn điện tử từ hệ thống CLEIR (Cát Lái – Saigon Newport)
 * URL: https://cleir.sinovnl.com/
 */
export declare class DownloadCatlaiInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadCatlaiInvoiceInput): Promise<Result<DownloadCatlaiInvoiceOutput>>;
}
//# sourceMappingURL=download-catlai-invoice.d.ts.map