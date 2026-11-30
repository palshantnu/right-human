import { Router } from 'express';
import * as auth from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { loginLimiter } from '../middlewares/rateLimiters.js';
import { validate } from '../middlewares/validate.js';
import { loginSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/login', loginLimiter, validate(loginSchema), auth.login);
router.post('/logout', authenticate, auth.logout);
router.get('/me', authenticate, auth.me);
router.get('/user', authenticate, auth.user);

export default router;
