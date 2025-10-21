import { Page } from '@browserbasehq/stagehand';
import { z } from 'zod';

export interface ElementFinderStrategy {
    name: string;
    selector?: string;
    xpath?: string;
    textContent?: string;
    instruction?: string;
}

export interface ElementFinderOptions {
    timeout?: number;
    waitForVisible?: boolean;
    requireClickable?: boolean;
}

export class ReliableElementFinder {
    private page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Tìm element bằng nhiều chiến lược, ưu tiên selector cụ thể trước
     */
    async findElement(
        strategies: ElementFinderStrategy[],
        options: ElementFinderOptions = {}
    ): Promise<{ locator: any; strategy: ElementFinderStrategy } | null> {
        const { timeout = 5000, waitForVisible = true, requireClickable = false } = options;

        for (const strategy of strategies) {
            try {
                console.log(`Trying strategy: ${strategy.name}`);

                // 1. CSS Selector
                if (strategy.selector) {
                    const locator = this.page.locator(strategy.selector);
                    const count = await locator.count();

                    if (count > 0) {
                        if (waitForVisible) {
                            await locator.first().waitFor({ state: 'visible', timeout: timeout / strategies.length });
                        }

                        if (requireClickable) {
                            await locator.first().waitFor({ state: 'attached', timeout: timeout / strategies.length });
                            const isClickable = await locator.first().isEnabled();
                            if (!isClickable) continue;
                        }

                        console.log(`✅ Found element with CSS selector: ${strategy.selector}`);
                        return { locator: locator.first(), strategy };
                    }
                }

                // 2. XPath
                if (strategy.xpath) {
                    const locator = this.page.locator(`xpath=${strategy.xpath}`);
                    const count = await locator.count();

                    if (count > 0) {
                        if (waitForVisible) {
                            await locator.first().waitFor({ state: 'visible', timeout: timeout / strategies.length });
                        }

                        console.log(`✅ Found element with XPath: ${strategy.xpath}`);
                        return { locator: locator.first(), strategy };
                    }
                }

                // 3. Text Content
                if (strategy.textContent) {
                    const locator = this.page.getByText(strategy.textContent);
                    const count = await locator.count();

                    if (count > 0) {
                        if (waitForVisible) {
                            await locator.first().waitFor({ state: 'visible', timeout: timeout / strategies.length });
                        }

                        console.log(`✅ Found element with text: ${strategy.textContent}`);
                        return { locator: locator.first(), strategy };
                    }
                }

                // 4. Fallback to Stagehand observe (AI-based)
                if (strategy.instruction) {
                    try {
                        const results = await this.page.observe(strategy.instruction);
                        if (results.length > 0) {
                            const result = results[0];
                            if (result && result.selector) {
                                const locator = this.page.locator(result.selector);
                                const count = await locator.count();

                                if (count > 0) {
                                    console.log(`✅ Found element with Stagehand observe: ${strategy.instruction}`);
                                    return { locator: locator.first(), strategy };
                                }
                            }
                        }
                    } catch (observeError) {
                        console.log(`❌ Stagehand observe failed for: ${strategy.instruction}`, observeError);
                    }
                }

            } catch (error) {
                console.log(`❌ Strategy "${strategy.name}" failed:`, error);
                continue;
            }
        }

        return null;
    }

    /**
     * Tìm và fill input field
     */
    async findAndFill(
        strategies: ElementFinderStrategy[],
        value: string,
        options?: ElementFinderOptions
    ): Promise<boolean> {
        const result = await this.findElement(strategies, options);

        if (!result) {
            console.log(`❌ Could not find input field with any strategy`);
            return false;
        }

        try {
            await result.locator.fill(value);
            console.log(`✅ Successfully filled "${value}" using strategy: ${result.strategy.name}`);
            return true;
        } catch (error) {
            console.log(`❌ Failed to fill input:`, error);
            return false;
        }
    }

    /**
     * Tìm và click element
     */
    async findAndClick(
        strategies: ElementFinderStrategy[],
        options?: ElementFinderOptions
    ): Promise<boolean> {
        const result = await this.findElement(strategies, { ...options, requireClickable: true });

        if (!result) {
            console.log(`❌ Could not find clickable element with any strategy`);
            return false;
        }

        try {
            await result.locator.click();
            console.log(`✅ Successfully clicked using strategy: ${result.strategy.name}`);
            return true;
        } catch (error) {
            console.log(`❌ Failed to click element:`, error);
            return false;
        }
    }

    /**
     * Tìm và select option trong dropdown
     */
    async findAndSelect(
        strategies: ElementFinderStrategy[],
        value: string,
        options?: ElementFinderOptions
    ): Promise<boolean> {
        const result = await this.findElement(strategies, options);

        if (!result) {
            console.log(`❌ Could not find select element with any strategy`);
            return false;
        }

        try {
            await result.locator.selectOption(value);
            console.log(`✅ Successfully selected "${value}" using strategy: ${result.strategy.name}`);
            return true;
        } catch (error) {
            console.log(`❌ Failed to select option:`, error);
            return false;
        }
    }

