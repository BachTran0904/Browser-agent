export class BaseError extends Error {
    cause;
    constructor(message, cause) {
        super(message);
        this.cause = cause;
        this.name = this.constructor.name;
        Error.captureStackTrace(this, this.constructor);
    }
    toJSON() {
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
    field;
    code = 'VALIDATION_ERROR';
    statusCode = 400;
    constructor(message, field) {
        super(message);
        this.field = field;
    }
    toJSON() {
        return {
            ...super.toJSON(),
            field: this.field,
        };
    }
}
export class BrowserAutomationError extends BaseError {
    code = 'BROWSER_AUTOMATION_ERROR';
    statusCode = 500;
    constructor(message, cause) {
        super(message, cause);
    }
}
export class ConfigurationError extends BaseError {
    code = 'CONFIGURATION_ERROR';
    statusCode = 500;
    constructor(message, cause) {
        super(message, cause);
    }
}
export class NetworkError extends BaseError {
    code = 'NETWORK_ERROR';
    statusCode = 503;
    constructor(message, cause) {
        super(message, cause);
    }
}
export class ExtractionError extends BaseError {
    code = 'EXTRACTION_ERROR';
    statusCode = 422;
    constructor(message, cause) {
        super(message, cause);
    }
}
export class NotFoundError extends BaseError {
    code = 'NOT_FOUND_ERROR';
    statusCode = 404;
    constructor(message) {
        super(message);
    }
}
//# sourceMappingURL=base-error.js.map