import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { usersApi } from '../api/users';
import { Button } from '../components/ui/Button';
import { FormInput } from '../components/ui/FormInput';
import { Modal } from '../components/ui/Modal';
import { Pagination } from '../components/ui/Pagination';
import { Table } from '../components/ui/Table';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '—');

const columns = [
  { key: 'id', header: 'ID', className: 'w-16' },
  { key: 'name', header: 'Name' },
  { key: 'email', header: 'Email' },
  { key: 'phone', header: 'Phone' },
  { key: 'created_at', header: 'Joined', render: (row) => formatDate(row.created_at) },
];

export default function Users() {
  const toast = useToast();
  // Page & search live in the URL, so reload/back keep the same view.
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const currentSearch = params.get('search') ?? '';
  const [search, setSearch] = useState(currentSearch);
  const debouncedSearch = useDebounce(search.trim());

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const setQuery = useCallback(
    (next) =>
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(next)) {
            if (!value || (key === 'page' && Number(value) === 1)) p.delete(key);
            else p.set(key, String(value));
          }
          return p;
        },
        { replace: true },
      ),
    [setParams],
  );

  // New search term → back to page 1.
  useEffect(() => {
    if (debouncedSearch !== currentSearch) setQuery({ search: debouncedSearch, page: 1 });
  }, [debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    usersApi
      .list({ page, search: currentSearch })
      .then((data) => {
        if (!cancelled) setResult(data);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, currentSearch, toast]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users</h1>
          <p className="mt-1 text-sm text-slate-600">{result ? `${result.total} users` : 'Loading…'}</p>
        </div>
        <FormInput
          type="search"
          placeholder="Search name, email or phone…"
          aria-label="Search users"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-80"
        />
      </div>

      <Table columns={columns} rows={result?.data ?? []} loading={loading} onRowClick={setSelected} />
      <Pagination meta={result} onPageChange={(p) => setQuery({ page: p })} />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name ?? 'User'}
        footer={
          <Button variant="secondary" onClick={() => setSelected(null)}>
            Close
          </Button>
        }
      >
        {selected ? (
          <dl className="grid grid-cols-3 gap-y-2 text-sm">
            {Object.entries(selected).map(([key, value]) => (
              <div key={key} className="contents">
                <dt className="font-medium text-slate-500">{key}</dt>
                <dd className="col-span-2 break-all text-slate-800">{value === null || value === '' ? '—' : String(value)}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </Modal>
    </div>
  );
}
