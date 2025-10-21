import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { IS3Service } from '../interfaces/is3-service';
import { Result, Success, Failure } from '../../shared/types/result';
import AdmZip from "adm-zip";
import * as fs from 'fs/promises';
import * as path from 'path';
import { ReliableElementFinder, CMIT_STRATEGIES } from '../../shared/utils/reliable-element-finder';

export interface DownloadCaimepInvoiceInput {
  containerCode: string;
  taxCode?: string;
  targetAmount?: number;
}

export interface DownloadCaimepInvoiceOutput {
  success: boolean;
  message?: string;
  key: string;
  amount: number;
  presignedUrl?: string | undefined;
}

export class DownloadCaimepInvoiceUseCase {
  private browserAgent: IBrowserAgent;
  private s3Service: IS3Service;

  constructor({ browserAgent, s3Service }: { browserAgent: IBrowserAgent; s3Service: IS3Service }) {
    this.browserAgent = browserAgent;
    this.s3Service = s3Service;
  }

  async execute(input: DownloadCaimepInvoiceInput): Promise<Result<DownloadCaimepInvoiceOutput, DownloadCaimepInvoiceOutput>> {
    try {
      const { containerCode, taxCode = " ", targetAmount } = input;

      // 1. Truy cập trang hóa đơn điện tử Cai Mep
      await this.browserAgent.openNewTab("https://einvoice.cmit.com.vn");
      await this.browserAgent.waitForLoadState("networkidle");

      // Khởi tạo ReliableElementFinder
      const elementFinder = new ReliableElementFinder(this.browserAgent.getPage());

      // 2. Điền mã số thuế
      const taxCodeFilled = await elementFinder.findAndFill(
        CMIT_STRATEGIES.taxCodeInput,
        taxCode,
        { timeout: 10000, waitForVisible: true }
      );

      if (!taxCodeFilled) {
        return Failure({
          success: false,
          message: `Không thể tìm thấy hoặc điền vào trường mã số thuế`,
          key: containerCode,
          amount: targetAmount ?? 0,
          presignedUrl: "",
        });
      }

      // 3. Điền số container/booking/bill
      const containerCodeFilled = await elementFinder.findAndFill(
        CMIT_STRATEGIES.containerInput,
        containerCode,
        { timeout: 10000, waitForVisible: true }
      );

      if (!containerCodeFilled) {
        return Failure({
          success: false,
          message: `Không thể tìm thấy hoặc điền vào trường container/booking/bill`,
          key: containerCode,
          amount: targetAmount ?? 0,
          presignedUrl: "",
        });
      }

      // 4. Nhấn nút tìm kiếm
      const searchClicked = await elementFinder.findAndClick(
        CMIT_STRATEGIES.searchButton,
        { timeout: 10000, waitForVisible: true }
      );

      if (!searchClicked) {
        return Failure({
          success: false,
          message: `Không thể tìm thấy hoặc click vào nút tìm kiếm`,
          key: containerCode,
          amount: targetAmount ?? 0,
          presignedUrl: "",
        });
      }

      // 5. Chờ kết quả tải
      const tableLocator = await this.browserAgent.locator("table");
      const maxWaitMs = 5_000;
      const pollInterval = 1_000;
      const start = Date.now();

      while (Date.now() - start < maxWaitMs) {
        try {
          await tableLocator.waitFor({ state: 'visible', timeout: pollInterval });
          break;
        } catch (err) {
          try {
            const html = await this.browserAgent.content();
            if (/không tìm thấy|không có kết quả|không có hóa đơn/i.test(html)) {
              break;
            }
          } catch { }
        }
      }

      // 6. Kiểm tra xem có bảng kết quả hay không
      const table = await tableLocator.locator("tbody");
      const rowCount = await table.locator("tr").count();
      if (rowCount === 0) {
        return Failure({
          success: false,
          message: `Không tìm thấy hóa đơn nào cho mã container/booking/bill ${containerCode}`,
          key: containerCode,
          amount: targetAmount ?? 0,
          presignedUrl: "",
        });
      }

      // 7. Kiểm tra targetAmount và chọn hóa đơn phù hợp
      let selectedRowIndex = 0;
      let actualAmount = 0;

      if (targetAmount) {
        const rows = await table.locator("tr").all();
        const invoiceData: Array<{ index: number, netAmount: number, total: number }> = [];

        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          if (!row) continue;

          const cells = await row.locator("td").all();

          if (cells.length >= 7) {
            try {
              const netAmtCell = cells[5];
              const totalCell = cells[7];
              if (!netAmtCell || !totalCell) continue;

              const netAmtText = await netAmtCell.textContent() || "";
              const totalText = await totalCell.textContent() || "";
              const netAmount = parseFloat(netAmtText.replace(/[,\s]/g, '')) || 0;
              const total = parseFloat(totalText.replace(/[,\s]/g, '')) || 0;

              console.log(`[DEBUG] Row ${i}: NetAmount=${netAmount}, Total=${total}`);
              invoiceData.push({ index: i, netAmount, total });
            } catch (error) {
              continue;
            }
          }
        }

        if (invoiceData.length > 0) {
          let bestMatch = invoiceData[0];
          let smallestDiff = Infinity;

          for (const invoice of invoiceData) {
            if (invoice.netAmount === targetAmount || invoice.total === targetAmount) {
              bestMatch = invoice;
              smallestDiff = 0;
              console.log(`[DEBUG] Found exact match at row ${invoice.index}`);
              break;
            }
          }

          // Nếu không có exact match, tìm closest match
          if (smallestDiff > 0 && bestMatch) {
            for (const invoice of invoiceData) {
              const netDiff = Math.abs(invoice.netAmount - targetAmount);
              const totalDiff = Math.abs(invoice.total - targetAmount);
              const minDiff = Math.min(netDiff, totalDiff);

              if (minDiff < smallestDiff) {
                smallestDiff = minDiff;
                bestMatch = invoice;
              }
            }
          }

          if (bestMatch) {
            selectedRowIndex = bestMatch.index;
            actualAmount = Math.abs(bestMatch.netAmount - targetAmount) < Math.abs(bestMatch.total - targetAmount)
              ? bestMatch.netAmount
              : bestMatch.total;
          }
        }
      }

      // 8. Sử dụng reliable element finder để handle checkbox selection và download 
      const downloadsRoot = path.resolve(process.cwd(), "downloads");
      const sessionDir = path.join(downloadsRoot, `session_${Date.now()}_${containerCode}`);
      await fs.mkdir(downloadsRoot, { recursive: true });
      await fs.mkdir(sessionDir, { recursive: true });

      // Select checkbox cho hóa đơn được chọn
      try {
        const checkboxSelector = `tbody tr:nth-child(${selectedRowIndex + 1}) input[type="checkbox"]`;
        console.log(`[DEBUG] Clicking checkbox at row ${selectedRowIndex + 1} with selector: ${checkboxSelector}`);
        const dynamicStrategy = [{
          name: `CMIT Checkbox - Row ${selectedRowIndex + 1}`,
          selector: checkboxSelector,
        }];
        const checkboxSelected = await elementFinder.findAndClick(dynamicStrategy, { timeout: 5000, waitForVisible: true });
        if (!checkboxSelected) {
          await this.browserAgent.act(`Click the checkbox in row ${selectedRowIndex + 1} of the invoice table`);
        }
      } catch (error) {
        return Failure({
          success: false,
          message: `Không thể chọn checkbox của hóa đơn tại hàng ${selectedRowIndex + 1}: ${error instanceof Error ? error.message : String(error)}`,
          key: containerCode,
          amount: actualAmount || targetAmount || 0,
          presignedUrl: "",
        });
      }

      try {
        const filesBefore = await fs.readdir(downloadsRoot);
        const startTime = Date.now();
        const clicked = await elementFinder.findAndClick(CMIT_STRATEGIES.downloadButton, { timeout: 5000 });

        if (!clicked) {
          return Failure({ success: false, message: 'Không click được nút tải PDF', key: containerCode, amount: actualAmount || targetAmount || 0, presignedUrl: '' });
        }

        let candidateZip: string | null = null;
        for (let i = 0; i < 10; i++) { // tối đa ~10s
          await this.browserAgent.waitForTimeout(1000);
          const filesNow = await fs.readdir(downloadsRoot);
          const zipNow = filesNow.filter(f => f.toLowerCase().endsWith('.zip'));
          for (const f of zipNow) {
            const p = path.join(downloadsRoot, f);
            const st = await fs.stat(p);
            if (st.mtimeMs >= startTime && (!filesBefore.includes(f) || st.mtimeMs > startTime)) {
              candidateZip = f;
              break;
            }
          }
          if (candidateZip) break;
        }
        if (!candidateZip) {
          return Failure({ success: false, message: 'Không phát hiện được file ZIP sau khi tải', key: containerCode, amount: actualAmount || targetAmount || 0, presignedUrl: '' });
        }

        // Move ZIP vào sessionDir
        const srcZipPath = path.join(downloadsRoot, candidateZip);
        const destZipPath = path.join(sessionDir, candidateZip);
        await fs.rename(srcZipPath, destZipPath);

        // Giải nén vào sessionDir
        const baseFileName = path.parse(candidateZip).name;
        const extractDir = path.join(sessionDir, `${baseFileName}_extracted`);
        await fs.mkdir(extractDir, { recursive: true });
        const zip = new AdmZip(destZipPath);
        zip.extractAllTo(extractDir, true);

        // Upload PDF đầu tiên lên S3
        const extractedFiles = await fs.readdir(extractDir);
        const pdfFiles = extractedFiles.filter(f => f.toLowerCase().endsWith('.pdf'));
        if (pdfFiles.length === 0) {
          return Failure({ success: false, message: 'Không tìm thấy PDF sau khi giải nén', key: containerCode, amount: actualAmount || targetAmount || 0, presignedUrl: '' });
        }

        const pdfFile = pdfFiles[0]!;
        const pdfPath = path.join(extractDir, pdfFile);
        const s3Key = `invoices/caimep/${containerCode}/${Date.now()}_${pdfFile}`;
        const uploadResult = await this.s3Service.uploadFile({ filePath: pdfPath, key: s3Key, contentType: 'application/pdf' });
        if (!uploadResult.success) {
          return Failure({ success: false, message: 'Upload S3 thất bại', key: containerCode, amount: actualAmount || targetAmount || 0, presignedUrl: '' });
        }

        try { await fs.unlink(destZipPath); } catch { }
        try { await fs.unlink(pdfPath); } catch { }
        try { await fs.rmdir(extractDir); } catch { }

        return Success({ success: true, message: 'Tải hóa đơn thành công', key: containerCode, amount: actualAmount || targetAmount || 0, presignedUrl: uploadResult.presignedUrl });

      } catch (error) {
        return Failure({
          success: false,
          message: `Lỗi tải/giải nén/upload: ${error instanceof Error ? error.message : String(error)}`,
          key: containerCode,
          amount: actualAmount || targetAmount || 0,
          presignedUrl: "",
        });
      }

    } catch (error) {
      return Failure({
        success: false,
        message: "Có lỗi xảy ra trong quá trình tải hóa đơn từ Cai Mep" + (error instanceof Error ? `: ${error.message}` : ''),
        key: input.containerCode,
        amount: input.targetAmount ?? 0,
        presignedUrl: "",
      });
    }
  }
}