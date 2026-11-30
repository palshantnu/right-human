import { submitContact } from '../services/contact.service.js';
import { success } from '../utils/response.js';

/** POST /api/contact */
export async function store(req, res) {
  await submitContact(req.validated.body);
  return success(res, null, 'Thank you! Your message has been sent.', 201);
}
