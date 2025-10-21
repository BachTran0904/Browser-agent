import Langfuse from 'langfuse-node';
export class LangfuseClient {
    langfuse = null;
    enabled;
    logger;
    constructor(config, logger) {
        this.enabled = config.enabled;
        this.logger = logger;
        if (this.enabled && config.secretKey && config.publicKey) {
            try {
                const langfuseConfig = {
                    secretKey: config.secretKey,
                    publicKey: config.publicKey,
                };
                if (config.host) {
                    langfuseConfig.baseUrl = config.host;
                }
                if (config.release) {
                    langfuseConfig.release = config.release;
                }
                if (config.environment) {
                    langfuseConfig.environment = config.environment;
                }
                this.langfuse = new Langfuse(langfuseConfig);
                this.logger.info('Langfuse client initialized successfully');
            }
            catch (error) {
                this.logger.error('Failed to initialize Langfuse client', { error });
                this.enabled = false;
            }
        }
        else {
            this.logger.warn('Langfuse disabled or missing configuration');
        }
    }
    async createTrace(params) {
        if (!this.enabled || !this.langfuse) {
            return params.id || 'disabled';
        }
        try {
            const traceParams = {
                name: params.name,
            };
            if (params.id)
                traceParams.id = params.id;
            if (params.userId)
                traceParams.userId = params.userId;
            if (params.sessionId)
                traceParams.sessionId = params.sessionId;
            if (params.version)
                traceParams.version = params.version;
            if (params.release)
                traceParams.release = params.release;
            if (params.input)
                traceParams.input = params.input;
            if (params.output)
                traceParams.output = params.output;
            if (params.metadata)
                traceParams.metadata = params.metadata;
            if (params.tags)
                traceParams.tags = params.tags;
            const trace = this.langfuse.trace(traceParams);
            return trace.id;
        }
        catch (error) {
            this.logger.error('Failed to create trace', { error });
            return params.id || 'error';
        }
    }
    async updateTrace(traceId, params) {
        if (!this.enabled || !this.langfuse) {
            return;
        }
        try {
            const trace = this.langfuse.trace({
                id: traceId,
                ...params,
            });
            trace.update(params);
        }
        catch (error) {
            this.logger.error('Failed to update trace', { error });
        }
    }
    async createGeneration(params) {
        if (!this.enabled || !this.langfuse) {
            return params.id || 'disabled';
        }
        try {
            const trace = this.langfuse.trace({ id: params.traceId });
            const generationParams = {
                name: params.name,
                model: params.model,
            };
            if (params.id)
                generationParams.id = params.id;
            if (params.modelParameters)
                generationParams.modelParameters = params.modelParameters;
            if (params.input)
                generationParams.input = params.input;
            if (params.output)
                generationParams.output = params.output;
            if (params.usage)
                generationParams.usage = params.usage;
            if (params.metadata)
                generationParams.metadata = params.metadata;
            if (params.startTime)
                generationParams.startTime = params.startTime;
            if (params.endTime)
                generationParams.endTime = params.endTime;
            if (params.level)
                generationParams.level = params.level;
            if (params.statusMessage)
                generationParams.statusMessage = params.statusMessage;
            const generation = trace.generation(generationParams);
            return generation.id;
        }
        catch (error) {
            this.logger.error('Failed to create generation', { error });
            return params.id || 'error';
        }
    }
    async updateGeneration(generationId, params) {
        if (!this.enabled || !this.langfuse) {
            return;
        }
        try {
            const trace = this.langfuse.trace({ id: params.traceId });
            const generation = trace.generation({ id: generationId });
            generation.update(params);
        }
        catch (error) {
            this.logger.error('Failed to update generation', { error });
        }
    }
    async createSpan(params) {
        if (!this.enabled || !this.langfuse) {
            return params.id || 'disabled';
        }
        try {
            const trace = this.langfuse.trace({ id: params.traceId });
            const spanParams = {
                name: params.name,
            };
            if (params.id)
                spanParams.id = params.id;
            if (params.input)
                spanParams.input = params.input;
            if (params.output)
                spanParams.output = params.output;
            if (params.metadata)
                spanParams.metadata = params.metadata;
            if (params.startTime)
                spanParams.startTime = params.startTime;
            if (params.endTime)
                spanParams.endTime = params.endTime;
            if (params.level)
                spanParams.level = params.level;
            if (params.statusMessage)
                spanParams.statusMessage = params.statusMessage;
            const span = trace.span(spanParams);
            return span.id;
        }
        catch (error) {
            this.logger.error('Failed to create span', { error });
            return params.id || 'error';
        }
    }
    async updateSpan(spanId, params) {
        if (!this.enabled || !this.langfuse) {
            return;
        }
        try {
            const trace = this.langfuse.trace({ id: params.traceId });
            const span = trace.span({ id: spanId });
            span.update(params);
        }
        catch (error) {
            this.logger.error('Failed to update span', { error });
        }
    }
    async flush() {
        if (!this.enabled || !this.langfuse) {
            return;
        }
        try {
            await this.langfuse.flushAsync();
        }
        catch (error) {
            this.logger.error('Failed to flush Langfuse', { error });
        }
    }
    async shutdown() {
        if (!this.enabled || !this.langfuse) {
            return;
        }
        try {
            await this.langfuse.shutdownAsync();
        }
        catch (error) {
            this.logger.error('Failed to shutdown Langfuse', { error });
        }
    }
    // Utility method to check if Langfuse is enabled
    isEnabled() {
        return this.enabled && this.langfuse !== null;
    }
    // Get the underlying Langfuse client if needed
    getClient() {
        return this.langfuse;
    }
}
//# sourceMappingURL=langfuse-client.js.map