import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { Result, Success, Failure } from '../../shared/types/result';
import dotenv from "dotenv";

dotenv.config();

export interface get3DLoadingInput {
  web?: string;
  day_begin: string;
  day_end: string;
}

export interface get3DLoadingOutput {
  success: boolean;
  message: string;
  total_rows: string;
  rows_with_button: string;
  percentage: string;
}

export class Get3DLoadingUseCase {
  
    private account: string = process.env.ACCOUNT || "";
    private password: string = process.env.PASSWORD || "";
    private default_web = "https://panasonic.smartlogvn.com/index.html#/giam-sat/dock"

    private total_rows_processed = 0;
    private rows_with_button = 0;

    private browserAgent: IBrowserAgent;

    constructor({ browserAgent }: { browserAgent: IBrowserAgent }) {
        this.browserAgent = browserAgent;
    }

    async execute(input: get3DLoadingInput): Promise<Result<get3DLoadingOutput>> {
        try {
            const { web, day_begin, day_end } = input;

            // 1. Truy cập vào trang 3D loading trong tab mới và đóng tab cũ
            try {
                await this.browserAgent.navigateTo(`${web || this.default_web}`);
                await this.browserAgent.waitForLoadState("networkidle");
            } catch (error) {
                return Failure(new Error(`Failed to navigate to the 3D loading page in a new tab: ${error instanceof Error ? error.message : String(error)}`));
            }

            // Kiểm tra xem có cần đăng nhập không
            const total_uploads = await this.browserAgent.locator('label:has-text("Tổng số lượt đăng tài")');
            const total_uploads_count = await total_uploads.count();
            if (!(total_uploads_count > 0)) {
                // 2. Điền thông tin đăng nhập
                if (!this.account || !this.password) {
                    return Success({
                        success: false,
                        message: "Account or password is not set in environment variables.",
                        total_rows: "0",
                        rows_with_button: "0",
                        percentage: "0%"
                    });
                }
                try {
                    await this.browserAgent.act(`fill in the input[id=LoginInput_UserNameOrEmailAddress] with '${this.account}'`);
                    await this.browserAgent.act(`fill in the input[id=passwordInput] with '${this.password}'`);
                    const loginButton = await this.browserAgent.locator('button[class="btn-block mt-2 mb-3 bg-smartlog btn btn-primary"]');
                    await loginButton.click();
                }
                catch (inner_error) {
                    return Failure(new Error(`Failed to fill in login credentials: ${inner_error instanceof Error ? inner_error.message : String(inner_error)}`));
                }
                console.log("Login successful");
            }
            
            // 3. Chọn ngày bắt đầu và kết thúc
            await this.browserAgent.waitForLoadState("networkidle");
            await this.browserAgent.waitForTimeout(2000); // Wait for any animations to finish
            if (day_begin == "" || day_end == "") {
                return Success({
                    success: false,
                    message: "Please provide both day_begin and day_end.",
                    total_rows: "0",
                    rows_with_button: "0",
                    percentage: "0%"
                });
            }
            try {
                // Click the date picker button
                try{
                    const date_picker = await this.browserAgent.locator('button[class="btn dropdown-toggle tms-btn-date-picker ng-scope"]');
                    await date_picker.click({ force: true });
                }
                catch{
                    await this.browserAgent.act('click the button[class="btn dropdown-toggle tms-btn-date-picker ng-scope"]');
                }
                console.log("Date picker button clicked");

                // Fill in the date range
                try {
                    await this.browserAgent.waitForSelector('input[placeholder="Từ ngày"]', { timeout: 5000 });
                    const date_start = await this.browserAgent.locator(`input[placeholder="Từ ngày"]`);
                    await date_start.fill(day_begin);
                }
                catch{
                    await this.browserAgent.act(`fill in the input[placeholder="Từ ngày"] with '${day_begin}'`);
                }
                console.log(`Filled 'Từ ngày' with ${day_begin}`);

                // Try to fill in the end date
                try {
                    await this.browserAgent.waitForSelector('input[placeholder="Đến ngày"]', { timeout: 5000 });
                    const date_start = await this.browserAgent.locator(`input[placeholder="Đến ngày"]`);
                    await date_start.fill(day_begin);
                }
                catch{
                    await this.browserAgent.act(`fill in the input[placeholder="Đến ngày"] with '${day_end}'`);
                }
                console.log(`Filled 'Đến ngày' with ${day_end}`);

                // Click the confirm button
                try {
                    const confirm_date_button = await this.browserAgent.locator('button:has-text("Đồng ý")');                
                    await confirm_date_button.click();
                } catch {
                    await this.browserAgent.act('click the button:has-text("Đồng ý")');
                }
                console.log("Date range confirmed");
            }
            catch (error) {
                return Failure(new Error(`Failed to set date range: ${error instanceof Error ? error.message : String(error)}`));
            }
            console.log("Successfully set date");

            //4. Lọc dữ liệu
            try {
                // Click the filter button to open dropdown
                try{
                    await this.browserAgent.waitForSelector('button.btn.btn-xs.dropdown-toggle.ng-binding.ng-scope.tms-btn-icon', { timeout: 5000 });
                    const filter_button = await this.browserAgent.locator('button.btn.btn-xs.dropdown-toggle.ng-binding.ng-scope.tms-btn-icon');
                    await filter_button.click({ force: true });
                    console.log("Filter dropdown opened");
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear
                }
                catch{
                    await this.browserAgent.act('click the button.btn.btn-xs.dropdown-toggle.ng-binding.ng-scope.tms-btn-icon');
                    console.log("Filter dropdown opened using act method");
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear
                }

                // Select the "Kho" option from the dropdown
                try{
                    await this.browserAgent.waitForSelector('a span:has-text("Kho")', { timeout: 5000 });
                    const checkbox = await this.browserAgent.locator('a span:has-text("Kho")');
                    await checkbox.click({ force: true });
                    console.log("Clicked 'Kho' option in filter dropdown");
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear

                }
                catch{
                    await this.browserAgent.act("Click on the span with text Kho");       
                    // Fallback to clicking the "Kho" option
                    console.log("Clicked 'Kho' option in filter dropdown using act method");  
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear
       
                }

                // Wait for the checkbox to appear and click it
                try{
                    await this.browserAgent.waitForSelector('span.checkbox[style*="rgb(255, 255, 255)"]', { timeout: 5000 });
                    const checkbox = await this.browserAgent.locator('span.checkbox[style*="rgb(255, 255, 255)"]');
                    await checkbox.click({ force: true });
                    console.log("Checkbox for all Kho option found");
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear


                }
                catch{
                    await this.browserAgent.act('Click on the span with checkbox[style*="rgb(255, 255, 255)"]');          
                    console.log("Checkbox for all Kho option clicked using act method");     
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear
 
                }

                // Click the "Lưu" button to apply the filter
                try{
                    await this.browserAgent.waitForSelector('button-control[ng-disabled="$ctrl.gridDockOptions.control.dataChoose() == 0"] button span:text("Lưu")', { timeout: 5000 });
                    const save_button = await this.browserAgent.locator('button-control[ng-disabled="$ctrl.gridDockOptions.control.dataChoose() == 0"] button span:text("Lưu")');
                    await save_button.click({force: true});
                    console.log("Successfully clicked 'Lưu' button");
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear

                }
                catch{
                    await this.browserAgent.act('click the button-control[ng-disabled="$ctrl.gridDockOptions.control.dataChoose() == 0"] button span:text("Lưu")');
                    console.log("Successfully clicked 'Lưu' button using act method");
                    await this.browserAgent.waitForTimeout(1000); // Wait for dropdown to appear

                }
            }
            catch (error) {
                return Failure(new Error(`Failed to filter data: ${error instanceof Error ? error.message : String(error)}`));
            }
            console.log("Successfully filter data");

            try{
                // Method 1: Click on the MasterCode column header using data-field attribute
                try{
                    await this.browserAgent.waitForSelector('th[data-field="MasterCode"] a.k-link', { timeout: 5000 });
                    const mastercode_header = await this.browserAgent.locator('th[data-field="MasterCode"] a.k-link');
                    await mastercode_header.click({ force: true });
                }
                catch{
                    await this.browserAgent.act('click the th[data-field="MasterCode"] a.k-link');
                }

                
                // // Check current sort state and click until it's ascending
                // const max_clicks = 3  // Prevent infinite loop (usually cycles: none -> asc -> desc -> none)
                // let clicks = 0
                
                // while (clicks < max_clicks) {
                //     // Check current aria-sort attribute
                //     const current_sort = await this.browserAgent.locator('th[data-field="MasterCode"]');
                //     const find_aria_sort = await current_sort.getAttribute('aria-sort');
                //     if (!find_aria_sort) {
                //         console.log("Not Sorting MasterCode yet");
                //     }
                    
                //     if (find_aria_sort == "ascending") {
                //         console.log("MasterCode is already sorted in ascending order")
                //         break
                //     }
                //     // Click the header to change sort
                //     await mastercode_header.click();
                //     clicks += 1;
                    
                //     // Wait for the sort to apply
                //     await this.browserAgent.waitForTimeout(1000);
                // }
                // // Verify final sort state
                // const final_sort = await this.browserAgent.locator('th[data-field="MasterCode"]');
                // const final_aria_sort = await final_sort.getAttribute('aria-sort');

                // console.log(`Final MasterCode sort state: ${final_aria_sort}`)
            }
            catch (sort_error) {
                console.error("Could not sort MasterCode column:", sort_error);
                return Failure(new Error(`Failed to sort MasterCode column: ${sort_error instanceof Error ? sort_error.message : String(sort_error)}`));
            }

        } catch (error) {
            return Failure(error instanceof Error ? error : new Error(String(error)));
        }

        let total_count = 0
        try{
            try {                
                // Strategy 1: Try the pagination info first (most reliable)
                try {
                    console.log("Trying pagination info extraction...");
                    await this.browserAgent.waitForSelector('.k-pager-info .text-system', { timeout: 5000 });
                    const paginationElement = await this.browserAgent.locator('.k-pager-info .text-system');
                    const paginationText = await paginationElement.textContent();
                    
                    const regex = /Tổng:\s*(\d+)/i;
                    const match = (paginationText ?? '').match(regex);
                    if (match && match[1] !== undefined) {
                        total_count = parseInt(match[1], 10);
                        console.log(`Total count from pagination: ${total_count}`);
                    }
                } catch (paginationError) {
                    console.log("Pagination extraction failed, trying alternative methods...");
                    
                    // Strategy 2: Fallback to grid text element
                    try {
                        await this.browserAgent.waitForSelector('div[id="SMLTMS158"] span.text-system', { timeout: 5000 });
                        const totalTextEl = await this.browserAgent.locator('div[id="SMLTMS158"] span.text-system');
                        const totalText = await totalTextEl.innerText();
                        const fallbackMatch = totalText.match(/(\d+)/);
                        if (fallbackMatch) {
                            total_count = parseInt(fallbackMatch[0], 10);
                            console.log(`Total count from fallback: ${total_count}`);
                        }
                    } catch (fallbackErr) {
                        console.log("Fallback extraction failed:", fallbackErr instanceof Error ? fallbackErr.message : String(fallbackErr));
                    }
                }
            } catch (error) {
                console.error("Error extracting total count:", error);
                return Failure(new Error(`Failed to extract total count: ${error instanceof Error ? error.message : String(error)}`));
            }
            
            console.log("Total count of items:", total_count);

            // Calculate total pages (divide by 20 and round up)
            const total_pages = Math.ceil(total_count / 20);
            console.log(`Total pages to navigate: ${total_pages}`)
            
            // Navigate through all pages
            let current_page = 0
            while (current_page < total_pages) {
                try{
                    // Process current page first
                    await this.process_rows_on_page(current_page)
                    
                    // Check if we're on the last page
                    if (current_page >= total_pages){
                        console.log("Reached the last page");
                        break;
                    }
                    
                    // Try to navigate to next page
                    try{
                        try{
                            await this.browserAgent.waitForSelector('a.k-pager-nav[aria-label="Go to the next page"]', { timeout: 5000 });
                        
                            // Check if next button is enabled (not disabled)
                            const next_button = await this.browserAgent.locator('a.k-pager-nav[aria-label="Go to the next page"]:not(.k-state-disabled)');
                            const next_button_count = await next_button.count();
    
                            if (next_button_count > 0){
                                // Button is enabled, click it
                                await next_button.click()
                                current_page += 1
                                console.log("Successfully navigated to page {current_page + 1}")
                                
                                // Wait for page to load
                                await this.browserAgent.waitForLoadState("networkidle")
                                await this.browserAgent.waitForTimeout(2000)  // Additional wait for grid to update
                            }
                            else{
                                console.log("Next button is disabled, reached last page")
                                break;
                            }
                        }
                        catch{
                            try{
                                await this.browserAgent.act('click the a.k-pager-nav[aria-label="Go to the next page"]');
                                console.log("Successfully navigated to page {current_page + 1}")
                            }
                            catch{
                                console.log("Next button is disabled, reached last page")
                                break;
                            }
                        }
                    } 
                    catch (next_error) {    
                        console.error("Error clicking next button:", next_error);
                        throw new Error(`Failed to navigate to next page: ${next_error instanceof Error ? next_error.message : String(next_error)}`);
                    }
                }        
                catch(nav_error){
                    console.error("Error navigating to next page: {nav_error}")
                    throw new Error(`Failed to navigate to next page: ${nav_error instanceof Error ? nav_error.message : String(nav_error)}`);
                } 
            }
            console.log("Finished navigating through all {current_page} pages");
            
            // Print final summary
            console.log("\n" + "=".repeat(50));
            console.log("FINAL SUMMARY");
            console.log("=".repeat(50));
            console.log(`Total rows processed: ${this.total_rows_processed}`);
            console.log(`Rows with 'Cách xếp' button: ${this.rows_with_button}`);
            console.log(`Rows without 'Cách xếp' button: ${this.total_rows_processed - this.rows_with_button}`);
            if (this.total_rows_processed > 0){
                const percentage = (this.rows_with_button / this.total_rows_processed) * 100
                console.log(`Percentage with button: ${percentage.toFixed(2)}%`);
            }
            console.log("=".repeat(50));
        } 
        catch (error) {
            console.error("Error during pagination logic:", error);
            throw new Error(`Failed during pagination logic: ${error instanceof Error ? error.message : String(error)}`);
        }

        // Return success result with summary
        return Success({
            success: true,
            message: "Successfully processed 3D loading data",
            total_rows: this.total_rows_processed.toString(),
            rows_with_button: this.rows_with_button.toString(),
            percentage: ((this.rows_with_button / this.total_rows_processed * 100) ? this.total_rows_processed > 0 : 0).toString()
        });
    }

