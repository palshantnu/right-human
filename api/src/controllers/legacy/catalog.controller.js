/** AppController: home, product, category and search endpoints */
import { input } from '../../middlewares/legacyInput.js';
import { cartData, cartTotal, wishlistData } from '../../services/legacy/cart.service.js';
import {
  activeVariant, attributeProduct, cartExists, categoryProduct, categorywiseRows, colorProduct, flaggedProducts,
  newArrivals, similarProductRows, similarProducts, todayDeals, viewAllFlagged, viewAllNewArrivals, wishExists,
} from '../../services/legacy/catalog.service.js';
import { availableCoupans } from '../../services/legacy/coupon.service.js';
import { findOrFail } from '../../services/legacy/common.js';
import { exists, first, select } from '../../utils/legacy/db.js';
import { model, models } from '../../utils/legacy/eloquent.js';
import { div, looseEq, num, PhpError, round, shuffle, truthy } from '../../utils/legacy/php.js';

/** $_GET['key'] — a missing key is a PHP error (500) */
function getParam(req, key) {
  if (!(key in req.query)) throw new PhpError(`Undefined array key "${key}"`);
  return req.query[key];
}

/** GET /api/index?user_id= */
export async function index(req, res) {
  const userId = getParam(req, 'user_id');
  const websitecontent = await first('select `logo` from `website_contents`');

  let cartdata = [];
  let wishdata = [];
  let carttotal = '';
  if (!looseEq(userId, null)) {
    cartdata = await cartData(userId);
    wishdata = await wishlistData(userId);
    carttotal = await cartTotal(userId);
  }

  const sliders = await select(
    "select * from `website_sliders` where `banner_position` in ('0', '1', '2') and `banner_show_on` = '0' and `banner_status` = '1'",
  );
  const byPos = (p) => sliders.filter((s) => looseEq(s.banner_position, p));
  const top = byPos('0');
  const center = byPos('1');
  const bottom = byPos('2');
  if (!top.length) throw new PhpError('Undefined variable $topbanners');

  // foreach reuses $sliders, so 'slider' ends up as the last slider iterated
  const lastSlider = [...top, ...center, ...bottom].at(-1);

  const [productcategory, servicecategory, country, theme] = await Promise.all([
    select("select `id`, `cat_img`, `cat_name` from `section_categories` where `cat_status` = '1' and `cat_typ` = '0' and `section_categories`.`deleted_at` is null order by `cat_slug` asc"),
    select("select `id`, `cat_img`, `cat_name` from `section_categories` where `cat_status` = '1' and `cat_typ` = '1' and `section_categories`.`deleted_at` is null order by `cat_name` asc"),
    first("select * from `countries` where `country_status` = '1' and `countries`.`deleted_at` is null"),
    first("select * from `theme_settings` where `status` = '1'"),
  ]);

  return res.json({
    allProducts: await newArrivals(userId, { all: true }),
    status: '1',
    message: 'Index Page',
    websitedata: websitecontent,
    country: model(country, { softDeletes: true }),
    theme,
    slider: model(lastSlider),
    topbanners: top.map((s) => ({ banner: s.banner_img, link: s.product_link })),
    centerbanners: center.length ? center.map((s) => s.banner_img) : null,
    bottombanners: bottom.length ? bottom.map((s) => s.banner_img) : null,
    productcategory,
    servicecategory,
    cartdata,
    carttotal,
    wishdata,
    new_arrivals: await newArrivals(userId),
    feature_product: await flaggedProducts('featured', userId),
    best_product: await flaggedProducts('published', userId),
    todaydeal_product: await todayDeals(userId),
  });
}

/** GET /api/singleproduct/{id} */
export async function singleProduct(req, res) {
  const variant = await first("select * from `product_variants` where `id` = ? and `variant_status` = '1'", [req.params.id]);
  if (!variant) return res.json({ status: '0', message: 'data not found' });

  const gallery = [variant.gallery_img1, variant.gallery_img2, variant.gallery_img3, variant.gallery_img4];
  const product = await findOrFail('products', 'Product', variant.product_id, { softDeletes: true });
  const similar = await similarProductRows(variant.product_id);
  if (!similar.length) return res.json({ status: '0', data: variant, message: 'similar data not found' });

  const similarpro = [];
  for (const s of similar) {
    const v = await activeVariant(s.id);
    if (!v) throw new PhpError('Attempt to read property "id" on null');
    similarpro.push({
      variant_id: v.id,
      attribute_id: v.attribute_id,
      product_id: v.product_id,
      variant_name: v.variant_name,
      product_img: v.product_img,
      mrp: v.mrp,
      unit_price: v.unit_price,
      purchase_price: v.purchase_price,
      stock: v.stock,
      commission_cent: v.commission_cent,
      after_commission_price: v.after_commission_price,
    });
  }
  const coupans = await availableCoupans();
  if (!coupans.length) throw new PhpError('Undefined variable $result');
  const result = coupans.map((c) => `${product.currency ?? ''}${c.minimum_amt ?? ''}`);
  return res.json({ status: '1', data: variant, galleryimage: gallery, coupan: result, similar: similarpro, count: coupans.length });
}

