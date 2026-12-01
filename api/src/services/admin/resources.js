/**
 * Simple old-panel modules on the generic engine (crud.js). Each entry notes the old controller it replaces.
 * perm: rolepermission keys (any); types: users.type allowed (default: any admin with the perm).
 */
import { AppError, ValidationError } from '../../utils/AppError.js';
import { exists, first, remove, select, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { logger } from '../../utils/logger.js';
import { config } from '../../config/env.js';
import { sendToTopic } from '../legacy/firebase.service.js';
import { input } from './crud.js';
import { uniqueSlug } from './slug.js';

export const RESOURCES = {
  // FAQSController
  faqs: {
    title: 'FAQ',
    table: 'f_a_q_s',
    perm: ['faqs'],
    timestamps: true,
    status: 'faq_status',
    fields: {
      faq_title: { required: true, label: 'title' },
      faq_desc: { required: true, label: 'description' },
    },
    messages: { created: 'Data Saved Successfully', updated: 'Data Updated Successfully', deleted: 'Data Deleted Successfully', status: 'Status Updated Successfully' },
  },

  // WebsiteSliderController
  'website-sliders': {
    title: 'Slider',
    table: 'website_sliders',
    perm: ['websiteslider'],
    timestamps: true,
    status: 'banner_status',
    fields: {
      banner_img: { type: 'image', dir: 'images/sliders', required: true, label: 'image' },
      banner_type: { type: 'int', options: [0, 1], required: true, label: 'type' },
      banner_position: { type: 'int', options: [0, 1, 2], required: true, label: 'position' },
      banner_show_on: { type: 'int', options: [0, 1], required: true, label: 'show on' },
      product_link: { from: 'link', label: 'link' },
    },
    beforeCreate: (data) => ({ ...data, banner_status: 1 }),
    messages: { created: 'Saved successfully!', updated: 'Slider updated successfully!', deleted: 'Banner delete successfully!', status: 'Banner Status update successfully!' },
  },



  // AdminGalleryController (YouTube videos per product)
  gallery: {
    title: 'Video',
    table: 'add_to_gallery',
    perm: ['gallery'],
    status: 'status',
    fields: {
      Title: { required: true, from: 'title', label: 'title' },
      Description: { required: true, from: 'description', label: 'description' },
      Video: { required: true, from: 'youtube_url', label: 'youtube url' },
      product_id: { type: 'int', required: true, from: 'Product', label: 'product' },
    },
    list: () =>
      select('select g.*, p.name as product_name from add_to_gallery g left join products p on p.id = g.product_id order by g.id desc'),
    beforeCreate: checkGallery,
    beforeUpdate: checkGallery,
    messages: { created: 'YouTube video link saved successfully!', updated: 'Data updated successfully!', deleted: 'Video delete successfully!' },
  },





  // SectionCategoryController ("super categories", SoftDeletes)
  'section-categories': {
    title: 'Section',
    table: 'section_categories',
    perm: ['managesection'],
    softDeletes: true,
    timestamps: true,
    status: 'cat_status',
    fields: {
      cat_name: { required: true, label: 'name' },
      cat_typ: { type: 'int', options: [0, 1], from: 'section_typ', default: 0, label: 'section type' },
      tax_applicable: { type: 'int', default: 0, label: 'tax applicable' },
      sgst: { type: 'number', label: 'SGST/CGST' },
      igst: { type: 'number', label: 'IGST' },
      cat_img: { type: 'image', dir: 'images/sections/main', required: true, label: 'image' },
    },
    async beforeCreate(d) {
      await unique('section_categories', { cat_name: d.cat_name }, d.cat_name, d);
      return { ...d, cgst: d.sgst, tax_applicable: d.tax_applicable ?? 0, cat_slug: await uniqueSlug('section_categories', 'cat_slug', d.cat_name) };
    },
    async beforeUpdate(d, row) {
      const out = { ...d, tax_applicable: d.tax_applicable ?? 0 };
      if ('sgst' in d) out.cgst = d.sgst;
      if (d.cat_name) out.cat_slug = await uniqueSlug('section_categories', 'cat_slug', d.cat_name, { ignoreId: row.id });
      return out;
    },
    messages: { created: 'Section saved successfully!', updated: 'Section Update successfully!', deleted: 'Delete Successfully!', status: 'Section update successfully!' },
  },

  // ProductController::notification_* — saving sends a push to the "all_users" topic, like before
  notifications: {
    title: 'Notification',
    table: 'notification',
    perm: ['notification'],
    fields: {
      title: { required: true },
      message: { required: true },
      product_link: { required: true, label: 'product link' },
      product_image: { type: 'image', dir: 'notification', label: 'product image', removeOld: false },
    },
    beforeCreate: (d) => ({ ...d, date: now() }),
    beforeUpdate: (d) => ({ ...d, date: now() }),
    async afterCreate(_id, d) {
      const image = d.product_image ? `${config.legacy.appUrl}/public/notification/${d.product_image}` : null;
      try {
        await sendToTopic('all_users', d.title, d.message, image, d.product_link);
      } catch (err) {
        logger.warn(`notification push failed: ${err.message}`);
        throw new AppError(`Notification saved, but sending failed: ${err.message}`, 502);
      }
    },
    messages: { created: 'Notification saved & sent to all users successfully', updated: 'Notification updated successfully', deleted: 'Notification Delete Successfully' },
  },

  // ProductController::addbank / bankstore / bankdelete (POS bank + UPI accounts)
  banks: {
    title: 'Bank',
    table: 'addbanks',
    perm: ['possale'],
    fields: {
      paymentmode: { required: true, options: ['bank', 'upi'], from: 'payment_mode', label: 'payment mode' },
      bankname: { from: 'bank_name', label: 'bank name' },
      account_number: { label: 'account number' },
      ifsccode: { from: 'ifsc_code', label: 'IFSC code' },
      accountholdername: { label: 'account holder name' },
      upi_id: { label: 'UPI ID' },
      upiname: { from: 'upi_name', label: 'UPI name' },
    },
    async beforeCreate(d) {
      if (d.account_number && (await exists('select * from addbanks where account_number = ?', [d.account_number]))) {
        throw new ValidationError({ account_number: ['The account number has already been taken.'] });
      }
      if (d.upi_id && (await exists('select * from addbanks where upi_id = ?', [d.upi_id]))) {
        throw new ValidationError({ upi_id: ['The upi id has already been taken.'] });
      }
      return { ...d, create_at: now() };
    },
    messages: { created: 'Bank details added successfully!', deleted: 'Bank record deleted successfully.' },
  },

};

// ── hooks ────────────────────────────────────────────────────────────────────


async function checkGallery(d) {
  if (d.Video && !/^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.?be)\/.+$/.test(d.Video)) {
    throw new ValidationError({ youtube_url: ['The youtube url format is invalid.'] });
  }
  if (d.product_id && !(await exists('select * from products where id = ?', [d.product_id]))) {
    throw new ValidationError({ Product: ['The selected product is invalid.'] });
  }
  return d;
}


/** "<name> Already Exist" check used by the location/section controllers. */
async function unique(table, where, name, data, ignoreId = null) {
  const cols = Object.keys(where);
  const sql = `select * from \`${table}\` where ${cols.map((c) => `\`${c}\` = ?`).join(' and ')} and deleted_at is null${ignoreId ? ' and id <> ?' : ''}`;
  const params = [...Object.values(where), ...(ignoreId ? [ignoreId] : [])];
  if (name !== undefined && (await first(sql, params))) {
    throw new ValidationError({ [cols[0]]: [`${name} Already Exist`] }, `${name} Already Exist`);
  }
  return data;
}

export { input };
