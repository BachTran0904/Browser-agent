import asyncio
from stagehand import Stagehand, StagehandConfig
import math
import re
import datetime
import json

web = "https://panasonic.smartlogvn.com/index.html#/giam-sat/dock"
account = "psvsp4@gosmartlog.com"
password = "Smartlog@1234"
day_begin = "30/07/2025"
day_end = "30/07/2025"

# Global counters
total_rows_processed = 0
rows_with_button = 0

async def process_rows_on_page(page, current_page):
    """Process all rows on the current page by clicking buttons and closing popups"""
    global total_rows_processed, rows_with_button
    
    print(f"Processing rows on page {current_page + 1}")
    
    # Get all rows in the tbody
    rows = page.locator('div.chute.chute-center tbody[role="rowgroup"] tr[role="row"]')
    row_count = await rows.count()
    print(f"Found {row_count} rows on page {current_page + 1}")
    await page.wait_for_timeout(3000)  # Wait for any animations to finish

    for i in range(row_count):
        total_rows_processed += 1
        print(f"Processing row {i + 1}/{row_count} (Total processed: {total_rows_processed})")
        
        button = page.locator(f'div.chute.chute-center tbody[role="rowgroup"] tr[role="row"]:nth-child({i+1}) button[sml-tooltip="Cách xếp"]')
        
        if await button.count() > 0:
            rows_with_button += 1
            
            # Click the button
            await button.click()
            print(f"Clicked button in row {i + 1}")

            try:
                # Wait for error dialog to appear first (with short timeout)
                await page.wait_for_selector('div.md-dialog-container.ng-scope md-dialog[aria-label="alert"]', timeout=5000)
                print(f"3D loading error detected for row {i + 1}")
                
                # Click "Quay lại" button
                quay_lai_button = page.locator('div.md-dialog-container.ng-scope md-dialog[aria-label="alert"] md-dialog-actions button.md-primary')
                await quay_lai_button.click()
                print(f"Clicked 'Quay lại' button for row {i + 1}")
                await page.wait_for_load_state("networkidle")
                
            except:
                # No error dialog appeared, check for normal popup
                print(f"No error dialog detected for row {i + 1}")
                
                try:
                    await page.wait_for_load_state("networkidle")
                    # Wait for normal popup to appear
                    await page.wait_for_selector('div.k-widget.k-window.k-window-maximized[style*="display: block"]', timeout=45000) 
                    print(f"Normal popup window appeared for row {i + 1}")
                    
                    # Find and click the close button
                    close_button = page.locator('div.k-widget.k-window.k-window-maximized[style*="display: block"] div.k-window-titlebar div.k-window-actions a.k-button[aria-label="Close"]')
                
                    if await close_button.count() > 0:
                        await close_button.click()
                        print(f"Closed popup for row {i + 1}")
                        
                        # Wait for popup to close
                        await page.wait_for_timeout(1000)
                    else:
                        print(f"Close button not found for row {i + 1}")

                        
                except:
                    # Neither error dialog nor normal popup appeared
                    print(f"No popup appeared after clicking button in row {i + 1}, continuing to next row")
                    await page.wait_for_timeout(1000)  # Brief wait before continuing
                
        else:
            print(f"Row {i + 1} does NOT have 'Cách xếp' button (Total with button: {rows_with_button}/{total_rows_processed})")

