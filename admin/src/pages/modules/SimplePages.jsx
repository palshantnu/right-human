import { useEffect, useState } from 'react';
import { modApi, publicAsset } from '../../api/admin';
import { ResourcePage } from '../../components/form/ResourcePage';
import { Badge } from '../../components/ui/Badge';
import { textOf } from '../../utils/format';

const thumb = (dir, name) =>
  name ? <img src={publicAsset(`${dir}/${name}`)} alt="" className="h-12 w-16 rounded object-cover" loading="lazy" /> : '—';
const clip = (text, n = 70) => {
  const t = textOf(text);
  return <span title={t} className="block max-w-md truncate">{t.length > n ? `${t.slice(0, n)}…` : t || '—'}</span>;
};

/** General Settings → FAQs (FAQSController) */
export function Faqs() {
  return (
    <ResourcePage
      config={{
        resource: 'faqs',
        title: 'FAQs',
        singular: 'FAQ',
        status: 'faq_status',
        columns: [
          { key: 'faq_title', header: 'Title', render: (r) => clip(r.faq_title, 60) },
          { key: 'faq_desc', header: 'Description', render: (r) => clip(r.faq_desc) },
        ],
        fields: [
          { name: 'faq_title', label: 'Title', required: true, full: true },
          { name: 'faq_desc', label: 'Description', type: 'textarea', required: true },
        ],
      }}
    />
  );
}

const SLIDER_TYPE = [
  [0, 'Slider'],
  [1, 'Banner'],
];
const POSITION = [
  [0, 'Top'],
  [1, 'Center'],
  [2, 'Bottom'],
];
const SHOW_ON = [
  [0, 'App'],
  [1, 'Website'],
];
const label = (opts, v) => opts.find(([k]) => String(k) === String(v))?.[1] ?? '—';

/** General Settings → Website Slider (WebsiteSliderController) */
export function WebsiteSliders() {
  return (
    <ResourcePage
      config={{
        resource: 'website-sliders',
        title: 'Website Slider',
        singular: 'Slider',
        status: 'banner_status',
        defaults: { banner_type: 0, banner_position: 0, banner_show_on: 0 },
        columns: [
          { key: 'banner_img', header: 'Image', render: (r) => thumb('images/sliders', r.banner_img) },
          { key: 'banner_type', header: 'Type', render: (r) => label(SLIDER_TYPE, r.banner_type) },
          { key: 'banner_position', header: 'Position', render: (r) => label(POSITION, r.banner_position) },
          { key: 'banner_show_on', header: 'Show On', render: (r) => <Badge tone={Number(r.banner_show_on) === 1 ? 'blue' : 'indigo'}>{label(SHOW_ON, r.banner_show_on)}</Badge> },
          { key: 'product_link', header: 'Link', render: (r) => clip(r.product_link, 40) },
        ],
        fields: [
          { name: 'banner_type', label: 'Type', type: 'radio', options: SLIDER_TYPE },
          { name: 'banner_position', label: 'Position', type: 'radio', options: POSITION },
          { name: 'banner_show_on', label: 'Show On', type: 'radio', options: SHOW_ON },
          { name: 'banner_img', label: 'Image', type: 'image', dir: 'images/sliders', hint: 'webp, jpg, png, gif or svg' },
          { name: 'link', column: 'product_link', label: 'Product Link (Optional)', type: 'url', full: true },
        ],
      }}
    />
  );
}

function useProductOptions() {
  const [products, setProducts] = useState([]);
  useEffect(() => {
    modApi.get('options/products').then(setProducts).catch(() => {});
  }, []);
  return products;
}

