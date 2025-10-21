import pino from 'pino';
import { ILogger, IStructuredLogger, LogContext } from '@/application/interfaces/ilogger';

export class PinoLogger implements IStructuredLogger {
  private logger: pino.Logger;

  constructor(options?: pino.LoggerOptions) {
    const config: pino.LoggerOptions = {
      level: process.env.LOG_LEVEL || 'info',
      ...options,
    };
    
    if (process.env.NODE_ENV === 'development') {
      config.transport = { target: 'pino-pretty', options: { colorize: true } };
    }
    
    this.logger = pino(config);
  }

  info(message: string, context?: LogContext): void {
    this.logger.info(context, message);
  }

  warn(message: string, context?: LogContext): void {
    this.logger.warn(context, message);
  }

  error(message: string, context?: LogContext): void {
    this.logger.error(context, message);
  }

  debug(message: string, context?: LogContext): void {
    this.logger.debug(context, message);
  }

  child(bindings: LogContext): IStructuredLogger {
    return new PinoLogger().withLogger(this.logger.child(bindings));
  }

  private withLogger(logger: pino.Logger): PinoLogger {
    this.logger = logger;
    return this;
  }
}

// Console fallback for development
export class ConsoleLogger implements ILogger {
  info(message: string, context?: LogContext): void {
    // eslint-disable-next-line no-console
    console.log(`[INFO] ${message}`, context ?? '');
  }

  warn(message: string, context?: LogContext): void {
    // eslint-disable-next-line no-console
    console.warn(`[WARN] ${message}`, context ?? '');
  }

  error(message: string, context?: LogContext): void {
    // eslint-disable-next-line no-console
    console.error(`[ERROR] ${message}`, context ?? '');
  }

  debug(message: string, context?: LogContext): void {
    // eslint-disable-next-line no-console
    console.debug(`[DEBUG] ${message}`, context ?? '');
  }
} 