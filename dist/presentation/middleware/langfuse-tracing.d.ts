import { Request, Response, NextFunction } from 'express';
import { ILogger } from '../../application/interfaces/ilogger';
declare global {
    namespace Express {
        interface Request {
            traceId?: string;
            traceStartTime?: Date;
        }
    }
}
export interface TracingMiddlewareOptions {
    logger: ILogger;
    enabled?: boolean;
    skipPaths?: string[];
    includeRequestBody?: boolean;
    includeResponseBody?: boolean;
}
/**
 * Middleware để tự động tạo Langfuse trace cho mỗi HTTP request
 */
export declare function createLangfuseTracingMiddleware(options: TracingMiddlewareOptions): (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * Middleware để handle errors và update trace với error information
 */
export declare function createErrorTracingMiddleware(logger: ILogger): (error: Error, req: Request, _res: Response, next: NextFunction) => void;
//# sourceMappingURL=langfuse-tracing.d.ts.map