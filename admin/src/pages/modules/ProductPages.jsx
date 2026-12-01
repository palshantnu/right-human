import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { modApi, publicAsset } from '../../api/admin';
import { Field, FieldGrid, inputCls } from '../../components/form/Fields';
import { ActionMenu } from '../../components/ui/ActionMenu';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Loader } from '../../components/ui/Loader';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Table } from '../../components/ui/Table';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';

/** Product (ProductController::index + status / delete / showon / metatags) */
export function Products() {
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounce(search.trim());
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);
  const [showOn, setShowOn] = useState(null);
  const [meta, setMeta] = useState(null);

  useEffect(() => {
    if ((params.get('q') ?? '') !== q) setParams(q ? { q } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const load = useCallback(() => {
    setLoading(true);
    modApi
      .get('products', { page, per_page: 25, q: params.get('q') || undefined })
      .then(setResult)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [page, params, toast]);
  useEffect(load, [load]);

  async function toggle(row) {
    try {
      toast.success(await modApi.patch(`products/${row.id}/status`, { status: Number(row.product_status) === 1 ? 0 : 1 }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const rows = result?.data ?? [];
  const columns = [
    { key: '_n', header: '#', render: (r) => (result?.from ?? 1) + rows.indexOf(r), className: 'w-12' },
    {
      key: 'name',
      header: 'Name',
      render: (r) => (
        <div className="flex items-center gap-3">
          {r.product_img ? <img src={publicAsset(`product/images1/${r.product_img}`)} alt="" className="h-10 w-10 shrink-0 rounded object-cover" loading="lazy" /> : null}
          <div className="min-w-0">
            <Link to={`/product/${r.id}/edit`} className="block max-w-[15rem] truncate font-medium text-slate-900 hover:text-brand-600" title={r.name}>
              {r.name}
            </Link>
            <div className="text-xs text-slate-500">
              {r.cat_name ?? '—'}
              {r.section_name ? ` › ${r.section_name}` : ''}
            </div>
          </div>
        </div>
      ),
    },
    { key: 'price', header: 'Price', render: (r) => (r.unit_price != null ? `₹${Number(r.unit_price).toLocaleString('en-IN')}` : '—') },
    {
      key: 'flags',
      header: 'Show On',
      render: (r) => (
        <div className="flex gap-1">
          {Number(r.featured) ? <Badge tone="amber">Featured</Badge> : null}
          {Number(r.today_deal) ? <Badge tone="indigo">Deal</Badge> : null}
          {Number(r.published) ? <Badge tone="blue">Published</Badge> : null}
          {!Number(r.featured) && !Number(r.today_deal) && !Number(r.published) ? '—' : null}
        </div>
      ),
    },
    {
      key: 'product_status',
      header: 'Status',
      render: (r) => (
        <button type="button" onClick={() => toggle(r)} title="Click to change">
          {Number(r.product_status) === 1 ? <Badge tone="green">Activated</Badge> : <Badge tone="red">Deactivated</Badge>}
        </button>
      ),
    },
    { key: 'product_stock', header: 'Total Stock' },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => navigate(`/product/${r.id}/edit`)}>
            Edit
          </Button>
          <ActionMenu
            items={[
              { label: 'Show On', onClick: () => setShowOn(r) },
              { label: 'Meta Tags', onClick: () => setMeta(r) },
              { label: 'Delete', danger: true, onClick: () => setDeleting(r) },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Product"
        subtitle={result ? `${result.total} products` : undefined}
        actions={
          <Link to="/product/new" className="inline-flex items-center rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
            Add Product
          </Link>
        }
      />
      <div className="mb-4 max-w-sm">
        <label htmlFor="prod-search" className="sr-only">
          Search products
        </label>
        <input id="prod-search" type="search" className={inputCls} placeholder="Search product name or ID" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Table columns={columns} rows={rows} loading={loading} />
      <div className="mt-4">
        <Pagination
          meta={result}
          onPageChange={(p) =>
            setParams((prev) => {
              const n = new URLSearchParams(prev);
              n.set('page', String(p));
              return n;
            })
          }
        />
      </div>
      <ShowOnModal product={showOn} onClose={() => setShowOn(null)} onSaved={load} />
      <MetaModal product={meta} onClose={() => setMeta(null)} onSaved={load} />
      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete "${deleting?.name}"? The product and its variant are removed permanently.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await modApi.del(`products/${deleting.id}`));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

function SmallForm({ open, title, fields, initial, onSubmit, onClose }) {
  const toast = useToast();
  const [values, setValues] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) setValues(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success(await onSubmit(values));
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form onSubmit={submit} className="space-y-4">
        {fields.map((f) => (
          <Field key={f.name} field={f} value={values[f.name]} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
        ))}
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ShowOnModal({ product, onClose, onSaved }) {
  return (
    <SmallForm
      open={Boolean(product)}
      title={`Show On — ${product?.name ?? ''}`}
      initial={{ featured: Number(product?.featured) || 0, today_deal: Number(product?.today_deal) || 0, published: Number(product?.published) || 0 }}
      fields={[
        { name: 'featured', label: 'Featured', type: 'checkbox' },
        { name: 'today_deal', label: "Today's Deal", type: 'checkbox' },
        { name: 'published', label: 'Published', type: 'checkbox' },
      ]}
      onClose={onClose}
      onSubmit={async (v) => {
        const res = await modApi.post(`products/${product.id}/show-on`, v);
        onSaved();
        return res.message;
      }}
    />
  );
}

function MetaModal({ product, onClose, onSaved }) {
  return (
    <SmallForm
      open={Boolean(product)}
      title={`Meta Tags — ${product?.name ?? ''}`}
      initial={{
        meta_title: product?.meta_title || product?.name || '',
        meta_keywords: product?.meta_keywords || product?.name || '',
        meta_description: product?.meta_description || product?.name || '',
      }}
      fields={[
        { name: 'meta_title', label: 'Title' },
        { name: 'meta_keywords', label: 'Keywords (separated by comma)', type: 'textarea', rows: 3 },
        { name: 'meta_description', label: 'Description', type: 'textarea', rows: 5 },
      ]}
      onClose={onClose}
      onSubmit={async (v) => {
        const res = await modApi.post(`products/${product.id}/meta`, v);
        onSaved();
        return res.message;
      }}
    />
  );
}

const IMAGE_FIELDS = [
  ['image1', 'product_img', 'Main Image', 'product/images1'],
  ['image2', 'gallery_img1', 'Image 2', 'product/images2'],
  ['image3', 'gallery_img2', 'Image 3', 'product/images3'],
  ['image4', 'gallery_img3', 'Image 4', 'product/images4'],
  ['image5', 'gallery_img4', 'Image 5', 'product/images5'],
];

/** createProduct / editProduct (one product with one variant, like the old panel). */
export function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const toast = useToast();
  const navigate = useNavigate();
  const [sections, setSections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [values, setValues] = useState(null);
  const [existing, setExisting] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([modApi.get('options/sections'), modApi.get('options/categories')])
      .then(([s, c]) => {
        setSections(s);
        setCategories(c);
      })
      .catch((err) => toast.error(err.message));
    if (isEdit) {
      modApi
        .get(`products/${id}`)
        .then(({ product: p, variant: v }) => {
          setExisting({ ...(v ?? {}) });
          setValues({
            super_category: p.super_cat_id ?? '',
            category: p.cat_id ?? '',
            product_name: p.name ?? '',
            mrp: v?.mrp ?? '',
            cp: v?.unit_price ?? '',
            stock: v?.stock ?? '',
            shippingAmount: p.shipping_amt ?? 0,
            partialAmount: p.advance_amount ?? 0,
            shippingDuration: p.shipping_dur ?? '',
            description: p.description ?? '',
            youtube_url: v?.video ?? '',
          });
        })
        .catch((err) => toast.error(err.message));
    } else {
      setValues({ super_category: '', category: '', product_name: '', mrp: '', cp: '', stock: '', shippingAmount: 0, partialAmount: 0, shippingDuration: '', description: '', youtube_url: '' });
    }
  }, [id, isEdit, toast]);

  if (!values) return <Loader />;
  const subCategories = categories.filter((c) => String(c.section_id) === String(values.super_category));
  const set = (k, v) => setValues((s) => ({ ...s, [k]: v, ...(k === 'super_category' ? { category: '' } : {}) }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = isEdit ? await modApi.postForm(`products/${id}`, values) : await modApi.postForm('products', values);
      toast.success(res.message);
      navigate('/product');
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        title={isEdit ? 'Edit Product' : 'Add Product'}
        subtitle={
          <Link to="/product" className="hover:underline">
            ← Products
          </Link>
        }
      />
      <form onSubmit={submit} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <FieldGrid
            values={values}
            errors={errors}
            onChange={set}
            fields={[
              { name: 'super_category', label: 'Super-Category', type: 'select', required: true, options: sections.map((s) => [s.id, s.cat_name]) },
              { name: 'category', label: 'Sub-Category', type: 'select', required: true, options: subCategories.map((c) => [c.id, c.section_name]), placeholder: 'Category' },
              { name: 'product_name', label: 'Product Name', required: true, full: true },
              { name: 'mrp', label: 'MRP', type: 'number', required: true },
              { name: 'cp', label: 'Cost Price', type: 'number', required: true, hint: 'Selling price shown to customers' },
              { name: 'stock', label: 'Stock', type: 'number', step: 1, required: true },
              { name: 'shippingAmount', label: 'Shipping Amount', type: 'number', required: true },
              { name: 'partialAmount', label: 'Advance Amount', type: 'number', required: true },
              { name: 'shippingDuration', label: 'Shipping Duration (Days)', type: 'number', step: 1, required: true },
              { name: 'description', label: 'Description', type: 'richtext' },
              { name: 'youtube_url', label: 'YouTube Video URL', type: 'url', full: true },
            ]}
          />
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Images & PDF</h2>
          <FieldGrid
            values={values}
            errors={errors}
            onChange={set}
            existing={existing}
            fields={[
              ...IMAGE_FIELDS.map(([name, column, label, dir]) => ({ name, column, label, type: 'image', dir })),
              { name: 'pdf', column: 'pdf', label: 'PDF File (Formula Book)', type: 'file', accept: 'application/pdf', dir: 'product/pdf' },
            ]}
          />
        </section>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => navigate('/product')}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {isEdit ? 'Update Product' : 'Save Product'}
          </Button>
        </div>
      </form>
    </div>
  );
}
