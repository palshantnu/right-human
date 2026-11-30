import { notFound } from '../utils/response.js';

/** Same wording as Laravel's NotFoundHttpException for unknown API routes. */
export function notFoundHandler(req, res) {
  return notFound(res, `The route ${req.path.replace(/^\/+/, '')} could not be found.`);
}
