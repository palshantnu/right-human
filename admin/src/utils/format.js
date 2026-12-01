/** Amounts are shown like the old Blade pages: ₹ + the number as stored (no rounding games). */
export const rupees = (value) => `₹${value ?? 0}`;

/** Old pages printed DB datetimes as-is ("2024-06-05 06:48:18"); keep that, just drop seconds noise-free. */
export const dateTime = (value) => value ?? '—';

/** Plain text from stored HTML / entities (for table previews). */
export function textOf(value) {
  if (value === null || value === undefined) return '';
  // DOMParser documents are inert (no image loads / handlers), unlike innerHTML on a live element
  const doc = new DOMParser().parseFromString(String(value), 'text/html');
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}
