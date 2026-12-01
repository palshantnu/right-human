/**
 * Minimal Laravel 8 validator for the rules the old API used, with the same messages
 * (resources/lang/en/validation.php). Returns { field: [messages] } or null.
 */
import { exists as dbExists } from '../../utils/legacy/db.js';
import { isNumeric } from '../../utils/legacy/php.js';

const attr = (field) => field.replace(/_/g, ' ');
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function phpRegexToJs(pattern) {
  const m = /^\/(.*)\/([a-z]*)$/s.exec(pattern);
  return m ? new RegExp(m[1], m[2].replace(/[^gimsuy]/g, '')) : new RegExp(pattern);
}

function isEmpty(value) {
  return value === null || value === undefined || (typeof value === 'string' && value.trim() === '') || (Array.isArray(value) && value.length === 0);
}

/** rules: { field: 'required|regex:/^[0-9]{10}$/' } */
export async function laravelValidate(data, rules) {
  const errors = {};
  for (const [field, ruleString] of Object.entries(rules)) {
    const value = data[field];
    // 'a|b|regex:/x|y/' → regex consumes the rest of the string
    const list = [];
    for (const part of ruleString.split('|')) {
      if (list.length && list[list.length - 1].startsWith('regex:') && !/\/[a-z]*$/.test(list[list.length - 1])) {
        list[list.length - 1] += `|${part}`;
      } else list.push(part);
    }
    const isNumericRule = list.includes('numeric') || list.includes('integer');
    const fail = (msg) => {
      errors[field] ??= [];
      errors[field].push(msg);
    };

    if (isEmpty(value)) {
      if (list.includes('required')) fail(`The ${attr(field)} field is required.`);
      continue; // other rules are skipped for empty, non-required values
    }

    for (const rule of list) {
      const [name, ...rest] = rule.split(':');
      const param = rest.join(':');
      switch (name) {
        case 'required':
          break;
        case 'string':
          if (typeof value !== 'string') fail(`The ${attr(field)} must be a string.`);
          break;
        case 'integer':
          if (!/^[+-]?\d+$/.test(String(value)) || typeof value === 'boolean') fail(`The ${attr(field)} must be an integer.`);
          break;
        case 'numeric':
          if (!isNumeric(value)) fail(`The ${attr(field)} must be a number.`);
          break;
        case 'email':
          if (typeof value !== 'string' || !EMAIL_RE.test(value)) fail(`The ${attr(field)} must be a valid email address.`);
          break;
        case 'digits':
          if (/[^0-9]/.test(String(value)) || String(value).length !== Number(param)) fail(`The ${attr(field)} must be ${param} digits.`);
          break;
        case 'max': {
          const size = isNumericRule && isNumeric(value) ? Number(value) : [...String(value)].length;
          if (size > Number(param)) {
            fail(isNumericRule ? `The ${attr(field)} must not be greater than ${param}.` : `The ${attr(field)} must not be greater than ${param} characters.`);
          }
          break;
        }
        case 'regex':
          if (!phpRegexToJs(param).test(String(value))) fail(`The ${attr(field)} format is invalid.`);
          break;
        case 'exists': {
          const [table, column = field] = param.split(',');
          const found = await dbExists(`select * from \`${table}\` where \`${column}\` = ?`, [value]);
          if (!found) fail(`The selected ${attr(field)} is invalid.`);
          break;
        }
        case 'unique': {
          const [table, column = field, ignoreId] = param.split(',');
          const sql = ignoreId
            ? `select * from \`${table}\` where \`${column}\` = ? and \`id\` <> ?`
            : `select * from \`${table}\` where \`${column}\` = ?`;
          const taken = await dbExists(sql, ignoreId ? [value, ignoreId] : [value]);
          if (taken) fail(`The ${attr(field)} has already been taken.`);
          break;
        }
        default:
          throw new Error(`Unsupported legacy validation rule: ${name}`);
      }
    }
  }
  return Object.keys(errors).length ? errors : null;
}

/** $request->validate(): throws a 422 { message, errors } like Laravel. */
export class LegacyValidationError extends Error {
  constructor(errors) {
    super('The given data was invalid.');
    this.errors = errors;
    this.statusCode = 422;
  }
}

export async function validateOrThrow(data, rules) {
  const errors = await laravelValidate(data, rules);
  if (errors) throw new LegacyValidationError(errors);
}
