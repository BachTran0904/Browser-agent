import { observabilityClient } from '../../config/stagehand-config.js';
/**
 * Middleware để tự động tạo Langfuse trace cho mỗi HTTP request
 */
export function createLangfuseTracingMiddleware(options) {
    const { logger, enabled = true, skipPaths = ['/health', '/api-docs'], includeRequestBody = true, includeResponseBody = false } = options;
    return async (req, res, next) => {
        // Skip tracing nếu disabled hoặc path nằm trong skipPaths
        if (!enabled || skipPaths.some(path => req.path.includes(path))) {
            return next();
        }
        const startTime = new Date();
        req.traceStartTime = startTime;
        try {
            // Tạo trace cho request
            const userId = extractUserId(req);
            const sessionId = extractSessionId(req);
            const traceParams = {
                name: `API_${req.method}_${req.path.replace(/\//g, '_')}`,
                input: {
                    method: req.method,
                    path: req.path,
                    query: req.query,
                    headers: sanitizeHeaders(req.headers),
                    ...(includeRequestBody && req.body && { body: sanitizeRequestBody(req.body) }),
                },
                metadata: {
                    ip: req.ip,
                    userAgent: req.get('User-Agent'),
                    contentType: req.get('Content-Type'),
                    requestId: generateRequestId(),
                },
                tags: ['api', 'http', req.method.toLowerCase()],
            };
            // Only add userId and sessionId if they exist
            if (userId) {
                traceParams.userId = userId;
            }
            if (sessionId) {
                traceParams.sessionId = sessionId;
            }
            const traceId = await observabilityClient.createTrace(traceParams);
            req.traceId = traceId;
            // Intercept response để update trace khi request hoàn thành
            const originalSend = res.send;
            res.send = function (body) {
                const endTime = new Date();
                const duration = endTime.getTime() - startTime.getTime();
                // Update trace với response data
                updateTraceWithResponse(traceId, {
                    statusCode: res.statusCode,
                    duration,
                    headers: sanitizeHeaders(res.getHeaders()),
                    ...(includeResponseBody && body && { body: parseResponseBody(body) }),
                }, logger);
                return originalSend.call(this, body);
            };
            next();
        }
        catch (error) {
            logger.error('Failed to create trace for request', {
                error: error instanceof Error ? error.message : String(error),
                method: req.method,
                path: req.path,
            });
            // Continue với request ngay cả khi tracing fails
            next();
        }
    };
}
/**
 * Update trace với response data
 */
async function updateTraceWithResponse(traceId, responseData, logger) {
    try {
        const isError = responseData.statusCode >= 400;
        await observabilityClient.updateTrace(traceId, {
            output: {
                statusCode: responseData.statusCode,
                success: !isError,
                durationMs: responseData.duration,
                headers: responseData.headers,
                ...(responseData.body && { body: responseData.body }),
            },
            metadata: {
                responseTime: responseData.duration,
                httpStatus: responseData.statusCode,
            },
        });
        // Flush để ensure data được gửi
        if (Math.random() < 0.1) { // Flush 10% requests để balance performance
            await observabilityClient.flush();
        }
    }
    catch (error) {
        logger.error('Failed to update trace with response', {
            traceId,
            error: error instanceof Error ? error.message : String(error),
        });
    }
}
/**
 * Utility functions
 */
function extractUserId(req) {
    // Extract từ các headers hoặc token phổ biến
    return req.get('X-User-Id') ||
        req.body?.userId ||
        req.query?.userId ||
        undefined;
}
function extractSessionId(req) {
    // Extract từ session hoặc headers
    return req.get('X-Session-Id') ||
        req.body?.sessionId ||
        req.query?.sessionId ||
        undefined;
}
function sanitizeHeaders(headers) {
    const sanitized = { ...headers };
    // Remove sensitive headers
    const sensitiveHeaders = [
        'authorization', 'cookie', 'x-api-key', 'x-auth-token',
        'x-access-token', 'x-session-token'
    ];
    sensitiveHeaders.forEach(header => {
        if (sanitized[header]) {
            sanitized[header] = '***REDACTED***';
        }
    });
    return sanitized;
}
function sanitizeRequestBody(body) {
    if (!body || typeof body !== 'object') {
        return body;
    }
    const sanitized = { ...body };
    // Remove sensitive fields
    const sensitiveFields = [
        'password', 'token', 'secret', 'key', 'credentials',
        'authToken', 'accessToken', 'refreshToken'
    ];
    sensitiveFields.forEach(field => {
        if (sanitized[field]) {
            sanitized[field] = '***REDACTED***';
        }
    });
    return sanitized;
}
function parseResponseBody(body) {
    try {
        if (typeof body === 'string') {
            // Try parse JSON
            return JSON.parse(body);
        }
        return body;
    }
    catch {
        // Return as string nếu không parse được
        return typeof body === 'string' ? body.substring(0, 1000) : body;
    }
}
function generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
/**
 * Middleware để handle errors và update trace với error information
 */
export function createErrorTracingMiddleware(logger) {
    return (error, req, _res, next) => {
        const traceId = req.traceId;
        if (traceId) {
            // Update trace với error
            updateTraceWithError(traceId, error, req, logger);
        }
        logger.error('HTTP request error', {
            traceId,
            error: error.message,
            stack: error.stack,
            method: req.method,
            path: req.path,
        });
        next(error);
    };
}
async function updateTraceWithError(traceId, error, req, logger) {
    try {
        const endTime = new Date();
        const duration = req.traceStartTime
            ? endTime.getTime() - req.traceStartTime.getTime()
            : 0;
        await observabilityClient.updateTrace(traceId, {
            output: {
                success: false,
                error: {
                    message: error.message,
                    name: error.name,
                    stack: error.stack?.split('\n').slice(0, 10), // Limit stack trace
                },
                durationMs: duration,
            },
            metadata: {
                errorOccurred: true,
                errorType: error.constructor.name,
                responseTime: duration,
            },
        });
        await observabilityClient.flush();
    }
    catch (traceError) {
        logger.error('Failed to update trace with error', {
            traceId,
            originalError: error.message,
            traceError: traceError instanceof Error ? traceError.message : String(traceError),
        });
    }
}
//# sourceMappingURL=langfuse-tracing.js.map