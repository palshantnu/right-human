import { useEffect, useState } from 'react';
import { modApi } from '../../api/admin';
import { ResourcePage } from '../../components/form/ResourcePage';
import { Badge } from '../../components/ui/Badge';
import { env } from '../../config/env';
import { useToast } from '../../context/ToastContext';
import { textOf } from '../../utils/format';

const clip = (text, n = 70) => {
  const t = textOf(text);
  return (
    <span title={t} className="block max-w-md truncate">
      {t.length > n ? `${t.slice(0, n)}…` : t || '—'}
    </span>
  );
};

/** Website blog (/blog). Content uses the same editor as product descriptions (with photos). */
export function Blogs() {
  return (
    <ResourcePage
      config={{
        resource: 'blogs',
        title: 'Blog',
        singular: 'Blog post',
        addLabel: 'Write a post',
        status: 'status',
        defaults: { status: 1, author_name: 'Right Human' },
        columns: [
          {
            key: 'image',
            header: 'Cover',
            render: (r) => (r.image ? <img src={`${env.apiUrl}/storage/${r.image}`} alt="" className="h-12 w-20 rounded object-cover" loading="lazy" /> : '—'),
          },
          {
            key: 'title',
            header: 'Title',
            render: (r) => (
              <div className="max-w-sm">
                <div className="truncate font-medium text-slate-900">{r.title}</div>
                <a href={`${env.websiteUrl}/blog/${r.slug}`} target="_blank" rel="noopener noreferrer" className="text-xs text-brand-600 hover:underline">
                  /blog/{r.slug}
                </a>
              </div>
            ),
          },
          { key: 'excerpt', header: 'Summary', render: (r) => clip(r.excerpt, 60) },
          { key: 'published_at', header: 'Publish date', render: (r) => (r.published_at ? String(r.published_at).slice(0, 10) : '—') },
        ],
        fields: [
          { name: 'title', label: 'Title', required: true, full: true },
          { name: 'excerpt', label: 'Short summary (shown in the list and on Google)', type: 'textarea', rows: 2 },
          { name: 'content', label: 'Content', type: 'richtext', required: true },
          { name: 'image', label: 'Cover image', type: 'image', storage: true },
          { name: 'image_alt', label: 'Cover image description' },
          { name: 'author_name', label: 'Author' },
          { name: 'published_at', label: 'Publish date', type: 'date', hint: 'A future date keeps the post hidden until then' },
          { name: 'slug', label: 'URL (slug)', hint: 'Leave empty to make it from the title' },
          { name: 'status', label: 'Status', type: 'radio', options: [[1, 'Published'], [0, 'Draft']] },
          { name: 'meta_title', label: 'Meta title (Google)', full: true },
          { name: 'meta_description', label: 'Meta description (Google)', type: 'textarea', rows: 2 },
        ],
        beforeSubmit: (v) => ({ ...v, published_at: v.published_at ? String(v.published_at).slice(0, 10) : '' }),
      }}
    />
  );
}

const STATUS = {
  0: ['Waiting', 'amber'],
  1: ['Shown', 'green'],
  2: ['Hidden', 'slate'],
};

function Stars({ n }) {
  return (
    <span className="whitespace-nowrap text-amber-500" aria-label={`${n} out of 5 stars`}>
      {'★'.repeat(n)}
      <span className="text-slate-300">{'★'.repeat(5 - n)}</span>
    </span>
  );
}

/** Product ratings & reviews: add them from here, approve or hide the ones customers send. */
export function Reviews() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [filter, setFilter] = useState('');
  useEffect(() => {
    modApi.get('options/products').then(setProducts).catch(() => {});
  }, []);

  const setStatus = async (row, status, load) => {
    try {
      toast.success(await modApi.status('reviews', row.id, status));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <ResourcePage
      key={filter}
      config={{
        resource: 'reviews',
        title: 'Ratings & Reviews',
        singular: 'Review',
        addLabel: 'Add review',
        query: filter === '' ? {} : { status: filter },
        defaults: { rating: 5 },
        intro: (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {[
              ['', 'All'],
              ['0', 'Waiting for approval'],
              ['1', 'Shown'],
              ['2', 'Hidden'],
            ].map(([v, l]) => (
              <button
                key={l}
                type="button"
                onClick={() => setFilter(v)}
                aria-pressed={filter === v}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter === v ? 'bg-brand-600 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {l}
              </button>
            ))}
            <span className="text-xs text-slate-500">Reviews you add show at once. Customer reviews show after you approve them.</span>
          </div>
        ),
        columns: [
          { key: 'product_name', header: 'Product', render: (r) => clip(r.product_name, 40) },
          {
            key: 'name',
            header: 'Customer',
            render: (r) => (
              <div>
                <div className="text-slate-900">{r.name}</div>
                <div className="text-xs text-slate-500">{[r.city, r.user_phone].filter(Boolean).join(' · ') || (r.source === 'admin' ? 'added by admin' : '')}</div>
              </div>
            ),
          },
          { key: 'rating', header: 'Rating', render: (r) => <Stars n={Number(r.rating)} /> },
          { key: 'review', header: 'Review', render: (r) => clip(`${r.title ? `${r.title} — ` : ''}${r.review ?? ''}`, 70) },
          { key: 'source', header: 'From', render: (r) => <Badge tone={r.source === 'admin' ? 'indigo' : 'blue'}>{r.source === 'admin' ? 'Admin' : 'Customer'}</Badge> },
          {
            key: 'status',
            header: 'Status',
            render: (r) => {
              const [l, tone] = STATUS[r.status] ?? ['—', 'slate'];
              return <Badge tone={tone}>{l}</Badge>;
            },
          },
          { key: 'reviewed_at', header: 'Date', render: (r) => (r.reviewed_at ? String(r.reviewed_at).slice(0, 10) : '—') },
        ],
        rowActions: (row, load) => [
          { label: 'Approve & show', hidden: Number(row.status) === 1, onClick: () => setStatus(row, 1, load) },
          { label: 'Hide', hidden: Number(row.status) === 2, onClick: () => setStatus(row, 2, load) },
        ],
        fields: [
          { name: 'product_id', label: 'Product', type: 'select', required: true, full: true, options: products.map((p) => [p.id, p.name]) },
          { name: 'name', label: 'Customer name', required: true },
          { name: 'city', label: 'City' },
          { name: 'rating', label: 'Rating', type: 'radio', options: [5, 4, 3, 2, 1].map((n) => [n, `${n} ★`]), full: true },
          { name: 'title', label: 'Title (optional)', full: true },
          { name: 'review', label: 'Review', type: 'textarea', rows: 4 },
          { name: 'reviewed_at', label: 'Review date', type: 'date' },
        ],
        beforeSubmit: (v) => ({ ...v, reviewed_at: v.reviewed_at ? String(v.reviewed_at).slice(0, 10) : '' }),
      }}
    />
  );
}
