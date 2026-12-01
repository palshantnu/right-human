/**
 * All routes live under /api (mounted in app.js), matching Laravel's routes/api.php.
 * Keep paths identical to the old API: the live mobile app depends on them.
 */
import { Router } from 'express';
import { health } from '../controllers/health.controller.js';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin.routes.js';
import webRoutes from './web.routes.js';

const router = Router();

router.get('/health', health);
router.use('/', authRoutes);
router.use('/admin', adminRoutes);
router.use('/web', webRoutes);

export default router;
