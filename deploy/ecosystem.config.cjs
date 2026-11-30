/**
 * PM2 process file.
 *   pm2 startOrReload deploy/ecosystem.config.cjs --update-env && pm2 save
 *
 * - api: Express API (reads api/.env itself; PORT/HOST/NODE_ENV below take precedence)
 * - web: Next.js standalone server from the release folder that deploy.sh prepares
 *        (web/.release/web/server.js). Variables from web/.env are passed in here, because
 *        the standalone server does not read .env files on its own.
 */
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');

const ROOT = path.resolve(__dirname, '..');

function readEnvFile(file) {
  try {
    return parseEnv(fs.readFileSync(file, 'utf8'));
  } catch {
    return {};
  }
}

module.exports = {
  apps: [
    {
      name: 'api',
      cwd: path.join(ROOT, 'api'),
      script: 'src/server.js',
      exec_mode: 'cluster',
      instances: Number(process.env.API_INSTANCES || 2),
      max_memory_restart: '512M',
      kill_timeout: 10000,
      listen_timeout: 10000,
      time: true,
      merge_logs: true,
      env: {
        NODE_ENV: 'production',
        PORT: 5000,
        HOST: '127.0.0.1',
      },
    },
    {
      name: 'web',
      cwd: path.join(ROOT, 'web/.release/web'),
      script: 'server.js',
      exec_mode: 'cluster',
      instances: Number(process.env.WEB_INSTANCES || 1),
      max_memory_restart: '768M',
      kill_timeout: 10000,
      listen_timeout: 15000,
      time: true,
      merge_logs: true,
      env: {
        ...readEnvFile(path.join(ROOT, 'web/.env')),
        NODE_ENV: 'production',
        PORT: 3000,
        HOSTNAME: '127.0.0.1',
      },
    },
  ],
};
