/** Read ?page & ?per_page like Laravel's paginate(), with a hard upper bound. */
export function getPagination(query, { defaultPerPage = 15, maxPerPage = 100 } = {}) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const perPage = Math.min(maxPerPage, Math.max(1, Number.parseInt(query.per_page, 10) || defaultPerPage));
  return { page, perPage, offset: (page - 1) * perPage, limit: perPage };
}
