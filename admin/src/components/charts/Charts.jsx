/** Small dependency-free SVG charts for the dashboard. */
import { useState } from 'react';

const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`;
const short = (n) => {
  const v = Number(n) || 0;
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${(v / 1e3).toFixed(0)}K`;
  return `₹${v}`;
};
const niceMax = (v) => {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / p) * p;
};

/** Revenue bars (left axis) + orders line (right axis). points: [{ label, revenue, orders }] */
export function SalesChart({ points, formatLabel = (l) => l }) {
  const [hover, setHover] = useState(null);
  const W = 640;
  const H = 260;
  const pad = { l: 54, r: 40, t: 14, b: 30 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  // minimums keep the axis readable when a period has no sales
  const maxR = Math.max(1000, niceMax(Math.max(...points.map((p) => p.revenue), 0)));
  const maxO = Math.max(4, niceMax(Math.max(...points.map((p) => p.orders), 0)));
  const step = iw / Math.max(points.length, 1);
  const bw = Math.max(3, Math.min(28, step * 0.6));
  const x = (i) => pad.l + step * i + step / 2;
  const yR = (v) => pad.t + ih - (v / maxR) * ih;
  const yO = (v) => pad.t + ih - (v / maxO) * ih;
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${yO(p.orders)}`).join(' ');
  const every = Math.ceil(points.length / 8);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const h = hover !== null ? points[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Sales and orders chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={pad.t + ih * (1 - t)} y2={pad.t + ih * (1 - t)} stroke="#e2e8f0" strokeDasharray={t ? '3 4' : '0'} />
            <text x={pad.l - 8} y={pad.t + ih * (1 - t) + 4} textAnchor="end" fontSize="11" fill="#64748b">
              {short(maxR * t)}
            </text>
            <text x={W - pad.r + 8} y={pad.t + ih * (1 - t) + 4} fontSize="11" fill="#64748b">
              {Math.round(maxO * t)}
            </text>
          </g>
        ))}
        {points.map((p, i) => (
          <g key={p.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={x(i) - step / 2} y={pad.t} width={step} height={ih} fill={hover === i ? '#f1f5f9' : 'transparent'} />
            <rect x={x(i) - bw / 2} y={yR(p.revenue)} width={bw} height={Math.max(0, pad.t + ih - yR(p.revenue))} rx="3" fill="#2563eb" />
            {i % every === 0 || i === points.length - 1 ? (
              <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#64748b">
                {formatLabel(p.label)}
              </text>
            ) : null}
          </g>
        ))}
        <path d={line} fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle key={`c${p.label}`} cx={x(i)} cy={yO(p.orders)} r={points.length > 40 ? 0 : 3.5} fill="#fff" stroke="#8b5cf6" strokeWidth="2" pointerEvents="none" />
        ))}
      </svg>
      {h ? (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
          <div className="font-semibold">{formatLabel(h.label)}</div>
          <div>Sales {inr(h.revenue)}</div>
          <div>Orders {h.orders}</div>
        </div>
      ) : null}
    </div>
  );
}

/** Donut with a centre total. segments: [{ label, value, color }] */
export function Donut({ segments, centerLabel }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  const R = 70;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <svg viewBox="0 0 180 180" className="h-44 w-44 shrink-0" role="img" aria-label={`${centerLabel}: ${total}`}>
      <circle cx="90" cy="90" r={R} fill="none" stroke="#f1f5f9" strokeWidth="22" />
      {total > 0
        ? segments.map((s) => {
            const len = (s.value / total) * C;
            const el = (
              <circle
                key={s.label}
                cx="90"
                cy="90"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth="22"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 90 90)"
              />
            );
            offset += len;
            return el;
          })
        : null}
      <text x="90" y="88" textAnchor="middle" fontSize="26" fontWeight="700" fill="#0f172a">
        {total.toLocaleString('en-IN')}
      </text>
      <text x="90" y="108" textAnchor="middle" fontSize="11" fill="#64748b">
        {centerLabel}
      </text>
    </svg>
  );
}

export { inr };
