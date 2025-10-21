import { Request, Response, NextFunction } from 'express';
import { ILogger } from '../../application/interfaces/ilogger';
/**
 * Validation middleware để xử lý errors từ express-validator
 */
export declare function handleValidationErrors(logger: ILogger): (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
/**
 * Common validation chains
 */
export declare const validateContainerCode: () => import("express-validator").ValidationChain[];
export declare const validateTaxCode: () => import("express-validator").ValidationChain[];
export declare const validateAmount: () => import("express-validator").ValidationChain[];
export declare const validateUrl: () => import("express-validator").ValidationChain[];
export declare const validateTask: () => import("express-validator").ValidationChain[];
export declare const validateApiKey: () => import("express-validator").ValidationChain[];
export declare const validatePagination: () => import("express-validator").ValidationChain[];
export declare const validateId: () => import("express-validator").ValidationChain[];
/**
 * Comprehensive validation cho Cai Mep invoice download
 */
export declare const validateCaimepInvoice: () => import("express-validator").ValidationChain[];
/**
 * Validation cho automation demo
 */
export declare const validateAutomationDemo: () => import("express-validator").ValidationChain[];
/**
 * Security-focused validation
 */
export declare const validateSecurityHeaders: () => ((req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>)[];
/**
 * File upload validation
 */
export declare const validateFileUpload: (maxSize?: number) => ((req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>)[];
/**
 * Content-Type validation
 */
export declare const validateContentType: (allowedTypes: string[]) => ((req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>)[];
/**
 * Custom sanitization functions
 */
export declare const sanitizeInput: {
    stripHtml: (value: string) => string;
    stripSql: (value: string) => string;
    stripXss: (value: string) => string;
    normalizeWhitespace: (value: string) => string;
};
/**
 * Custom validation middleware factory
 */
export declare function createCustomValidation(validationFn: (value: any) => boolean | string, fieldName: string, message: string): (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
/**
 * Validation middleware cho specific business rules
 */
export declare const validateBusinessRules: {
    containerCodeFormat: (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
    reasonableAmount: (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
};
//# sourceMappingURL=validation-middleware.d.ts.map