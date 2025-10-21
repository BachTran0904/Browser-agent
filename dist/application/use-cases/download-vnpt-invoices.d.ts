import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result } from '../../shared/types/result';
export interface DownloadVNPTInvoiceInput {
    /** Mã tra cứu được cấp khi tạo hoá đơn */
    queryCode: string;
}
export interface DownloadVNPTInvoiceOutput {
    success: boolean;
    message: string;
    downloadStarted: boolean;
    invoiceFound: boolean;
    queryCode: string;
}
/**
 * Use case: Tải hoá đơn điện tử từ hệ thống VNPT
 * URL: https://gemalink-tt78.vnpt-invoice.com.vn/
 */
export declare class DownloadVNPTInvoiceUseCase {
    private browserAgent;
    private s3Service;
    constructor({ browserAgent, s3Service }: {
        browserAgent: IBrowserAgent;
        s3Service: IS3Service;
    });
    execute(input: DownloadVNPTInvoiceInput): Promise<Result<DownloadVNPTInvoiceOutput>>;
}
//# sourceMappingURL=download-vnpt-invoices.d.ts.map