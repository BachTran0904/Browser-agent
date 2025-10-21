import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { Result } from '../../shared/types/result';
export interface get3DLoadingInput {
    web?: string;
    day_begin: string;
    day_end: string;
}
export interface get3DLoadingOutput {
    success: boolean;
    message: string;
    total_rows: string;
    rows_with_button: string;
    percentage: string;
}
export declare class Get3DLoadingUseCase {
    private account;
    private password;
    private default_web;
    private total_rows_processed;
    private rows_with_button;
    private browserAgent;
    constructor({ browserAgent }: {
        browserAgent: IBrowserAgent;
    });
    execute(input: get3DLoadingInput): Promise<Result<get3DLoadingOutput>>;
    process_rows_on_page(current_page: number): Promise<void>;
}
//# sourceMappingURL=auto-3d-loading.d.ts.map