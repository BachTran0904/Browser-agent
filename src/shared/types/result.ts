export type Result<T = unknown, E = Error> = Success<T> | Failure<E>;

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

// Helper functions to create Success and Failure instances
export function Success<T>(data: T): Success<T> {
  return {
    success: true,
    data,
  };
}

export function Failure<E>(error: E): Failure<E> {
  return {
    success: false,
    error,
  };
}

// Type guards
export function isSuccess<T, E>(result: Result<T, E>): result is Success<T> {
  return result.success === true;
}

export function isFailure<T, E>(result: Result<T, E>): result is Failure<E> {
  return result.success === false;
} 