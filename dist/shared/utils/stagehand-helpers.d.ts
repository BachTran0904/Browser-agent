import { ObserveResult, Page } from "@browserbasehq/stagehand";
import { z } from "zod";
export declare function announce(message: string, title?: string): void;
/**
 * Lấy biến môi trường, ném lỗi nếu không tìm thấy
 * @param name - Tên biến môi trường
 * @returns Giá trị biến môi trường
 */
export declare function getEnvVar(name: string, required?: boolean): string | undefined;
/**
 * Validate a Zod schema against some data
 * @param schema - The Zod schema to validate against
 * @param data - The data to validate
 * @returns Whether the data is valid against the schema
 */
export declare function validateZodSchema(schema: z.ZodTypeAny, data: unknown): boolean;
export declare function drawObserveOverlay(page: Page, results: ObserveResult[]): Promise<void>;
export declare function clearOverlays(page: Page): Promise<void>;
export declare function simpleCache(instruction: string, actionToCache: ObserveResult): Promise<void>;
export declare function readCache(instruction: string): Promise<ObserveResult | null>;
/**
 * Hàm này dùng để act với action có thể cache.
 * Sẽ thử lấy action từ cache trước.
 * Nếu không có trong cache, sẽ observe và cache kết quả.
 * Sau đó sẽ thực thi action.
 * @param instruction - Hướng dẫn để act.
 */
export declare function actWithCache(page: Page, instruction: string): Promise<void>;
//# sourceMappingURL=stagehand-helpers.d.ts.map