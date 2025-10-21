// Helper functions to create Success and Failure instances
export function Success(data) {
    return {
        success: true,
        data,
    };
}
export function Failure(error) {
    return {
        success: false,
        error,
    };
}
// Type guards
export function isSuccess(result) {
    return result.success === true;
}
export function isFailure(result) {
    return result.success === false;
}
//# sourceMappingURL=result.js.map