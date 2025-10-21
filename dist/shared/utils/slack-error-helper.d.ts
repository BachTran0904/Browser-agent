import { Request } from 'express';
import { ISlackService } from '../../application/interfaces/islack-service';
export interface SlackErrorHelperOptions {
    slackService?: ISlackService;
    enabledStatusCodes?: number[];
}
export declare class SlackErrorHelper {
    private slackService;
    private enabledStatusCodes;
    constructor(options?: SlackErrorHelperOptions);
    notifyValidationError(req: Request, errorMessage: string, validationErrors?: any): Promise<void>;
    notifyAuthError(req: Request, errorMessage: string, statusCode?: number): Promise<void>;
    notifyBusinessLogicError(req: Request, errorMessage: string, errorCode: string, statusCode?: number): Promise<void>;
}
export declare const slackErrorHelper: SlackErrorHelper;
//# sourceMappingURL=slack-error-helper.d.ts.map