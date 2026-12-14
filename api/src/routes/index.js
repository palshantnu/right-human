/**
 * All routes live under /api (mounted in app.js), matching Laravel's routes/api.php.
 * Keep paths identical to the old API: the live mobile app depends on them.
 */
import { Router } from 'express';
import { health } from '../controllers/health.controller.js';
import authRoutes from './auth.routes.js';
import adminRoutes from './admin.routes.js';
import webRoutes from './web.routes.js';
import aiRoutes from './ai.routes.js';
import * as content from '../services/content.service.js';
import { myReferral } from '../services/referral.service.js';
import * as appVersion from '../services/appVersion.service.js';
import { success } from '../utils/response.js';

const router = Router();

router.get('/health', health);

// Blog for the website (/blog). Table `blogs` (migrations/001); managed in admin → Blog.
router.get('/blogs', async (req, res) => success(res, await content.listBlogs({ limit: req.query.limit })));
// New mobile app: "Refer & Earn" for partners. The app only has the user id (like every old app endpoint),
// so this returns the same data the partner sees on the website; null for normal customers.
router.get('/app/referral/:userId', async (req, res) => success(res, await myReferral(Number(req.params.userId) || 0)));
// New mobile app: update popup. ?platform=android|ios&version=2.0.0 → { update, force, store_url, message }.
router.get('/app/version', async (req, res) => success(res, await appVersion.check({ platform: String(req.query.platform || ''), version: String(req.query.version || '') })));
router.get('/blogs/:slug', async (req, res) => success(res, await content.blogBySlug(req.params.slug)));
router.use('/', authRoutes);
router.use('/admin', adminRoutes);
router.use('/web', webRoutes);
router.use('/ai', aiRoutes);

export default router;
