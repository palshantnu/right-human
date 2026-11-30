/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  RESPONSE FORMAT — the ONLY place that decides what JSON bodies look like.
 *  Adjust these functions to match the old Laravel API byte-for-byte; every
 *  controller, middleware and the error handler goes through them.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/** 2xx: { "status": true, "message": "...", "data": {...} } */
export function success(res, data = null, message = 'Success', statusCode = 200) {
  return res.status(statusCode).json({
    status: true,
    message,
    data,
  });
}

/** Generic error: { "status": false, "message": "..." } (+ optional extra keys). */
export function error(res, message = 'Something went wrong.', statusCode = 500, extra = undefined) {
  return res.status(statusCode).json({
    status: false,
    message,
    ...(extra ?? {}),
  });
}

/**
 * 422 exactly like Laravel's ValidationException:
 * { "message": "The email field is required. (and 1 more error)", "errors": { "email": ["..."] } }
 */
export function validationError(res, errors, message) {
  return res.status(422).json({
    message: message ?? laravelValidationMessage(errors),
    errors,
  });
}

/** Laravel's AuthenticationException body (no "status" key in Laravel). */
export function unauthenticated(res, message = 'Unauthenticated.') {
  return res.status(401).json({ message });
}

/** Laravel's AuthorizationException body. */
export function forbidden(res, message = 'This action is unauthorized.') {
  return res.status(403).json({ message });
}

/** Unknown route / missing model. */
export function notFound(res, message = 'Not Found') {
  return res.status(404).json({ message });
}

/**
 * Laravel LengthAwarePaginator::toArray() shape. Returned inside the success envelope:
 * { status, message, data: { current_page, data: [...], ..., per_page, total } }
 */
export function paginate(req, { rows, total, page, perPage }) {
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const path = `${req.protocol}://${req.get('host')}${req.baseUrl}${req.path}`.replace(/\/+$/, '');
  const pageUrl = (p) => {
    const params = new URLSearchParams(req.query);
    params.set('page', String(p));
    return `${path}?${params.toString()}`;
  };
  const from = total === 0 ? null : (page - 1) * perPage + 1;
  const to = total === 0 ? null : from + rows.length - 1;

  return {
    current_page: page,
    data: rows,
    first_page_url: pageUrl(1),
    from,
    last_page: lastPage,
    last_page_url: pageUrl(lastPage),
    links: buildLinks(page, lastPage, pageUrl),
    next_page_url: page < lastPage ? pageUrl(page + 1) : null,
    path,
    per_page: perPage,
    prev_page_url: page > 1 ? pageUrl(page - 1) : null,
    to,
    total,
  };
}

export function paginated(res, req, result, message = 'Success') {
  return success(res, paginate(req, result), message);
}

// ── helpers ──────────────────────────────────────────────────────────────────

function laravelValidationMessage(errors) {
  const messages = Object.values(errors).flat();
  if (messages.length === 0) return 'The given data was invalid.';
  const remaining = messages.length - 1;
  if (remaining === 0) return messages[0];
  return `${messages[0]} (and ${remaining} more ${remaining === 1 ? 'error' : 'errors'})`;
}

function buildLinks(page, lastPage, pageUrl) {
  const links = [{ url: page > 1 ? pageUrl(page - 1) : null, label: '&laquo; Previous', active: false }];
  for (let p = 1; p <= lastPage; p += 1) {
    // Keep the list short on huge tables, like Laravel's UrlWindow (first/last 2 + window of 3).
    const near = Math.abs(p - page) <= 3 || p <= 2 || p > lastPage - 2;
    if (near) links.push({ url: pageUrl(p), label: String(p), active: p === page });
    else if (links.at(-1).label !== '...') links.push({ url: null, label: '...', active: false });
  }
  links.push({ url: page < lastPage ? pageUrl(page + 1) : null, label: 'Next &raquo;', active: false });
  return links;
}
