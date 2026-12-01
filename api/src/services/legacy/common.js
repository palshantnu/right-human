/** Shared lookups used across the old API controllers. */
import { AppError } from '../../utils/AppError.js';
import { first } from '../../utils/legacy/db.js';

/** Model::findOrFail → 404 with Laravel's ModelNotFoundException message */
export async function findOrFail(table, modelName, id, { softDeletes = false } = {}) {
  const row = await first(`select * from \`${table}\` where \`${table}\`.\`id\` = ?${softDeletes ? ` and \`${table}\`.\`deleted_at\` is null` : ''}`, [id]);
  if (!row) throw new AppError(`No query results for model [App\\Models\\${modelName}] ${id}`, 404);
  return row;
}

/** \DB::table('website_contents')->first() */
export function websiteContent() {
  return first('select * from `website_contents`');
}
