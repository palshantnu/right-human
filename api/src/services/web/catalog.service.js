/**
 * Website catalog (ports FrontendController: index, allproduct, allcategory, showproduct,
 * search, other_details, videos). Returns clean JSON for the Next.js site.
 * Product pages are keyed by VARIANT id, exactly like the old /product/show/{id} URLs.
 */
import { AppError } from '../../utils/AppError.js';
import { first, select } from '../../utils/legacy/db.js';
import { div, num, round } from '../../utils/legacy/php.js';
import { attributeProduct, colorProduct } from '../legacy/catalog.service.js';

const P_SOFT = '`products`.`deleted_at` is null';
const HAS_VARIANT = 'exists (select 1 from `product_variants` where product_variants.product_id = products.id)';

const discount = (v) => {
  if (v.mrp === null || v.unit_price === null || num(v.mrp) === 0) return 0;
  return round(div((num(v.mrp) - num(v.unit_price)) * 100, v.mrp), 0);
};

/** Card used in every product list */
export function toCard(product, variant) {
  return {
    variant_id: variant.id,
    product_id: product.id,
    name: product.name,
    variant_name: variant.variant_name,
    image: variant.product_img,
    mrp: num(variant.mrp),
    price: num(variant.unit_price),
    discount: discount(variant),
    stock: num(variant.stock),
    advance_amount: product.advance_amount ? num(product.advance_amount) : 0,
    currency: product.currency || '₹',
  };
}

/** products → cards with their first active variant (products without one are skipped) */
async function cardsFor(products) {
  if (!products.length) return [];
  const ids = products.map((p) => p.id);
  const variants = await select(
    `select * from \`product_variants\` where \`variant_status\` = '1' and \`product_id\` in (${ids.map(() => '?').join(',')}) order by \`id\` asc`,
    ids,
  );
  const firstByProduct = new Map();
  for (const v of variants) if (!firstByProduct.has(v.product_id)) firstByProduct.set(v.product_id, v);
  return products.filter((p) => firstByProduct.has(p.id)).map((p) => toCard(p, firstByProduct.get(p.id)));
}

const LIST_TYPES = {
  'today-deal': { where: '`products`.`today_deal` = 1', title: 'Today Deal Products' },
  featured: { where: "`products`.`featured` = '1'", title: 'Featured Products' },
  best: { where: '`products`.`published` = 1', title: 'Best Products' },
  'new-arrival': { where: '1 = 1', title: 'New Arrival' },
};

const SORTS = {
  featured: null,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  discount: (a, b) => b.discount - a.discount,
  newest: null,
};

/** /products/{type}: today-deal | featured | best | new-arrival | manage_sections.section_slug */
export async function productList({ type = 'new-arrival', q, sort = 'featured', limit = 1000 } = {}) {
  let where;
  let params = [];
  let title;
  let section = null;

  if (LIST_TYPES[type]) {
    ({ where, title } = LIST_TYPES[type]);
  } else {
    section = await first('select * from `manage_sections` where `section_slug` = ? and `manage_sections`.`deleted_at` is null', [type]);
    if (!section) throw new AppError('Category not found', 404);
    where = '`products`.`cat_id` = ?';
    params = [section.id];
    title = section.section_name;
  }
  if (q) {
    where += ' and `products`.`name` like ?';
    params.push(`%${q}%`);
  }
  const products = await select(
    `select * from \`products\` where ${HAS_VARIANT} and ${where} and \`products\`.\`product_status\` = '1' and ${P_SOFT} order by \`products\`.\`id\` desc limit ${Number(limit) || 1000}`,
    params,
  );
  const items = await cardsFor(products);
  if (SORTS[sort]) items.sort(SORTS[sort]);
  return {
    type,
    title,
    section: section && { id: section.id, name: section.section_name, slug: section.section_slug, image: section.section_img },
    items,
  };
}

/** Home page (FrontendController@index) */
export async function home() {
  const [sliders, topCategories, productCategories, featured, todayDeal, best, newArrival, videos, website] = await Promise.all([
    select("select `id`, `banner_img`, `product_link`, `banner_position` from `website_sliders` where `banner_position` in ('0','1','2') and `banner_show_on` = '1' and `banner_status` = '1' order by `id` desc"),
    select("select `manage_sections`.`id`, `manage_sections`.`section_name`, `manage_sections`.`section_slug`, `manage_sections`.`section_img` from `manage_sections` inner join `section_categories` on `section_categories`.`id` = `manage_sections`.`section_id` where `section_categories`.`cat_typ` = '0' and `manage_sections`.`section_status` = '1' and `manage_sections`.`top_category` = '1' and `manage_sections`.`deleted_at` is null order by `manage_sections`.`section_name` asc"),
    select("select `id`, `cat_name`, `cat_slug`, `cat_img` from `section_categories` where `cat_status` = '1' and `cat_typ` = '0' and `deleted_at` is null order by `cat_name` asc"),
    productList({ type: 'featured', limit: 10 }),
    productList({ type: 'today-deal', limit: 10 }),
    productList({ type: 'best', limit: 10 }),
    productList({ type: 'new-arrival', limit: 10 }),
    galleryVideos(12),
    first('select `site_name`, `logo`, `phone`, `email`, `address`, `play_store_link`, `facebook`, `instagram`, `twitter`, `youtube` from `website_contents`'),
  ]);
  return {
    sliders: sliders.map((s) => ({ id: s.id, image: s.banner_img, link: s.product_link, position: s.banner_position })),
    top_categories: topCategories.map((c) => ({ id: c.id, name: c.section_name, slug: c.section_slug, image: c.section_img })),
    product_categories: productCategories.map((c) => ({ id: c.id, name: c.cat_name, slug: c.cat_slug, image: c.cat_img })),
    featured: featured.items,
    today_deal: todayDeal.items,
    best: best.items,
    new_arrival: newArrival.items,
    videos,
    website,
  };
}

