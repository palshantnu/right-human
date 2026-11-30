/**
 * Reusable zod rules that produce Laravel-style messages ("The email field is required.").
 * Keep wording here so it can be aligned with the old API in one place.
 */
import { z } from 'zod';

const label = (field) => field.replace(/_/g, ' ');
const blankToUndefined = (v) => (v === '' || v === null ? undefined : v);
const trim = (v) => (typeof v === 'string' ? v.trim() : v);

export const messages = {
  required: (f) => `The ${label(f)} field is required.`,
  string: (f) => `The ${label(f)} field must be a string.`,
  email: (f) => `The ${label(f)} field must be a valid email address.`,
  max: (f, n) => `The ${label(f)} field must not be greater than ${n} characters.`,
  min: (f, n) => `The ${label(f)} field must be at least ${n} characters.`,
  integer: (f) => `The ${label(f)} field must be an integer.`,
};

const typeError = (field, kind) => (iss) => (iss.input === undefined ? messages.required(field) : messages[kind](field));

export const requiredString = (field, { min = 1, max = 255 } = {}) =>
  z.preprocess(
    (v) => blankToUndefined(trim(v)),
    z
      .string({ error: typeError(field, 'string') })
      .min(min, { error: min > 1 ? messages.min(field, min) : messages.required(field) })
      .max(max, { error: messages.max(field, max) }),
  );

export const optionalString = (field, { max = 255 } = {}) =>
  z.preprocess(
    (v) => blankToUndefined(trim(v)),
    z.string({ error: typeError(field, 'string') }).max(max, { error: messages.max(field, max) }).optional(),
  );

export const requiredEmail = (field = 'email') =>
  z.preprocess(
    (v) => blankToUndefined(trim(v)),
    z.email({ error: typeError(field, 'email') }).max(255, { error: messages.max(field, 255) }),
  );

export const optionalEmail = (field = 'email') =>
  z.preprocess(
    (v) => blankToUndefined(trim(v)),
    z.email({ error: typeError(field, 'email') }).max(255, { error: messages.max(field, 255) }).optional(),
  );

/** Password: not trimmed (spaces are significant). */
export const requiredPassword = (field = 'password', { max = 255 } = {}) =>
  z.preprocess(
    blankToUndefined,
    z.string({ error: typeError(field, 'string') }).max(max, { error: messages.max(field, max) }),
  );

export const optionalPositiveInt = (field) =>
  z.preprocess(
    blankToUndefined,
    z.coerce.number({ error: messages.integer(field) }).int({ error: messages.integer(field) }).positive({ error: messages.integer(field) }).optional(),
  );
