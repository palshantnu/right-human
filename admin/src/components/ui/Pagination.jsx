/** Works directly with Laravel paginator meta (current_page, last_page, total, from, to). */
export function Pagination({ meta, onPageChange }) {
  if (!meta || meta.total === 0) return null;
  const { current_page: page, last_page: lastPage, total, from, to } = meta;

  const pages = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(lastPage, page + 2); p += 1) pages.push(p);

  const btn = 'min-w-9 rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-slate-600">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong>
      </p>
      <div className="flex items-center gap-1">
        <button type="button" className={`${btn} border-slate-300 bg-white`} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
          Prev
        </button>
        {pages[0] > 1 ? <span className="px-1 text-slate-400">…</span> : null}
        {pages.map((p) => (
          <button
            key={p}
            type="button"
            aria-current={p === page ? 'page' : undefined}
            className={`${btn} ${p === page ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white hover:bg-slate-50'}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        {pages.at(-1) < lastPage ? <span className="px-1 text-slate-400">…</span> : null}
        <button
          type="button"
          className={`${btn} border-slate-300 bg-white`}
          disabled={page >= lastPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
