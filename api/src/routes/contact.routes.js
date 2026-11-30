import { Router } from 'express';
import * as contact from '../controllers/contact.controller.js';
import { validate } from '../middlewares/validate.js';
import { contactSchema } from '../validators/contact.validator.js';

const router = Router();

router.post('/contact', validate(contactSchema), contact.store);

export default router;
