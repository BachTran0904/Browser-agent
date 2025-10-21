export interface SlackNotificationInput {
    message: string;
    channel?: string;
    metadata?: {
        s3Key?: string;
        bucket?: string;
        fileSize?: number;
        contentType?: string;
        timestamp?: string;
        [key: string]: any;
    };
}
export interface SlackNotificationOutput {
    success: boolean;
    messageId?: string;
    error?: string;
}
export interface ISlackService {
    /**
     * Gửi notification đến Slack channel
     */
    sendNotification(input: SlackNotificationInput): Promise<SlackNotificationOutput>;
    /**
     * Gửi notification khi file được upload lên S3
     */
    notifyFileUploaded(input: {
        s3Key: string;
        bucket: string;
        fileSize?: number;
        contentType?: string;
        source?: string;
        presignedUrl?: string;
        presignedUrlExpiresAt?: string;
    }): Promise<SlackNotificationOutput>;
    /**
     * Gửi notification khi API gặp lỗi
     */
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
}
//# sourceMappingURL=islack-service.d.ts.map