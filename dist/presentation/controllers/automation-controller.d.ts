import { Request, Response } from 'express';
import { RunStagehandDemoUseCase } from '../../application/use-cases/run-stagehand-demo';
export interface AutomationTaskResponse {
    success: boolean;
    taskId: string;
    traceId?: string;
    data?: {
        extractedText: string;
        executionTimeMs: number;
        actionsPerformed: string[];
    };
    error?: {
        message: string;
        code: string;
    };
}
export declare class AutomationController {
    private stagehandDemoUseCase;
    constructor(stagehandDemoUseCase: RunStagehandDemoUseCase);
    /**
     * POST /api/automation/demo
     * Chạy demo automation task với Stagehand
     */
    runDemo(req: Request, res: Response): Promise<void>;
    /**
     * GET /api/automation/health
     * Health check endpoint
     */
    healthCheck(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=automation-controller.d.ts.map