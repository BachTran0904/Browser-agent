import { getPhatNguoi } from '../../application/use-cases/phat-nguoi/get-phat-nguoi.js';
import { isSuccess } from '../../shared/types/result.js';
export class InformationController {
    getPhatNguoiUseCase;
    constructor(stagehandAgent) {
        this.getPhatNguoiUseCase = new getPhatNguoi({
            browserAgent: stagehandAgent,
        });
    }
    async handleGetPhatNguoi(req, res) {
        try {
            const { plate_number, vehicle_type } = req.body;
            if (!plate_number || !vehicle_type) {
                res.status(400).json({ message: 'plate_number and vehicle_type are required' });
                return;
            }
            const result = await this.getPhatNguoiUseCase.execute({ plate_number, vehicle_type });
            if (isSuccess(result)) {
                res.status(200).json(result.data);
            }
            else {
                res.status(500).json({ message: result.error.message });
            }
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            res.status(500).json({ message: errorMessage });
        }
    }
}
//# sourceMappingURL=information-controller.js.map