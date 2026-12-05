/**
 * All routes live under /api (mounted in app.js), matching Laravel's routes/api.php.
 * Keep paths identical to the old API: the live mobile app depends on them.
 */
import { Router } from 'express';
import { health } from '../controllers/health.controller.js';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin.routes.js';
import webRoutes from './web.routes.js';
import * as content from '../services/content.service.js';
import { success } from '../utils/response.js';

const router = Router();

router.get('/health', health);

// Blog for the website (/blog). Table `blogs` (migrations/001); managed in admin → Blog.
router.get('/blogs', async (req, res) => success(res, await content.listBlogs({ limit: req.query.limit })));
router.get('/blogs/:slug', async (req, res) => success(res, await content.blogBySlug(req.params.slug)));
router.use('/', authRoutes);
router.use('/admin', adminRoutes);
router.use('/web', webRoutes);

export default router;
