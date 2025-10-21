import boxen from "boxen";
import chalk from "chalk";
import { promises as fs } from "fs";
export function announce(message, title) {
    console.log(boxen(message, {
        padding: 1,
        margin: 3,
        title: title || "Stagehand",
    }));
}
/**
 * Lấy biến môi trường, ném lỗi nếu không tìm thấy
 * @param name - Tên biến môi trường
 * @returns Giá trị biến môi trường
 */
export function getEnvVar(name, required = true) {
    const value = process.env[name];
    if (!value && required) {
        throw new Error(`${name} not found in environment variables`);
    }
    return value;
}
/**
 * Validate a Zod schema against some data
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns Whether the data is valid against the schema
 */
export function validateZodSchema(schema, data) {
    try {
        schema.parse(data);
        return true;
    }
    catch {
        return false;
    }
}
export async function drawObserveOverlay(page, results) {
    // Convert single xpath to array for consistent handling
    const xpathList = results.map((result) => result.selector);
    // Filter out empty xpaths
    const validXpaths = xpathList.filter((xpath) => xpath !== "xpath=");
    await page.evaluate((selectors) => {
        selectors.forEach((selector) => {
            let element;
            if (selector.startsWith("xpath=")) {
                const xpath = selector.substring(6);
                element = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue;
            }
            else {
                element = document.querySelector(selector);
            }
            if (element instanceof HTMLElement) {
                const overlay = document.createElement("div");
                overlay.setAttribute("stagehandObserve", "true");
                const rect = element.getBoundingClientRect();
                overlay.style.position = "absolute";
                overlay.style.left = rect.left + "px";
                overlay.style.top = rect.top + "px";
                overlay.style.width = rect.width + "px";
                overlay.style.height = rect.height + "px";
                overlay.style.backgroundColor = "rgba(255, 255, 0, 0.3)";
                overlay.style.pointerEvents = "none";
                overlay.style.zIndex = "10000";
                document.body.appendChild(overlay);
            }
        });
    }, validXpaths);
}
export async function clearOverlays(page) {
    // remove existing stagehandObserve attributes
    await page.evaluate(() => {
        const elements = document.querySelectorAll('[stagehandObserve="true"]');
        elements.forEach((el) => {
            const parent = el.parentNode;
            while (el.firstChild) {
                parent?.insertBefore(el.firstChild, el);
            }
            parent?.removeChild(el);
        });
    });
}
export async function simpleCache(instruction, actionToCache) {
    // Save action to cache.json
    try {
        // Read existing cache if it exists
        let cache = {};
        try {
            const existingCache = await fs.readFile("cache.json", "utf-8");
            cache = JSON.parse(existingCache);
        }
        catch (error) {
            // File doesn't exist yet, use empty cache
        }
        // Add new action to cache
        cache[instruction] = actionToCache;
        // Write updated cache to file
        await fs.writeFile("cache.json", JSON.stringify(cache, null, 2));
    }
    catch (error) {
        console.error(chalk.red("Failed to save to cache:"), error);
    }
}
export async function readCache(instruction) {
    try {
        const existingCache = await fs.readFile("cache.json", "utf-8");
        const cache = JSON.parse(existingCache);
        return cache[instruction] || null;
    }
    catch (error) {
        return null;
    }
}
/**
 * Hàm này dùng để act với action có thể cache.
 * Sẽ thử lấy action từ cache trước.
 * Nếu không có trong cache, sẽ observe và cache kết quả.
 * Sau đó sẽ thực thi action.
 * @param instruction - Hướng dẫn để act.
 */
export async function actWithCache(page, instruction) {
    // Thử lấy action từ cache trước
    const cachedAction = await readCache(instruction);
    if (cachedAction) {
        console.log(chalk.blue("Using cached action for:"), instruction);
        await page.act(cachedAction);
        return;
    }
    // Nếu không có trong cache, observe và cache kết quả
    const results = await page.observe(instruction);
    console.log(chalk.blue("Got results:"), results);
    // Cache lại action của playwright
    const actionToCache = results[0];
    if (actionToCache) {
        console.log(chalk.blue("Taking cacheable action:"), actionToCache);
        await simpleCache(instruction, actionToCache);
        // TUỲ CHỌN: Vẽ overlay lên các xpath liên quan
        await drawObserveOverlay(page, results);
        await page.waitForTimeout(1000); // Có thể xoá dòng này, chỉ để tạm dừng xem overlay
        await clearOverlays(page);
        // Thực thi action
        await page.act(actionToCache);
    }
}
//# sourceMappingURL=stagehand-helpers.js.map