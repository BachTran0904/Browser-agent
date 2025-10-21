import { Request, Response } from 'express';
import { IS3Service } from '../../application/interfaces/is3-service';
export interface CreatePresignedUrlRequest {
    key: string;
    expirationHours?: number;
}
export declare class S3Controller {
    private s3Service;
    constructor(s3Service: IS3Service);
    /**
     * @swagger
     * /api/s3/presigned-url:
     *   post:
     *     summary: Tạo presigned URL để download file từ S3
     *     description: API để tạo presigned URL cho file đã tồn tại trên AWS S3, cho phép download file mà không cần credentials
     *     tags: [S3]
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             $ref: '#/components/schemas/S3PresignedUrlRequest'
     *           examples:
     *             defaultExpiration:
     *               summary: Sử dụng thời gian hết hạn mặc định (12 giờ)
     *               value:
     *                 key: "invoices/2024/01/invoice-123.pdf"
     *             customExpiration:
     *               summary: Thời gian hết hạn tùy chỉnh (24 giờ)
     *               value:
     *                 key: "invoices/2024/01/invoice-123.pdf"
     *                 expirationHours: 24
     *     responses:
     *       200:
     *         description: Tạo presigned URL thành công
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/S3PresignedUrlResponse'
     *             example:
     *               taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *               traceId: "trace-a1b2c3d4-e5f6-7890"
     *               success: true
     *               data:
     *                 key: "invoices/2024/01/invoice-123.pdf"
     *                 presignedUrl: "https://stm-ocr-docs.s3.ap-southeast-1.amazonaws.com/invoices/2024/01/invoice-123.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=..."
     *                 expiresAt: "2024-01-15T12:00:00.000Z"
     *                 expirationHours: 12
     *       400:
     *         description: Request body không hợp lệ
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ErrorResponse'
     *             example:
     *               taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *               traceId: "trace-a1b2c3d4-e5f6-7890"
     *               success: false
     *               error:
     *                 message: "key is required and must be a string"
     *                 code: "VALIDATION_ERROR"
     *       404:
     *         description: File không tồn tại trên S3
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ErrorResponse'
     *             example:
     *               taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *               traceId: "trace-a1b2c3d4-e5f6-7890"
     *               success: false
     *               error:
     *                 message: "File with key 'invoices/2024/01/non-existent.pdf' not found in S3"
     *                 code: "FILE_NOT_FOUND"
     *       500:
     *         description: Lỗi server
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ErrorResponse'
     *             example:
     *               taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *               traceId: "trace-a1b2c3d4-e5f6-7890"
     *               success: false
     *               error:
     *                 message: "Failed to generate presigned URL"
     *                 code: "PRESIGNED_URL_CREATION_FAILED"
     */
    createPresignedUrl(req: Request, res: Response): Promise<void>;
    /**
     * @swagger
     * /api/s3/file-exists/{key}:
     *   get:
     *     summary: Kiểm tra file có tồn tại trên S3 không
     *     description: API để kiểm tra xem một file có tồn tại trên AWS S3 bucket hay không dựa trên key của file
     *     tags: [S3]
     *     parameters:
     *       - in: path
     *         name: key
     *         required: true
     *         description: Key của file trong S3 bucket
     *         schema:
     *           type: string
     *           example: invoices/2024/01/invoice-123.pdf
     *     responses:
     *       200:
     *         description: Kiểm tra thành công
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/S3FileExistsResponse'
     *             examples:
     *               fileExists:
     *                 summary: File tồn tại
     *                 value:
     *                   taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *                   traceId: "trace-a1b2c3d4-e5f6-7890"
     *                   success: true
     *                   data:
     *                     key: "invoices/2024/01/invoice-123.pdf"
     *                     exists: true
     *               fileNotExists:
     *                 summary: File không tồn tại
     *                 value:
     *                   taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *                   traceId: "trace-a1b2c3d4-e5f6-7890"
     *                   success: true
     *                   data:
     *                     key: "invoices/2024/01/non-existent-file.pdf"
     *                     exists: false
     *       400:
     *         description: Thiếu parameter key
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ErrorResponse'
     *             example:
     *               taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *               traceId: "trace-a1b2c3d4-e5f6-7890"
     *               success: false
     *               error:
     *                 message: "key is required"
     *                 code: "VALIDATION_ERROR"
     *       500:
     *         description: Lỗi server
     *         content:
     *           application/json:
     *             schema:
     *               $ref: '#/components/schemas/ErrorResponse'
     *             example:
     *               taskId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
     *               traceId: "trace-a1b2c3d4-e5f6-7890"
     *               success: false
     *               error:
     *                 message: "AWS S3 connection failed"
     *                 code: "FILE_CHECK_FAILED"
     */
    checkFileExists(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=s3-controller.d.ts.map