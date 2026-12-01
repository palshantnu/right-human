/**
 * PHP 8.1 semantics the old controllers relied on. Used so that numbers, rounding,
 * padding, truthiness and errors behave the same as on the Laravel server.
 */
import crypto from 'node:crypto';
import { config } from '../../config/env.js';

/** Thrown where PHP would raise an error (Laravel turns it into a 500). */
export class PhpError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PhpError';
    this.statusCode = 500;
  }
}

const NUMERIC_RE = /^\s*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?\s*$/;

/** is_numeric() */
export function isNumeric(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  return typeof value === 'string' && NUMERIC_RE.test(value);
}

/** Value used in arithmetic: null/false → 0, true → 1, numeric strings → number; others throw like PHP 8. */
export function num(value) {
  if (value === null || value === undefined || value === false) return 0;
  if (value === true) return 1;
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && isNumeric(value)) return Number(value);
  throw new PhpError(`Unsupported operand types: non-numeric value "${String(value).slice(0, 30)}"`);
}

/** a / b with DivisionByZeroError */
export function div(a, b) {
  const divisor = num(b);
  if (divisor === 0) throw new PhpError('Division by zero');
  return num(a) / divisor;
}

/** round($value, $precision): half away from zero, with PHP's pre-rounding */
export function round(value, precision = 0) {
  const n = num(value);
  const factor = 10 ** precision;
  const scaled = Number((Math.abs(n) * factor).toPrecision(15));
  return (Math.sign(n) * Math.round(scaled)) / factor || 0;
}

/** str_pad($input, $length, $pad, STR_PAD_LEFT) */
export function padLeft(value, length, pad = '0') {
  return String(value).padStart(length, pad);
}

/** (int) cast */
export function toInt(value) {
  if (value === null || value === undefined || value === false) return 0;
  if (value === true) return 1;
  const n = Number.parseFloat(String(value));
  return Number.isNaN(n) ? 0 : Math.trunc(n);
}

/** PHP truthiness: "", "0", 0, null, false, [] are false */
export function truthy(value) {
  if (Array.isArray(value)) return value.length > 0;
  return !(value === null || value === undefined || value === false || value === 0 || value === '' || value === '0');
}

/** PHP 8 loose == (enough for the comparisons used by the old controllers) */
export function looseEq(a, b) {
  const nil = (v) => v === null || v === undefined;
  if (nil(a) && nil(b)) return true;
  if (nil(a) || nil(b)) {
    const other = nil(a) ? b : a;
    if (typeof other === 'boolean') return other === false;
    if (typeof other === 'number') return other === 0;
    if (typeof other === 'string') return other === '';
    if (Array.isArray(other)) return other.length === 0;
    return false;
  }
  if (typeof a === 'boolean' || typeof b === 'boolean') return truthy(a) === truthy(b);
  if (isNumeric(a) && isNumeric(b)) return Number(a) === Number(b);
  if (typeof a === 'number' || typeof b === 'number') return String(a) === String(b);
  return String(a) === String(b);
}

/** Current time as 'YYYY-MM-DD HH:MM:SS' in the app timezone (Laravel now() / date()). */
export function now(offsetMinutes = 0) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: config.legacy.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(Date.now() + offsetMinutes * 60000));
  const get = (type) => parts.find((p) => p.type === type)?.value;
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}:${get('second')}`;
}

/** md5(uniqid($prefix, true)) */
export function md5Uniqid(prefix = '') {
  const t = process.hrtime.bigint();
  const uniq = `${prefix}${(t / 1000n).toString(16).slice(-13)}.${crypto.randomInt(10_000_000, 99_999_999)}`;
  return crypto.createHash('md5').update(uniq).digest('hex');
}

/** rand($min, $max) / mt_rand */
export function rand(min, max) {
  return crypto.randomInt(min, max + 1);
}

/** json_encode() with PHP's default escaping (\/ and \uXXXX), used for values stored in the DB. */
export function jsonEncode(value) {
  return JSON.stringify(value ?? null)
    .replace(/\//g, '\\/')
    .replace(/[\u007f-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/** json_decode($string) (objects as objects; invalid → null) */
export function jsonDecode(value) {
  if (typeof value !== 'string') return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/** shuffle() */
export function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** strip_tags + trim */
export function stripTags(html) {
  return String(html ?? '').replace(/<[^>]*>/g, '').trim();
}
