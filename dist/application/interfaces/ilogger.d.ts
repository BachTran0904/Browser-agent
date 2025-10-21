export interface LogContext {
    [key: string]: unknown;
}
export interface ILogger {
    info(message: string, context?: LogContext): void;
    warn(message: string, context?: LogContext): void;
    error(message: string, context?: LogContext): void;
    debug(message: string, context?: LogContext): void;
}
export interface IStructuredLogger extends ILogger {
    child(bindings: LogContext): IStructuredLogger;
}
//# sourceMappingURL=ilogger.d.ts.map