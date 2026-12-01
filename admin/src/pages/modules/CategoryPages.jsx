import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../../api/client';
import { modApi, publicAsset, toFormData } from '../../api/admin';
import { Field, inputCls } from '../../components/form/Fields';
import { ResourcePage } from '../../components/form/ResourcePage';
import { ActionMenu } from '../../components/ui/ActionMenu';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Loader } from '../../components/ui/Loader';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { useToast } from '../../context/ToastContext';

/** Manage Section → Product Categories: the sections ("super categories", SectionCategoryController). */
export function Sections() {
  return (
    <ResourcePage
      config={{
        resource: 'section-categories',
        title: 'Product Categories',
        singular: 'Section',
        subtitle: 'Sections and their category trees.',
        status: 'cat_status',
        defaults: { section_typ: 0, tax_applicable: 0 },
        columns: [
          { key: 'cat_img', header: 'Image', render: (r) => (r.cat_img ? <img src={publicAsset(`images/sections/main/${r.cat_img}`)} alt="" className="h-10 w-10 rounded object-cover" /> : '—') },
          {
            key: 'cat_name',
            header: 'Name',
            render: (r) => (
              <Link to={`/section/product/${r.id}`} className="font-medium text-brand-600 hover:underline">
                {r.cat_name}
              </Link>
            ),
          },
          { key: 'cat_typ', header: 'Type', render: (r) => (Number(r.cat_typ) === 1 ? 'Service' : 'Product') },
          { key: 'tax', header: 'Tax', render: (r) => (Number(r.tax_applicable) ? `SGST/CGST ${r.sgst}% · IGST ${r.igst}%` : '—') },
        ],
        rowActions: (r) => [{ label: 'Manage categories', onClick: () => window.location.assign(`/section/product/${r.id}`) }],
        fields: [
          { name: 'cat_name', label: 'Name', required: true },
          { name: 'section_typ', column: 'cat_typ', label: 'Section Type', type: 'radio', options: [[0, 'Product'], [1, 'Service']] },
          { name: 'tax_applicable', label: 'Tax Applicable', type: 'checkbox', full: true },
          { name: 'sgst', label: 'SGST/CGST %', type: 'number', hidden: (v) => !Number(v.tax_applicable) },
          { name: 'igst', label: 'IGST %', type: 'number', hidden: (v) => !Number(v.tax_applicable) },
          { name: 'cat_img', label: 'Image', type: 'image', dir: 'images/sections/main' },
        ],
      }}
    />
  );
}

