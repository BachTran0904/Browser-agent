import { Request, Response, NextFunction } from 'express';
export declare function errorHandler(error: Error, req: Request, res: Response, _next: NextFunction): Promise<void>;
/**
 * Middleware xử lý 404 Not Found
 * @param req - Request của Express
 * @param res - Response của Express
 */
export declare function notFoundHandler(req: Request, res: Response): Promise<void>;
//# sourceMappingURL=error-handler.d.ts.map