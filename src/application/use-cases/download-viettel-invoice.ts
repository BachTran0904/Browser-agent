import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { Result, Success, Failure } from '../../shared/types/result';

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
export class DownloadViettelInvoiceUseCase {
  private browserAgent: IBrowserAgent;

  constructor({ browserAgent }: { browserAgent: IBrowserAgent }) {
    this.browserAgent = browserAgent;
  }

  async execute(input: DownloadViettelInvoiceInput): Promise<Result<DownloadViettelInvoiceOutput>> {
    try {
        const { queryCode } = input;

        // 1. Truy cập trang hóa đơn điện tử Misa
        await this.browserAgent.openNewTab("https://gemalink-tt78.vnpt-invoice.com.vn/");
        //await this.browserAgent.navigateTo("https://cleir.sinovnl.com/");
        await this.browserAgent.waitForLoadState("networkidle");

        // 2. Điền mã tra cứu háo đơn
        await this.browserAgent.act(`fill in the id=strFkey with '${queryCode}'`);

        // 3. Giải mã captcha
        try {
            const captcha = await this.browserAgent.solveCaptchaImage();
            console.log("captcha", captcha);
            await this.browserAgent.act(`fill in the id=strFkey with '${captcha}'`);
        } catch {
            return Success({
            success: false,
            message: 'Không tìm thấy captcha',
            downloadStarted: false,
            invoiceFound: false,
            queryCode,
            });
        }

        // 4. Nhấn nút Tìm kiếm
        await this.browserAgent.act("click the button type=submit");

        // 5. Tìm nút tải
        const DownloadButtonLocator = await this.browserAgent.locator("title='Tải file pdf'");
        const DownloadButtonCount = await DownloadButtonLocator.count();

        if (DownloadButtonCount > 0) {
            // 5. Nhấn nút tải nếu tìm thấy
            await this.browserAgent.act("click the a[title='Tải file pdf']");
        } else {
            return Success({
            success: false,
            message: 'Không tìm thấy nút tải hoá đơn',
            downloadStarted: false,
            invoiceFound: false,
            queryCode,
            });
        }

        // 7. Đợi tải pdf
        const [download] = await Promise.all([
            this.browserAgent.waitForEvent("download"),
        ]);

        const zipPath = "./downloads/" + download.suggestedFilename();
        await download.saveAs(zipPath);

        return Success({
            success: true,
            message: `Đã bắt đầu tải PDF cho mã tra cứu ${queryCode}`,
            downloadStarted: true,
            invoiceFound: true,
            queryCode,
        });

    } catch (error) {
      return Failure(error instanceof Error ? error : new Error(String(error)));
    }
  }
} 