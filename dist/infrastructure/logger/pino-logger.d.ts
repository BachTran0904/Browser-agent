import pino from 'pino';
import { ILogger, IStructuredLogger, LogContext } from '../../application/interfaces/ilogger';
export declare class PinoLogger implements IStructuredLogger {
    private logger;
    constructor(options?: pino.LoggerOptions);
    info(message: string, context?: LogContext): void;
    warn(message: string, context?: LogContext): void;
    error(message: string, context?: LogContext): void;
    debug(message: string, context?: LogContext): void;
    child(bindings: LogContext): IStructuredLogger;
    private withLogger;
}
export declare class ConsoleLogger implements ILogger {
    info(message: string, context?: LogContext): void;
    warn(message: string, context?: LogContext): void;
    error(message: string, context?: LogContext): void;
    debug(message: string, context?: LogContext): void;
}
//# sourceMappingURL=pino-logger.d.ts.map