    /**
     * Tìm và extract data từ element
     */
    async findAndExtract<T extends z.ZodTypeAny>(
        strategies: ElementFinderStrategy[],
        instruction: string,
        schema: T,
        options?: ElementFinderOptions
    ): Promise<z.infer<T> | null> {
        const result = await this.findElement(strategies, options);

        if (!result) {
            console.log(`❌ Could not find element for extraction`);
            return null;
        }

        try {
            // Use Stagehand extract với selector cụ thể
            let extracted: any;

            const selector = result.strategy.selector || result.strategy.xpath;

            if (selector) {
                extracted = await this.page.extract({
                    instruction,
                    schema: schema as any,
                    selector: selector,
                });
            } else {
                // Fallback to instruction only
                extracted = await this.page.extract({
                    instruction,
                    schema: schema as any,
                });
            }

            const parsed = schema.parse(extracted);
            console.log(`✅ Successfully extracted data using strategy: ${result.strategy.name}`);
            return parsed;
        } catch (error) {
            console.log(`❌ Failed to extract data:`, error);
            return null;
        }
    }
}

export const CMIT_STRATEGIES = {
     taxCodeInput: [
         {
             name: 'CMIT Tax Code Input - Exact ID',
             selector: '#code',
         },
         {
             name: 'CMIT Tax Code Input - Exact Name',
             selector: 'input[name="code"]',
         },
         {
             name: 'CMIT Tax Code Input - Class and Name',
             selector: 'input[name="code"].form-control.popoverctrl',
         },
         {
             name: 'CMIT Tax Code Input - Form Control',
             selector: 'input.form-control.popoverctrl[name="code"]',
         },
         {
             name: 'CMIT Tax Code Input - Type and Name',
             selector: 'input[type="text"][name="code"]',
         },
         {
             name: 'CMIT Tax Code Input - Stagehand fallback',
             instruction: 'find the tax code input field',
         },
     ] as ElementFinderStrategy[],

     containerInput: [
         {
             name: 'CMIT Container Input - Exact ID',
             selector: '#containercode',
         },
         {
             name: 'CMIT Container Input - Exact Name',
             selector: 'input[name="containercode"]',
         },
         {
             name: 'CMIT Container Input - Class and Name',
             selector: 'input[name="containercode"].form-control.popoverctrl',
         },
         {
             name: 'CMIT Container Input - Form Control',
             selector: 'input.form-control.popoverctrl[name="containercode"]',
         },
         {
             name: 'CMIT Container Input - Type and Name',
             selector: 'input[type="text"][name="containercode"]',
         },
         {
             name: 'CMIT Container Input - Stagehand fallback',
             instruction: 'find the container number or booking number input field',
         },
     ] as ElementFinderStrategy[],

     searchButton: [
         {
             name: 'CMIT Search Button - Exact Class',
             selector: 'button.btn.btn-success[type="submit"]',
         },
         {
             name: 'CMIT Search Button - Type Submit',
             selector: 'button[type="submit"]',
         },
         {
             name: 'CMIT Search Button - Class Only',
             selector: 'button.btn-success',
         },
         {
             name: 'CMIT Search Button - Vietnamese Text',
             textContent: 'Tìm hóa đơn',
         },
         {
             name: 'CMIT Search Button - English Text',
             textContent: 'Searching',
         },
         {
             name: 'CMIT Search Button - Partial Text Match',
             xpath: '//button[contains(text(), "Tìm hóa đơn") or contains(text(), "Searching")]',
         },
         {
             name: 'CMIT Search Button - Stagehand fallback',
             instruction: 'find the search button or submit button',
         },
     ] as ElementFinderStrategy[],

     downloadButton: [
         {
             name: 'CMIT Download Button - PDF Download',
             selector: 'button[onclick*="DownloadMultipleInv"]',
         },
         {
             name: 'CMIT Download Button - Link Download',
             selector: 'a[href*="DownloadListInvNew"]',
         },
         {
             name: 'CMIT Download Button - Type Button',
             selector: 'button[type="button"]',
         },
         {
             name: 'CMIT Download Button - Vietnamese Text',
             textContent: 'Tải PDF',
         },
         {
             name: 'CMIT Download Button - English Text',
             textContent: 'Download PDF',
         },
         {
             name: 'CMIT Download Button - Class',
             selector: 'button.btn, .btn-download, .download-btn',
         },
         {
             name: 'CMIT Download Button - Stagehand fallback',
             instruction: 'find the download PDF button',
         },
     ] as ElementFinderStrategy[],

     checkboxFirst: [
         {
             name: 'CMIT Checkbox - First Row',
             selector: 'table tbody tr:first-child input[type="checkbox"]',
         },
         {
             name: 'CMIT Checkbox - Name cbdownid',
             selector: 'input[name="cbdownid"]:first',
         },
         {
             name: 'CMIT Checkbox - Download ID',
             selector: 'input[name="cbdownid"]:first-of-type',
         },
         {
             name: 'CMIT Checkbox - Table First',
             xpath: '//table//tbody//tr[1]//input[@type="checkbox"]',
         },
         {
             name: 'CMIT Checkbox - Stagehand fallback',
             instruction: 'find the first checkbox in the results table',
         },
     ] as ElementFinderStrategy[],
};
