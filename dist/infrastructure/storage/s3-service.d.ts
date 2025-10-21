import { IS3Service, UploadFileInput, UploadFileOutput, CreatePresignedUrlInput, CreatePresignedUrlOutput } from '../../application/interfaces/is3-service';
import { ISlackService } from '../../application/interfaces/islack-service';
export declare class S3Service implements IS3Service {
    private s3Client;
    private bucketName;
    private slackService;
    constructor(slackService?: ISlackService);
    uploadFile(input: UploadFileInput): Promise<UploadFileOutput>;
    createPresignedUrl(input: CreatePresignedUrlInput): Promise<CreatePresignedUrlOutput>;
    deleteFile(key: string): Promise<boolean>;
    fileExists(key: string): Promise<boolean>;
    private getContentType;
}
//# sourceMappingURL=s3-service.d.ts.map