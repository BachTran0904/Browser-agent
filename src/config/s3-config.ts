import { S3ClientConfig } from '@aws-sdk/client-s3';

export interface S3Config {
  bucketName: string;
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
  presignedUrlExpirationHours: number;
}

export const s3Config: S3Config = {
  bucketName: process.env.S3_BUCKET_NAME || 'stm-ocr-docs',
  region: process.env.S3_REGION || 'ap-southeast-1',
  accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
  secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  presignedUrlExpirationHours: parseInt(process.env.S3_PRESIGNED_URL_EXPIRATION_HOURS || '12', 10),
};

export const s3ClientConfig: S3ClientConfig = {
  region: s3Config.region,
  credentials: {
    accessKeyId: s3Config.accessKeyId,
    secretAccessKey: s3Config.secretAccessKey,
  },
}; 