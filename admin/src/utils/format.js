/** Amounts are shown like the old Blade pages: ₹ + the number as stored (no rounding games). */
export const rupees = (value) => `₹${value ?? 0}`;

/** Old pages printed DB datetimes as-is ("2024-06-05 06:48:18"); keep that, just drop seconds noise-free. */
export const dateTime = (value) => value ?? '—';
