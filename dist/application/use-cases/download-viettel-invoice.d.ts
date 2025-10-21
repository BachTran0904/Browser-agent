import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { Result } from '../../shared/types/result';
export interface DownloadViettelInvoiceInput {
    queryCode: string;
}
export interface DownloadViettelInvoiceOutput {
    success: boolean;
    message: string;
    downloadStarted: boolean;
    invoiceFound: boolean;
    queryCode: string;
}
/**
* Use case: Tải hoá đơn điện tử từ hệ thống hoá đơn điện tử Misa
* URL: https://www.meinvoice.vn/tra-cuu/
*/
export declare class DownloadViettelInvoiceUseCase {
    private browserAgent;
    constructor({ browserAgent }: {
        browserAgent: IBrowserAgent;
    });
    execute(input: DownloadViettelInvoiceInput): Promise<Result<DownloadViettelInvoiceOutput>>;
}
//# sourceMappingURL=download-viettel-invoice.d.ts.map