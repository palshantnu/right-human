import { useEffect, useState } from 'react';
import { modApi } from '../../api/admin';
import { FieldGrid } from '../../components/form/Fields';
import { initialValues } from '../../components/form/ResourcePage';
import { Button } from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../context/ToastContext';

/** Load one record from `path`, edit `fields`, POST back to `path` (multipart when files are involved). */
function SettingsForm({ title, subtitle, path, fields, sections, multipart = false, transform, note }) {
  const toast = useToast();
  const [row, setRow] = useState(null);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const all = sections ? sections.flatMap((s) => s.fields) : fields;

  const load = () =>
    modApi
      .get(path)
      .then((r) => {
        setRow(r ?? {});
        setValues(initialValues(all, r ?? {}));
      })
      .catch((err) => setError(err.message));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const body = transform ? transform(values) : values;
      const res = multipart ? await modApi.postForm(path, body) : await modApi.post(path, body);
      toast.success(res.message);
      await load();
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!row) return <Loader />;
  const onChange = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  return (
    <div className="max-w-4xl">
      <PageHeader title={title} subtitle={subtitle} />
      {note}
      <form onSubmit={save} className="space-y-6">
        {(sections ?? [{ fields }]).map((s, i) => (
          <section key={s.title ?? i} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            {s.title ? <h2 className="mb-4 text-base font-semibold text-slate-900">{s.title}</h2> : null}
            <FieldGrid fields={s.fields} values={values} errors={errors} existing={row} onChange={onChange} />
          </section>
        ))}
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            Save changes
          </Button>
        </div>
      </form>
    </div>
  );
}

/** General Settings → Website Content (website_contents) */
export function WebsiteContent() {
  return (
    <SettingsForm
      title="Website Content"
      path="settings/website-content"
      multipart
      sections={[
        {
          title: 'Site',
          fields: [
            { name: 'site_name', label: 'Site Name' },
            { name: 'email', label: 'Email', type: 'email' },
            { name: 'phone', label: 'Phone' },
            { name: 'address', label: 'Address', type: 'textarea', rows: 3 },
            { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
            { name: 'logo', label: 'Logo', type: 'image', dir: 'images/website' },
            { name: 'favicon', label: 'Favicon', type: 'image', dir: 'images/website' },
            { name: 'admin_logo', label: 'Admin Logo', type: 'image', dir: 'images/website' },
          ],
        },
        {
          title: 'Apps & social',
          fields: [
            { name: 'play_store_link', label: 'Play Store Link', type: 'url' },
            { name: 'app_store_link', label: 'App Store Link', type: 'url' },
            { name: 'facebook', label: 'Facebook', type: 'url' },
            { name: 'twitter', label: 'Twitter', type: 'url' },
            { name: 'instagram', label: 'Instagram', type: 'url' },
            { name: 'googleplus', column: 'google_plus', label: 'Google Plus', type: 'url' },
            { name: 'youtube', label: 'YouTube', type: 'url' },
          ],
        },
        {
          title: 'Pages',
          fields: [
            { name: 'about_us', label: 'About Us', type: 'richtext' },
            { name: 'privacy_policy', label: 'Privacy Policy', type: 'richtext' },
            { name: 'return_policy', label: 'Return Policy', type: 'richtext' },
            { name: 'user_term_and_condition', label: 'User Terms & Conditions', type: 'richtext' },
            { name: 'vendor_term_and_condition', label: 'Vendor Terms & Conditions', type: 'richtext' },
          ],
        },
        {
          title: 'SEO',
          fields: [
            { name: 'meta_title', label: 'Meta Title', full: true },
            { name: 'meta_keywords', label: 'Meta Keywords', type: 'textarea', rows: 2 },
            { name: 'meta_description', label: 'Meta Description', type: 'textarea', rows: 3 },
          ],
        },
      ]}
    />
  );
}

export function Whatsapp() {
  return (
    <SettingsForm
      title="Manage Whatsapp"
      subtitle="WhatsApp contact shown in the app and website."
      path="settings/whatsapp"
      fields={[
        { name: 'name', label: 'Name', required: true },
        { name: 'number', label: 'Number', required: true },
      ]}
    />
  );
}

export function CustomerCare() {
  return (
    <SettingsForm
      title="Customer Care"
      subtitle="Customer care number shown in the app."
      path="settings/customer-care"
      fields={[{ name: 'number', label: 'Customer Care Number', required: true }]}
    />
  );
}

export function ManageNumbers() {
  return (
    <SettingsForm
      title="Manage Numbers"
      subtitle="Prefix and length used for invoice, order and referral numbers."
      path="settings/numbers"
      fields={[
        { name: 'prefix_for_invoice', label: 'Prefix for Invoice' },
        { name: 'length_for_invoice_no', label: 'Length for Invoice No.', type: 'number' },
        { name: 'prefix_for_order', label: 'Prefix for Order' },
        { name: 'length_for_order_no', label: 'Length for Order No.', type: 'number' },
        { name: 'prefix_for_referral', label: 'Prefix for Referral' },
        { name: 'length_for_referral_no', label: 'Length for Referral No.', type: 'number' },
      ]}
    />
  );
}

export function PaymentGateway() {
  return (
    <SettingsForm
      title="Payment Gateway"
      subtitle="RazorPay"
      path="settings/payment-gateway"
      multipart
      note={
        <p className="mb-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
          The secret key is never shown. Leave it empty to keep the saved one. Without a key and secret the gateway is switched off.
        </p>
      }
      fields={[
        { name: 'gateway_name', label: 'Display Name' },
        { name: 'gateway_desc', label: 'Description' },
        { name: 'gateway_key', label: 'Key ID', full: true },
        { name: 'gateway_secret_key', label: 'Key Secret', type: 'password', full: true, placeholder: 'Leave empty to keep the saved secret' },
        { name: 'gateway_color', label: 'Colour', type: 'color' },
        { name: 'gateway_icon', label: 'Icon', type: 'image', dir: 'images/paymentgateway' },
        { name: 'product_checkout', column: 'activate_for_product', label: 'Use for product checkout', type: 'checkbox' },
        { name: 'service_checkout', column: 'activate_for_service', label: 'Use for service checkout', type: 'checkbox' },
        { name: 'subscription_package', column: 'activate_for_subscription', label: 'Use for subscription packages', type: 'checkbox' },
        { name: 'gateway_status', label: 'Gateway active', type: 'checkbox' },
      ]}
    />
  );
}

/** Old "changepassword" page: changes the super admin login (user id 1). */
export function ChangePassword() {
  const toast = useToast();
  const [values, setValues] = useState({ email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  async function save(e) {
    e.preventDefault();
    if (values.password !== values.confirm) {
      setErrors({ confirm: ['Passwords do not match.'] });
      return;
    }
    setBusy(true);
    try {
      toast.success((await modApi.post('settings/password', { email: values.email, password: values.password })).message);
      setValues({ email: values.email, password: '', confirm: '' });
      setErrors({});
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-xl">
      <PageHeader title="Change Password" subtitle="Login email and password of the super admin account." />
      <form onSubmit={save} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <FieldGrid
          fields={[
            { name: 'email', label: 'Email', type: 'email', required: true, full: true },
            { name: 'password', label: 'New Password', type: 'password', required: true },
            { name: 'confirm', label: 'Confirm Password', type: 'password', required: true },
          ]}
          values={values}
          errors={errors}
          onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))}
        />
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            Update
          </Button>
        </div>
      </form>
    </div>
  );
}
