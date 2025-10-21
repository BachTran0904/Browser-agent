import { Request, Response } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
export interface Get3DLoadingRequest {
    web?: string;
    day_begin: string;
    day_end: string;
}
export interface Get3DLoadingResponse {
    taskId: string;
    traceId?: string;
    success: boolean;
    data?: {
        message: string;
        executionTimeMs: number;
        total_rows: string;
        rows_with_button: string;
        percentage: string;
    };
    error?: {
        message: string;
        code: string;
    };
}
export declare class Get3DLoadingController {
    private get3DLoadingUseCase;
    constructor(stagehandAgent: StagehandAgent);
    handle3DLoading(req: Request, res: Response): Promise<void>;
    private startSpan;
    private endSpan;
    private createSuccessResponse;
    private createErrorResponse;
}
//# sourceMappingURL=3d-loading-controller.d.ts.map