/** GET /api/productdetails?variant_id=&user_id= */
export async function productDetails(req, res) {
  const userId = getParam(req, 'user_id');
  const id = getParam(req, 'variant_id');
  const variant = await first(
    'select `product_variants`.`video`, `product_variants`.`id`, `products`.`advance_amount`, `product_variants`.`attribute_id`, `product_variants`.`product_id`, `product_variants`.`variant_name`, `product_variants`.`product_img`, `product_variants`.`gallery_img1`, `product_variants`.`gallery_img2`, `product_variants`.`gallery_img3`, `product_variants`.`gallery_img4`, `product_variants`.`brand`, `product_variants`.`color`, `product_variants`.`stock`, `product_variants`.`unit_price` as `selling_price`, `product_variants`.`mrp`, (((product_variants.mrp - product_variants.unit_price) / product_variants.mrp) * 100) as discount, `products`.`description`, `product_variants`.`specifications` from `product_variants` inner join `products` on `products`.`id` = `product_variants`.`product_id` where `product_variants`.`id` = ?',
    [id],
  );
  const wishexist = !looseEq(userId, 0)
    ? await exists('select * from `add_to_wishlists` where `user_id` = ? and `variant_id` = ?', [userId, variant?.id ?? null])
    : false;

  if (!variant) {
    return res.json({ status: 0, message: 'Product Not Found', product_images: [], product: '', attribute: [], color: [], coupans: [], similar_product: [] });
  }
  await findOrFail('products', 'Product', variant.product_id, { softDeletes: true });
  return res.json({
    status: 1,
    message: 'Product Details Page',
    product_images: {
      image1: variant.product_img,
      image2: variant.gallery_img1,
      image3: variant.gallery_img2,
      image4: variant.gallery_img3,
      image5: variant.gallery_img4,
      videourl: variant.video,
    },
    product: variant,
    attribute: await attributeProduct(id, variant.product_id),
    color: await colorProduct(id, variant.product_id, variant.color),
    coupans: await availableCoupans(),
    similar_product: await similarProducts(variant.product_id, userId),
    wishexist,
  });
}

/** GET /api/showproductasvariant?user_id=&variant_id=&color_id=&attribute_id= */
export async function showProductAsVariant(req, res) {
  const userId = getParam(req, 'user_id');
  const id = getParam(req, 'variant_id');
  const colorId = getParam(req, 'color_id');
  getParam(req, 'attribute_id');
  const variant = await first(
    'select `id`, `attribute_id`, `product_id`, `variant_name`, `product_img`, `gallery_img1`, `gallery_img2`, `gallery_img3`, `gallery_img4`, `brand`, `color`, `stock`, `unit_price` as `selling_price`, `mrp`, ((unit_price+mrp * 100)/mrp) as discount, `descriptions`, `specifications` from `product_variants` where `id` = ? and `product_variants`.`deleted_at` is null',
    [id],
  );
  if (!variant) {
    return res.json({ status: 0, message: 'Product Not Found', product_images: [], product: '', attribute: [], color: [], coupans: [], similar_product: [] });
  }
  await findOrFail('products', 'Product', variant.product_id, { softDeletes: true });
  return res.json({
    status: 1,
    message: 'Product Details Page',
    product_images: {
      image1: variant.product_img,
      image2: variant.gallery_img1,
      image3: variant.gallery_img2,
      image4: variant.gallery_img3,
      image5: variant.gallery_img4,
    },
    product: variant,
    attribute: await attributeProduct(id, variant.product_id),
    color: await colorProduct(id, variant.product_id, colorId),
    coupans: await availableCoupans(),
    similar_product: await similarProducts(variant.product_id, userId),
  });
}

/** GET /api/Allcategory/{slug} */
export async function allCategory(req, res) {
  const section = await first('select * from `section_categories` where `cat_name` = ? and `section_categories`.`deleted_at` is null', [req.params.slug]);
  if (!section) throw new PhpError('Attempt to read property "id" on null');
  const data = await select('select * from `manage_sections` where `section_id` = ? and `parent_id` = 0 and `manage_sections`.`deleted_at` is null', [section.id]);
  return res.json({ cat_name: section.cat_name, status: '1', data: models(data, { softDeletes: true }) });
}

/** GET /api/Allproduct/{slug} */
export async function allProduct(req, res) {
  const section = await first('select * from `manage_sections` where `section_slug` = ? and `manage_sections`.`deleted_at` is null', [req.params.slug]);
  if (!section) throw new PhpError('Attempt to read property "id" on null');
  const products = await categorywiseRows(section.id);
  if (!products.length) return res.json({ status: true, message: 'data not found' });
  const data = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) throw new PhpError('Attempt to read property "mrp" on null');
    data.push({
      variant_id: v.id,
      attribute_id: v.attribute_id,
      product_id: v.product_id,
      variant_name: v.variant_name,
      image: v.product_img,
      mrp: v.mrp,
      selling_price: v.unit_price,
      purchase_price: v.purchase_price,
      name: v.variant_name,
      currency: '₹',
      discount: round(div((num(v.mrp) - num(v.unit_price)) * 100, v.mrp), 2),
    });
  }
  return res.json({ cat_name: section.section_slug, data, status: true, message: 'successfully' });
}

