import { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { ILogger } from '../../application/interfaces/ilogger';
/**
 * Security configuration options
 */
export interface SecurityOptions {
    logger: ILogger;
    environment?: 'development' | 'production' | 'test';
    allowedOrigins?: string[];
    trustedProxies?: number;
    enableCorsCredentials?: boolean;
}
/**
 * Tạo CORS middleware với cấu hình chi tiết
 */
export declare function createCorsMiddleware(options: SecurityOptions): (req: cors.CorsRequest, res: {
    statusCode?: number | undefined;
    setHeader(key: string, value: string): any;
    end(): any;
}, next: (err?: any) => any) => void;
/**
 * Tạo Helmet middleware với security headers chi tiết
 */
export declare function createSecurityHeadersMiddleware(options: SecurityOptions): (req: import("http").IncomingMessage, res: import("http").ServerResponse, next: (err?: unknown) => void) => void;
/**
 * Request sanitization middleware
 */
export declare function createRequestSanitizer(options: SecurityOptions): (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
/**
 * IP whitelist middleware
 */
export declare function createIPWhitelistMiddleware(allowedIPs: string[], logger: ILogger): (_req: Request, _res: Response, next: NextFunction) => void;
/**
 * Security logging middleware
 */
export declare function createSecurityLogger(options: SecurityOptions): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=security-middleware.d.ts.map