async def main( web, account, password, day_begin="", day_end=""):
    global total_rows_processed, rows_with_button
    
    # Reset counters at start
    total_rows_processed = 0
    rows_with_button = 0
    
    stagehand = Stagehand(StagehandConfig(
        env="LOCAL",
        local_browser_launch_options={
            "headless": False
        },
    ))
    
    await stagehand.init()
    
    page = stagehand.page
    context = stagehand.context
    
    # Navigate and login
    await page.goto(web)
    await page.wait_for_load_state("networkidle")
    await page.fill('input[id=LoginInput_UserNameOrEmailAddress]', account)
    await page.fill('input[id=passwordInput]', password)
    await page.locator('button[class="btn-block mt-2 mb-3 bg-smartlog btn btn-primary"]').click()
    print("Completed login")
    await page.wait_for_load_state("networkidle")
    popup_count = 0

    if day_begin == "" or day_end == "":
        # Today
        print("No date range provided, using today's date")
    else:
        # Day begin
        await page.locator('button[class="btn dropdown-toggle tms-btn-date-picker ng-scope"]').click()
        await page.fill('input[placeholder="Từ ngày"]', day_begin)
        await page.fill('input[placeholder="Đến ngày"]', day_end)
        await page.locator('button[class="btn btn-sm tms-btn-primary"]').click()
    
    print("Successfully set date")

    # Filter
    await page.locator('button[class="btn btn-xs dropdown-toggle ng-binding ng-scope tms-btn-icon"]').click()
    print("Opened dropdown menu")
    # Click on the "Kho" option
    await page.locator('a span:has-text("Kho")').click()
    print("Successfully clicked on 'Kho' option")
    # Filter "Kho" option

    await page.locator('span.checkbox[style*="rgb(255, 255, 255)"]').click()
    await page.wait_for_selector('div.k-window span.k-window-title:text("Chọn kho")', timeout=10000)
    print("Warehouse selection window appeared")
    await page.locator('button-control[ng-disabled="$ctrl.gridDockOptions.control.dataChoose() == 0"] button span:text("Lưu")').click()
    print("Successfully filtered 'Kho' option")

    try:
        # Method 1: Click on the MasterCode column header using data-field attribute
        mastercode_header = page.locator('th[data-field="MasterCode"] a.k-link')
        
        # Check current sort state and click until it's ascending
        max_clicks = 3  # Prevent infinite loop (usually cycles: none -> asc -> desc -> none)
        clicks = 0
        
        while clicks < max_clicks:
            # Check current aria-sort attribute
            current_sort = await page.locator('th[data-field="MasterCode"]').get_attribute('aria-sort')
            if current_sort is None:
                print(f"Not Sorting MasterCode yet")
            
            if current_sort == "ascending":
                print("MasterCode is already sorted in ascending order")
                break
            
            # Click the header to change sort
            await mastercode_header.click()
            clicks += 1
            
            # Wait for the sort to apply
            await page.wait_for_timeout(1000)
            
        # Verify final sort state
        final_sort = await page.locator('th[data-field="MasterCode"]').get_attribute('aria-sort')
        print(f"Final MasterCode sort state: {final_sort}")
        
    except Exception as sort_error:
        print(f"Could not sort MasterCode column: {sort_error}")

    total_count = 0
    try:
        try:
            # Wait for the element to be visible first
            await page.wait_for_selector('div[id="SMLTMS158"] span.text-system', timeout=2000)
            total_text = await page.locator('div[id="SMLTMS158"] span.text-system').inner_text()

            numbers = re.findall(r'\d+', total_text)
            if numbers:
                total_count = int(numbers[0])
                print(f"Total count of items: {total_count}")
            else:
                print("Could not extract number from text")
                
        except Exception as e:
            print(f"Error extracting total count: {e}")

        # Calculate total pages (divide by 20 and round up)
        total_pages = math.ceil(total_count / 20)
        print(f"Total pages to navigate: {total_pages}")
        
        # Navigate through all pages
        current_page = 0
        while current_page < total_pages:
            try:
                # Process current page first
                await process_rows_on_page(page, current_page)
                
                # Check if we're on the last page
                if current_page >= total_pages:
                    print("Reached the last page")
                    break
                
                # Try to navigate to next page
                try:
                    # Wait for the next button to be available
                    await page.wait_for_selector('a.k-pager-nav[aria-label="Go to the next page"]', timeout=5000)
                    
                    # Check if next button is enabled (not disabled)
                    next_button = page.locator('a.k-pager-nav[aria-label="Go to the next page"]:not(.k-state-disabled)')
                    
                    if await next_button.count() > 0:
                        # Button is enabled, click it
                        await next_button.click()
                        current_page += 1
                        print(f"Successfully navigated to page {current_page + 1}")
                        
                        # Wait for page to load
                        await page.wait_for_load_state("networkidle")
                        await page.wait_for_timeout(2000)  # Additional wait for grid to update
                        
                    else:
                        print("Next button is disabled, reached last page")
                        break
                        
                except Exception as next_error:
                    print(f"Error with next button: {next_error}")
                    
            except Exception as nav_error:
                print(f"Error navigating to next page: {nav_error}")
                import traceback
                print(f"Full error traceback: {traceback.format_exc()}")
                break
        
        print(f"Finished navigating through all {current_page} pages")
        
        # Print final summary
        print("\n" + "="*50)
        print("FINAL SUMMARY")
        print("="*50)
        print(f"Total rows processed: {total_rows_processed}")
        print(f"Rows with 'Cách xếp' button: {rows_with_button}")
        print(f"Rows without 'Cách xếp' button: {total_rows_processed - rows_with_button}")
        if total_rows_processed > 0:
            percentage = (rows_with_button / total_rows_processed) * 100
            print(f"Percentage with button: {percentage:.2f}%")
        print("="*50)
        
    except Exception as pagination_error:
        print(f"Error in pagination logic: {pagination_error}")

    await stagehand.close()
    
    # Return the final counts for potential use
    return {
        'total_rows': total_rows_processed,
        'rows_with_button': rows_with_button,
        'percentage': (rows_with_button / total_rows_processed * 100) if total_rows_processed > 0 else 0
    }

# Run the script
if __name__ == "__main__":
    result = asyncio.run(main(web, account, password, day_begin, day_end))
    print(f"\nScript completed. Final result: {result}")

    # Determine the date for the filename
    file_date = day_end
    if not file_date:
        file_date = datetime.date.today().strftime("%d/%m/%Y") # Format current date as "DD/MM/YYYY"

    # Sanitize the date for filename (replace slashes with hyphens)
    safe_file_date = file_date.replace("/", "-")

    # Construct the filename
    filename = f"report_{safe_file_date}.json"

    try:
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(result, f, ensure_ascii=False, indent=4)
        print(f"Results successfully saved to {filename}")
    except IOError as e:
        print(f"Error saving results to file {filename}: {e}")