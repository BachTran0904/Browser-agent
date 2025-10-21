import { ISlackService, SlackNotificationInput, SlackNotificationOutput } from '../../application/interfaces/islack-service';

interface SlackWebhookPayload {
  text?: string;
  blocks?: any[];
  channel?: string;
}

export class SlackService implements ISlackService {
  private webhookUrl: string;
  private defaultChannel: string;
  private enabled: boolean;

  constructor() {
    this.webhookUrl = process.env.SLACK_WEBHOOK_URL || '';
    this.defaultChannel = process.env.SLACK_DEFAULT_CHANNEL || '#general';
    this.enabled = process.env.SLACK_NOTIFICATIONS_ENABLED === 'true' && !!this.webhookUrl;
  }

  async sendNotification(input: SlackNotificationInput): Promise<SlackNotificationOutput> {
    if (!this.enabled) {
      return {
        success: false,
        error: 'Slack notifications are disabled or webhook URL not configured',
      };
    }

    try {
      const payload: SlackWebhookPayload = {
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
    } catch (error) {
      console.error('Slack notification error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async notifyFileUploaded(input: {
    s3Key: string;
    bucket: string;
    fileSize?: number;
    contentType?: string;
    source?: string;
    presignedUrl?: string;
    presignedUrlExpiresAt?: string;
  }): Promise<SlackNotificationOutput> {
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

  async notifyApiError(input: {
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
  }): Promise<SlackNotificationOutput> {
    const {
      endpoint,
      method,
      errorMessage,
      errorCode,
      statusCode,
      taskId,
      traceId,
      requestBody,
      userAgent,
      ip,
    } = input;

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

  private createMessageBlocks(message: string, metadata: any): any[] {
    const fields: any[] = [];
    let presignedUrlFull: string | undefined;

    Object.entries(metadata).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (key === 'presignedUrlFull') {
          presignedUrlFull = value as string;
          return;
        }
        const formattedKey = this.formatFieldName(key);
        fields.push({
          type: 'mrkdwn',
          text: `*${formattedKey}:*\n${value}`,
        });
      }
    });

    const blocks: any[] = [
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

  private formatFieldName(key: string): string {
    return key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase())
      .replace(/s3/gi, 'S3')
      .trim();
  }

  private formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  private getTimeUntilExpiration(expiresAt: string): string {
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
      } else {
        return `${minutes}m`;
      }
    } catch (error) {
      return 'Unknown';
    }
  }


} 