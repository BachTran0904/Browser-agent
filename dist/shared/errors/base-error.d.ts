export declare abstract class BaseError extends Error {
    readonly cause?: Error | undefined;
    abstract readonly code: string;
    abstract readonly statusCode: number;
    constructor(message: string, cause?: Error | undefined);
    toJSON(): Record<string, unknown>;
}
export declare class ValidationError extends BaseError {
    readonly field?: string | undefined;
    readonly code = "VALIDATION_ERROR";
    readonly statusCode = 400;
    constructor(message: string, field?: string | undefined);
    toJSON(): Record<string, unknown>;
}
export declare class BrowserAutomationError extends BaseError {
    readonly code = "BROWSER_AUTOMATION_ERROR";
    readonly statusCode = 500;
    constructor(message: string, cause?: Error);
}
export declare class ConfigurationError extends BaseError {
    readonly code = "CONFIGURATION_ERROR";
    readonly statusCode = 500;
    constructor(message: string, cause?: Error);
}
export declare class NetworkError extends BaseError {
    readonly code = "NETWORK_ERROR";
    readonly statusCode = 503;
    constructor(message: string, cause?: Error);
}
export declare class ExtractionError extends BaseError {
    readonly code = "EXTRACTION_ERROR";
    readonly statusCode = 422;
    constructor(message: string, cause?: Error);
}
export declare class NotFoundError extends BaseError {
    readonly code = "NOT_FOUND_ERROR";
    readonly statusCode = 404;
    constructor(message: string);
}
//# sourceMappingURL=base-error.d.ts.map