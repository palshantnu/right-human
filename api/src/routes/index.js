/**
 * All routes live under /api (mounted in app.js), matching Laravel's routes/api.php.
 * Keep paths identical to the old API: the live mobile app depends on them.
 */
import { Router } from 'express';
import { health } from '../controllers/health.controller.js';
import authRoutes from './auth.routes.js';
import contactRoutes from './contact.routes.js';
import adminRoutes from './admin.routes.js';

const router = Router();

router.get('/health', health);
router.use('/', authRoutes);
router.use('/', contactRoutes);
router.use('/admin', adminRoutes);

export default router;
