import { auth } from 'express-oauth2-jwt-bearer';
import { Request, Response, NextFunction } from 'express';
import { ILogger } from '@/application/interfaces/ilogger';

// Extend Express Request interface để add user property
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
export function createJwtAuthMiddleware(options: JwtAuthOptions) {
  const { logger, skipPaths = ['/health', '/api-docs', '/', '/favicon.ico'] } = options;

  // Validate required environment variables
  const issuerBaseURL = process.env.IDENTITY_SERVER_URL;
  const audience = process.env.IDENTITY_AUDIENCE;

  if (!issuerBaseURL) {
    throw new Error('IDENTITY_SERVER_URL is required for JWT authentication');
  }

  if (!audience) {
    throw new Error('IDENTITY_AUDIENCE is required for JWT authentication');
  }

  // Tạo JWT validator từ express-oauth2-jwt-bearer
  const jwtCheck = auth({
    issuerBaseURL,
    audience,
    tokenSigningAlg: 'RS256', // IdentityServer4 default
  });

  // Return middleware function
  return (req: Request, res: Response, next: NextFunction) => {
    // Skip authentication cho các path được định nghĩa
    const shouldSkip = skipPaths.some(path => {
      const exactMatch = req.path === path;
      // Tránh match với root path '/' cho tất cả paths
      const startsMatch = path !== '/' && req.path.startsWith(path);
      return exactMatch || startsMatch;
    });
    
    if (shouldSkip) {
      return next();
    }

    // Apply JWT validation
    return jwtCheck(req, res, (error: any) => {
      if (error) {
        logger.warn('JWT validation failed', {
          error: error.message,
          ip: req.ip,
          path: req.path,
          method: req.method,
        });

        // Return authentication error
        return res.status(401).json({
          success: false,
          error: {
            message: 'Invalid or expired token',
            code: 'INVALID_TOKEN',
          },
          timestamp: new Date().toISOString(),
        });
      }

      // JWT validation successful - extract user info
      if (req.auth?.payload) {
        const userObj: any = {
          id: req.auth.payload.sub || 'unknown',
          roles: Array.isArray(req.auth.payload.role) ? req.auth.payload.role : 
                 req.auth.payload.role ? [req.auth.payload.role] : [],
        };
        
        if (typeof req.auth.payload.email === 'string') {
          userObj.email = req.auth.payload.email;
        }
        
        req.user = userObj;

        logger.info('JWT authentication successful', {
          userId: userObj.id,
          ip: req.ip,
          path: req.path,
        });
      }

      return next();
    });
  };
}

/**
 * Simple helper để kiểm tra user có role không
 */
export function requireRole(role: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user?.roles?.includes(role)) {
      return res.status(403).json({
        success: false,
        error: {
          message: `Required role: ${role}`,
          code: 'INSUFFICIENT_PERMISSIONS',
        },
        timestamp: new Date().toISOString(),
      });
    }
    return next();
  };
} 