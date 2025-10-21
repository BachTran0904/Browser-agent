import { Request, Response } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
import { S3Service } from '../../infrastructure/storage/s3-service';
import { SlackService } from '../../infrastructure/notifications/slack-service';
import { DownloadCaimepInvoiceUseCase } from '../../application/use-cases/download-caimep-invoice';
import { DownloadCatlaiInvoiceUseCase } from '../../application/use-cases/download-catlai-invoice';
import { DownloadThanhPhuocInvoiceUseCase } from '../../application/use-cases/download-thanhphuoc-invoice';
import { DownloadMisaInvoiceUseCase } from '../../application/use-cases/download-misa-invoice';
import { DownloadEportInvoiceUseCase } from '../../application/use-cases/download-eport-invoice';
import { DownloadTcitInvoiceUseCase } from '../../application/use-cases/download-tcit-invoice';
import { DownloadVNPTInvoiceUseCase } from '../../application/use-cases/download-vnpt-invoices';
import { isSuccess } from '../../shared/types/result';
import { observabilityClient } from '@/config/stagehand-config';
import { v4 as uuidv4 } from 'uuid';

export interface InvoiceRequest {
  containerCode: string;
  taxCode?: string;
  targetAmount?: number;
}

export interface EportSearchRequest {
  /** Số lệnh để tra cứu */
  orderNo: string;
}

// Unified API response shape (success and failure)
export interface UnifiedInvoiceResponse {
  success: boolean;
  message?: string;
  key: string;
  amount: number;
  presignedUrl?: string;
}

export interface VNPTInvoiceRequest {
  queryCode: string;
}

export class InvoiceController {
  private caimepDownloadUseCase: DownloadCaimepInvoiceUseCase;
  private catlaiDownloadUseCase: DownloadCatlaiInvoiceUseCase;
  private eportSearchUseCase: DownloadThanhPhuocInvoiceUseCase;
  private eportInvoiceUseCase: DownloadEportInvoiceUseCase;
  private misaDownloadUseCase: DownloadMisaInvoiceUseCase;
  private tcitInvoiceUseCase: DownloadTcitInvoiceUseCase;
  private vnptDownloadUseCase: DownloadVNPTInvoiceUseCase;

