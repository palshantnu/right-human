/**
 * Catalog admin: ManageSectionController (category tree with brands / attributes / specifications),
 * ProductController (product list, createProduct/storeProduct, editProduct/updateProduct, status, delete,
 * showon, metatags), stock (stockadd/Stockupdate/stockview/stockalertslist).
 */
import { AppError, ValidationError } from '../../utils/AppError.js';
import { first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { input } from './crud.js';
import { fileOf, saveUpload } from './files.js';
import { uniqueSlug } from './slug.js';

const LEVEL_NAMES = { 1: 'Category', 2: 'Sub Category', 3: 'Sub Sub Category', 4: 'Child Category', 5: 'Child Sub Category', 6: 'Child Sub Sub Category' };
const flag = (body, key) => {
  const v = input(body, key);
  return v === null || v === undefined || v === '0' || v === 0 || v === false || v === 'false' ? 0 : 1;
};
const list = (body, key) => {
  const v = body?.[key] ?? body?.[`${key}[]`];
  const arr = Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
  return arr.map((x) => String(x).trim()).filter(Boolean);
};

// ── section categories (top level) are a crud resource; the tree below them lives here ──

export async function sectionTree(sectionId) {
  const section = await first('select * from section_categories where id = ? and deleted_at is null', [sectionId]);
  if (!section) throw new AppError('Section not found.', 404);
  const nodes = await select('select * from manage_sections where section_id = ? and deleted_at is null order by id desc', [sectionId]);
  return { section, nodes, level_names: LEVEL_NAMES };
}

/** All active top categories with their section (for product forms, POS, sliders). */
export function categoryOptions() {
  return select(`select ms.id, ms.section_name, ms.section_id, ms.parent_id, ms.cat_type, sc.cat_name
    from manage_sections ms join section_categories sc on sc.id = ms.section_id
    where ms.deleted_at is null and sc.deleted_at is null order by sc.cat_name, ms.section_name`);
}

async function ancestors(node) {
  const out = [];
  let parentId = node?.parent_id;
  for (let i = 0; i < 6 && parentId && Number(parentId) !== 0; i += 1) {
    const parent = await first('select * from manage_sections where id = ?', [parentId]);
    if (!parent) break;
    out.push(parent);
    parentId = parent.parent_id;
  }
  return out;
}

export async function sectionNode(id) {
  const node = await first('select * from manage_sections where id = ? and deleted_at is null', [id]);
  if (!node) throw new AppError('Category not found.', 404);
  const ups = await ancestors(node);
  const [attributes, specifications, brands] = await Promise.all([
    select('select * from attributes where cat_id = ? and deleted_at is null', [id]),
    select('select * from specifications where cat_id = ? and deleted_at is null', [id]),
    select('select * from brands where cat_id = ? and deleted_at is null', [id]),
  ]);
  return {
    node,
    attributes,
    specifications,
    brands,
    // edit form: tax / shipping are hidden when a parent already sets them (edit_tax_applicable / edit_ship_applicable)
    inherited: {
      tax_applicable: ups.some((p) => Number(p.tax_applicable) === 1),
      ship_applicable: ups.some((p) => Number(p.ship_applicable) === 1),
      cat_close: ups.some((p) => Number(p.cat_close) === 1),
    },
  };
}

/** Defaults for a new child (createchild): inherited tax/shipping flags from the parent chain. */
export async function childDefaults(parentId) {
  const parent = await first('select * from manage_sections where id = ? and deleted_at is null', [parentId]);
  if (!parent) throw new AppError('Category not found.', 404);
  const chain = [parent, ...(await ancestors(parent))];
  return {
    parent,
    cat_type: Number(parent.cat_type) + 1,
    level_name: LEVEL_NAMES[Number(parent.cat_type) + 1] ?? 'Child Category',
    inherited: {
      tax_applicable: chain.some((p) => Number(p.tax_applicable) === 1),
      ship_applicable: chain.some((p) => Number(p.ship_applicable) === 1),
    },
  };
}

function sectionFields(body) {
  const returnProcess = flag(body, 'return_process');
  const fields = {
    section_name: input(body, 'section_name'),
    tax_applicable: flag(body, 'tax_applicable'),
    ship_applicable: flag(body, 'ship_applicable'),
    color_applicable: flag(body, 'color_applicable'),
    brand_applicable: flag(body, 'brand_applicable'),
    attribute_applicable: flag(body, 'attribute_applicable'),
    specification_applicable: flag(body, 'specification_applicable'),
    return_process: returnProcess,
    return_applicable: Number(input(body, 'returnproduct') ?? 0) ? 1 : 0,
    no_of_days: Number(input(body, 'no_of_days') ?? 0) || 0,
    section_refund: flag(body, 'section_refund'),
    refund_content: input(body, 'refund_content') ?? '',
    section_replacement: flag(body, 'section_replacement'),
    replacement_content: input(body, 'replacement_content') ?? '',
    section_exchange: flag(body, 'section_exchange'),
    exchange_content: input(body, 'exchange_content') ?? '',
    sgst: input(body, 'sgst') ?? 0,
    cgst: input(body, 'sgst') ?? 0,
    igst: input(body, 'igst') ?? 0,
    ship_amt: input(body, 'ship_amt') ?? 0,
  };
  fields.cat_close =
    fields.specification_applicable || fields.attribute_applicable || fields.brand_applicable || fields.color_applicable || returnProcess ? 1 : 0;
  return fields;
}

async function addChildren(catId, body, { onlyNewAttributes = false } = {}) {
  if (flag(body, 'brand_applicable')) {
    for (const name of list(body, 'brand_name')) {
      await insert('brands', { cat_id: catId, brand_name: name, brand_slug: await uniqueSlug('brands', 'brand_slug', name), created_at: now(), updated_at: now() });
    }
  }
  const attrKey = input(body, 'attribute_key');
  if (flag(body, 'attribute_applicable') && attrKey) {
    const existing = onlyNewAttributes ? (await select('select attribute_value from attributes where cat_id = ?', [catId])).map((r) => r.attribute_value) : [];
    for (const value of list(body, 'attribute_value')) {
      if (existing.includes(value)) continue;
      await insert('attributes', {
        cat_id: catId,
        attribute_key: attrKey,
        attribute_value: value,
        attribute_slug: await uniqueSlug('attributes', 'attribute_slug', attrKey),
        created_at: now(),
        updated_at: now(),
      });
    }
  }
  const specKey = input(body, 'specification_key');
  if (flag(body, 'specification_applicable') && specKey) {
    for (const value of list(body, 'specification_value')) {
      await insert('specifications', {
        cat_id: catId,
        specification_key: specKey,
        specification_value: value,
        specification_slug: await uniqueSlug('specifications', 'specification_slug', specKey),
        created_at: now(),
        updated_at: now(),
      });
    }
  }
}

/** store (top category: parent_id 0, cat_type 1) and createchild → store (parent_id, cat_type parent+1) */
export async function createSection(req) {
  const b = req.body;
  const sectionId = input(b, 'section_id');
  const parentId = Number(input(b, 'parent_id') ?? 0);
  const fields = sectionFields(b);
  const errors = {};
  if (!fields.section_name) errors.section_name = ['The section name field is required.'];
  if (!sectionId) errors.section_id = ['The section id field is required.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);

  let catType = 1;
  if (parentId) {
    const parent = await first('select * from manage_sections where id = ? and deleted_at is null', [parentId]);
    if (!parent) throw new ValidationError({ parent_id: ['The selected parent is invalid.'] });
    catType = Number(parent.cat_type) + 1;
  }
  if (catType === 5 && !(fields.attribute_applicable || fields.brand_applicable)) {
    throw new ValidationError({ attribute_applicable: ['Please fill Attribute is required!'] }, 'Please fill Attribute is required!');
  }
  const dup = await first('select id from manage_sections where section_name = ? and section_id = ? and parent_id = ? and deleted_at is null', [
    fields.section_name,
    sectionId,
    parentId,
  ]);
  if (dup) throw new ValidationError({ section_name: [`${fields.section_name} Already Exist!`] }, `${fields.section_name} Already Exist!`);

  const img = fileOf(req, 'section_img');
  const id = await insert('manage_sections', {
    ...fields,
    section_slug: await uniqueSlug('manage_sections', 'section_slug', fields.section_name),
    section_img: img ? await saveUpload(img, 'images/sections/category', { field: 'section_img', maxBytes: 2048 * 1024 }) : '',
    section_id: sectionId,
    parent_id: parentId,
    cat_type: catType,
    section_status: 1,
    created_at: now(),
    updated_at: now(),
  });
  await addChildren(id, b);
  return { id, message: 'Section saved successfully!' };
}

export async function updateSection(id, req) {
  const node = await first('select * from manage_sections where id = ? and deleted_at is null', [id]);
  if (!node) throw new AppError('Category not found.', 404);
  const b = req.body;
  const fields = sectionFields(b);
  if (!fields.section_name) throw new ValidationError({ section_name: ['The section name field is required.'] });
  if (Number(node.cat_type) === 5) fields.cat_close = 1;
  const img = fileOf(req, 'section_img');
  if (img) fields.section_img = await saveUpload(img, 'images/sections/category', { field: 'section_img', maxBytes: 2048 * 1024 });
  fields.section_slug = await uniqueSlug('manage_sections', 'section_slug', fields.section_name, { ignoreId: id });
  delete fields.return_applicable; // the old update form did not send it separately from "returnproduct"
  fields.return_applicable = Number(input(b, 'returnproduct') ?? 0) ? 1 : 0;
  await update('manage_sections', { ...fields, updated_at: now() }, 'id = ?', [id]);
  await addChildren(id, b, { onlyNewAttributes: true });
  return { message: 'Section saved successfully!' };
}

export async function sectionStatus(id, status) {
  if (!['0', '1'].includes(String(status))) throw new ValidationError({ status: ['The selected status is invalid.'] });
  await update('manage_sections', { section_status: Number(status) }, 'id = ?', [id]);
  return { message: 'Category update successfully!' };
}

/** destroy: the category row and the products filed directly under it (with their variants), like before. */
export async function deleteSection(id) {
  const node = await first('select id from manage_sections where id = ?', [id]);
  if (!node) throw new AppError('Category not found.', 404);
  const children = await first('select count(*) as n from manage_sections where parent_id = ? and deleted_at is null', [id]);
  if (Number(children.n) > 0) throw new AppError('Delete the sub categories first.', 422);
  await remove('manage_sections', 'id = ?', [id]);
  const products = await select('select id from products where cat_id = ?', [id]);
  for (const p of products) await remove('product_variants', 'product_id = ?', [p.id]);
  await remove('products', 'cat_id = ?', [id]);
  return { message: 'Category delete successfully!' };
}

/** specificationdestroy / attributedestroy / branddestroy (soft deletes, like the models). */
export async function deleteSectionChild(kind, id) {
  const table = { specification: 'specifications', attribute: 'attributes', brand: 'brands' }[kind];
  if (!table) throw new AppError('Not Found', 404);
  await update(table, { deleted_at: now() }, 'id = ?', [id]);
  if (kind === 'attribute') await remove('product_colors', 'attribute_id = ?', [id]);
  return { message: 'Deleted' };
}

// ── products ─────────────────────────────────────────────────────────────────

export async function listProducts({ q = '', page = 1, perPage = 25 }) {
  const where = ['p.deleted_at is null'];
  const params = [];
  if (q) {
    where.push('(p.name like ? or p.id = ?)');
    params.push(`%${q}%`, Number(q) || 0);
  }
  const whereSql = `where ${where.join(' and ')}`;
  const total = Number((await first(`select count(*) as n from products p ${whereSql}`, params)).n);
  const rows = await select(
    `select p.id, p.name, p.product_status, p.featured, p.today_deal, p.published, p.meta_title, p.meta_keywords, p.meta_description,
       p.advance_amount, p.cat_id, p.super_cat_id, sc.cat_name, ms.section_name,
       (select coalesce(sum(v.stock), 0) from product_variants v where v.product_id = p.id and v.deleted_at is null) as product_stock,
       (select count(*) from product_variants v where v.product_id = p.id and v.deleted_at is null) as total_variant,
       (select v.product_img from product_variants v where v.product_id = p.id order by v.id limit 1) as product_img,
       (select v.unit_price from product_variants v where v.product_id = p.id order by v.id limit 1) as unit_price,
       (select v.mrp from product_variants v where v.product_id = p.id order by v.id limit 1) as mrp,
       (select v.id from product_variants v where v.product_id = p.id order by v.id limit 1) as variant_id
     from products p
     left join section_categories sc on sc.id = p.super_cat_id
     left join manage_sections ms on ms.id = p.cat_id
     ${whereSql} order by p.id desc limit ? offset ?`,
    [...params, perPage, (page - 1) * perPage],
  );
  return { rows, total, page, perPage };
}

/** Light list for selects (POS, gallery, stock, deeplinking): product + its first variant. */
export function productOptions() {
  return select(`select p.id, p.name, p.cat_id, p.advance_amount, v.id as variant_id, v.unit_price, v.mrp, v.stock
    from products p join product_variants v on v.id = (select min(id) from product_variants where product_id = p.id)
    where p.deleted_at is null order by p.name`);
}

export async function productDetail(id) {
  const product = await first('select * from products where id = ?', [id]);
  if (!product) throw new AppError('Product not found.', 404);
  const variant = await first('select * from product_variants where product_id = ? order by id', [id]);
  return { product, variant };
}

const IMAGE_COLUMNS = ['product_img', 'gallery_img1', 'gallery_img2', 'gallery_img3', 'gallery_img4'];

function productInput(body) {
  const v = (k) => input(body, k);
  const errors = {};
  const need = {
    super_category: 'super category',
    category: 'category',
    product_name: 'product name',
    mrp: 'mrp',
    cp: 'cp',
    stock: 'stock',
    shippingAmount: 'shipping amount',
    partialAmount: 'partial amount',
    shippingDuration: 'shipping duration',
    description: 'description',
  };
  for (const [k, label] of Object.entries(need)) if (v(k) === null || v(k) === undefined) errors[k] = [`The ${label} field is required.`];
  for (const k of ['mrp', 'cp', 'shippingAmount', 'partialAmount']) {
    if (!errors[k] && !Number.isFinite(Number(v(k)))) errors[k] = [`The ${need[k]} must be a number.`];
  }
  if (!errors.stock && !/^-?\d+$/.test(String(v('stock')))) errors.stock = ['The stock must be an integer.'];
  const yt = v('youtube_url');
  if (yt && !/^https?:\/\/\S+$/i.test(yt)) errors.youtube_url = ['The youtube url must be a valid URL.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);
  return {
    product: {
      super_cat_id: Number(v('super_category')),
      cat_id: Number(v('category')),
      name: v('product_name'),
      advance_amount: v('partialAmount'),
      shipping_amt: Number(v('shippingAmount')),
      shipping_dur: Number.parseInt(v('shippingDuration'), 10) || 0,
      description: v('description'),
      product_status: 1,
    },
    variant: {
      variant_name: v('product_name'),
      mrp: Number(v('mrp')),
      unit_price: Number(v('cp')),
      stock: Number(v('stock')),
      variant_status: 1,
      attribute_id: 1,
      video: yt ?? null,
    },
  };
}

async function productFiles(req, previous) {
  const out = {};
  for (let i = 1; i <= 5; i += 1) {
    const file = fileOf(req, `image${i}`);
    if (file) out[IMAGE_COLUMNS[i - 1]] = await saveUpload(file, `product/images${i}`, { field: `image${i}` });
    else if (!previous) out[IMAGE_COLUMNS[i - 1]] = null;
  }
  const pdf = fileOf(req, 'pdf');
  if (pdf) out.pdf = await saveUpload(pdf, 'product/pdf', { kind: 'pdf', field: 'pdf' });
  else if (!previous) out.pdf = null;
  return out;
}

/** storeProduct: one product + one variant (the flow the old panel actually used). */
export async function createProduct(req) {
  const { product, variant } = productInput(req.body);
  const files = await productFiles(req, null);
  const id = await insert('products', {
    ...product,
    sub_cat_id: 0,
    sub_sub_cat_id: 0,
    childcat_id: 0,
    child_sub_cat_id: 0,
    vendor_id: 0,
    total_stock: 0,
    product_slug: await uniqueSlug('products', 'product_slug', product.name),
    created_at: now(),
    updated_at: now(),
  });
  const variantId = await insert('product_variants', { product_id: id, ...variant, ...files, purchase_price: 0 });
  return { id, variant_id: variantId, message: 'Product added successfully' };
}

export async function updateProduct(id, req) {
  const existing = await first('select id from products where id = ?', [id]);
  if (!existing) throw new AppError('Product not found.', 404);
  const { product, variant } = productInput(req.body);
  const files = await productFiles(req, true);
  await update('products', { ...product, updated_at: now() }, 'id = ?', [id]);
  await update('product_variants', { ...variant, ...files }, 'product_id = ?', [id]);
  return { message: 'Product update successfully' };
}

export async function productStatus(id, status) {
  if (!['0', '1'].includes(String(status))) throw new ValidationError({ status: ['The selected status is invalid.'] });
  await update('products', { product_status: Number(status), updated_at: now() }, 'id = ?', [id]);
  return { message: 'Status Update Successfully' };
}

export async function deleteProduct(id) {
  await remove('products', 'id = ?', [id]);
  await remove('product_variants', 'product_id = ?', [id]);
  return { message: 'Product Delete Successfully' };
}

export async function productShowOn(id, body) {
  await update('products', { featured: flag(body, 'featured'), published: flag(body, 'published'), today_deal: flag(body, 'today_deal'), updated_at: now() }, 'id = ?', [id]);
  return { message: 'Update Successfully' };
}

export async function productMeta(id, body) {
  await update(
    'products',
    { meta_title: input(body, 'meta_title') ?? null, meta_keywords: input(body, 'meta_keywords') ?? null, meta_description: input(body, 'meta_description') ?? null, updated_at: now() },
    'id = ?',
    [id],
  );
  return { message: 'Meta Tags Update Successfully' };
}

// ── stock ────────────────────────────────────────────────────────────────────

/** Stockupdate: adds quantity to the product's first variant. */
export async function addStock(body) {
  const productId = input(body, 'product_id');
  const qty = Number(input(body, 'quantity'));
  if (!productId) throw new ValidationError({ product_id: ['The product field is required.'] });
  if (!Number.isFinite(qty)) throw new ValidationError({ quantity: ['The quantity must be a number.'] });
  const variant = await first('select * from product_variants where product_id = ? order by id', [productId]);
  if (variant) await update('product_variants', { stock: Math.max(0, Number(variant.stock) + qty) }, 'id = ?', [variant.id]);
  return { message: 'Stock updated successfully!' };
}

export function stockAlerts() {
  return select(
    'select stock_alerts.*, products.name as product_name from stock_alerts join products on stock_alerts.product_id = products.id order by stock_alerts.id desc',
  );
}

/** Active sections for selects (product form, POS) — readable by any admin. */
export function sectionOptions() {
  return select('select id, cat_name, cat_typ from section_categories where deleted_at is null order by cat_name');
}
