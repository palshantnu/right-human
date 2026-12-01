/**
 * Raw MySQL pool for the Laravel-compatible API.
 * Settings mirror Laravel 8 on PHP 8.1 (mysqlnd):
 *  - ints come back as numbers, DECIMAL/SUM() as strings, dates as 'YYYY-MM-DD HH:MM:SS' strings
 *  - non-strict sql_mode, exactly like Laravel's `strict => false`
 */
import mysql from 'mysql2/promise';
import { config } from './env.js';

export const legacyPool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.pass,
  database: config.db.name,
  charset: 'utf8mb4_unicode_ci',
  dateStrings: true,
  supportBigNumbers: true,
  bigNumberStrings: false,
  decimalNumbers: false,
  connectionLimit: 10,
  waitForConnections: true,
});

// Laravel (strict => false) runs this on every new connection.
// Laravel (strict => false) runs the sql_mode line on every connection. The session time zone
// must match the old MySQL server's, otherwise every TIMESTAMP shifts (see DB_TIMEZONE in .env).
legacyPool.pool.on('connection', (conn) => {
  conn.query("SET SESSION sql_mode='NO_ENGINE_SUBSTITUTION'");
  if (config.db.timezone) conn.query('SET time_zone = ?', [config.db.timezone]);
});
