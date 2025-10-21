import { v4 as uuidv4 } from 'uuid';
import { slackErrorHelper } from '../../shared/utils/slack-error-helper.js';
export class S3Controller {
    s3Service;
    constructor(s3Service) {
        this.s3Service = s3Service;
    }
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
    async createPresignedUrl(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId || uuidv4();
        try {
            const { key, expirationHours } = req.body;
            if (!key || typeof key !== 'string') {
                await slackErrorHelper.notifyValidationError(req, 'key is required and must be a string', { providedKey: key, expectedType: 'string' });
                res.status(400).json({
                    taskId,
                    traceId,
                    success: false,
                    error: {
                        message: 'key is required and must be a string',
                        code: 'VALIDATION_ERROR',
                    },
                });
                return;
            }
            // Kiểm tra file có tồn tại không
            const fileExists = await this.s3Service.fileExists(key);
            if (!fileExists) {
                await slackErrorHelper.notifyBusinessLogicError(req, `File with key '${key}' not found in S3`, 'FILE_NOT_FOUND', 404);
                res.status(404).json({
                    taskId,
                    traceId,
                    success: false,
                    error: {
                        message: `File with key '${key}' not found in S3`,
                        code: 'FILE_NOT_FOUND',
                    },
                });
                return;
            }
            // Tạo presigned URL
            const presignedUrlInput = expirationHours !== undefined
                ? { key, expirationHours }
                : { key };
            const result = await this.s3Service.createPresignedUrl(presignedUrlInput);
            res.status(200).json({
                taskId,
                traceId,
                success: true,
                data: {
                    key,
                    presignedUrl: result.presignedUrl,
                    expiresAt: result.expiresAt,
                    expirationHours: expirationHours || 12,
                },
            });
        }
        catch (error) {
            console.error('Create presigned URL failed:', error, { taskId, traceId });
            res.status(500).json({
                taskId,
                traceId,
                success: false,
                error: {
                    message: error instanceof Error ? error.message : 'Unknown error',
                    code: 'PRESIGNED_URL_CREATION_FAILED',
                },
            });
        }
    }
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
    async checkFileExists(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId || uuidv4();
        try {
            const { key } = req.params;
            if (!key) {
                await slackErrorHelper.notifyValidationError(req, 'key parameter is required', { providedKey: key });
                res.status(400).json({
                    taskId,
                    traceId,
                    success: false,
                    error: {
                        message: 'key is required',
                        code: 'VALIDATION_ERROR',
                    },
                });
                return;
            }
            const exists = await this.s3Service.fileExists(key);
            res.status(200).json({
                taskId,
                traceId,
                success: true,
                data: {
                    key,
                    exists,
                },
            });
        }
        catch (error) {
            console.error('Check file exists failed:', error, { taskId, traceId });
            res.status(500).json({
                taskId,
                traceId,
                success: false,
                error: {
                    message: error instanceof Error ? error.message : 'Unknown error',
                    code: 'FILE_CHECK_FAILED',
                },
            });
        }
    }
}
//# sourceMappingURL=s3-controller.js.map