/** Header menu: product categories with their sub-sections */
export async function menu() {
  const [cats, sections] = await Promise.all([
    select("select `id`, `cat_name`, `cat_slug`, `cat_img` from `section_categories` where `cat_status` = '1' and `cat_typ` = '0' and `deleted_at` is null order by `cat_name` asc"),
    select("select `id`, `section_id`, `section_name`, `section_slug`, `section_img` from `manage_sections` where `parent_id` = 0 and `section_status` = '1' and `deleted_at` is null order by `section_name` asc"),
  ]);
  return cats.map((c) => ({
    id: c.id,
    name: c.cat_name,
    slug: c.cat_slug,
    image: c.cat_img,
    sections: sections.filter((s) => s.section_id === c.id).map((s) => ({ id: s.id, name: s.section_name, slug: s.section_slug, image: s.section_img })),
  }));
}

/** /category/{type} (FrontendController@allcategory): sub-sections of a section category */
export async function category(slug) {
  const cat = await first("select * from `section_categories` where `cat_slug` = ? and `deleted_at` is null", [slug]);
  if (!cat) throw new AppError('Category not found', 404);
  const sections = await select('select `id`, `section_name`, `section_slug`, `section_img` from `manage_sections` where `section_id` = ? and `parent_id` = 0 and `deleted_at` is null', [cat.id]);
  return {
    id: cat.id,
    name: cat.cat_name,
    slug: cat.cat_slug,
    image: cat.cat_img,
    sections: sections.map((s) => ({ id: s.id, name: s.section_name, slug: s.section_slug, image: s.section_img })),
  };
}

/** /product/show/{id} (FrontendController@showproduct) */
export async function productDetail(variantId) {
  const variant = await first('select * from `product_variants` where `id` = ?', [variantId]);
  if (!variant) throw new AppError('Product not found', 404);
  const product = await first(`select * from \`products\` where \`id\` = ? and ${P_SOFT}`, [variant.product_id]);
  if (!product) throw new AppError('Product not found', 404);

  const [attributes, colors, coupons, similar, siblings] = await Promise.all([
    attributeProduct(variant.id, product.id).catch(() => []),
    colorProduct(variant.id, product.id, variant.color).catch(() => []),
    select("select `id`, `coupan_code`, `coupan_type`, `coupan_value`, `minimum_amt` from `coupans` where `coupan_status` = '1' and `deleted_at` is null"),
    similarProducts(product),
    select("select `id`, `variant_name`, `unit_price`, `mrp`, `stock`, `product_img` from `product_variants` where `product_id` = ? and `variant_status` = '1' and `deleted_at` is null order by `id` asc", [product.id]),
  ]);

  const gallery = [variant.product_img, variant.gallery_img1, variant.gallery_img2, variant.gallery_img3, variant.gallery_img4]
    .map((file, i) => (file ? { file, folder: `images${i + 1}` } : null))
    .filter(Boolean);

  return {
    variant: {
      id: variant.id,
      name: variant.variant_name,
      price: num(variant.unit_price),
      mrp: num(variant.mrp),
      discount: discount(variant),
      stock: num(variant.stock),
      in_stock: num(variant.stock) >= 1 && String(variant.variant_status) === '1',
      image: variant.product_img,
      pdf: variant.pdf,
      video: variant.video,
      video_link: variant.video_link,
      brand: variant.brand,
      specifications: variant.specifications,
      descriptions: variant.descriptions,
      details: variant.product_details,
      gst: { sgst: variant.sgst_cent, cgst: variant.cgst_cent, igst: variant.igst_cent },
    },
    product: {
      id: product.id,
      name: product.name,
      slug: product.product_slug,
      description: product.description,
      specification_keys: product.specification_keys,
      specification_values: product.specification_values,
      shipping_amt: num(product.shipping_amt),
      shipping_duration: product.shipping_dur,
      advance_amount: product.advance_amount ? num(product.advance_amount) : 0,
      currency: product.currency || '₹',
      category_id: product.cat_id,
      meta_title: product.meta_title,
      meta_description: product.meta_description,
      meta_keywords: product.meta_keywords,
      updated_at: product.updated_at,
    },
    gallery,
    variants: siblings.map((s) => ({ id: s.id, name: s.variant_name, price: num(s.unit_price), mrp: num(s.mrp), stock: num(s.stock), image: s.product_img })),
    attributes,
    colors,
    coupons,
    similar,
  };
}

