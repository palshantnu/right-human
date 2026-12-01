import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { config } from './config/env.js';
import routes from './routes/index.js';
import legacyRoutes from './routes/legacy.routes.js';
import { apiLimiter } from './middlewares/rateLimiters.js';
import { requestLogger } from './middlewares/requestLogger.js';
import { notFoundHandler } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', config.trustProxy);
  app.disable('x-powered-by');

  app.use(
    helmet({
      // Images under /storage are embedded by the website and admin on other subdomains.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      // Requests without an Origin header (mobile app, curl, server-to-server) are allowed.
      origin(origin, callback) {
        if (!origin || config.http.corsOrigins.includes(origin)) return callback(null, true);
        return callback(null, false);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With'],
      maxAge: 86400,
    }),
  );

  app.set('query parser', 'extended'); // PHP-style ?a[b]=c like $_GET
  app.use(compression());
  app.use(requestLogger);

  // Old Laravel public/ assets the mobile app loads (/public/images, /public/product, /public/videos).
  if (config.legacy.publicPath) {
    app.use('/public', express.static(config.legacy.publicPath, { index: false, dotfiles: 'deny', maxAge: '7d' }));
  }

  // Old Laravel API: parses its own body (Laravel rules), so it is mounted before the JSON parser.
  app.use('/api', legacyRoutes);

  app.use(express.json({ limit: config.http.bodyLimit }));
  app.use(express.urlencoded({ extended: true, limit: config.http.bodyLimit }));

  // Uploaded files: same URL path as Laravel's `php artisan storage:link` (/storage/...).
  app.use(
    config.storage.publicPrefix,
    express.static(config.storage.path, {
      index: false,
      dotfiles: 'deny',
      maxAge: '30d',
      setHeaders(res) {
        // Uploaded files must never execute as pages on this origin.
        res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
      },
    }),
  );

  app.use('/api', apiLimiter, routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
