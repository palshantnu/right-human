/**
 * Knowledge Center (F0): documents the AI may quote (FAQ, policies, business guides).
 * Only APPROVED documents are searchable by the AI. Each document is split into chunks with a
 * FULLTEXT index; a LIKE search covers short words FULLTEXT ignores.
 */
import { AppError, ValidationError, forbidden } from '../../utils/AppError.js';
import { first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { now, stripTags } from '../../utils/legacy/php.js';

export const CATEGORIES = ['faq', 'policy', 'guide', 'business', 'product', 'other'];
const STATUSES = ['draft', 'approved', 'archived'];
const CHUNK_CHARS = 1200;

const isManager = (who) => [1, 5].includes(Number(who.adminType));

/** HTML → plain text with line breaks kept */
export function toText(html) {
  return stripTags(
    String(html ?? '')
      .replace(/<\s*(br|\/p|\/li|\/h\d|\/div|\/tr)\s*\/?>/gi, '\n')
      .replace(/<li[^>]*>/gi, '\n• '),
  )
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

/** Split text into ~CHUNK_CHARS pieces on paragraph boundaries. */
export function chunk(text) {
  const parts = String(text).split(/\n/);
  const out = [];
  let cur = '';
  for (const p of parts) {
    if ((cur + '\n' + p).length > CHUNK_CHARS && cur) {
      out.push(cur.trim());
      cur = '';
    }
    if (p.length > CHUNK_CHARS) {
      for (let i = 0; i < p.length; i += CHUNK_CHARS) out.push(p.slice(i, i + CHUNK_CHARS));
    } else cur += `\n${p}`;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.length ? out : [''];
}

async function reindex(doc) {
  await remove('ai_knowledge_chunks', '`document_id` = ?', [doc.id]);
  if (doc.status !== 'approved') return;
  const pieces = chunk(doc.content);
  for (let i = 0; i < pieces.length; i += 1) {
    await insert('ai_knowledge_chunks', { document_id: doc.id, chunk_index: i, title: doc.title, content: pieces[i] });
  }
}

/** AI tool: approved knowledge matching the question. */
export async function search(q, limit = 5) {
  const text = String(q ?? '').trim().slice(0, 200);
  if (!text) return [];
  const sql =
    'select c.`id`, c.`document_id`, c.`title`, c.`content`, d.`category`, match(c.`title`, c.`content`) against (? in natural language mode) as score from `ai_knowledge_chunks` c inner join `ai_knowledge_documents` d on d.`id` = c.`document_id` and d.`status` = ? where match(c.`title`, c.`content`) against (? in natural language mode) order by score desc limit ?';
  let rows = await select(sql, [text, 'approved', text, limit]);
  if (!rows.length) {
    const words = text.split(/\s+/).filter((w) => w.length >= 2).slice(0, 5);
    if (words.length) {
      const cond = words.map(() => '(c.`title` like ? or c.`content` like ?)').join(' or ');
      rows = await select(
        `select c.\`id\`, c.\`document_id\`, c.\`title\`, c.\`content\`, d.\`category\` from \`ai_knowledge_chunks\` c inner join \`ai_knowledge_documents\` d on d.\`id\` = c.\`document_id\` and d.\`status\` = 'approved' where ${cond} limit ?`,
        [...words.flatMap((w) => [`%${w}%`, `%${w}%`]), limit],
      );
    }
  }
  return rows.map((r) => ({ document_id: r.document_id, title: r.title, category: r.category, text: r.content }));
}

// ---------- admin ----------

export async function list({ status, category, q } = {}) {
  const where = ['1 = 1'];
  const params = [];
  if (STATUSES.includes(status)) {
    where.push('d.`status` = ?');
    params.push(status);
  }
  if (CATEGORIES.includes(category)) {
    where.push('d.`category` = ?');
    params.push(category);
  }
  if (q) {
    where.push('(d.`title` like ? or d.`content` like ?)');
    params.push(`%${q}%`, `%${q}%`);
  }
  const rows = await select(
    `select d.\`id\`, d.\`title\`, d.\`category\`, d.\`source\`, d.\`status\`, left(d.\`content\`, 200) as preview, char_length(d.\`content\`) as length, d.\`updated_at\`, d.\`approved_at\`, u.\`name\` as approved_by_name from \`ai_knowledge_documents\` d left join \`users\` u on u.\`id\` = d.\`approved_by\` where ${where.join(' and ')} order by d.\`status\` = 'draft' desc, d.\`updated_at\` desc limit 500`,
    params,
  );
  const counts = await select('select `status`, count(*) as n from `ai_knowledge_documents` group by `status`');
  return { items: rows, counts: Object.fromEntries(counts.map((c) => [c.status, Number(c.n)])) };
}

export async function get(id) {
  const d = await first('select * from `ai_knowledge_documents` where `id` = ?', [id]);
  if (!d) throw new AppError('Document not found', 404);
  return d;
}

function clean(body) {
  const title = String(body.title ?? '').trim().slice(0, 255);
  const content = String(body.content ?? '').trim();
  const category = CATEGORIES.includes(body.category) ? body.category : 'guide';
  const errors = {};
  if (!title) errors.title = ['Title is required'];
  if (content.length < 20) errors.content = ['Write at least 20 characters'];
  if (content.length > 100_000) errors.content = ['Too long (max 100,000 characters)'];
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return { title, content, category };
}

export async function create(who, body) {
  const data = clean(body);
  const approve = body.status === 'approved' && isManager(who);
  const id = await insert('ai_knowledge_documents', {
    ...data,
    source: 'manual',
    status: approve ? 'approved' : 'draft',
    created_by: who.userId,
    approved_by: approve ? who.userId : null,
    approved_at: approve ? now() : null,
    created_at: now(),
    updated_at: now(),
  });
  const doc = await get(id);
  await reindex(doc);
  return doc;
}

/** Editing an approved document sends it back to draft unless a manager saves it. */
export async function save(who, id, body) {
  const doc = await get(id);
  const data = clean({ ...doc, ...body });
  const status = isManager(who) ? doc.status : 'draft';
  await update('ai_knowledge_documents', { title: data.title, content: data.content, category: data.category, status, updated_at: now() }, '`id` = ?', [id]);
  const fresh = await get(id);
  await reindex(fresh);
  return fresh;
}

export async function setStatus(who, id, status) {
  if (!isManager(who)) throw forbidden('Only a manager can approve or archive knowledge');
  if (!STATUSES.includes(status)) throw new ValidationError({ status: ['Invalid status'] });
  await get(id);
  if (status === 'approved') {
    await update('ai_knowledge_documents', { status, approved_by: who.userId, approved_at: now(), updated_at: now() }, '`id` = ?', [id]);
  } else {
    await update('ai_knowledge_documents', { status, updated_at: now() }, '`id` = ?', [id]);
  }
  const doc = await get(id);
  await reindex(doc);
  return doc;
}

/**
 * Copy the FAQ table and the policy pages into the Knowledge Center as DRAFTS (a manager reviews
 * and approves them; some old FAQ text mentions other shops). Running it again updates drafts
 * that came from the same source and leaves approved / edited ones alone.
 */
export async function importSources(who) {
  if (!isManager(who)) throw forbidden('Only a manager can import');
  const docs = [];
  const faqs = await select('select `id`, `faq_title`, `faq_desc` from `f_a_q_s` where `faq_status` = 1 and `deleted_at` is null order by `id`');
  for (const f of faqs) docs.push({ source: 'faq', source_ref: String(f.id), category: 'faq', title: toText(f.faq_title) || `FAQ ${f.id}`, content: toText(f.faq_desc) });
  const site = await first('select * from `website_contents` order by `id`');
  const policies = {
    about_us: 'About Right Human',
    privacy_policy: 'Privacy policy',
    return_policy: 'Return and refund policy',
    user_term_and_condition: 'Terms and conditions',
  };
  for (const [col, title] of Object.entries(policies)) {
    const content = toText(site?.[col]);
    if (content.length >= 20) docs.push({ source: 'policy', source_ref: col, category: 'policy', title, content });
  }
  if (site) {
    docs.push({
      source: 'policy',
      source_ref: 'contact',
      category: 'policy',
      title: 'Contact details',
      content: `Right Human contact.\nWhatsApp: +91 8000749595\nPhone: ${site.phone ?? ''}\nEmail: ${site.email ?? ''}\nAddress: ${toText(site.address)}`,
    });
  }
  let added = 0;
  let updated = 0;
  for (const d of docs) {
    if (d.content.length < 20) continue;
    const old = await first('select `id`, `status` from `ai_knowledge_documents` where `source` = ? and `source_ref` = ?', [d.source, d.source_ref]);
    if (!old) {
      await insert('ai_knowledge_documents', { ...d, status: 'draft', created_by: who.userId, created_at: now(), updated_at: now() });
      added += 1;
    } else if (old.status === 'draft') {
      await update('ai_knowledge_documents', { title: d.title, content: d.content, updated_at: now() }, '`id` = ?', [old.id]);
      updated += 1;
    }
  }
  return { added, updated, message: `${added} added, ${updated} updated as drafts. Review and approve them so the AI can use them.` };
}
