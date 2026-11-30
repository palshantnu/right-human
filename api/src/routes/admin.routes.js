/** Everything under /api/admin/* requires an authenticated admin. */
import { Router } from 'express';
import * as users from '../controllers/user.controller.js';
import * as uploads from '../controllers/upload.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { requireAdmin } from '../middlewares/role.js';
import { uploadSingle, IMAGE_MIMES } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';
import { listUsersSchema } from '../validators/user.validator.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/users', validate(listUsersSchema), users.index);
router.post('/uploads', uploadSingle('file', { folder: 'uploads', mimes: IMAGE_MIMES }), uploads.store);

export default router;
