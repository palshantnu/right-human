import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { adminApi, publicAsset } from '../api/admin';
import { Badge } from '../components/ui/Badge';
import { PageHeader } from '../components/ui/PageHeader';
import { Pagination } from '../components/ui/Pagination';
import { Table } from '../components/ui/Table';
import { useToast } from '../context/ToastContext';

/** Old cancel_orders page: products customers opened but did not buy (visited_users). */
export default function CancelOrders() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    adminApi
      .cancelOrders({ page, per_page: 50 })
      .then(setResult)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [page, toast]);

  const rows = (result?.data ?? []).map((row, i) => ({ ...row, _key: `${page}-${i}`, _n: (result.from ?? 1) + i }));
  const columns = [
    { key: '_n', header: '#', className: 'w-12' },
    { key: 'name', header: 'User Name' },
    { key: 'variant_name', header: 'Product Name' },
    { key: 'phone', header: 'Mobile' },
    { key: 'unit_price', header: 'Product_price', render: (row) => `₹${row.unit_price ?? 0}` },
    {
      key: 'product_img',
      header: 'Image',
      render: (row) =>
        row.product_img ? <img src={publicAsset(`product/images1/${row.product_img}`)} alt="" className="h-12 w-12 rounded object-cover" loading="lazy" /> : '—',
    },
    { key: 'status', header: 'Status', render: () => <Badge tone="red">Cancelled</Badge> },
    { key: 'created_at', header: 'Date' },
  ];

  return (
    <div>
      <PageHeader title="Cancel Orders" subtitle={result ? `${result.total.toLocaleString('en-IN')} records` : undefined} />
      <Table columns={columns} rows={rows} rowKey="_key" loading={loading} />
      <div className="mt-4">
        <Pagination meta={result} onPageChange={(p) => setParams({ page: String(p) })} />
      </div>
    </div>
  );
}
