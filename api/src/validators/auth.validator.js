import { z } from 'zod';
import { optionalEmail, optionalString, requiredPassword } from './rules.js';

/** POST /api/login — email OR phone + password. */
export const loginSchema = {
  body: z
    .object({
      email: optionalEmail('email'),
      phone: optionalString('phone', { max: 20 }),
      password: requiredPassword('password'),
    })
    .refine((data) => Boolean(data?.email || data?.phone), {
      path: ['email'],
      error: 'The email field is required when phone is not present.',
      when: () => true,
    }),
};