    async process_rows_on_page(current_page: number) {
        //Process all rows on the current page by clicking buttons and closing popups
        
        console.log(`Processing rows on page ${current_page + 1}`)
        
        // Get all rows in the tbody
        const rows = await this.browserAgent.locator('div.chute.chute-center tbody[role="rowgroup"] tr[role="row"]');
        const row_count = await rows.count()
        console.log(`Found ${row_count} rows on page ${current_page + 1}`)
        await this.browserAgent.waitForTimeout(3000)  //Wait for any animations to finish

        // Loop through each row and click the button if it exists
        for (let i = 0; i < row_count; i++) {
            this.total_rows_processed += 1
            console.log(`Processing row ${i + 1}/${row_count} (Total processed: ${this.total_rows_processed})`)
            
            const button = await this.browserAgent.locator(`div.chute.chute-center tbody[role="rowgroup"] tr[role="row"]:nth-child(${i+1}) button[sml-tooltip="Cách xếp"]`)
            const button_count = await button.count();
            if (button_count > 0) {
                this.rows_with_button += 1;
                
                // Click the button
                await button.click();
                console.log(`Clicked button in row ${i + 1}`);

                try{
                    // Wait for error dialog to appear first (with short timeout)
                    await this.browserAgent.waitForSelector('div.md-dialog-container.ng-scope md-dialog[aria-label="alert"]', {timeout: 5000});
                    console.log(`3D loading error detected for row ${i + 1}`);
                    
                    // Click "Quay lại" button
                    const quay_lai_button = await this.browserAgent.locator('div.md-dialog-container.ng-scope md-dialog[aria-label="alert"] md-dialog-actions button.md-primary');
                    await quay_lai_button.click()
                    console.log(`Clicked 'Quay lại' button for row ${i + 1}`);
                    await this.browserAgent.waitForLoadState("networkidle");
                }    
                catch (error) {
                    // No error dialog appeared, check for normal popup
                    console.log(`No error dialog detected for row ${i + 1}`);
                    
                    try{
                        await this.browserAgent.waitForLoadState("networkidle");
                        // Wait for normal popup to appear
                        await this.browserAgent.waitForSelector('div.k-widget.k-window.k-window-maximized[style*="display: block"]', {timeout: 45000});
                        console.log(`Normal popup window appeared for row ${i + 1}`);
                        
                        // Find and click the close button
                        const close_button = await this.browserAgent.locator('div.k-widget.k-window.k-window-maximized[style*="display: block"] div.k-window-titlebar div.k-window-actions a.k-button[aria-label="Close"]')
                        const close_button_count = await close_button.count();

                        if (close_button_count > 0) {
                            await close_button.click();
                            console.log(`Closed popup for row ${i + 1}`);
                            // Wait for popup to close
                            await this.browserAgent.waitForTimeout(1000);
                        }
                        else{
                            console.log(`Close button not found for row ${i + 1}`);
                        }
                    }      
                    catch (popup_error) {
                        try{
                            try{
                                const close_button = await this.browserAgent.locator('a.k-button.k-window-action[aria-label="Close"]');                        
                                await close_button.click({force: true});
                                await this.browserAgent.waitForTimeout(1000)  // Brief wait before continuing
                            }
                            catch{
                                await this.browserAgent.act('click the a.k-button.k-window-action[aria-label="Close"]');
                                await this.browserAgent.waitForTimeout(1000)  // Brief wait before continuing
                            }
                        }
                        // Neither error dialog nor normal popup appeared
                        catch{
                            console.log(`No popup appeared after clicking button in row ${i + 1}, continuing to next row`);
                            await this.browserAgent.waitForTimeout(1000)  // Brief wait before continuing
                            console.error(`Error waiting for popup in row ${i + 1}: ${popup_error instanceof Error ? popup_error.message : String(popup_error)}`);
                            continue;
                        }
                    }
                }
            }
            else{
                console.log(`Row ${i + 1} does NOT have 'Cách xếp' button (Total with button: ${this.rows_with_button}/${this.total_rows_processed})`);
                // No button found, just wait briefly before next iteration
                await this.browserAgent.waitForTimeout(1000);
            }
        }
    }
} 