async function similarProducts(prod) {
  const chain = ['child_sub_cat_id', 'childcat_id', 'sub_sub_cat_id', 'sub_cat_id', 'cat_id'];
  const col = chain.find((c) => Number(prod[c]) !== 0);
  if (!col) return [];
  const products = await select(
    `select * from \`products\` where ${HAS_VARIANT} and \`products\`.\`id\` != ? and \`products\`.\`${col}\` = ? and \`products\`.\`product_status\` = '1' and ${P_SOFT} order by \`products\`.\`id\` desc limit 12`,
    [prod.id, prod[col]],
  );
  return cardsFor(products);
}

/** Header search suggestions (FrontendController@searchsuggestion / ajaxSearch) */
export async function suggest(q) {
  if (!q || q.length < 2) return [];
  const rows = await select(
    "select `product_variants`.`id`, `product_variants`.`variant_name`, `product_variants`.`product_img`, `product_variants`.`unit_price`, `products`.`name` from `product_variants` inner join `products` on `products`.`id` = `product_variants`.`product_id` where (`products`.`name` like ? or `product_variants`.`variant_name` like ?) and `product_variants`.`variant_status` = '1' and `products`.`product_status` = '1' and `products`.`deleted_at` is null order by `products`.`id` desc limit 8",
    [`%${q}%`, `%${q}%`],
  );
  return rows.map((r) => ({ variant_id: r.id, name: r.name, variant_name: r.variant_name, image: r.product_img, price: num(r.unit_price) }));
}

/** /videos and the home gallery (add_to_gallery) */
export async function galleryVideos(limit = 100) {
  const rows = await select(
    "select `add_to_gallery`.`id`, `add_to_gallery`.`Title`, `add_to_gallery`.`Description`, `add_to_gallery`.`Video`, `products`.`id` as `product_id`, `products`.`name` from `add_to_gallery` inner join `products` on `products`.`id` = `add_to_gallery`.`product_id` where `products`.`product_status` = '1' order by `add_to_gallery`.`id` desc limit " + Number(limit),
  );
  const variants = rows.length
    ? await select(`select \`id\`, \`product_id\` from \`product_variants\` where \`product_id\` in (${rows.map(() => '?').join(',')}) order by \`id\` asc`, rows.map((r) => r.product_id))
    : [];
  return rows.map((r) => ({
    id: r.id,
    title: r.Title,
    description: r.Description,
    video: r.Video,
    product_name: r.name,
    variant_id: variants.find((v) => v.product_id === r.product_id)?.id ?? null,
  }));
}

/** Content pages (FrontendController@other_details + policy pages) */
export async function pages() {
  const [content, faqs] = await Promise.all([
    first('select * from `website_contents` where `id` = 1'),
    select("select `id`, `faq_title`, `faq_desc` from `f_a_q_s` where `faq_status` = '1' and `deleted_at` is null order by `id` desc"),
  ]);
  return {
    about_us: content?.about_us ?? null,
    contact: { email: content?.email, phone: content?.phone, address: content?.address },
    privacy_policy: content?.privacy_policy ?? null,
    return_policy: content?.return_policy ?? null,
    terms: content?.user_term_and_condition ?? null,
    vendor_terms: content?.vendor_term_and_condition ?? null,
    social: { facebook: content?.facebook, instagram: content?.instagram, twitter: content?.twitter, youtube: content?.youtube },
    play_store_link: content?.play_store_link,
    meta: { title: content?.meta_title, description: content?.meta_description, keywords: content?.meta_keywords },
    faqs: faqs.map((f) => ({ id: f.id, question: f.faq_title, answer: f.faq_desc })),
  };
}

/** Everything the sitemap needs */
export async function sitemapEntries() {
  const [variants, sections, cats] = await Promise.all([
    select("select `product_variants`.`id`, `product_variants`.`updated_at` from `product_variants` inner join `products` on `products`.`id` = `product_variants`.`product_id` where `product_variants`.`variant_status` = '1' and `products`.`product_status` = '1' and `products`.`deleted_at` is null and `product_variants`.`deleted_at` is null"),
    select("select `section_slug` from `manage_sections` where `section_status` = '1' and `deleted_at` is null"),
    select("select `cat_slug` from `section_categories` where `cat_status` = '1' and `deleted_at` is null"),
  ]);
  return {
    products: variants.map((v) => ({ id: v.id, updated_at: v.updated_at })),
    sections: sections.map((s) => s.section_slug),
    categories: cats.map((c) => c.cat_slug),
  };
}

export async function states() {
  const rows = await select("select `state_name` from `states` where `deleted_at` is null order by `state_name` asc");
  return rows.map((r) => r.state_name);
}
