/**
 * Throw these from services/controllers; the central error handler turns them into
 * Laravel-compatible responses through utils/response.js.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, extra = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.extra = extra;
    this.expose = statusCode < 500;
  }
}

/** 422 with Laravel's { message, errors: { field: [msg] } } body. */
export class ValidationError extends AppError {
  constructor(errors, message) {
    super(message ?? 'The given data was invalid.', 422);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

export const unauthenticated = () => new AppError('Unauthenticated.', 401);
export const forbidden = (message = 'This action is unauthorized.') => new AppError(message, 403);
export const notFound = (message = 'Not Found') => new AppError(message, 404);
