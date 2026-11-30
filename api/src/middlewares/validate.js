/**
 * validate({ body, query, params }) with zod schemas.
 * Parsed values go to req.validated.{body,query,params} (Express 5's req.query is read-only).
 * Failures become Laravel-style 422: { message, errors: { "field": ["msg"] } } (dot notation keys).
 */
import { ValidationError } from '../utils/AppError.js';

export function validate(schemas) {
  return (req, _res, next) => {
    const errors = {};
    const validated = {};

    for (const part of ['params', 'query', 'body']) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
        continue;
      }
      for (const issue of result.error.issues) {
        const key = issue.path.length ? issue.path.join('.') : part;
        errors[key] ??= [];
        if (!errors[key].includes(issue.message)) errors[key].push(issue.message);
      }
    }

    if (Object.keys(errors).length) throw new ValidationError(errors);
    req.validated = validated;
    next();
  };
}
