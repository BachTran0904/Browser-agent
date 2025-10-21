import { Request, Response, NextFunction } from 'express';
type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Wrapper để handle async route handlers và tự động catch errors
 * @param fn - Async route handler function
 * @returns Express middleware function
 */
export declare function asyncHandler(fn: AsyncHandler): (req: Request, res: Response, next: NextFunction) => void;
export {};
//# sourceMappingURL=async-handler.d.ts.map