import { S3Service } from '../../infrastructure/storage/s3-service.js';
import { SlackService } from '../../infrastructure/notifications/slack-service.js';
import { DownloadCaimepInvoiceUseCase } from '../../application/use-cases/download-caimep-invoice.js';
import { DownloadCatlaiInvoiceUseCase } from '../../application/use-cases/download-catlai-invoice.js';
import { DownloadThanhPhuocInvoiceUseCase } from '../../application/use-cases/download-thanhphuoc-invoice.js';
import { DownloadMisaInvoiceUseCase } from '../../application/use-cases/download-misa-invoice.js';
import { DownloadEportInvoiceUseCase } from '../../application/use-cases/download-eport-invoice.js';
import { DownloadTcitInvoiceUseCase } from '../../application/use-cases/download-tcit-invoice.js';
import { DownloadVNPTInvoiceUseCase } from '../../application/use-cases/download-vnpt-invoices.js';
import { isSuccess } from '../../shared/types/result.js';
import { observabilityClient } from '../../config/stagehand-config.js';
import { v4 as uuidv4 } from 'uuid';
export class InvoiceController {
    caimepDownloadUseCase;
    catlaiDownloadUseCase;
    eportSearchUseCase;
    eportInvoiceUseCase;
    misaDownloadUseCase;
    tcitInvoiceUseCase;
    vnptDownloadUseCase;
    constructor(stagehandAgent, s3Service) {
        const slackService = new SlackService();
        const s3ServiceInstance = s3Service || new S3Service(slackService);
        this.caimepDownloadUseCase = new DownloadCaimepInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
        this.catlaiDownloadUseCase = new DownloadCatlaiInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
        this.eportSearchUseCase = new DownloadThanhPhuocInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
        this.eportInvoiceUseCase = new DownloadEportInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
        this.misaDownloadUseCase = new DownloadMisaInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
        this.tcitInvoiceUseCase = new DownloadTcitInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
        this.vnptDownloadUseCase = new DownloadVNPTInvoiceUseCase({
            browserAgent: stagehandAgent,
            s3Service: s3ServiceInstance
        });
    }
    /**
     * POST /api/invoices/caimep/download
     * HTTP handler for Cai Mep invoice download
     */
    async handleCaimepDownload(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startSpan(traceId, taskId, req.body);
        try {
            const { containerCode, taxCode, targetAmount } = req.body;
            if (!containerCode || typeof containerCode !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'containerCode is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const result = await this.caimepDownloadUseCase.execute({
                containerCode: containerCode.trim(),
                taxCode: taxCode || " ",
                targetAmount: targetAmount || 840000,
            });
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'INVOICE_DOWNLOAD_FAILED',
                });
                console.error('Caimep invoice download failed:', result.error.message, { taskId, traceId });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            console.error('Unexpected Caimep invoice error:', error, { taskId, traceId });
            res.status(500).json(response);
        }
    }
    /**
     * POST /api/invoices/eport/search
     * HTTP handler for ePort container search
     */
    async handleEportSearch(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startEportSpan(traceId, taskId, req.body);
        try {
            const { billOfLading } = req.body;
            if (!billOfLading || typeof billOfLading !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'billOfLading is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const result = await this.eportSearchUseCase.execute({
                billOfLading: billOfLading.trim(),
            });
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createEportSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'EPORT_SEARCH_FAILED',
                });
                console.error('ePort container search failed:', result.error.message, { taskId, traceId });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            console.error('Unexpected ePort search error:', error, { taskId, traceId });
            res.status(500).json(response);
        }
    }
    /**
     * POST /api/invoices/catlai/download
     * HTTP handler for Cat Lai invoice download
     */
    async handleCatlaiDownload(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startCatlaiSpan(traceId, taskId, req.body);
        try {
            const { queryCode } = req.body;
            if (!queryCode || typeof queryCode !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'queryCode is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const result = await this.catlaiDownloadUseCase.execute({
                queryCode: queryCode.trim(),
            });
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createCatlaiSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'INVOICE_DOWNLOAD_FAILED',
                });
                console.error('Catlai invoice download failed:', result.error.message, { taskId, traceId });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            console.error('Unexpected Catlai invoice error:', error, { taskId, traceId });
            res.status(500).json(response);
        }
    }
    /**
     * POST /api/invoices/eport/download
     */
    async handleEportInvoiceDownload(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startEportSpan(traceId, taskId, req.body);
        try {
            const { invoiceNumber, site, template, code } = req.body;
            if (!invoiceNumber || typeof invoiceNumber !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'invoiceNumber is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const payload = { invoiceNumber: invoiceNumber.trim() };
            if (site)
                payload.site = site;
            if (template)
                payload.template = template;
            if (code)
                payload.code = code;
            const result = await this.eportInvoiceUseCase.execute(payload);
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createCatlaiSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'INVOICE_DOWNLOAD_FAILED',
                });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            res.status(500).json(response);
        }
    }
    /**
     * POST /api/invoices/tcit/download
     * HTTP handler for TCIT invoice download
     */
    async handleTcitInvoiceDownload(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startSpan(traceId, taskId, req.body);
        try {
            const { invoiceNumber } = req.body;
            if (!invoiceNumber || typeof invoiceNumber !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'invoiceNumber is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const payload = { invoiceNumber: invoiceNumber.trim() };
            // Nếu muốn mở rộng thêm các trường site/template/code thì lấy từ req.body
            if (req.body.site)
                payload.site = req.body.site;
            if (req.body.template)
                payload.template = req.body.template;
            if (req.body.code)
                payload.code = req.body.code;
            const result = await this.tcitInvoiceUseCase.execute(payload);
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createCatlaiSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'INVOICE_DOWNLOAD_FAILED',
                });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            res.status(500).json(response);
        }
    }
    /**
     * POST /api/invoices/vnpt/download
     * HTTP handler for vnpt invoice download
     */
    async handleVNPTDownload(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startVNPTSpan(traceId, taskId, req.body);
        try {
            const { queryCode } = req.body;
            if (!queryCode || typeof queryCode !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'queryCode is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const result = await this.vnptDownloadUseCase.execute({
                queryCode: queryCode.trim(),
            });
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createVNPTSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'INVOICE_DOWNLOAD_FAILED',
                });
                console.error('Catlai invoice download failed:', result.error.message, { taskId, traceId });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            console.error('Unexpected Catlai invoice error:', error, { taskId, traceId });
            res.status(500).json(response);
        }
    }
    async startSpan(traceId, taskId, input) {
        if (!observabilityClient || !traceId)
            return undefined;
        return await observabilityClient.createSpan({
            traceId,
            name: 'caimep_invoice_download',
            input: { taskId, ...input },
            startTime: new Date(),
            metadata: {
                useCase: 'DownloadCaimepInvoiceUseCase',
                taskId,
            },
        });
    }
    async endSpan(spanId, output) {
        if (!spanId || !observabilityClient)
            return;
        await observabilityClient.updateSpan(spanId, {
            output,
            endTime: new Date(),
            level: output.success ? 'DEFAULT' : 'ERROR',
            ...(output.error && { statusMessage: output.error }),
        });
    }
    createSuccessResponse(taskId, traceId, data, executionTime) {
        return {
            success: true,
            taskId,
            data: {
                message: data.message,
                downloadStarted: data.downloadStarted,
                invoiceFound: data.invoiceFound,
                containerCode: data.containerCode,
                targetAmount: data.targetAmount,
                executionTimeMs: executionTime,
                s3Key: data.s3Key,
                uploadedToS3: data.uploadedToS3,
                presignedUrl: data.presignedUrl,
                presignedUrlExpiresAt: data.presignedUrlExpiresAt,
            },
            ...(traceId && { traceId }),
        };
    }
    createVNPTSuccessResponse(taskId, traceId, data, executionTime) {
        return {
            success: true,
            taskId,
            data: {
                message: data.message,
                downloadStarted: data.downloadStarted,
                invoiceFound: data.invoiceFound,
                executionTimeMs: executionTime,
            },
            ...(traceId && { traceId }),
        };
    }
    // Success response cho Cat Lai (không có targetAmount)
    createCatlaiSuccessResponse(taskId, traceId, data, executionTime) {
        return {
            success: true,
            taskId,
            data: {
                message: data.message,
                downloadStarted: data.downloadStarted,
                invoiceFound: data.invoiceFound,
                containerCode: data.queryCode,
                targetAmount: '',
                executionTimeMs: executionTime,
                s3Key: data.s3Key,
                uploadedToS3: data.uploadedToS3,
                presignedUrl: data.presignedUrl,
                presignedUrlExpiresAt: data.presignedUrlExpiresAt,
            },
            ...(traceId && { traceId }),
        };
    }
    createErrorResponse(taskId, traceId, error) {
        return {
            success: false,
            taskId,
            error,
            ...(traceId && { traceId }),
        };
    }
    async startEportSpan(traceId, taskId, input) {
        if (!observabilityClient || !traceId)
            return undefined;
        return await observabilityClient.createSpan({
            traceId,
            name: 'eport_container_search',
            input: { taskId, ...input },
            startTime: new Date(),
            metadata: {
                useCase: 'DownloadThanhPhuocInvoiceUseCase',
                taskId,
            },
        });
    }
    createEportSuccessResponse(taskId, traceId, data, executionTime) {
        return {
            success: true,
            taskId,
            data: {
                message: data.message,
                billOfLading: data.billOfLading,
                containers: data.containers || [],
                executionTimeMs: executionTime,
                s3Keys: data.s3Keys,
                uploadedToS3: data.uploadedToS3,
                presignedUrls: data.presignedUrls,
                presignedUrlsExpiresAt: data.presignedUrlsExpiresAt,
            },
            ...(traceId && { traceId }),
        };
    }
    async startCatlaiSpan(traceId, taskId, input) {
        if (!observabilityClient || !traceId)
            return undefined;
        return await observabilityClient.createSpan({
            traceId,
            name: 'catlai_invoice_download',
            input: { taskId, ...input },
            startTime: new Date(),
            metadata: {
                useCase: 'DownloadCatlaiInvoiceUseCase',
                taskId,
            },
        });
    }
    /**
   * POST /api/invoices/catlai/download
   * HTTP handler for Cat Lai invoice download
   */
    async handleMisaDownload(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startMisaSpan(traceId, taskId, req.body);
        try {
            const { queryCode } = req.body;
            if (!queryCode || typeof queryCode !== 'string') {
                await this.endSpan(spanId, { success: false, error: 'Validation failed' });
                res.status(400).json(this.createErrorResponse(taskId, traceId, {
                    message: 'queryCode is required and must be a string',
                    code: 'VALIDATION_ERROR',
                }));
                return;
            }
            const result = await this.misaDownloadUseCase.execute({
                queryCode: queryCode.trim(),
            });
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                await this.endSpan(spanId, { success: true, executionTime });
                const response = this.createMisaSuccessResponse(taskId, traceId, result.data, executionTime);
                res.status(200).json(response);
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: 'INVOICE_DOWNLOAD_FAILED',
                });
                console.error('Catlai invoice download failed:', result.error.message, { taskId, traceId });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
            const response = this.createErrorResponse(taskId, traceId, {
                message: errorMessage,
                code: 'INTERNAL_SERVER_ERROR',
            });
            console.error('Unexpected Catlai invoice error:', error, { taskId, traceId });
            res.status(500).json(response);
        }
    }
    async startMisaSpan(traceId, taskId, input) {
        if (!observabilityClient || !traceId)
            return undefined;
        return await observabilityClient.createSpan({
            traceId,
            name: 'Misa_invoice_download',
            input: { taskId, ...input },
            startTime: new Date(),
            metadata: {
                useCase: 'DownloadMisaInvoiceUseCase',
                taskId,
            },
        });
    }
    async startVNPTSpan(traceId, taskId, input) {
        if (!observabilityClient || !traceId)
            return undefined;
        return await observabilityClient.createSpan({
            traceId,
            name: 'VNPT_invoice_download',
            input: { taskId, ...input },
            startTime: new Date(),
            metadata: {
                useCase: 'DownloadVNPTInvoiceUseCase',
                taskId,
            },
        });
    }
    createMisaSuccessResponse(taskId, traceId, data, executionTime) {
        return {
            success: true,
            taskId,
            data: {
                message: data.message,
                downloadStarted: data.downloadStarted,
                invoiceFound: data.invoiceFound,
                containerCode: data.queryCode,
                targetAmount: '',
                executionTimeMs: executionTime,
                s3Key: data.s3Key,
                uploadedToS3: data.uploadedToS3,
                presignedUrl: data.presignedUrl,
                presignedUrlExpiresAt: data.presignedUrlExpiresAt,
            },
            ...(traceId && { traceId }),
        };
    }
}
//# sourceMappingURL=invoice-controller.js.map