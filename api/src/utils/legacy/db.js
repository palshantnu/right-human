/**
 * Small query helpers matching what Laravel's query builder sends to MySQL.
 * Values are always bound (never interpolated). `undefined` is sent as NULL, like PHP null.
 */
import { legacyPool } from '../../config/legacyDb.js';

const clean = (params) => params.map((v) => (v === undefined ? null : v));

/** ->get() */
export async function select(sql, params = []) {
  const [rows] = await legacyPool.query(sql, clean(params));
  return rows;
}

/** ->first() (adds LIMIT 1 like Laravel) */
export async function first(sql, params = []) {
  const rows = await select(`${sql} limit 1`, params);
  return rows[0] ?? null;
}

/** ->exists() → `select exists(...) as exists` */
export async function exists(sql, params = []) {
  const rows = await select(`select exists(${sql}) as \`exists\``, params);
  return Boolean(rows[0]?.exists);
}

/** ->count() → int. Like Laravel, replaces the select list with count(*) (works for joins). */
export async function count(sql, params = []) {
  const countSql = sql.replace(/^\s*select\s+[\s\S]*?\s+from\s+/i, 'select count(*) as aggregate from ');
  const rows = await select(countSql, params);
  return Number(rows[0]?.aggregate ?? 0);
}

/** ->sum(col): MySQL value (string for DECIMAL results) or 0 when null, like Laravel */
export async function sum(sql, params = []) {
  const rows = await select(sql, params);
  const value = rows[0]?.aggregate;
  return value === null || value === undefined ? 0 : value;
}

/** insert / insertGetId */
export async function insert(table, data) {
  const cols = Object.keys(data);
  const sql = `insert into \`${table}\` (${cols.map((c) => `\`${c}\``).join(', ')}) values (${cols.map(() => '?').join(', ')})`;
  const [result] = await legacyPool.query(sql, clean(Object.values(data)));
  return result.insertId;
}

/** ->update([...]) */
export async function update(table, data, whereSql, whereParams = []) {
  const cols = Object.keys(data);
  const sql = `update \`${table}\` set ${cols.map((c) => `\`${c}\` = ?`).join(', ')} where ${whereSql}`;
  const [result] = await legacyPool.query(sql, clean([...Object.values(data), ...whereParams]));
  return result.affectedRows;
}

/** ->delete() */
export async function remove(table, whereSql, whereParams = []) {
  const [result] = await legacyPool.query(`delete from \`${table}\` where ${whereSql}`, clean(whereParams));
  return result.affectedRows;
}
