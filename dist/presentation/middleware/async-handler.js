/**
 * Wrapper để handle async route handlers và tự động catch errors
 * @param fn - Async route handler function
 * @returns Express middleware function
 */
export function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
//# sourceMappingURL=async-handler.js.map