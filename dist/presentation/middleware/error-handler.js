import { BrowserAutomationError, ExtractionError } from '../../shared/errors/base-error.js';
import { SlackService } from '../../infrastructure/notifications/slack-service.js';
export async function errorHandler(error, req, res, _next) {
    // Log error with trace context for debugging
    if (process.env.NODE_ENV !== 'production') {
        console.error(`[ERROR] ${req.method} ${req.path}`, {
            error: error.message,
            traceId: req.traceId,
            stack: error.stack,
        });
    }
    // Gửi Slack notification cho server errors (500+)
    const slackService = new SlackService();
    const sendSlackNotification = async (statusCode) => {
        if (statusCode >= 500) {
            try {
                const userAgent = req.get('User-Agent');
                const ip = req.ip || req.connection.remoteAddress;
                await slackService.notifyApiError({
                    endpoint: req.originalUrl || req.path,
                    method: req.method,
                    errorMessage: error.message,
                    errorCode: error.constructor.name,
                    statusCode,
                    taskId: req.body?.taskId || req.taskId,
                    traceId: req.traceId,
                    requestBody: req.body,
                    ...(userAgent && { userAgent }),
                    ...(ip && { ip }),
                });
            }
            catch (slackError) {
                console.warn('Slack error notification failed:', slackError);
            }
        }
    };
    // Determine error type and response
    if (error instanceof BrowserAutomationError) {
        await sendSlackNotification(500);
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'BROWSER_AUTOMATION_ERROR',
                type: 'BrowserAutomationError',
            },
            timestamp: new Date().toISOString(),
            ...(req.traceId && { traceId: req.traceId }),
        });
    }
    else if (error instanceof ExtractionError) {
        await sendSlackNotification(500);
        res.status(500).json({
            success: false,
            error: {
                message: error.message,
                code: 'DATA_EXTRACTION_ERROR',
                type: 'ExtractionError',
            },
            timestamp: new Date().toISOString(),
            ...(req.traceId && { traceId: req.traceId }),
        });
    }
    else {
        // Generic error response
        await sendSlackNotification(500);
        res.status(500).json({
            success: false,
            error: {
                message: process.env.NODE_ENV === 'production'
                    ? 'Internal server error'
                    : error.message,
                code: 'INTERNAL_SERVER_ERROR',
                type: error.constructor.name,
            },
            timestamp: new Date().toISOString(),
            ...(req.traceId && { traceId: req.traceId }),
        });
    }
}
/**
 * Middleware xử lý 404 Not Found
 * @param req - Request của Express
 * @param res - Response của Express
 */
export async function notFoundHandler(req, res) {
    // Gửi Slack notification cho 404 errors (optional, có thể disable)
    const slackService = new SlackService();
    try {
        const userAgent = req.get('User-Agent');
        const ip = req.ip || req.connection.remoteAddress;
        await slackService.notifyApiError({
            endpoint: req.originalUrl || req.path,
            method: req.method,
            errorMessage: `Route not found`,
            errorCode: 'NOT_FOUND',
            statusCode: 404,
            ...(userAgent && { userAgent }),
            ...(ip && { ip }),
        });
    }
    catch (slackError) {
        console.warn('Slack 404 notification failed:', slackError);
    }
    res.status(404).json({
        success: false,
        error: {
            message: `Route ${req.method} ${req.path} not found`,
            code: 'NOT_FOUND',
        },
        timestamp: new Date().toISOString(),
        ...(req.traceId && { traceId: req.traceId }),
        availableEndpoints: {
            health: 'GET /api/automation/health',
            demo: 'POST /api/automation/demo',
            caimepInvoice: 'POST /api/caimep/download-invoice',
            documentation: 'GET /api-docs',
        },
    });
}
//# sourceMappingURL=error-handler.js.map