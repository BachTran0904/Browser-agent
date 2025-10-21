import { isSuccess, isFailure } from '../../shared/types/result.js';
import { v4 as uuidv4 } from 'uuid';
import { observabilityClient } from '../../config/stagehand-config.js';
export class AutomationController {
    stagehandDemoUseCase;
    constructor(stagehandDemoUseCase) {
        this.stagehandDemoUseCase = stagehandDemoUseCase;
    }
    /**
     * POST /api/automation/demo
     * Chạy demo automation task với Stagehand
     */
    async runDemo(req, res) {
        const taskId = uuidv4();
        const traceId = req.traceId;
        const startTime = Date.now();
        try {
            // Create span cho demo use case execution
            let useCaseSpanId;
            if (traceId) {
                useCaseSpanId = await observabilityClient.createSpan({
                    traceId,
                    name: 'stagehand_demo_use_case',
                    input: { taskId },
                    startTime: new Date(),
                    metadata: {
                        useCase: 'RunStagehandDemoUseCase',
                        taskId,
                    },
                });
            }
            const result = await this.stagehandDemoUseCase.execute();
            const executionTime = Date.now() - startTime;
            if (isSuccess(result)) {
                if (useCaseSpanId && traceId) {
                    await observabilityClient.updateSpan(useCaseSpanId, {
                        output: {
                            success: true,
                            extractedText: result.data.extractedText.substring(0, 500),
                            executionTimeMs: executionTime,
                        },
                        endTime: new Date(),
                        level: 'DEFAULT',
                    });
                }
                const response = {
                    success: true,
                    taskId,
                    data: {
                        extractedText: result.data.extractedText,
                        executionTimeMs: executionTime,
                        actionsPerformed: [
                            'Navigate to Stagehand docs',
                            'Click search box',
                            'Type search query',
                            'Click AI suggestion',
                            'Extract AI response text',
                        ],
                    },
                    ...(traceId && { traceId }),
                };
                res.status(200).json(response);
            }
            else if (isFailure(result)) {
                if (useCaseSpanId && traceId) {
                    await observabilityClient.updateSpan(useCaseSpanId, {
                        output: {
                            success: false,
                            error: result.error.message,
                        },
                        endTime: new Date(),
                        level: 'ERROR',
                        statusMessage: result.error.message,
                    });
                }
                const response = {
                    success: false,
                    taskId,
                    error: {
                        message: result.error.message,
                        code: 'DEMO_EXECUTION_FAILED',
                    },
                    ...(traceId && { traceId }),
                };
                console.error(`Demo execution failed: ${result.error.message}`, { taskId, traceId });
                res.status(500).json(response);
            }
        }
        catch (error) {
            const executionTime = Date.now() - startTime;
            if (traceId) {
                try {
                    await observabilityClient.createSpan({
                        traceId,
                        name: 'demo_unexpected_error',
                        input: { taskId },
                        output: {
                            success: false,
                            error: error instanceof Error ? error.message : 'Unknown error',
                            executionTimeMs: executionTime,
                        },
                        startTime: new Date(startTime),
                        endTime: new Date(),
                        level: 'ERROR',
                        statusMessage: error instanceof Error ? error.message : 'Unknown error',
                    });
                }
                catch (spanError) {
                    console.error('Failed to create error span:', spanError);
                }
            }
            const response = {
                success: false,
                taskId,
                error: {
                    message: error instanceof Error ? error.message : 'Unknown error occurred',
                    code: 'INTERNAL_SERVER_ERROR',
                },
                ...(traceId && { traceId }),
            };
            console.error('Unexpected demo error:', error, { taskId, traceId });
            res.status(500).json(response);
        }
    }
    /**
     * GET /api/automation/health
     * Health check endpoint
     */
    async healthCheck(req, res) {
        const traceId = req.traceId;
        res.status(200).json({
            success: true,
            message: 'Stagehand Browser Agent API is running',
            timestamp: new Date().toISOString(),
            version: '1.0.0',
            ...(traceId && { traceId }),
        });
    }
}
//# sourceMappingURL=automation-controller.js.map