  constructor(stagehandAgent: StagehandAgent, s3Service?: S3Service) {
    const slackService = new SlackService();
    const s3ServiceInstance = s3Service || new S3Service(slackService);

    this.caimepDownloadUseCase = new DownloadCaimepInvoiceUseCase({
      browserAgent: stagehandAgent,
      s3Service: s3ServiceInstance
    });
    this.catlaiDownloadUseCase = new DownloadCatlaiInvoiceUseCase({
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
  async handleCaimepDownload(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startSpan(traceId, taskId, req.body);

    try {
      const { containerCode, taxCode, targetAmount }: InvoiceRequest = req.body;

      if (!containerCode || typeof containerCode !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'containerCode is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const result = await this.caimepDownloadUseCase.execute({
        containerCode: containerCode.trim(),
        taxCode: taxCode || " ",
        targetAmount: targetAmount || 0,
      });

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: containerCode.trim(), amount: targetAmount ?? 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'INVOICE_DOWNLOAD_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: containerCode.trim(), amount: targetAmount ?? 0 }
        );
        console.error('Caimep invoice download failed:', (result as any).error?.message ?? result, { taskId, traceId });
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.containerCode || '', amount: req.body?.targetAmount ?? 0 });

      console.error('Unexpected Caimep invoice error:', error, { taskId, traceId });
      res.status(500).json(response);
    }
  }

  /**
   * POST /api/invoices/eport/search
   * HTTP handler for ePort container search
   */
  async handleEportSearch(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startEportSpan(traceId, taskId, req.body);

    try {
      const { orderNo }: EportSearchRequest = req.body;

      if (!orderNo || typeof orderNo !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'orderNo is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const result = await this.eportSearchUseCase.execute({
        orderNo: orderNo.trim(),
      });

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: orderNo.trim(), amount: 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'EPORT_SEARCH_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: orderNo.trim(), amount: 0 }
        );
        console.error('ePort Thành Phước search failed:', (result as any).error?.message ?? result, { taskId, traceId });
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.orderNo || '', amount: 0 });

      console.error('Unexpected ePort search error:', error, { taskId, traceId });
      res.status(500).json(response);
    }
  }

  /**
   * POST /api/invoices/catlai/download
   * HTTP handler for Cat Lai invoice download
   */
  async handleCatlaiDownload(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startCatlaiSpan(traceId, taskId, req.body);

    try {
      const { queryCode } = req.body as { queryCode: string };

      if (!queryCode || typeof queryCode !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'queryCode is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const result = await this.catlaiDownloadUseCase.execute({
        customerCode: queryCode.trim(),
      });

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: queryCode.trim(), amount: 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'INVOICE_DOWNLOAD_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: queryCode.trim(), amount: 0 }
        );
        console.error('Catlai invoice download failed:', (result as any).error?.message ?? result, { taskId, traceId });
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.queryCode || '', amount: 0 });

      console.error('Unexpected Catlai invoice error:', error, { taskId, traceId });
      res.status(500).json(response);
    }
  }

  /**
   * POST /api/invoices/eport/download
   */
  async handleEportInvoiceDownload(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startEportSpan(traceId, taskId, req.body);

    try {
      const { invoiceNumber, site, template, code } = req.body as { invoiceNumber: string; site?: string; template?: string; code?: string };

      if (!invoiceNumber || typeof invoiceNumber !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'invoiceNumber is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const payload: any = { invoiceNumber: invoiceNumber.trim() };
      if (site) payload.site = site;
      if (template) payload.template = template;
      if (code) payload.code = code;
      const result = await this.eportInvoiceUseCase.execute(payload);

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: invoiceNumber.trim(), amount: 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'INVOICE_DOWNLOAD_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: invoiceNumber.trim(), amount: 0 }
        );
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.invoiceNumber || '', amount: 0 });

      res.status(500).json(response);
    }
  }

  /**
   * POST /api/invoices/tcit/download
   * HTTP handler for TCIT invoice download
   */
  async handleTcitInvoiceDownload(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startSpan(traceId, taskId, req.body);

    try {
      const { invoiceNumber } = req.body as { invoiceNumber: string };

      if (!invoiceNumber || typeof invoiceNumber !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'invoiceNumber is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const payload: any = { invoiceNumber: invoiceNumber.trim() };
      if (req.body.site) payload.site = req.body.site;
      if (req.body.template) payload.template = req.body.template;
      if (req.body.code) payload.code = req.body.code;
      const result = await this.tcitInvoiceUseCase.execute(payload);

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: invoiceNumber.trim(), amount: 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'INVOICE_DOWNLOAD_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: invoiceNumber.trim(), amount: 0 }
        );
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.invoiceNumber || '', amount: 0 });

      res.status(500).json(response);
    }
  }

  /**
   * POST /api/invoices/vnpt/download
   * HTTP handler for vnpt invoice download
   */
  async handleVNPTDownload(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startVNPTSpan(traceId, taskId, req.body);

    try {
      const { queryCode }: VNPTInvoiceRequest = req.body;

      if (!queryCode || typeof queryCode !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'queryCode is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const result = await this.vnptDownloadUseCase.execute({
        queryCode: queryCode.trim(),
      });

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: queryCode.trim(), amount: 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'INVOICE_DOWNLOAD_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: queryCode.trim(), amount: 0 }
        );
        console.error('VNPT invoice download failed:', (result as any).error?.message ?? result, { taskId, traceId });
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.queryCode || '', amount: 0 });

      console.error('Unexpected VNPT invoice error:', error, { taskId, traceId });
      res.status(500).json(response);
    }
  }

  private async startSpan(traceId: string | undefined, taskId: string, input: any): Promise<string | undefined> {
    if (!observabilityClient || !traceId) return undefined;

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

  private async endSpan(spanId: string | undefined, output: any): Promise<void> {
    if (!spanId || !observabilityClient) return;

    await observabilityClient.updateSpan(spanId, {
      output,
      endTime: new Date(),
      level: output.success ? 'DEFAULT' : 'ERROR',
      ...(output.error && { statusMessage: output.error }),
    });
  }

  // Map diverse use-case outputs to a unified response
  private toUnifiedResponse(
    data: any,
    fallback: { key?: string; amount?: number } = {}
  ): UnifiedInvoiceResponse {
    const key = this.pickKey(data, fallback.key);
    const amount = typeof data?.amount === 'number' ? data.amount : (typeof fallback.amount === 'number' ? fallback.amount : 0);
    const presignedUrl = this.pickPresignedUrl(data);
    const message = data?.message;

    return {
      success: !!data?.success,
      ...(message ? { message } : {}),
      key: key ?? '',
      amount,
      ...(presignedUrl ? { presignedUrl } : {}),
    };
  }

  private pickKey(data: any, fallbackKey?: string): string {
    if (!data) return fallbackKey ?? '';
    const candidates = [
      data.key,
      data.containerCode,
      data.queryCode,
      data.invoiceNumber,
      data.billOfLading,
    ].filter(Boolean);
    return String(candidates[0] ?? fallbackKey ?? '');
  }

  private pickPresignedUrl(data: any): string | undefined {
    if (!data) return undefined;
    if (typeof data.presignedUrl === 'string' && data.presignedUrl) return data.presignedUrl;
    if (Array.isArray(data.presignedUrls) && data.presignedUrls.length > 0) return data.presignedUrls[0];
    return undefined;
  }

  private async startEportSpan(traceId: string | undefined, taskId: string, input: any): Promise<string | undefined> {
    if (!observabilityClient || !traceId) return undefined;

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

  private async startCatlaiSpan(traceId: string | undefined, taskId: string, input: any): Promise<string | undefined> {
    if (!observabilityClient || !traceId) return undefined;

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
  async handleMisaDownload(req: Request, res: Response): Promise<void> {
    const taskId = uuidv4();
    const traceId = req.traceId;
    const startTime = Date.now();
    const spanId = await this.startMisaSpan(traceId, taskId, req.body);

    try {
      const { queryCode } = req.body as { queryCode: string };

      if (!queryCode || typeof queryCode !== 'string') {
        await this.endSpan(spanId, { success: false, error: 'Validation failed' });
        res.status(400).json(this.toUnifiedResponse(
          { success: false, message: 'queryCode is required and must be a string' },
          { key: '', amount: 0 }
        ));
        return;
      }

      const result = await this.misaDownloadUseCase.execute({
        queryCode: queryCode.trim(),
      });

      const executionTime = Date.now() - startTime;

      if (isSuccess(result)) {
        await this.endSpan(spanId, { success: true, executionTime });
        const response = this.toUnifiedResponse(result.data, { key: queryCode.trim(), amount: 0 });
        res.status(200).json(response);
      } else {
        await this.endSpan(spanId, { success: false, error: (result as any).error?.message ?? 'INVOICE_DOWNLOAD_FAILED' });
        const response = this.toUnifiedResponse(
          (result as any).error?.message ? { success: false, message: (result as any).error.message } : (result as any).error,
          { key: queryCode.trim(), amount: 0 }
        );
        console.error('Misa invoice download failed:', (result as any).error?.message ?? result, { taskId, traceId });
        res.status(500).json(response);
      }
    } catch (error) {
      const executionTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';

      await this.endSpan(spanId, { success: false, error: errorMessage, executionTime });
      const response = this.toUnifiedResponse({ success: false, message: errorMessage }, { key: req.body?.queryCode || '', amount: 0 });

      console.error('Unexpected Misa invoice error:', error, { taskId, traceId });
      res.status(500).json(response);
    }
  }

  private async startMisaSpan(traceId: string | undefined, taskId: string, input: any): Promise<string | undefined> {
    if (!observabilityClient || !traceId) return undefined;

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

  private async startVNPTSpan(traceId: string | undefined, taskId: string, input: any): Promise<string | undefined> {
    if (!observabilityClient || !traceId) return undefined;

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
} 