import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { readFile, stat } from 'fs/promises';
import * as path from 'path';
import { s3Config, s3ClientConfig } from '../../config/s3-config.js';
import { SlackService } from '../notifications/slack-service.js';
export class S3Service {
    s3Client;
    bucketName;
    slackService;
    constructor(slackService) {
        this.s3Client = new S3Client(s3ClientConfig);
        this.bucketName = s3Config.bucketName;
        this.slackService = slackService || new SlackService();
    }
    async uploadFile(input) {
        try {
            const { filePath, key, contentType } = input;
            // Lấy thông tin file
            const fileStats = await stat(filePath);
            const fileSize = fileStats.size;
            // Đọc file từ local
            const fileBuffer = await readFile(filePath);
            // Xác định content type tự động nếu không được cung cấp
            const finalContentType = contentType || this.getContentType(filePath);
            // Upload lên S3
            const command = new PutObjectCommand({
                Bucket: this.bucketName,
                Key: key,
                Body: fileBuffer,
                ContentType: finalContentType,
            });
            const response = await this.s3Client.send(command);
            // Tạo presigned URL
            let presignedUrl;
            let presignedUrlExpiresAt;
            try {
                const presignedResult = await this.createPresignedUrl({
                    key,
                    expirationHours: 12,
                });
                presignedUrl = presignedResult.presignedUrl;
                presignedUrlExpiresAt = presignedResult.expiresAt.toISOString();
            }
            catch (presignedError) {
                console.warn('Failed to create presigned URL:', presignedError);
            }
            // Gửi Slack notification
            try {
                await this.slackService.notifyFileUploaded({
                    s3Key: key,
                    bucket: this.bucketName,
                    fileSize,
                    contentType: finalContentType,
                    source: 'S3Service',
                    ...(presignedUrl && { presignedUrl }),
                    ...(presignedUrlExpiresAt && { presignedUrlExpiresAt }),
                });
            }
            catch (slackError) {
                console.warn('Slack notification failed:', slackError);
            }
            return {
                success: true,
                key,
                bucket: this.bucketName,
                etag: response.ETag,
                ...(presignedUrl && { presignedUrl }),
                ...(presignedUrlExpiresAt && { presignedUrlExpiresAt }),
            };
        }
        catch (error) {
            console.error('S3 upload error:', error);
            throw new Error(`Failed to upload file to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async createPresignedUrl(input) {
        try {
            const { key, expirationHours = s3Config.presignedUrlExpirationHours } = input;
            const command = new GetObjectCommand({
                Bucket: this.bucketName,
                Key: key,
            });
            const expiresIn = expirationHours * 60 * 60; // Convert hours to seconds
            const presignedUrl = await getSignedUrl(this.s3Client, command, { expiresIn });
            const expiresAt = new Date(Date.now() + expirationHours * 60 * 60 * 1000);
            return {
                presignedUrl,
                expiresAt,
            };
        }
        catch (error) {
            console.error('S3 presigned URL error:', error);
            throw new Error(`Failed to create presigned URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }
    async deleteFile(key) {
        try {
            const command = new DeleteObjectCommand({
                Bucket: this.bucketName,
                Key: key,
            });
            await this.s3Client.send(command);
            return true;
        }
        catch (error) {
            console.error('S3 delete error:', error);
            return false;
        }
    }
    async fileExists(key) {
        try {
            const command = new HeadObjectCommand({
                Bucket: this.bucketName,
                Key: key,
            });
            await this.s3Client.send(command);
            return true;
        }
        catch (error) {
            return false;
        }
    }
    getContentType(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        const contentTypeMap = {
            '.pdf': 'application/pdf',
            '.zip': 'application/zip',
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.jpeg': 'image/jpeg',
            '.txt': 'text/plain',
            '.json': 'application/json',
        };
        return contentTypeMap[ext] || 'application/octet-stream';
    }
}
//# sourceMappingURL=s3-service.js.map