/** Gallery (AdminGalleryController): YouTube videos linked to products */
export function Gallery() {
  const products = useProductOptions();
  return (
    <ResourcePage
      config={{
        resource: 'gallery',
        title: 'Gallery',
        singular: 'Video',
        status: 'status',
        columns: [
          { key: 'Title', header: 'Title', render: (r) => clip(r.Title, 40) },
          { key: 'product_name', header: 'Product', render: (r) => clip(r.product_name, 40) },
          {
            key: 'Video',
            header: 'Video',
            render: (r) => (
              <a href={r.Video} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">
                Watch
              </a>
            ),
          },
          { key: 'Description', header: 'Description', render: (r) => clip(r.Description, 50) },
        ],
        fields: [
          { name: 'title', column: 'Title', label: 'Title', required: true, hint: 'Up to 30 characters' },
          { name: 'Product', column: 'product_id', label: 'Product', type: 'select', required: true, options: products.map((p) => [p.id, p.name]) },
          { name: 'youtube_url', column: 'Video', label: 'YouTube URL', type: 'url', required: true, full: true },
          { name: 'description', column: 'Description', label: 'Description', type: 'textarea', required: true, rows: 3 },
        ],
      }}
    />
  );
}

/** notification (ProductController::notification_*): saving a new one pushes it to every app user */
export function Notifications() {
  return (
    <ResourcePage
      config={{
        resource: 'notifications',
        title: 'Notification',
        singular: 'Notification',
        intro: <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">Adding a notification sends it to every app user immediately. Editing does not send it again.</p>,
        columns: [
          { key: 'product_image', header: 'Image', render: (r) => thumb('notification', r.product_image) },
          { key: 'title', header: 'Title', render: (r) => clip(r.title, 40) },
          { key: 'message', header: 'Message', render: (r) => clip(r.message, 60) },
          { key: 'date', header: 'Date' },
        ],
        fields: [
          { name: 'title', label: 'Title', required: true, hint: 'Up to 30 characters' },
          { name: 'product_link', label: 'Product Link', type: 'url', required: true },
          { name: 'message', label: 'Message', type: 'textarea', required: true, hint: 'Up to 500 characters' },
          { name: 'product_image', label: 'Image', type: 'image', dir: 'notification' },
        ],
      }}
    />
  );
}

/** Pos Sale → Add Bank (ProductController::addbank / bankstore / bankdelete) */
export function Banks() {
  return (
    <ResourcePage
      config={{
        resource: 'banks',
        title: 'Add Bank',
        singular: 'Bank / UPI',
        addLabel: 'Add Bank or UPI',
        canEdit: false,
        defaults: { payment_mode: 'bank' },
        columns: [
          { key: 'paymentmode', header: 'Mode', render: (r) => <Badge tone={r.paymentmode === 'upi' ? 'indigo' : 'blue'}>{String(r.paymentmode ?? '').toUpperCase()}</Badge> },
          { key: 'bankname', header: 'Bank / UPI', render: (r) => (r.paymentmode === 'upi' ? r.upi_id : r.bankname) ?? '—' },
          { key: 'account_number', header: 'Account No. / UPI Name', render: (r) => (r.paymentmode === 'upi' ? r.upiname : r.account_number) ?? '—' },
          { key: 'accountholdername', header: 'Holder', render: (r) => r.accountholdername ?? '—' },
          { key: 'ifsccode', header: 'IFSC', render: (r) => r.ifsccode ?? '—' },
          { key: 'create_at', header: 'Date', render: (r) => r.create_at ?? '—' },
        ],
        fields: [
          { name: 'payment_mode', label: 'Payment Mode', type: 'radio', options: [['bank', 'Bank'], ['upi', 'UPI']], full: true },
          { name: 'bank_name', label: 'Bank Name', hidden: (v) => v.payment_mode !== 'bank' },
          { name: 'account_number', label: 'Account Number', hidden: (v) => v.payment_mode !== 'bank' },
          { name: 'ifsc_code', label: 'IFSC Code', hidden: (v) => v.payment_mode !== 'bank' },
          { name: 'accountholdername', label: 'Account Holder Name', hidden: (v) => v.payment_mode !== 'bank' },
          { name: 'upi_id', label: 'UPI ID', hidden: (v) => v.payment_mode !== 'upi' },
          { name: 'upi_name', label: 'UPI Name', hidden: (v) => v.payment_mode !== 'upi' },
        ],
        beforeSubmit: (v) =>
          v.payment_mode === 'upi'
            ? { payment_mode: 'upi', upi_id: v.upi_id, upi_name: v.upi_name }
            : { payment_mode: 'bank', bank_name: v.bank_name, account_number: v.account_number, ifsc_code: v.ifsc_code, accountholdername: v.accountholdername },
      }}
    />
  );
}
