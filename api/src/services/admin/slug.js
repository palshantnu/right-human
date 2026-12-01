/** SlugService::createSlug (cviebrock/eloquent-sluggable): slug of the source, made unique with -1, -2 ... */
import { select } from '../../utils/legacy/db.js';

export function slugify(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** ignoreId: the row being updated (its own slug does not count as taken). */
export async function uniqueSlug(table, column, source, { ignoreId = null, softDeletes = false } = {}) {
  const base = slugify(source) || 'item';
  const rows = await select(
    `select \`${column}\` as slug from \`${table}\` where (\`${column}\` = ? or \`${column}\` like ?)${ignoreId ? ' and id <> ?' : ''}${
      softDeletes ? ' and deleted_at is null' : ''
    }`,
    ignoreId ? [base, `${base}-%`, ignoreId] : [base, `${base}-%`],
  );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  let n = 1;
  while (taken.has(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
