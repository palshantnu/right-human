/**
 * Admin → App Update: versions for the new app's update popup, and the switch that makes the OLD app
 * (which has no update check) tell its users to update. API: /api/admin/app-update.
 */
import { useEffect, useState } from 'react';
import { modApi } from '../../api/admin';
import { api } from '../../api/client';
import { inputCls } from '../../components/form/Fields';
import { Button } from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const FIELDS = ['android_latest', 'android_min', 'android_store_url', 'ios_latest', 'ios_min', 'ios_store_url', 'message', 'legacy_message'];

export default function AppUpdate() {
  const toast = useToast();
  const { isType } = useAuth();
  const canManage = isType('1', '5');
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    modApi
      .get('app-update')
      .then((d) => {
        setForm(d);
        setSaved(d);
      })
      .catch((err) => toast.error(err.message));
  }, [toast]);
  if (!form) return <Loader />;

  async function save(patch) {
    setSaving(true);
    setErrors({});
    try {
      const r = await api.put('/api/admin/app-update', patch);
      setForm(r.data.data);
      setSaved(r.data.data);
      toast.success(r.data.message);
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(Object.values(err.errors ?? {})[0]?.[0] ?? err.message);
    } finally {
      setSaving(false);
    }
  }
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const dirty = FIELDS.some((k) => (form[k] ?? '') !== (saved[k] ?? ''));
  const field = (k, label, hint, props = {}) => (
    <label className="block text-sm font-medium text-slate-800">
      {label}
      <input value={form[k] ?? ''} onChange={set(k)} disabled={!canManage} className={`${inputCls} mt-1 font-normal`} {...props} />
      {errors[k] ? <span className="mt-1 block text-xs text-red-600">{errors[k][0]}</span> : hint ? <span className="mt-1 block text-xs font-normal text-slate-500">{hint}</span> : null}
    </label>
  );
  const platform = (os, title) => (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {field(`${os}_latest`, 'Latest version', 'Older apps see "Update available" (they can tap Later). Empty = no popup.', { placeholder: '2.0.1' })}
        {field(`${os}_min`, 'Minimum version', 'Older apps see "Update required" and cannot be used until updated. Empty = never forced.', { placeholder: '2.0.0' })}
        <div className="sm:col-span-2">{field(`${os}_store_url`, 'Store link', null, { placeholder: os === 'ios' ? 'https://apps.apple.com/app/id…' : 'https://play.google.com/store/apps/details?id=com.righthumanapp' })}</div>
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader title="App Update" subtitle="Ask app users to update to the newest version from the Play Store / App Store." />
      <form
        className="max-w-3xl space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save(Object.fromEntries(FIELDS.map((k) => [k, form[k] ?? ''])));
        }}
      >
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
          Set these <strong>after</strong> the new version is live in the store. The version is the app&apos;s version name (Android versionName / iOS version), e.g. <span className="font-mono">2.0.1</span>.
        </div>
        {platform('android', 'Android (Play Store)')}
        {platform('ios', 'iPhone (App Store)')}
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <label className="block text-sm font-semibold text-slate-900">
            Popup message
            <textarea value={form.message ?? ''} onChange={set('message')} rows={2} maxLength={300} disabled={!canManage} placeholder="A new version of Right Human is available with new features and fixes." className={`${inputCls} mt-2 font-normal`} />
          </label>
          <span className="text-xs text-slate-500">Empty = the default message.</span>
        </div>
        {canManage ? (
          <div className="flex justify-end">
            <Button type="submit" loading={saving} disabled={!dirty}>
              Save
            </Button>
          </div>
        ) : null}

        <div className={`rounded-lg border p-4 ${form.legacy_force ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-white'}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-semibold text-slate-900">Force OLD app users to update</h3>
              <p className="mt-1 text-sm text-slate-600">
                The old app (version 1.0.x) has no update popup. When this is on, its <strong>login</strong> and <strong>add to cart</strong> stop working and show the message below instead.
                Orders and payments are never blocked. The new app is never affected.
              </p>
              <p className="mt-2 text-xs text-amber-800">
                Turn on only after the new app is live on the Play Store, and only after righthuman.in/api runs on the new server (today the old app still talks to the old Laravel server).
              </p>
            </div>
            <Button
              type="button"
              variant={form.legacy_force ? 'primary' : 'danger'}
              disabled={!canManage}
              loading={saving}
              onClick={() => {
                if (!form.legacy_force && !window.confirm('Old app users will not be able to log in or add to cart until they update. Turn on?')) return;
                save({ legacy_force: !form.legacy_force, legacy_message: form.legacy_message ?? '' });
              }}
            >
              {form.legacy_force ? 'Turn off' : 'Turn on'}
            </Button>
          </div>
          <label className="mt-4 block text-sm font-medium text-slate-800">
            Message shown in the old app
            <textarea value={form.legacy_message ?? ''} onChange={set('legacy_message')} rows={2} maxLength={300} disabled={!canManage} className={`${inputCls} mt-1 font-normal`} />
          </label>
          {errors.legacy_message ? <span className="text-xs text-red-600">{errors.legacy_message[0]}</span> : null}
        </div>
        {!canManage && <p className="text-xs text-slate-500">Only the admin or a manager can change these settings.</p>}
      </form>
    </div>
  );
}
