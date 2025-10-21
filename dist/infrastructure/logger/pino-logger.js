import pino from 'pino';
export class PinoLogger {
    logger;
    constructor(options) {
        const config = {
            level: process.env.LOG_LEVEL || 'info',
            ...options,
        };
        if (process.env.NODE_ENV === 'development') {
            config.transport = { target: 'pino-pretty', options: { colorize: true } };
        }
        this.logger = pino(config);
    }
    info(message, context) {
        this.logger.info(context, message);
    }
    warn(message, context) {
        this.logger.warn(context, message);
    }
    error(message, context) {
        this.logger.error(context, message);
    }
    debug(message, context) {
        this.logger.debug(context, message);
    }
    child(bindings) {
        return new PinoLogger().withLogger(this.logger.child(bindings));
    }
    withLogger(logger) {
        this.logger = logger;
        return this;
    }
}
// Console fallback for development
export class ConsoleLogger {
    info(message, context) {
        // eslint-disable-next-line no-console
        console.log(`[INFO] ${message}`, context ?? '');
    }
    warn(message, context) {
        // eslint-disable-next-line no-console
        console.warn(`[WARN] ${message}`, context ?? '');
    }
    error(message, context) {
        // eslint-disable-next-line no-console
        console.error(`[ERROR] ${message}`, context ?? '');
    }
    debug(message, context) {
        // eslint-disable-next-line no-console
        console.debug(`[DEBUG] ${message}`, context ?? '');
    }
}
//# sourceMappingURL=pino-logger.js.map