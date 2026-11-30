/**
 * Serialization rules that mirror Laravel's JSON output.
 * Laravel 7+ serializes dates as "2024-01-31T10:15:00.000000Z".
 */
export function laravelDate(value) {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().replace(/\.(\d{3})Z$/, '.$1000Z');
}

/** Convert all Date values of a plain object to Laravel's date format (shallow). */
export function serializeDates(obj) {
  const out = { ...obj };
  for (const [key, value] of Object.entries(out)) {
    if (value instanceof Date) out[key] = laravelDate(value);
  }
  return out;
}
