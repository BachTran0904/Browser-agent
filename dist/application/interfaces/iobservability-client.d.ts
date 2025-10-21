export interface IObservabilityClient {
    createTrace(params: TraceParams): Promise<string>;
    updateTrace(traceId: string, params: Partial<TraceParams>): Promise<void>;
    createGeneration(params: GenerationParams): Promise<string>;
    updateGeneration(generationId: string, params: Partial<GenerationParams>): Promise<void>;
    createSpan(params: SpanParams): Promise<string>;
    updateSpan(spanId: string, params: Partial<SpanParams>): Promise<void>;
    flush(): Promise<void>;
    shutdown(): Promise<void>;
}
export interface TraceParams {
    id?: string;
    name: string;
    userId?: string;
    sessionId?: string;
    version?: string;
    release?: string;
    input?: any;
    output?: any;
    metadata?: Record<string, any>;
    tags?: string[];
}
export interface GenerationParams {
    id?: string;
    traceId: string;
    name: string;
    model: string;
    modelParameters?: Record<string, any>;
    input?: any;
    output?: any;
    usage?: {
        promptTokens?: number;
        completionTokens?: number;
        totalTokens?: number;
    };
    metadata?: Record<string, any>;
    startTime?: Date;
    endTime?: Date;
    level?: 'DEBUG' | 'DEFAULT' | 'WARNING' | 'ERROR';
    statusMessage?: string;
}
export interface SpanParams {
    id?: string;
    traceId: string;
    name: string;
    input?: any;
    output?: any;
    metadata?: Record<string, any>;
    startTime?: Date;
    endTime?: Date;
    level?: 'DEBUG' | 'DEFAULT' | 'WARNING' | 'ERROR';
    statusMessage?: string;
}
export interface ObservabilityConfig {
    enabled: boolean;
    secretKey?: string;
    publicKey?: string;
    host?: string;
    release?: string;
    environment?: string;
}
//# sourceMappingURL=iobservability-client.d.ts.map