/** GET /api/categorywise/{id} → Product models */
export async function categorywise(req, res) {
  return res.json(models(await categorywiseRows(req.params.id), { softDeletes: true }));
}

/** POST /api/categoryData */
export async function categoryData(req, res) {
  const categoryId = input(req, 'id');
  const userId = input(req, 'user_id');
  const categoryType = input(req, 'category_type');
  const slider = await first('select * from `category_sliders` where `category_id` = ? and `category_type` = ?', [categoryId, categoryType]);
  let data;
  let msg;
  if (looseEq(categoryType, '1')) {
    data = await select('select `section_img`, `section_name` from `manage_sections` where `section_id` = ? and `manage_sections`.`deleted_at` is null order by `section_name` asc', [categoryId]);
    msg = 'Category Data';
  } else {
    data = await categoryProduct(userId, categoryId);
    msg = 'Product Data';
  }
  return res.json({ status: 1, message: msg, slider: model(slider), data });
}

/** GET /api/categoryProduct/{user_id}/{category_id} */
export async function categoryProductRoute(req, res) {
  return res.json(await categoryProduct(req.params.user_id, req.params.category_id));
}

/** GET /api/productSearch/{product}/{user_id?} */
export async function productSearch(req, res) {
  const term = req.params.product ?? '';
  const userId = req.params.user_id ?? '';
  if (term.length < 1) return res.json([]);
  const products = await select("select * from `products` where `name` like ? and `products`.`product_status` = '1' and `products`.`deleted_at` is null order by `products`.`id` desc", [`%${term}%`]);
  const out = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) continue;
    const color = await first('select * from `colors` where `id` = ?', [v.color]);
    let cart = 'false';
    let wish = 'false';
    if (truthy(userId)) {
      cart = (await cartExists(userId, v.product_id, v.id)) ? 'true' : 'false';
      wish = (await wishExists(userId, v.product_id, v.id)) ? 'true' : 'false';
    }
    out.push({
      id: v.id,
      attribute_id: v.attribute_id,
      product_id: v.product_id,
      variant_name: v.variant_name,
      image: v.product_img,
      gallery_img1: v.gallery_img1,
      gallery_img2: v.gallery_img2,
      gallery_img3: v.gallery_img3,
      gallery_img4: v.gallery_img4,
      mrp: v.mrp,
      selling_price: v.unit_price,
      color_code: color?.code ?? '',
      purchase_price: v.purchase_price,
      cartexist: cart,
      wishexist: wish,
    });
  }
  return res.json(out);
}

/** GET /api/viewalltodaydealProduct/{id?} */
export async function viewAllTodayDeal(req, res) {
  return res.json(await todayDeals(req.params.id ?? '', { all: true }));
}
/** GET /api/viewallfeatureProduct/{id?} */
export async function viewAllFeature(req, res) {
  return res.json(await viewAllFlagged('featured', req.params.id ?? ''));
}
/** GET /api/viewallbestProduct/{id?} */
export async function viewAllBest(req, res) {
  return res.json(await viewAllFlagged('published', req.params.id ?? ''));
}
/** GET /api/viewallnewArrival/{id?} */
export async function viewAllNewArrival(req, res) {
  return res.json(await viewAllNewArrivals(req.params.id ?? ''));
}

/** GET /api/galleryshow?user_id= */
export async function galleryShow(req, res) {
  const userId = req.query.user_id ?? '';
  const rows = await select(
    "select `products`.`id`, `products`.`name`, `products`.`currency`, `products`.`advance_amount`, `add_to_gallery`.`Title`, `add_to_gallery`.`Description`, `add_to_gallery`.`Video` from `add_to_gallery` inner join `products` on `products`.`id` = `add_to_gallery`.`product_id` where `products`.`product_status` = '1' order by `add_to_gallery`.`id` desc",
  );
  const data = [];
  for (const r of rows) {
    const v = await first('select * from `product_variants` where `product_id` = ?', [r.id]);
    if (!v) continue;
    data.push({
      id: r.id,
      Title: r.Title,
      Description: r.Description,
      Video: r.Video,
      name: r.name,
      currency: r.currency,
      image: v.product_img ?? null,
      variant_id: v.id ?? null,
      variant_name: v.variant_name ?? null,
      selling_price: v.unit_price ?? null,
      mrp: v.mrp ?? null,
      advance_amount: r.advance_amount ?? null,
      // same PHP precedence quirk as newArrival(): mrp*100/mrp
      discount: round(div(num(v.mrp ?? -num(v.unit_price)) * 100, v.mrp), 2),
      cartexist: truthy(userId) ? await cartExists(userId, r.id, v.id) : '',
      wishexist: truthy(userId) ? await wishExists(userId, r.id, v.id) : '',
    });
  }
  return res.json({ data: shuffle(data), success: true });
}
