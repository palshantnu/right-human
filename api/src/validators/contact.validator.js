import { z } from 'zod';
import { optionalString, requiredEmail, requiredString } from './rules.js';

/** POST /api/contact */
export const contactSchema = {
  body: z.object({
    name: requiredString('name', { max: 100 }),
    email: requiredEmail('email'),
    phone: optionalString('phone', { max: 20 }),
    subject: optionalString('subject', { max: 150 }),
    message: requiredString('message', { min: 10, max: 5000 }),
  }),
};
