import { body, query, param, validationResult } from 'express-validator';
/**
 * Validation middleware để xử lý errors từ express-validator
 */
export function handleValidationErrors(logger) {
    return (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            const errorDetails = errors.array().map(error => ({
                field: error.type === 'field' ? error.path : error.type,
                message: error.msg,
                value: error.type === 'field' ? error.value : undefined,
            }));
            logger.warn('Request validation failed', {
                ip: req.ip,
                path: req.path,
                method: req.method,
                errors: errorDetails,
                userId: req.user?.id || 'anonymous',
            });
            return res.status(400).json({
                success: false,
                error: {
                    message: 'Validation failed',
                    code: 'VALIDATION_ERROR',
                    details: errorDetails,
                },
                timestamp: new Date().toISOString(),
            });
        }
        return next();
    };
}
/**
 * Common validation chains
 */
// Container code validation (dành cho invoice APIs)
export const validateContainerCode = () => [
    body('containerCode')
        .notEmpty()
        .withMessage('Container code is required')
        .isLength({ min: 4, max: 20 })
        .withMessage('Container code must be 4-20 characters')
        .matches(/^[A-Z0-9]+$/)
        .withMessage('Container code must contain only uppercase letters and numbers'),
];
// Tax code validation
export const validateTaxCode = () => [
    body('taxCode')
        .optional()
        .isLength({ max: 20 })
        .withMessage('Tax code must not exceed 20 characters')
        .matches(/^[A-Z0-9\s]*$/)
        .withMessage('Tax code must contain only uppercase letters, numbers, and spaces'),
];
// Amount validation
export const validateAmount = () => [
    body('targetAmount')
        .optional()
        .isNumeric()
        .withMessage('Target amount must be a number')
        .isFloat({ min: 0 })
        .withMessage('Target amount must be positive'),
];
// URL validation cho demo endpoint
export const validateUrl = () => [
    body('url')
        .optional()
        .isURL({
        require_protocol: true,
        protocols: ['http', 'https'],
    })
        .withMessage('URL must be a valid HTTP/HTTPS URL'),
];
// Task validation cho demo endpoint
export const validateTask = () => [
    body('task')
        .optional()
        .isString()
        .withMessage('Task must be a string')
        .isLength({ max: 500 })
        .withMessage('Task description must not exceed 500 characters'),
];
// API key validation
export const validateApiKey = () => [
    body('apiKey')
        .optional()
        .isLength({ min: 32, max: 64 })
        .withMessage('API key must be 32-64 characters')
        .matches(/^[a-f0-9]+$/i)
        .withMessage('API key must be hexadecimal'),
];
// Pagination validation
export const validatePagination = () => [
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer'),
    query('limit')
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage('Limit must be between 1 and 100'),
];
// ID parameter validation
export const validateId = () => [
    param('id')
        .isUUID()
        .withMessage('ID must be a valid UUID'),
];
/**
 * Comprehensive validation cho Cai Mep invoice download
 */
export const validateCaimepInvoice = () => [
    ...validateContainerCode(),
    ...validateTaxCode(),
    ...validateAmount(),
    // Additional Cai Mep specific validations
    body('portCode')
        .optional()
        .isLength({ max: 10 })
        .withMessage('Port code must not exceed 10 characters')
        .matches(/^[A-Z0-9]*$/)
        .withMessage('Port code must contain only uppercase letters and numbers'),
];
/**
 * Validation cho automation demo
 */
export const validateAutomationDemo = () => [
    ...validateUrl(),
    ...validateTask(),
    body('timeout')
        .optional()
        .isInt({ min: 1000, max: 300000 })
        .withMessage('Timeout must be between 1000ms and 300000ms (5 minutes)'),
    body('headless')
        .optional()
        .isBoolean()
        .withMessage('Headless must be a boolean'),
];
/**
 * Security-focused validation
 */
