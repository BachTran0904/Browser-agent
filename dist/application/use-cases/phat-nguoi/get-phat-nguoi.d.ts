import { IBrowserAgent } from '../../interfaces/ibrowser-agent';
import { Result } from '../../../shared/types/result';
export interface getPhatNguoiInput {
    plate_number: string;
    vehicle_type: string;
}
export interface getPhatNguoiOutput {
    success: boolean;
    message: string;
    plate_number: string;
    plate_color: string;
    vehicle_type: string;
    violation_date: string;
    violation_location: string;
    violation_type: string;
    status: string;
    responsible_unit: string;
    settlement_place: string;
}
export declare class getPhatNguoi {
    private browserAgent;
    constructor({ browserAgent }: {
        browserAgent: IBrowserAgent;
    });
    execute(input: getPhatNguoiInput): Promise<Result<getPhatNguoiOutput>>;
}
//# sourceMappingURL=get-phat-nguoi.d.ts.map