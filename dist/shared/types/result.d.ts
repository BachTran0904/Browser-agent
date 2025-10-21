export type Result<T, E = Error> = Success<T> | Failure<E>;
export interface Success<T> {
    success: true;
    data: T;
    error?: never;
}
export interface Failure<E> {
    success: false;
    data?: never;
    error: E;
}
export declare function Success<T>(data: T): Success<T>;
export declare function Failure<E>(error: E): Failure<E>;
export declare function isSuccess<T, E>(result: Result<T, E>): result is Success<T>;
export declare function isFailure<T, E>(result: Result<T, E>): result is Failure<E>;
//# sourceMappingURL=result.d.ts.map