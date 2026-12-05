/**
 * Public content added in Dec 2026 (new tables from migrations/001):
 *  - blog posts: GET /api/blogs, GET /api/blogs/:slug (website /blog)
 *  - product reviews: GET /api/web/products/:productId/reviews, POST (logged-in customer, waits for approval)
 */
import { AppError, ValidationError } from '../utils/AppError.js';
import { first, insert, select, update } from '../utils/legacy/db.js';
import { now } from '../utils/legacy/php.js';

const POST_FIELDS = 'id, slug, title, excerpt, image, image_alt, meta_title, meta_description, author_name, published_at, created_at, updated_at';

export function listBlogs({ limit = 100 } = {}) {
  return select(
    `select ${POST_FIELDS} from blogs where status = 1 and (published_at is null or published_at <= ?)
     order by coalesce(published_at, created_at) desc, id desc limit ?`,
    [now(), Math.min(200, Math.max(1, Number(limit) || 100))],
  );
}

export async function blogBySlug(slug) {
  const post = await first(`select ${POST_FIELDS}, content from blogs where slug = ? and status = 1 and (published_at is null or published_at <= ?)`, [
    String(slug ?? ''),
    now(),
  ]);
  if (!post) throw new AppError('Post not found.', 404);
  return post;
}

// ── reviews ──────────────────────────────────────────────────────────────────

export async function productReviews(productId, { limit = 50 } = {}) {
  const items = await select(
    `select id, name, city, rating, title, review, source, coalesce(reviewed_at, date(created_at)) as date
     from product_reviews where product_id = ? and status = 1 order by coalesce(reviewed_at, date(created_at)) desc, id desc limit ?`,
    [productId, Math.min(200, Math.max(1, Number(limit) || 50))],
  );
  const agg = await select('select rating, count(*) as n from product_reviews where product_id = ? and status = 1 group by rating', [productId]);
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let total = 0;
  let sum = 0;
  for (const r of agg) {
    breakdown[r.rating] = Number(r.n);
    total += Number(r.n);
    sum += Number(r.rating) * Number(r.n);
  }
  return { average: total ? Math.round((sum / total) * 10) / 10 : 0, count: total, breakdown, items };
}

/** One review per customer per product; sending again replaces it and it waits for approval again. */
export async function submitReview(productId, user, body) {
  const rating = Number(body?.rating);
  const review = typeof body?.review === 'string' ? body.review.trim() : '';
  const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 150) : null;
  const city = typeof body?.city === 'string' ? body.city.trim().slice(0, 120) : null;
  const errors = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = ['Choose a rating from 1 to 5 stars.'];
  if (review.length < 5) errors.review = ['Write a few words about the product.'];
  if (review.length > 2000) errors.review = ['Keep the review under 2000 characters.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);
  const product = await first('select id from products where id = ? and deleted_at is null', [productId]);
  if (!product) throw new AppError('Product not found.', 404);

  const name = (user.get?.('name') || '').trim() || 'Right Human customer';
  const existing = await first('select id from product_reviews where product_id = ? and user_id = ?', [productId, user.id]);
  const data = { rating, title: title || null, review, city: city || null, name: name.slice(0, 120), status: 0, updated_at: now() };
  if (existing) await update('product_reviews', data, 'id = ?', [existing.id]);
  else await insert('product_reviews', { ...data, product_id: productId, user_id: user.id, source: 'customer', reviewed_at: now().slice(0, 10), created_at: now() });
  return { message: 'Thank you! Your review will show after a quick check.' };
}
