/** Central error → response mapping. All bodies come from utils/response.js. */
import multer from 'multer';
import { config } from '../config/env.js';
import { AppError, ValidationError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import * as respond from '../utils/response.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (res.headersSent) {
    req.socket.destroy();
    return undefined;
  }

  if (err instanceof ValidationError) {
    return respond.validationError(res, err.errors, err.message === 'The given data was invalid.' ? undefined : err.message);
  }

  if (err instanceof multer.MulterError) {
    const field = err.field ?? 'file';
    const messages = {
      LIMIT_FILE_SIZE: `The ${field} field must not be greater than ${Math.round(config.storage.maxFileSizeBytes / 1024)} kilobytes.`,
      LIMIT_UNEXPECTED_FILE: `The ${field} field is not allowed.`,
    };
    return respond.validationError(res, { [field]: [messages[err.code] ?? err.message] });
  }

  if (err instanceof AppError) {
    if (err.statusCode === 401) return respond.unauthenticated(res, err.message);
    if (err.statusCode === 403) return respond.forbidden(res, err.message);
    if (err.statusCode === 404) return respond.notFound(res, err.message);
    if (err.statusCode >= 500) logger.error(err.message, err.stack);
    return respond.error(res, err.message, err.statusCode, err.extra);
  }

  // body-parser errors
  if (err.type === 'entity.parse.failed') return respond.error(res, 'Malformed JSON body.', 400);
  if (err.type === 'entity.too.large') return respond.error(res, 'Payload too large.', 413);

  if (err.name?.startsWith('SequelizeConnection')) {
    logger.error(`Database unavailable: ${err.message}`);
    return respond.error(res, 'Service temporarily unavailable.', 503);
  }

  logger.error(`${req.method} ${req.originalUrl} failed: ${err.message}`, err.stack);
  const message = config.isProduction ? 'Server Error' : err.message;
  return respond.error(res, message, err.status && err.status < 500 ? err.status : 500);
}
