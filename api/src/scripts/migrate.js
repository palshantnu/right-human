/**
 * Runs api/migrations/*.sql in name order, once each (recorded in `rh_migrations`).
 * Usage: npm run migrate -w api   (deploy.sh runs it before reloading the API)
 * The files only ADD tables; nothing in the old Laravel tables is changed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { config } from '../config/env.js';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../migrations');

const conn = await mysql.createConnection({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.pass,
  database: config.db.name,
  multipleStatements: true,
});

try {
  await conn.query(`CREATE TABLE IF NOT EXISTS rh_migrations (
    name varchar(190) NOT NULL PRIMARY KEY,
    ran_at timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
  const [rows] = await conn.query('SELECT name FROM rh_migrations');
  const done = new Set(rows.map((r) => r.name));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
  let ran = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    console.log(`migrate: ${file}`);
    await conn.query(fs.readFileSync(path.join(dir, file), 'utf8'));
    await conn.query('INSERT INTO rh_migrations (name) VALUES (?)', [file]);
    ran += 1;
  }
  console.log(ran ? `migrate: ${ran} file(s) applied` : 'migrate: up to date');
} finally {
  await conn.end();
}
