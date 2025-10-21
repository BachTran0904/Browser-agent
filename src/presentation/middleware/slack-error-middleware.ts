import { Request, Response, NextFunction } from 'express';
import { ISlackService } from '../../application/interfaces/islack-service';
import { SlackService } from '../../infrastructure/notifications/slack-service';

export interface SlackErrorMiddlewareOptions {
  slackService?: ISlackService;
  enabledStatusCodes?: number[];
  excludeEndpoints?: string[];
  includeRequestBody?: boolean;
}

export function createSlackErrorMiddleware(options: SlackErrorMiddlewareOptions = {}) {
  const {
    slackService = new SlackService(),
    enabledStatusCodes = [400, 401, 403, 404, 422, 500, 502, 503, 504],
    excludeEndpoints = [],
    includeRequestBody = true,
  } = options;

  return async (error: any, req: Request, _res: Response, next: NextFunction) => {
    // Chỉ log những status code được định nghĩa
    const statusCode = error.statusCode || error.status || 500;

    if (!enabledStatusCodes.includes(statusCode)) {
      return next(error);
    }

    // Bỏ qua những endpoint được loại trừ
    const endpoint = req.originalUrl || req.url;
    if (excludeEndpoints.some(excluded => endpoint.includes(excluded))) {
      return next(error);
    }

    try {
      // Lấy thông tin request
      const method = req.method;
      const errorMessage = error.message || 'Unknown error';
      const errorCode = error.code || 'UNKNOWN_ERROR';
      const taskId = req.body?.taskId || (req as any).taskId;
      const traceId = (req as any).traceId;
      const userAgent = req.get('User-Agent');
      const ip = req.ip || req.connection.remoteAddress;

      // Lấy request body (nếu được bật)
      let requestBody: any = undefined;
      if (includeRequestBody && req.body && Object.keys(req.body).length > 0) {
        requestBody = { ...req.body };
        const sensitiveFields = ['password', 'token', 'apiKey', 'secret', 'credential'];
        sensitiveFields.forEach(field => {
          if (requestBody[field]) {
            requestBody[field] = '[REDACTED]';
          }
        });
      }

      // Gửi notification vào Slack
      await slackService.notifyApiError({
        endpoint,
        method,
        errorMessage,
        errorCode,
        statusCode,
        taskId,
        traceId,
        requestBody,
        ...(userAgent && { userAgent }),
        ...(ip && { ip }),
      });
    } catch (slackError) {
      console.warn('Failed to send error notification to Slack:', slackError);
    }

    // Tiếp tục error handling pipeline
    next(error);
  };
}

export const slackErrorMiddleware = createSlackErrorMiddleware(); 