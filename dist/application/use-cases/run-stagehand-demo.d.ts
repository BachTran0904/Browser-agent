import { IBrowserAgent } from '../interfaces/ibrowser-agent';
import { ILogger } from '../interfaces/ilogger';
import { z } from 'zod';
import { Result } from '../../shared/types/result';
declare const RunStagehandDemoInputSchema: z.ZodObject<{
    searchQuery: z.ZodDefault<z.ZodOptional<z.ZodString>>;
    targetUrl: z.ZodDefault<z.ZodOptional<z.ZodString>>;
}, "strip", z.ZodTypeAny, {
    searchQuery: string;
    targetUrl: string;
}, {
    searchQuery?: string | undefined;
    targetUrl?: string | undefined;
}>;
export type RunStagehandDemoInput = z.infer<typeof RunStagehandDemoInputSchema>;
export interface RunStagehandDemoOutput {
    extractedText: string;
    searchQuery: string;
    targetUrl: string;
}
export interface RunStagehandDemoDependencies {
    browserAgent: IBrowserAgent;
    logger: ILogger;
}
export declare class RunStagehandDemoUseCase {
    private browserAgent;
    private logger;
    constructor({ browserAgent, logger }: RunStagehandDemoDependencies);
    execute(input?: Partial<RunStagehandDemoInput>): Promise<Result<RunStagehandDemoOutput>>;
}
export {};
//# sourceMappingURL=run-stagehand-demo.d.ts.map