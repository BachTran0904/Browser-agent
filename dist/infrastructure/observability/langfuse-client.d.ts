import Langfuse from 'langfuse-node';
import { IObservabilityClient, TraceParams, GenerationParams, SpanParams, ObservabilityConfig } from '../../application/interfaces/iobservability-client';
import { ILogger } from '../../application/interfaces/ilogger';
export declare class LangfuseClient implements IObservabilityClient {
    private langfuse;
    private enabled;
    private logger;
    constructor(config: ObservabilityConfig, logger: ILogger);
    createTrace(params: TraceParams): Promise<string>;
    updateTrace(traceId: string, params: Partial<TraceParams>): Promise<void>;
    createGeneration(params: GenerationParams): Promise<string>;
    updateGeneration(generationId: string, params: Partial<GenerationParams>): Promise<void>;
    createSpan(params: SpanParams): Promise<string>;
    updateSpan(spanId: string, params: Partial<SpanParams>): Promise<void>;
    flush(): Promise<void>;
    shutdown(): Promise<void>;
    isEnabled(): boolean;
    getClient(): Langfuse | null;
}
//# sourceMappingURL=langfuse-client.d.ts.map