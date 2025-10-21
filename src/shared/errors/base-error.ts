export abstract class BaseError extends Error {
  abstract readonly code: string;
  abstract readonly statusCode: number;
  
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON(): Record<string, unknown> {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      statusCode: this.statusCode,
      cause: this.cause?.message,
    };
  }
}

export class ValidationError extends BaseError {
  readonly code = 'VALIDATION_ERROR';
  readonly statusCode = 400;

  constructor(message: string, public readonly field?: string) {
    super(message);
  }

  toJSON(): Record<string, unknown> {
    return {
      ...super.toJSON(),
      field: this.field,
    };
  }
}

export class BrowserAutomationError extends BaseError {
  readonly code = 'BROWSER_AUTOMATION_ERROR';
  readonly statusCode = 500;

  constructor(message: string, cause?: Error) {
    super(message, cause);
  }
}

export class ConfigurationError extends BaseError {
  readonly code = 'CONFIGURATION_ERROR';
  readonly statusCode = 500;

  constructor(message: string, cause?: Error) {
    super(message, cause);
  }
}

export class NetworkError extends BaseError {
  readonly code = 'NETWORK_ERROR';
  readonly statusCode = 503;

  constructor(message: string, cause?: Error) {
    super(message, cause);
  }
}

export class ExtractionError extends BaseError {
  readonly code = 'EXTRACTION_ERROR';
  readonly statusCode = 422;

  constructor(message: string, cause?: Error) {
    super(message, cause);
  }
}

export class NotFoundError extends BaseError {
  readonly code = 'NOT_FOUND_ERROR';
  readonly statusCode = 404;

  constructor(message: string) {
    super(message);
  }
} 