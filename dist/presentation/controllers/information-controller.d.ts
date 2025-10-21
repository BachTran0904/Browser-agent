import { Request, Response } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
export declare class InformationController {
    private getPhatNguoiUseCase;
    constructor(stagehandAgent: StagehandAgent);
    handleGetPhatNguoi(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=information-controller.d.ts.map