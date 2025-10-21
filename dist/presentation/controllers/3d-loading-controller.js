import { v4 as uuidv4 } from 'uuid';
import { observabilityClient } from '../../config/stagehand-config.js';
import { isSuccess } from '../../shared/types/result.js';
import { Get3DLoadingUseCase } from '../../application/use-cases/auto-3d-loading.js';
export class Get3DLoadingController {
    get3DLoadingUseCase;
    constructor(stagehandAgent) {
        this.get3DLoadingUseCase = new Get3DLoadingUseCase({
            browserAgent: stagehandAgent,
        });
    }
    async handle3DLoading(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        const spanId = await this.startSpan(traceId, taskId, req.body);
        try {
            const { web, day_begin, day_end } = req.body;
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
            }
            else {
                await this.endSpan(spanId, { success: false, error: result.error.message });
                const response = this.createErrorResponse(taskId, traceId, {
                    message: result.error.message,
                    code: '3D_LOADING_ERROR',
                });
                console.error('Get 3D loading result failed', result.error.message, { taskId, traceId });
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
    async startSpan(traceId, taskId, input) {
        if (!observabilityClient || !traceId)
            return undefined;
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
    createErrorResponse(taskId, traceId, error) {
        return {
            success: false,
            taskId,
            error,
            ...(traceId && { traceId }),
        };
    }
}
//# sourceMappingURL=3d-loading-controller.js.map