import { Request, Response, NextFunction } from 'express';
import { ISlackService } from '../../application/interfaces/islack-service';
export interface SlackErrorMiddlewareOptions {
    slackService?: ISlackService;
    enabledStatusCodes?: number[];
    excludeEndpoints?: string[];
    includeRequestBody?: boolean;
}
export declare function createSlackErrorMiddleware(options?: SlackErrorMiddlewareOptions): (error: any, req: Request, _res: Response, next: NextFunction) => Promise<void>;
export declare const slackErrorMiddleware: (error: any, req: Request, _res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=slack-error-middleware.d.ts.map