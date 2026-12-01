/** AppController: push notification triggers (Firebase) */
import { config } from '../../config/env.js';
import { bulkSend, sendToTopic } from '../../services/legacy/firebase.service.js';
import { first, select } from '../../utils/legacy/db.js';
import { stripTags } from '../../utils/legacy/php.js';

const url = (path) => `${config.legacy.appUrl}/${String(path).replace(/^\/+/, '')}`;
const deviceTokens = async () =>
  (await select("select `device_token` from `users` where `type` = 0 and `device_token` is not null and `device_token` != '' order by `id` desc")).map((r) => r.device_token);

/** GET /api/sendnotificationsend — random product to topic all_users */
export async function sendNotification(_req, res) {
  try {
    const v = await first('select `pv`.`id` as `variant_id`, `p`.`description`, `p`.`name` as `product_name`, `pv`.`product_img` from `product_variants` as `pv` inner join `products` as `p` on `p`.`id` = `pv`.`product_id` order by RAND()');
    if (!v) return res.json({ status: false, message: 'No product variant found.' });
    const title = v.product_name ?? 'New Product Available';
    const body = v.description ? stripTags(v.description) : 'Check out our latest product';
    const image = v.product_img ? url(`public/product/images1/${v.product_img}`) : null;
    await sendToTopic('all_users', title, body, image, url(`/product/show/${v.variant_id}`));
    return res.json({ status: true, message: 'Notification sent successfully' });
  } catch (err) {
    return res.json({ status: false, message: '❌ Error occurred while sending notification.', error: err.message });
  }
}

/** GET /api/send-auto-notification — random product to every user token */
export async function automaticNotification(_req, res) {
  try {
    const tokens = await deviceTokens();
    if (!tokens.length) return res.json({ status: false, message: 'No device tokens found.' });
    const product = await first('select * from `products` order by RAND()');
    if (!product) return res.json({ status: false, message: 'No product found.' });
    const variant = await first('select * from `product_variants` where `product_id` = ?', [product.id]);
    if (!variant) throw new Error('Attempt to read property "id" on null');
    await bulkSend(
      tokens,
      'Product Alert!',
      `Start your business now – buy this product today!${product.name}`,
      url(`public/product/images1/${variant.product_img ?? 'default.jpg'}`),
      url(`product/show/${variant.id}`),
    );
    return res.json({ status: true, message: 'Notification sent successfully.' });
  } catch (err) {
    return res.json({ status: false, message: 'Error occurred while sending notification.', error: err.message });
  }
}

/** GET /api/sendautonotificationsend — oldest pending admin notification to topic all_users */
export async function sendAutoNotification(_req, res) {
  try {
    const n = await first('select * from `notification` where `status` = 0 order by `id` asc');
    if (!n) return res.json({ status: false, message: 'No pending notification found.' });
    if (!(await deviceTokens()).length) return res.json({ status: false, message: 'No device tokens found.' });
    // Laravel wrapped the image URL in url() twice; built once here so the image loads.
    const image = n.product_image ? url(`notification/${n.product_image}`) : null;
    await sendToTopic('all_users', n.title, n.message, image, n.product_link);
    return res.status(200).send('');
  } catch (err) {
    return res.json({ status: false, message: '❌ Error occurred while sending notification.', error: err.message });
  }
}
