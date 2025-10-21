export class SlackService {
    webhookUrl;
    defaultChannel;
    enabled;
    constructor() {
        this.webhookUrl = process.env.SLACK_WEBHOOK_URL || '';
        this.defaultChannel = process.env.SLACK_DEFAULT_CHANNEL || '#general';
        this.enabled = process.env.SLACK_NOTIFICATIONS_ENABLED === 'true' && !!this.webhookUrl;
    }
    async sendNotification(input) {
        if (!this.enabled) {
            return {
                success: false,
                error: 'Slack notifications are disabled or webhook URL not configured',
            };
        }
        try {
            const payload = {
                text: input.message,
                channel: input.channel || this.defaultChannel,
            };
            // Thêm metadata vào payload nếu có
            if (input.metadata) {
                payload.blocks = this.createMessageBlocks(input.message, input.metadata);
                delete payload.text; // Sử dụng blocks thay vì text khi có metadata
            }
            const response = await fetch(this.webhookUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(payload),
            });
            if (!response.ok) {
                throw new Error(`Slack API error: ${response.status} ${response.statusText}`);
            }
            const messageId = response.headers.get('x-slack-req-id');
            return {
                success: true,
                ...(messageId && { messageId }),
            };
        }
        catch (error) {
            console.error('Slack notification error:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
    async notifyFileUploaded(input) {
        const { s3Key, bucket, fileSize, source, presignedUrl, presignedUrlExpiresAt } = input;
        const fileName = s3Key.split('/').pop() || s3Key;
        const fileSizeText = fileSize ? this.formatFileSize(fileSize) : 'Unknown';
        const message = presignedUrl
            ? `📁 File đã được upload thành công lên S3 và Presigned URL sẵn sàng`
            : `📁 File đã được upload thành công lên S3`;
        const metadata = {
            s3Key,
            bucket,
            fileName,
            fileSizeFormatted: fileSizeText,
            source: source || 'Unknown',
            timestamp: new Date().toISOString(),
            ...(presignedUrlExpiresAt && {
                presignedUrlExpiresAt,
                presignedUrlExpiresIn: this.getTimeUntilExpiration(presignedUrlExpiresAt)
            }),
            ...(presignedUrl && {
                presignedUrlFull: presignedUrl
            }),
        };
        return this.sendNotification({
            message,
            metadata,
        });
    }
    async notifyApiError(input) {
        const { endpoint, method, errorMessage, errorCode, statusCode, taskId, traceId, requestBody, userAgent, ip, } = input;
        const message = `🚨 API Error - ${method.toUpperCase()} ${endpoint}`;
        const metadata = {
            endpoint,
            method: method.toUpperCase(),
            errorMessage,
            statusCode: statusCode || 'Unknown',
            timestamp: new Date().toISOString(),
            ...(errorCode && { errorCode }),
            ...(taskId && { taskId }),
            ...(traceId && { traceId }),
            ...(ip && { clientIp: ip }),
            ...(userAgent && { userAgent }),
            ...(requestBody && {
                requestBody: typeof requestBody === 'string'
                    ? requestBody.slice(0, 500) + (requestBody.length > 500 ? '...' : '')
                    : JSON.stringify(requestBody).slice(0, 500) + (JSON.stringify(requestBody).length > 500 ? '...' : '')
            }),
        };
        return this.sendNotification({
            message,
            metadata,
        });
    }
    createMessageBlocks(message, metadata) {
        const fields = [];
        let presignedUrlFull;
        Object.entries(metadata).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                if (key === 'presignedUrlFull') {
                    presignedUrlFull = value;
                    return;
                }
                const formattedKey = this.formatFieldName(key);
                fields.push({
                    type: 'mrkdwn',
                    text: `*${formattedKey}:*\n${value}`,
                });
            }
        });
        const blocks = [
            {
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: message,
                },
            },
            {
                type: 'section',
                fields: fields.slice(0, 10), // Slack giới hạn 10 fields
            },
        ];
        if (presignedUrlFull) {
            blocks.push({
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: `*Presigned Url Full:*`,
                },
            });
            blocks.push({
                type: 'section',
                text: {
                    type: 'mrkdwn',
                    text: `\`\`\`${presignedUrlFull}\`\`\``,
                },
            });
        }
        return blocks;
    }
    formatFieldName(key) {
        return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .replace(/s3/gi, 'S3')
            .trim();
    }
    formatFileSize(bytes) {
        if (bytes === 0)
            return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    getTimeUntilExpiration(expiresAt) {
        try {
            const expirationTime = new Date(expiresAt);
            const now = new Date();
            const diffMs = expirationTime.getTime() - now.getTime();
            if (diffMs <= 0) {
                return 'Đã hết hạn';
            }
            const hours = Math.floor(diffMs / (1000 * 60 * 60));
            const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
            if (hours > 0) {
                return `${hours}h ${minutes}m`;
            }
            else {
                return `${minutes}m`;
            }
        }
        catch (error) {
            return 'Unknown';
        }
    }
}
//# sourceMappingURL=slack-service.js.map