import { IBrowserAgent } from '../../interfaces/ibrowser-agent';
import { Result, Success, Failure } from '../../../shared/types/result';
export interface getPhatNguoiInput {
  plate_number: string;
  vehicle_type: string
}

export interface getPhatNguoiOutput {
  success: boolean;
  message: string;
  plate_number: string;
  plate_color: string;
  vehicle_type: string;
  violation_date: string;
  violation_location: string;
  violation_type: string;
  status: string;
  responsible_unit: string;
  settlement_place: string;
}

export class getPhatNguoi {
  private browserAgent: IBrowserAgent;

  constructor({ browserAgent }: { browserAgent: IBrowserAgent }) {
    this.browserAgent = browserAgent;
  }

  async execute(input: getPhatNguoiInput): Promise<Result<getPhatNguoiOutput>> {
    try {
      const { plate_number, vehicle_type } = input;

      // 1. Truy cập trang web tra cứu vi phạm của CSGT
      await this.browserAgent.navigateTo("https://www.csgt.vn/tra-cuu-phuong-tien-vi-pham.html");
      await this.browserAgent.waitForLoadState("networkidle");

      // 2. Điền mã số thuế
      await this.browserAgent.act(`fill in the BienKiemSoat field with '${plate_number}'`);

      // 3. Giải mã captcha nếu có
      const captcha = await this.browserAgent.solveCaptchaImage();

      // 3. Điền mã captcha
      if (captcha) {
        const output = captcha.replace(/"/g, '');
        await this.browserAgent.waitForSelector("input[name='txt_captcha']", { timeout: 5000 });
        const captchaField = await this.browserAgent.locator("input[name='txt_captcha']");
        await captchaField.fill(output);
      }

      // 4. Nhấn nút "T123123123
      await this.browserAgent.act(`click the button type="button" class="btnTraCuu" value="Tra cứu"`);

      // 5. Chờ kết quả tra cứu
      await this.browserAgent.waitForLoadState("networkidle");

      // 6. Trích xuất thông tin vi phạm
      try {
          // Lấy toàn bộ HTML của kết quả
          const getTable = await this.browserAgent.locator("#bodyPrint123");
          const resultHtml = await getTable.innerHTML();
          console.log("Result HTML:", resultHtml);
          
          // Hàm helper để trích xuất giá trị từ HTML
          const extractValue = (html: string, labelText: string): string => {
              const regex = new RegExp(`<span>${labelText}:</span>.*?</label>.*?<div class="col-md-9">(.*?)</div>`, 's');
              const match = html.match(regex);
              if (match && match[1]) {
                  // Loại bỏ HTML tags và trim whitespace
                  return match[1].replace(/<[^>]*>/g, '').trim();
              }
              return '';
          };

          // Trích xuất từng thông tin
          const plateColor = extractValue(resultHtml, 'Màu biển');
          const violationDate = extractValue(resultHtml, 'Thời gian vi phạm');
          const violationLocation = extractValue(resultHtml, 'Địa điểm vi phạm');
          const violationType = extractValue(resultHtml, 'Hành vi vi phạm');
          const responsibleUnit = extractValue(resultHtml, 'Đơn vị phát hiện vi phạm');
          
          // Trích xuất trạng thái (có thể có class đặc biệt)
          const statusRegex = /<span class="badge[^"]*">(.*?)<\/span>/;
          const statusMatch = resultHtml.match(statusRegex);
          const status = statusMatch?.[1]?.trim() ?? extractValue(resultHtml, 'Trạng thái');

          // Trích xuất nơi giải quyết - thông tin này có thể ở nhiều dòng
          const settlementRegex = /Nơi giải quyết vụ việc:.*?<\/div>\s*<\/div>\s*<\/div>\s*<div class="form-group">(.*?)(?=<hr|$)/s;
          const settlementMatch = resultHtml.match(settlementRegex);
          let settlementPlace = '';
          
          if (settlementMatch && settlementMatch[1]) {
              // Xử lý thông tin nơi giải quyết (có thể có nhiều địa chỉ)
              const settlementText = settlementMatch[1]
                  .replace(/<div class="form-group">/g, '\n')
                  .replace(/<[^>]*>/g, '')
                  .trim()
                  .split('\n')
                  .filter(line => line.trim())
                  .join('; ');
              settlementPlace = settlementText;
          }

          return Success({
              success: true,
              message: `Đã tra cứu thành công thông tin vi phạm cho biển số ${plate_number}`,
              plate_number: plate_number,
              plate_color: plateColor,
              vehicle_type: vehicle_type,
              violation_date: violationDate,
              violation_location: violationLocation,
              violation_type: violationType,
              status: status,
              responsible_unit: responsibleUnit,
              settlement_place: settlementPlace,
          });

      } catch (extractError) {
          return Failure(new Error("Lỗi khi trích xuất thông tin vi phạm: " + String(extractError)));
      }

    } catch (error) {
      return Failure(error instanceof Error ? error : new Error(String(error)));
    }
  }
} 