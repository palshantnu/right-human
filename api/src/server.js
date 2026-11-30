import { config, assertConfig } from './config/env.js';
import { connectDatabase, sequelize } from './config/database.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

// No top-level await: keeps this file loadable by PM2 cluster mode (require(esm)).
async function main() {
  assertConfig();

  try {
    await connectDatabase();
  } catch (err) {
    // Start anyway: /api/health reports the DB as down, and Sequelize reconnects on the next query.
    logger.error(`MySQL connection failed: ${err.message}`);
  }

  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    logger.info(`API listening on ${config.host}:${config.port} (${config.env})`);
  });

  // Slightly above nginx's default keepalive_timeout (75s) to avoid 502s on reused connections.
  server.keepAliveTimeout = 76_000;
  server.headersTimeout = 77_000;

  const shutdown = (signal) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await sequelize.close().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => logger.error('Unhandled rejection', reason));
}

main().catch((err) => {
  logger.error(err.message);
  process.exit(1);
});
