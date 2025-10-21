import { Request, Response } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
import { v4 as uuidv4 } from 'uuid';
import { observabilityClient } from '@/config/stagehand-config'; 
import { isSuccess } from '../../shared/types/result';
import { Get3DLoadingUseCase } from '../../application/use-cases/auto-3d-loading';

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

export class Get3DLoadingController {
    private get3DLoadingUseCase: Get3DLoadingUseCase;

    constructor(stagehandAgent: StagehandAgent) {
        this.get3DLoadingUseCase = new Get3DLoadingUseCase({
          browserAgent: stagehandAgent,
        });
    }
    
    async handle3DLoading(req: Request, res: Response): Promise<void> {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startSpan(traceId, taskId, req.body);

        try {
        const { web, day_begin, day_end }: Get3DLoadingRequest = req.body;

        if (!day_begin || !day_end || typeof day_begin !== 'string' || typeof day_end !== 'string') {
            await this.endSpan(spanId, { success: false, error: 'Validation failed' });
            res.status(400).json(this.createErrorResponse(taskId, traceId, {
            message: 'Start and end dates are required',
            code: 'VALIDATION_ERROR',
            }));
            return;
        }

        const result = await this.get3DLoadingUseCase.execute({
            web: web || '',
            day_begin: day_begin,
            day_end: day_end,
        });

        const executionTime = Date.now() - startTime;

        if (isSuccess(result)) {
            await this.endSpan(spanId, { success: true, executionTime });
            const response = this.createSuccessResponse(taskId, traceId, result.data, executionTime);
            res.status(200).json(response);
        } else {
            await this.endSpan(spanId, { success: false, error: result.error.message });
            const response = this.createErrorResponse(taskId, traceId, {
            message: result.error.message,
            code: '3D_LOADING_ERROR',
            });
            console.error('Get 3D loading result failed', result.error.message, { taskId, traceId });
            res.status(500).json(response);
        }
        } catch (error) {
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

    private async startSpan(traceId: string | undefined, taskId: string, input: any): Promise<string | undefined> {
        if (!observabilityClient || !traceId) return undefined;

            return await observabilityClient.createSpan({
            traceId,
            name: '3d_loading_request',
            input: { taskId, ...input },
            startTime: new Date(),
            metadata: {
                useCase: 'Get3DLoadingUseCase',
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

    private createSuccessResponse(
        taskId: string,
        traceId: string | undefined,
        data: any,
        executionTime: number
    ): Get3DLoadingResponse {
        return {
            taskId,
            success: true,
            data: {
                message: data.message,
                executionTimeMs: executionTime,
                total_rows: data.total_rows.toString(),
                rows_with_button: data.rows_with_button.toString(),
                percentage: data.percentage,
            },
            ...(traceId && { traceId }),
        };
    }

    private createErrorResponse(
        taskId: string,
        traceId: string | undefined,
        error: { message: string; code: string }
    ): Get3DLoadingResponse {
        return {
          success: false,
          taskId,
          error,
          ...(traceId && { traceId }),
        };
    }
}
