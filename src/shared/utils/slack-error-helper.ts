import { Request } from 'express';
import { ISlackService } from '../../application/interfaces/islack-service';
import { SlackService } from '../../infrastructure/notifications/slack-service';

export interface SlackErrorHelperOptions {
  slackService?: ISlackService;
  enabledStatusCodes?: number[];
}

export class SlackErrorHelper {
  private slackService: ISlackService;
  private enabledStatusCodes: number[];

  constructor(options: SlackErrorHelperOptions = {}) {
    this.slackService = options.slackService || new SlackService();

    // Determine enabled status codes based on environment variables
    const defaultCodes = [];
    if (process.env.SLACK_ERROR_NOTIFICATIONS_ENABLED === 'true') {
      if (process.env.SLACK_NOTIFY_400_ERRORS === 'true') defaultCodes.push(400, 422);
      if (process.env.SLACK_NOTIFY_404_ERRORS === 'true') defaultCodes.push(404);
      if (process.env.SLACK_NOTIFY_500_ERRORS === 'true') defaultCodes.push(500, 502, 503, 504);
      defaultCodes.push(401, 403);
    }

    this.enabledStatusCodes = options.enabledStatusCodes || defaultCodes;
  }

  async notifyValidationError(
    req: Request,
    errorMessage: string,
    validationErrors?: any
  ): Promise<void> {
    if (!this.enabledStatusCodes.includes(400)) return;

    try {
      const userAgent = req.get('User-Agent');
      const ip = req.ip || req.connection.remoteAddress;

      await this.slackService.notifyApiError({
        endpoint: req.originalUrl || req.path,
        method: req.method,
        errorMessage,
        errorCode: 'VALIDATION_ERROR',
        statusCode: 400,
        taskId: req.body?.taskId || (req as any).taskId,
        traceId: (req as any).traceId,
        requestBody: {
          ...req.body,
          validationErrors,
        },
        ...(userAgent && { userAgent }),
        ...(ip && { ip }),
      });
    } catch (slackError) {
      console.warn('Slack validation error notification failed:', slackError);
    }
  }

  async notifyAuthError(
    req: Request,
    errorMessage: string,
    statusCode: number = 401
  ): Promise<void> {
    if (!this.enabledStatusCodes.includes(statusCode)) return;

    try {
      const userAgent = req.get('User-Agent');
      const ip = req.ip || req.connection.remoteAddress;

      await this.slackService.notifyApiError({
        endpoint: req.originalUrl || req.path,
        method: req.method,
        errorMessage,
        errorCode: statusCode === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN',
        statusCode,
        ...(userAgent && { userAgent }),
        ...(ip && { ip }),
      });
    } catch (slackError) {
      console.warn('Slack auth error notification failed:', slackError);
    }
  }

  async notifyBusinessLogicError(
    req: Request,
    errorMessage: string,
    errorCode: string,
    statusCode: number = 422
  ): Promise<void> {
    if (!this.enabledStatusCodes.includes(statusCode)) return;

    try {
      const userAgent = req.get('User-Agent');
      const ip = req.ip || req.connection.remoteAddress;

      await this.slackService.notifyApiError({
        endpoint: req.originalUrl || req.path,
        method: req.method,
        errorMessage,
        errorCode,
        statusCode,
        taskId: req.body?.taskId || (req as any).taskId,
        traceId: (req as any).traceId,
        requestBody: req.body,
        ...(userAgent && { userAgent }),
        ...(ip && { ip }),
      });
    } catch (slackError) {
      console.warn('Slack business logic error notification failed:', slackError);
    }
  }
}

export const slackErrorHelper = new SlackErrorHelper(); 