/** Category tree of one section (ManageSectionController index / child / create / edit / status / destroy). */
export function SectionTree() {
  const { sectionId } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null); // { parent } for new, { id } for edit
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(() => {
    modApi
      .get(`sections/${sectionId}/tree`)
      .then(setData)
      .catch((err) => toast.error(err.message));
  }, [sectionId, toast]);
  useEffect(load, [load]);

  const children = useMemo(() => {
    const map = new Map();
    for (const n of data?.nodes ?? []) {
      const key = Number(n.parent_id);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(n);
    }
    return map;
  }, [data]);

  async function toggle(node) {
    try {
      toast.success(await modApi.patch(`categories/${node.id}/status`, { status: Number(node.section_status) === 1 ? 0 : 1 }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  if (!data) return <Loader />;
  const levelName = (t) => data.level_names?.[t] ?? 'Category';

  function renderNodes(parentId, depth) {
    const list = children.get(parentId) ?? [];
    if (!list.length) return null;
    return (
      <ul className={depth ? 'ml-6 border-l border-slate-200 pl-4' : ''}>
        {list.map((n) => (
          <li key={n.id} className="py-1">
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
              {n.section_img ? <img src={publicAsset(`images/sections/category/${n.section_img}`)} alt="" className="h-9 w-9 rounded object-cover" /> : null}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{n.section_name}</p>
                <p className="text-xs text-slate-500">
                  {levelName(n.cat_type)}
                  {Number(n.cat_close) ? ' · final level' : ''}
                </p>
              </div>
              <button type="button" onClick={() => toggle(n)} title="Click to change">
                {Number(n.section_status) === 1 ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}
              </button>
              <Button size="sm" variant="secondary" onClick={() => setForm({ id: n.id })}>
                Edit
              </Button>
              <ActionMenu
                items={[
                  { label: `Add ${levelName(Number(n.cat_type) + 1)}`, hidden: Number(n.cat_close) === 1 || Number(n.cat_type) >= 6, onClick: () => setForm({ parent: n }) },
                  { label: 'Delete', danger: true, onClick: () => setDeleting(n) },
                ]}
              />
            </div>
            {renderNodes(Number(n.id), depth + 1)}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div>
      <PageHeader
        title={data.section.cat_name}
        subtitle={
          <Link to="/section/product" className="hover:underline">
            ← Product Categories
          </Link>
        }
        actions={<Button onClick={() => setForm({ parent: null })}>Add Category</Button>}
      />
      {children.get(0)?.length ? renderNodes(0, 0) : <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No categories yet.</p>}
      <CategoryForm sectionId={sectionId} state={form} onClose={() => setForm(null)} onSaved={() => (setForm(null), load())} />
      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete "${deleting?.section_name}"? Products filed directly under it are deleted too.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await modApi.del(`categories/${deleting.id}`));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

const EMPTY = {
  section_name: '',
  section_img: null,
  tax_applicable: 0,
  ship_applicable: 0,
  sgst: '',
  igst: '',
  ship_amt: '',
  return_process: 0,
  returnproduct: 0,
  no_of_days: '',
  section_refund: 0,
  section_replacement: 0,
  section_exchange: 0,
  refund_content: '',
  replacement_content: '',
  exchange_content: '',
  specification_applicable: 0,
  attribute_applicable: 0,
  brand_applicable: 0,
  color_applicable: 0,
  specification_key: '',
  attribute_key: '',
};

function ListInput({ label, items, setItems }) {
  return (
    <div className="sm:col-span-2">
      <p className="mb-1 text-sm font-medium text-slate-700">{label}</p>
      <div className="space-y-2">
        {items.map((v, i) => (
          <div key={i} className="flex gap-2">
            <input aria-label={`${label} ${i + 1}`} className={inputCls} value={v} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} />
            <Button variant="ghost" size="sm" onClick={() => setItems(items.filter((_, j) => j !== i))} aria-label="Remove">
              ✕
            </Button>
          </div>
        ))}
        <Button size="sm" variant="secondary" onClick={() => setItems([...items, ''])}>
          + Add
        </Button>
      </div>
    </div>
  );
}

function CategoryForm({ sectionId, state, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(state?.id);
  const [values, setValues] = useState(EMPTY);
  const [meta, setMeta] = useState(null);
  const [lists, setLists] = useState({ brand_name: [''], attribute_value: [''], specification_value: [''] });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!state) return;
    setErrors({});
    setLists({ brand_name: [''], attribute_value: [''], specification_value: [''] });
    if (isEdit) {
      setMeta(null);
      modApi.get(`categories/${state.id}`).then((d) => {
        const n = d.node;
        setMeta({ ...d, parentId: Number(n.parent_id) });
        setValues({
          ...EMPTY,
          ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, n[k] ?? EMPTY[k]])),
          returnproduct: n.return_applicable ?? 0,
          section_img: null,
          specification_key: d.specifications[0]?.specification_key ?? '',
          attribute_key: d.attributes[0]?.attribute_key ?? '',
        });
      });
    } else if (state.parent) {
      setMeta(null);
      modApi.get(`categories/${state.parent.id}/child-defaults`).then((d) => {
        setMeta({ inherited: d.inherited, parentId: Number(state.parent.id), levelName: d.level_name, catType: d.cat_type });
        setValues(EMPTY);
      });
    } else {
      setMeta({ inherited: {}, parentId: 0, levelName: 'Category', catType: 1 });
      setValues(EMPTY);
    }
  }, [state, isEdit]);

  async function removeChild(kind, id) {
    try {
      await modApi.del(`category-items/${kind}/${id}`);
      setMeta((m) => ({ ...m, [`${kind}s`]: m[`${kind}s`].filter((x) => x.id !== id) }));
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...values, section_id: sectionId, parent_id: meta.parentId };
      for (const [k, arr] of Object.entries(lists)) body[k] = arr.map((x) => x.trim()).filter(Boolean);
      const res = await api.post(isEdit ? `/api/admin/categories/${state.id}` : '/api/admin/categories', toFormData(body));
      toast.success(res.data.message);
      onSaved();
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const v = values;
  const set = (k, val) => setValues((s) => ({ ...s, [k]: val }));
  const inh = meta?.inherited ?? {};
  const catType = isEdit ? Number(meta?.node?.cat_type) : meta?.catType;
  const title = isEdit ? `Edit ${meta?.node?.section_name ?? ''}` : `Add ${meta?.levelName ?? 'Category'}`;
  const f = (field) => <Field field={field} value={v[field.name]} onChange={set} error={errors[field.name]?.[0]} existing={isEdit ? meta?.node?.[field.name] : undefined} />;

  return (
    <Modal open={Boolean(state)} onClose={onClose} title={title} size="lg">
      {!meta ? (
        <Loader />
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">
            <div className="grid gap-4 sm:grid-cols-2">
              {f({ name: 'section_name', label: 'Name', required: true })}
              {f({ name: 'section_img', label: 'Image', type: 'image', dir: 'images/sections/category' })}
            </div>

            {!inh.tax_applicable || Number(v.tax_applicable) ? (
              <fieldset className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
                <legend className="px-1 text-sm font-semibold text-slate-700">Tax & shipping</legend>
                {f({ name: 'tax_applicable', label: 'Tax Applicable', type: 'checkbox' })}
                {!inh.ship_applicable || Number(v.ship_applicable) ? f({ name: 'ship_applicable', label: 'Shipping Applicable', type: 'checkbox' }) : <span />}
                {Number(v.tax_applicable) ? f({ name: 'sgst', label: 'SGST/CGST %', type: 'number' }) : null}
                {Number(v.tax_applicable) ? f({ name: 'igst', label: 'IGST %', type: 'number' }) : null}
                {Number(v.ship_applicable) ? f({ name: 'ship_amt', label: 'Shipping Amount', type: 'number' }) : null}
              </fieldset>
            ) : (
              <p className="text-xs text-slate-500">Tax and shipping are set on a parent category.</p>
            )}

            <fieldset className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
              <legend className="px-1 text-sm font-semibold text-slate-700">Return process</legend>
              {f({ name: 'return_process', label: 'Product Return Process', type: 'checkbox', full: true })}
              {Number(v.return_process) ? (
                <>
                  {f({ name: 'returnproduct', label: 'Return', type: 'radio', options: [[1, 'Applicable'], [0, 'Not Applicable']] })}
                  {f({ name: 'no_of_days', label: 'No. of Days', type: 'number' })}
                  {f({ name: 'section_refund', label: 'Refund', type: 'checkbox' })}
                  {f({ name: 'section_replacement', label: 'Replacement', type: 'checkbox' })}
                  {f({ name: 'section_exchange', label: 'Exchange', type: 'checkbox' })}
                  <span />
                  {Number(v.section_refund) ? <div className="sm:col-span-2">{f({ name: 'refund_content', label: 'Refund', type: 'textarea', rows: 2 })}</div> : null}
                  {Number(v.section_replacement) ? <div className="sm:col-span-2">{f({ name: 'replacement_content', label: 'Replacement', type: 'textarea', rows: 2 })}</div> : null}
                  {Number(v.section_exchange) ? <div className="sm:col-span-2">{f({ name: 'exchange_content', label: 'Exchange', type: 'textarea', rows: 2 })}</div> : null}
                </>
              ) : null}
            </fieldset>

            <fieldset className="grid gap-4 rounded-lg border border-slate-200 p-4 sm:grid-cols-2">
              <legend className="px-1 text-sm font-semibold text-slate-700">Specifications, attributes, brands</legend>
              <p className="text-xs text-slate-500 sm:col-span-2">Turning any of these on makes this the last level (no sub categories below it).{catType === 5 ? ' This level needs an attribute or a brand.' : ''}</p>
              {f({ name: 'specification_applicable', label: 'Add Specification', type: 'checkbox', full: true })}
              {Number(v.specification_applicable) ? (
                <>
                  <ExistingChips items={meta.specifications} label={(x) => `${x.specification_key}: ${x.specification_value}`} onRemove={(id) => removeChild('specification', id)} />
                  {f({ name: 'specification_key', label: 'Keyword' })}
                  <ListInput label="Keyword Value" items={lists.specification_value} setItems={(a) => setLists((l) => ({ ...l, specification_value: a }))} />
                </>
              ) : null}
              {f({ name: 'attribute_applicable', label: 'Add Attribute', type: 'checkbox', full: true })}
              {Number(v.attribute_applicable) ? (
                <>
                  <ExistingChips items={meta.attributes} label={(x) => `${x.attribute_key}: ${x.attribute_value}`} onRemove={(id) => removeChild('attribute', id)} />
                  {f({ name: 'attribute_key', label: 'Attribute' })}
                  <ListInput label="Attribute Value" items={lists.attribute_value} setItems={(a) => setLists((l) => ({ ...l, attribute_value: a }))} />
                </>
              ) : null}
              {f({ name: 'brand_applicable', label: 'Add Brand', type: 'checkbox', full: true })}
              {Number(v.brand_applicable) ? (
                <>
                  <ExistingChips items={meta.brands} label={(x) => x.brand_name} onRemove={(id) => removeChild('brand', id)} />
                  <ListInput label="Brand Name" items={lists.brand_name} setItems={(a) => setLists((l) => ({ ...l, brand_name: a }))} />
                </>
              ) : null}
              {f({ name: 'color_applicable', label: 'Color Applicable', type: 'checkbox', full: true })}
            </fieldset>
            {errors.attribute_applicable ? <p className="text-sm text-red-600">{errors.attribute_applicable[0]}</p> : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {isEdit ? 'Update' : 'Save'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

function ExistingChips({ items, label, onRemove }) {
  if (!items?.length) return null;
  return (
    <div className="flex flex-wrap gap-2 sm:col-span-2">
      {items.map((x) => (
        <span key={x.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
          {label(x)}
          <button type="button" onClick={() => onRemove(x.id)} className="text-slate-400 hover:text-red-600" aria-label={`Remove ${label(x)}`}>
            ✕
          </button>
        </span>
      ))}
    </div>
  );
}

