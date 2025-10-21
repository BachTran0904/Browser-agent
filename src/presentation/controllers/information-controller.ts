
import { Request, Response } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
import { getPhatNguoi, getPhatNguoiInput } from '../../application/use-cases/phat-nguoi/get-phat-nguoi';
import { isSuccess } from '../../shared/types/result';

export class InformationController {
  private getPhatNguoiUseCase: getPhatNguoi;

  constructor(stagehandAgent: StagehandAgent) {
    this.getPhatNguoiUseCase = new getPhatNguoi({
      browserAgent: stagehandAgent,
    });
  }

  async handleGetPhatNguoi(req: Request, res: Response): Promise<void> {
    try {
      const { plate_number, vehicle_type } = req.body as getPhatNguoiInput;

      if (!plate_number || !vehicle_type) {
        res.status(400).json({ message: 'plate_number and vehicle_type are required' });
        return;
      }

      const result = await this.getPhatNguoiUseCase.execute({ plate_number, vehicle_type });

      if (isSuccess(result)) {
        res.status(200).json(result.data);
      } else {
        res.status(500).json({ message: result.error.message });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      res.status(500).json({ message: errorMessage });
    }
  }
}
