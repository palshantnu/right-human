import { z } from 'zod';
import { optionalPositiveInt, optionalString } from './rules.js';

/** GET /api/admin/users?page=&per_page=&search= */
export const listUsersSchema = {
  query: z.object({
    page: optionalPositiveInt('page'),
    per_page: optionalPositiveInt('per_page'),
    search: optionalString('search', { max: 100 }),
  }),
};