export const validateSecurityHeaders = () => [
    // Validate User-Agent
    (req, res, next) => {
        const userAgent = req.get('User-Agent');
        if (!userAgent || userAgent.length < 3) {
            return res.status(400).json({
                success: false,
                error: {
                    message: 'User-Agent header is required',
                    code: 'MISSING_USER_AGENT',
                },
                timestamp: new Date().toISOString(),
            });
        }
        return next();
    },
];
/**
 * File upload validation
 */
export const validateFileUpload = (maxSize = 10 * 1024 * 1024) => [
    // Validate file size
    (req, res, next) => {
        const contentLength = req.get('Content-Length');
        if (contentLength && parseInt(contentLength) > maxSize) {
            return res.status(413).json({
                success: false,
                error: {
                    message: `File too large. Maximum size is ${maxSize} bytes`,
                    code: 'FILE_TOO_LARGE',
                },
                timestamp: new Date().toISOString(),
            });
        }
        return next();
    },
];
/**
 * Content-Type validation
 */
export const validateContentType = (allowedTypes) => [
    (req, res, next) => {
        const contentType = req.get('Content-Type');
        if (req.method === 'POST' || req.method === 'PUT') {
            if (!contentType) {
                return res.status(400).json({
                    success: false,
                    error: {
                        message: 'Content-Type header is required',
                        code: 'MISSING_CONTENT_TYPE',
                    },
                    timestamp: new Date().toISOString(),
                });
            }
            const isAllowed = allowedTypes.some(type => contentType.toLowerCase().includes(type.toLowerCase()));
            if (!isAllowed) {
                return res.status(415).json({
                    success: false,
                    error: {
                        message: `Unsupported Content-Type. Allowed types: ${allowedTypes.join(', ')}`,
                        code: 'UNSUPPORTED_CONTENT_TYPE',
                    },
                    timestamp: new Date().toISOString(),
                });
            }
        }
        return next();
    },
];
/**
 * Custom sanitization functions
 */
export const sanitizeInput = {
    // Remove HTML tags
    stripHtml: (value) => value.replace(/<[^>]*>/g, ''),
    // Remove SQL injection patterns
    stripSql: (value) => value.replace(/('|(\\')|(;)|(\\)|(\/\*)|(\*\/)|(--)|(\||#))/g, ''),
    // Remove XSS patterns
    stripXss: (value) => value.replace(/(javascript:|on\w+\s*=|<script|<\/script>)/gi, ''),
    // Normalize whitespace
    normalizeWhitespace: (value) => value.replace(/\s+/g, ' ').trim(),
};
/**
 * Custom validation middleware factory
 */
export function createCustomValidation(validationFn, fieldName, message) {
    return (req, res, next) => {
        const value = req.body[fieldName];
        const result = validationFn(value);
        if (result === false || typeof result === 'string') {
            return res.status(400).json({
                success: false,
                error: {
                    message: typeof result === 'string' ? result : message,
                    code: 'CUSTOM_VALIDATION_ERROR',
                    field: fieldName,
                },
                timestamp: new Date().toISOString(),
            });
        }
        return next();
    };
}
/**
 * Validation middleware cho specific business rules
 */
export const validateBusinessRules = {
    // Ensure container code follows specific format
    containerCodeFormat: createCustomValidation((value) => {
        if (!value)
            return 'Container code is required';
        if (!/^[A-Z]{4}[0-9]{7}$/.test(value)) {
            return 'Container code must be in format: 4 uppercase letters followed by 7 digits';
        }
        return true;
    }, 'containerCode', 'Invalid container code format'),
    // Validate amount is within reasonable range
    reasonableAmount: createCustomValidation((value) => {
        if (value && (value < 1 || value > 1000000000)) {
            return 'Amount must be between 1 and 1,000,000,000';
        }
        return true;
    }, 'targetAmount', 'Amount is outside reasonable range'),
};
//# sourceMappingURL=validation-middleware.js.map