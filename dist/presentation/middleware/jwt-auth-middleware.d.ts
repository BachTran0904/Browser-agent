import { Request, Response, NextFunction } from 'express';
import { ILogger } from '../../application/interfaces/ilogger';
declare global {
    namespace Express {
        interface Request {
            user?: {
                id: string;
                email?: string;
                roles?: string[];
                [key: string]: any;
            };
        }
    }
}
export interface JwtAuthOptions {
    logger: ILogger;
    skipPaths?: string[];
}
/**
 * Tạo JWT authentication middleware cho IdentityServer4
 */
export declare function createJwtAuthMiddleware(options: JwtAuthOptions): (req: Request, res: Response, next: NextFunction) => void;
/**
 * Simple helper để kiểm tra user có role không
 */
export declare function requireRole(role: string): (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
//# sourceMappingURL=jwt-auth-middleware.d.ts.map