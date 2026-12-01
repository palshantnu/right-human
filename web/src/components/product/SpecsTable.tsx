export function SpecsTable({ specs, caption }: { specs: { label: string; value: string }[]; caption: string }) {
  if (!specs.length) return null;
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      <table className="w-full text-left text-small">
        <caption className="sr-only">{caption}</caption>
        <tbody className="divide-y divide-slate-200">
          {specs.map((spec) => (
            <tr key={spec.label} className="even:bg-surface">
              <th scope="row" className="w-2/5 px-4 py-3 font-semibold text-slate-600">{spec.label}</th>
              <td className="px-4 py-3 text-ink">{spec.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
