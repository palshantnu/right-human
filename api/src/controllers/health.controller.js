import { sequelize } from '../models/index.js';
import { success, error } from '../utils/response.js';

/** GET /api/health — 200 when the DB is reachable, 503 otherwise. */
export async function health(_req, res) {
  const payload = { uptime: Math.round(process.uptime()), timestamp: new Date().toISOString() };
  try {
    await sequelize.query('SELECT 1');
    return success(res, { ...payload, database: 'up' }, 'OK');
  } catch {
    return error(res, 'Database unavailable', 503, { data: { ...payload, database: 'down' } });
  }
}
