export interface UploadFileInput {
    filePath: string;
    key: string;
    contentType?: string;
}
export interface UploadFileOutput {
    success: boolean;
    key: string;
    bucket: string;
    etag?: string | undefined;
    presignedUrl?: string | undefined;
    presignedUrlExpiresAt?: string | undefined;
}
export interface CreatePresignedUrlInput {
    key: string;
    expirationHours?: number;
}
export interface CreatePresignedUrlOutput {
    presignedUrl: string;
    expiresAt: Date;
}
export interface IS3Service {
    /**
     * Upload một file từ local path lên S3
     */
    uploadFile(input: UploadFileInput): Promise<UploadFileOutput>;
    /**
     * Tạo presigned URL cho public read access
     */
    createPresignedUrl(input: CreatePresignedUrlInput): Promise<CreatePresignedUrlOutput>;
    /**
     * Xóa file từ S3
     */
    deleteFile(key: string): Promise<boolean>;
    /**
     * Kiểm tra file có tồn tại trên S3 không
     */
    fileExists(key: string): Promise<boolean>;
}
//# sourceMappingURL=is3-service.d.ts.map