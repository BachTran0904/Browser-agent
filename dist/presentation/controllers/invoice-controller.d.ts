import { Request, Response } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
import { S3Service } from '../../infrastructure/storage/s3-service';
export interface InvoiceRequest {
    containerCode: string;
    taxCode?: string;
    targetAmount?: number;
}
export interface EportSearchRequest {
    billOfLading: string;
}
export interface InvoiceResponse {
    success: boolean;
    taskId: string;
    traceId?: string;
    data?: {
        message: string;
        downloadStarted: boolean;
        invoiceFound: boolean;
        containerCode: string;
        targetAmount: string;
        executionTimeMs: number;
        s3Key?: string;
        uploadedToS3?: boolean;
        presignedUrl?: string;
        presignedUrlExpiresAt?: string;
    };
    error?: {
        message: string;
        code: string;
    };
}
export interface VNPTInvoiceRequest {
    queryCode: string;
}
export interface VNPTInvoiceResponse {
    success: boolean;
    taskId: string;
    traceId?: string;
    data?: {
        message: string;
        downloadStarted: boolean;
        invoiceFound: boolean;
        executionTimeMs: number;
    };
    error?: {
        message: string;
        code: string;
    };
}
export interface EportSearchResponse {
    success: boolean;
    taskId: string;
    traceId?: string;
    data?: {
        message: string;
        billOfLading: string;
        containers: Array<{
            containerNumber: string;
            shippingLine: string;
            isoSize: string;
            position: string;
            bookingNumber: string;
            transitPort: string;
            dischargePort: string;
            customsStatus: string;
            customsDeclarationNumber: string;
            customsClearanceDate: string;
            status: string;
            vesselName: string;
            voyage: string;
            gateInTime: string;
            gateOutTime: string;
            transport: string;
            cargoType: string;
            cusName: string;
            vatCode: string;
            portName: string;
            sealNumber: string;
            port: string;
            weight: string;
        }>;
        executionTimeMs: number;
        s3Keys?: string[];
        uploadedToS3?: boolean;
        presignedUrls?: string[];
        presignedUrlsExpiresAt?: string[];
    };
    error?: {
        message: string;
        code: string;
    };
}
export declare class InvoiceController {
    private caimepDownloadUseCase;
    private catlaiDownloadUseCase;
    private eportSearchUseCase;
    private eportInvoiceUseCase;
    private misaDownloadUseCase;
    private tcitInvoiceUseCase;
    private vnptDownloadUseCase;
    constructor(stagehandAgent: StagehandAgent, s3Service?: S3Service);
    /**
     * POST /api/invoices/caimep/download
     * HTTP handler for Cai Mep invoice download
     */
    handleCaimepDownload(req: Request, res: Response): Promise<void>;
    /**
     * POST /api/invoices/eport/search
     * HTTP handler for ePort container search
     */
    handleEportSearch(req: Request, res: Response): Promise<void>;
    /**
     * POST /api/invoices/catlai/download
     * HTTP handler for Cat Lai invoice download
     */
    handleCatlaiDownload(req: Request, res: Response): Promise<void>;
    /**
     * POST /api/invoices/eport/download
     */
    handleEportInvoiceDownload(req: Request, res: Response): Promise<void>;
    /**
     * POST /api/invoices/tcit/download
     * HTTP handler for TCIT invoice download
     */
    handleTcitInvoiceDownload(req: Request, res: Response): Promise<void>;
    /**
     * POST /api/invoices/vnpt/download
     * HTTP handler for vnpt invoice download
     */
    handleVNPTDownload(req: Request, res: Response): Promise<void>;
    private startSpan;
    private endSpan;
    private createSuccessResponse;
    private createVNPTSuccessResponse;
    private createCatlaiSuccessResponse;
    private createErrorResponse;
    private startEportSpan;
    private createEportSuccessResponse;
    private startCatlaiSpan;
    /**
   * POST /api/invoices/catlai/download
   * HTTP handler for Cat Lai invoice download
   */
    handleMisaDownload(req: Request, res: Response): Promise<void>;
    private startMisaSpan;
    private startVNPTSpan;
    private createMisaSuccessResponse;
}
//# sourceMappingURL=invoice-controller.d.ts.map