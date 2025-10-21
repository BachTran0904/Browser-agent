import { S3ClientConfig } from '@aws-sdk/client-s3';
export interface S3Config {
    bucketName: string;
    region: string;
    accessKeyId: string;
    secretAccessKey: string;
    presignedUrlExpirationHours: number;
}
export declare const s3Config: S3Config;
export declare const s3ClientConfig: S3ClientConfig;
//# sourceMappingURL=s3-config.d.ts.map