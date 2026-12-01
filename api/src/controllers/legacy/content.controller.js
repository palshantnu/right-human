/** AppController: content pages, contacts and notification lists */
import { first, select } from '../../utils/legacy/db.js';

const websiteColumns = (cols) => select(`select ${cols.map((c) => `\`${c}\``).join(', ')} from \`website_contents\``);

export const about = async (_req, res) => res.json(await websiteColumns(['about_us']));
export const contact = async (_req, res) => res.json(await websiteColumns(['email', 'phone', 'address']));
export const privacyPolicy = async (_req, res) => res.json(await websiteColumns(['privacy_policy']));
export const returnPolicy = async (_req, res) => res.json(await websiteColumns(['return_policy']));
export const termConditions = async (_req, res) => res.json(await websiteColumns(['user_term_and_condition', 'vendor_term_and_condition']));
export const faqs = async (_req, res) => res.json(await select('select * from `f_a_q_s`'));

/** GET /api/whatsapp_credentials */
export async function whatsappCredentials(_req, res) {
  return res.json({ data: await first('select * from `whatsapp_credentials`') });
}

/** GET /api/customer_care_number */
export async function customerCareNumber(_req, res) {
  const data = await first('select * from `customercare_number`');
  return res.json(data ? { message: 'success', data } : { message: 'No customer care number found' });
}

/** GET /api/adminNotification */
export async function adminNotification(_req, res) {
  const rows = await select('select * from `notification`');
  if (!rows.length) return res.json({ message: 'No notifications found', data: [] });
  return res.json({ message: 'Notifications retrieved successfully', data: rows });
}

const PAGE_TITLES = {
  'f-a-q-s': 'FAQs',
  'about-us': 'About Us',
  'contact-us': 'Contact Us',
  'terms-and-conditions': 'Terms & Conditions',
  'privacy-policy': 'Privacy Policy',
  'return-policy': 'Return Policy',
};

/** GET /api/other-details/{pages} */
export async function otherDetails(req, res) {
  const [faqRows, content, banner] = await Promise.all([
    select("select * from `f_a_q_s` where `faq_status` = '1' order by `id` desc"),
    select('select * from `website_contents`'),
    select('select * from `website_banners` where `banner_position` = 0 and `banner_status` = 1 and `banner_show_on` in (1, 2) and (`website_page` = 1 or `website_page_url` is null)'),
  ]);
  return res.json({
    status: true,
    page_name: PAGE_TITLES[req.params.pages] ?? 'Page Not Found',
    subtitle: 'Useful Details',
    faqs: faqRows,
    content,
    banner,
  });
}
