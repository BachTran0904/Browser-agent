import { ISlackService, SlackNotificationInput, SlackNotificationOutput } from '../../application/interfaces/islack-service';
export declare class SlackService implements ISlackService {
    private webhookUrl;
    private defaultChannel;
    private enabled;
    constructor();
    sendNotification(input: SlackNotificationInput): Promise<SlackNotificationOutput>;
    notifyFileUploaded(input: {
        s3Key: string;
        bucket: string;
        fileSize?: number;
        contentType?: string;
        source?: string;
        presignedUrl?: string;
        presignedUrlExpiresAt?: string;
    }): Promise<SlackNotificationOutput>;
    notifyApiError(input: {
        endpoint: string;
        method: string;
        errorMessage: string;
        errorCode?: string;
        statusCode?: number;
        taskId?: string;
        traceId?: string;
        requestBody?: any;
        userAgent?: string;
        ip?: string;
    }): Promise<SlackNotificationOutput>;
    private createMessageBlocks;
    private formatFieldName;
    private formatFileSize;
    private getTimeUntilExpiration;
}
//# sourceMappingURL=slack-service.d.ts.map