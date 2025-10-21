import cors from 'cors';
import helmet from 'helmet';
/**
 * Tạo CORS middleware với cấu hình chi tiết
 */
export function createCorsMiddleware(options) {
    const { logger, environment = process.env.NODE_ENV || 'development', allowedOrigins = getDefaultAllowedOrigins(environment), enableCorsCredentials = false } = options;
    return cors({
        origin: (origin, callback) => {
            // Allow requests with no origin (mobile apps, Postman, etc.)
            if (!origin) {
                return callback(null, true);
            }
            // Check if origin is allowed
            if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
                callback(null, true);
            }
            else {
                logger.warn('CORS request blocked', {
                    origin,
                    allowedOrigins,
                    userAgent: 'unknown', // Will be set by request context
                });
                callback(new Error(`CORS: Origin ${origin} not allowed`), false);
            }
        },
        credentials: enableCorsCredentials,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: [
            'Origin',
            'X-Requested-With',
            'Content-Type',
            'Accept',
            'Authorization',
            'X-API-Key',
            'X-User-Id',
            'X-Session-Id',
            'X-Trace-Id'
        ],
        exposedHeaders: [
            'X-RateLimit-Limit',
            'X-RateLimit-Remaining',
            'X-RateLimit-Reset',
            'X-Trace-Id'
        ],
        maxAge: 86400, // 24 hours preflight cache
    });
}
/**
 * Tạo Helmet middleware với security headers chi tiết
 */
export function createSecurityHeadersMiddleware(options) {
    const { environment = process.env.NODE_ENV || 'development' } = options;
    return helmet({
        // Content Security Policy
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
                fontSrc: ["'self'", "https://fonts.gstatic.com"],
                imgSrc: ["'self'", "data:", "https:"],
                scriptSrc: environment === 'development'
                    ? ["'self'", "'unsafe-eval'", "'unsafe-inline'"]
                    : ["'self'"],
                objectSrc: ["'none'"],
                upgradeInsecureRequests: environment === 'production' ? [] : null,
            },
        },
        // HTTP Strict Transport Security (HSTS)
        hsts: {
            maxAge: 31536000, // 1 year
            includeSubDomains: true,
            preload: true,
        },
        // X-Frame-Options
        frameguard: {
            action: 'deny',
        },
        // X-Content-Type-Options
        noSniff: true,
        // X-XSS-Protection
        xssFilter: true,
        // Referrer Policy
        referrerPolicy: {
            policy: 'strict-origin-when-cross-origin',
        },
        // Hide X-Powered-By header
        hidePoweredBy: true,
        // X-DNS-Prefetch-Control
        dnsPrefetchControl: {
            allow: false,
        },
        // X-Download-Options
        ieNoOpen: true,
        // Additional security options
        // noCache is handled separately if needed
    });
}
/**
 * Request sanitization middleware
 */
export function createRequestSanitizer(options) {
    const { logger } = options;
    return (req, res, next) => {
        try {
            // Log suspicious patterns
            const suspiciousPatterns = [
                /<script/i,
                /javascript:/i,
                /on\w+\s*=/i,
                /eval\(/i,
                /exec\(/i,
                /union\s+select/i,
                /drop\s+table/i,
                /\.\.\//,
                /%2e%2e%2f/i,
            ];
            const requestData = JSON.stringify({
                query: req.query,
                body: req.body,
                params: req.params,
            });
            const foundSuspicious = suspiciousPatterns.some(pattern => pattern.test(requestData));
            if (foundSuspicious) {
                logger.warn('Suspicious request detected', {
                    ip: req.ip,
                    path: req.path,
                    method: req.method,
                    userAgent: req.get('User-Agent'),
                    suspiciousData: requestData.substring(0, 500), // Limit log size
                });
                return res.status(400).json({
                    success: false,
                    error: {
                        message: 'Bad request - potentially malicious content detected',
                        code: 'SUSPICIOUS_REQUEST',
                    },
                    timestamp: new Date().toISOString(),
                });
            }
            // Basic header validation
            const userAgent = req.get('User-Agent');
            if (!userAgent || userAgent.length < 3) {
                logger.warn('Request with suspicious User-Agent', {
                    ip: req.ip,
                    userAgent,
                    path: req.path,
                });
            }
            // Check for common attack patterns in headers
            const suspiciousHeaders = Object.entries(req.headers).filter(([_key, value]) => {
                if (typeof value === 'string') {
                    return suspiciousPatterns.some(pattern => pattern.test(value));
                }
                return false;
            });
            if (suspiciousHeaders.length > 0) {
                logger.warn('Suspicious headers detected', {
                    ip: req.ip,
                    suspiciousHeaders,
                    path: req.path,
                });
            }
            return next();
        }
        catch (error) {
            logger.error('Request sanitization error', {
                error: error instanceof Error ? error.message : String(error),
                ip: req.ip,
                path: req.path,
            });
            // Don't block request on sanitization errors
            return next();
        }
    };
}
/**
 * IP whitelist middleware
 */
export function createIPWhitelistMiddleware(allowedIPs, logger) {
    if (!allowedIPs || allowedIPs.length === 0) {
        // If no whitelist specified, allow all
        return (_req, _res, next) => next();
    }
    return (req, res, next) => {
        const clientIP = req.ip || 'unknown';
        if (!allowedIPs.includes(clientIP) && !allowedIPs.includes('*')) {
            logger.warn('IP not in whitelist', {
                ip: clientIP,
                allowedIPs,
                path: req.path,
            });
            return res.status(403).json({
                success: false,
                error: {
                    message: 'Access denied - IP not allowed',
                    code: 'IP_NOT_ALLOWED',
                },
                timestamp: new Date().toISOString(),
            });
        }
        return next();
    };
}
/**
 * Security logging middleware
 */
export function createSecurityLogger(options) {
    const { logger } = options;
    return (req, res, next) => {
        // Log security-relevant information
        const securityInfo = {
            ip: req.ip,
            method: req.method,
            path: req.path,
            userAgent: req.get('User-Agent'),
            origin: req.get('Origin'),
            referer: req.get('Referer'),
            contentType: req.get('Content-Type'),
            contentLength: req.get('Content-Length'),
            // Redact sensitive headers
            hasAuth: !!(req.get('Authorization') || req.get('X-API-Key')),
            timestamp: new Date().toISOString(),
        };
        logger.debug('Security log', securityInfo);
        // Hook into response to log response codes
        const originalSend = res.send;
        res.send = function (data) {
            if (res.statusCode >= 400) {
                logger.warn('HTTP error response', {
                    ...securityInfo,
                    statusCode: res.statusCode,
                    responseSize: data ? String(data).length : 0,
                });
            }
            return originalSend.call(this, data);
        };
        return next();
    };
}
/**
 * Get allowed origins from environment variables
 */
function getDefaultAllowedOrigins(_environment) {
    if (process.env.ALLOWED_ORIGINS) {
        return process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim());
    }
    if (process.env.CORS_ALLOWED_ORIGINS) {
        return process.env.CORS_ALLOWED_ORIGINS.split(',').map(origin => origin.trim());
    }
    throw new Error(`CORS origins not configured. Please set ALLOWED_ORIGINS environment variable. ` +
        `Example: ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com`);
}
//# sourceMappingURL=security-middleware.js.map