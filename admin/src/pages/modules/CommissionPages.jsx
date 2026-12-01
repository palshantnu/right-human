import { useEffect, useState } from 'react';
import { modApi } from '../../api/admin';
import { Field } from '../../components/form/Fields';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table } from '../../components/ui/Table';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const money = (n) => `₹${(Number(n) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => [i + 1, m]);
const RANGES = [
  ['today', 'Today'],
  ['week', 'This week'],
  ['month', 'This month'],
];

function useReport(path, filters) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const key = JSON.stringify(filters);
  useEffect(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(JSON.parse(key)).filter(([, v]) => v !== '' && v != null));
    modApi
      .get(path, params)
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [path, key, toast]);
  return { data, loading };
}

function Filters({ filters, setFilters, fields }) {
  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  return (
    <div className="mb-4 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
      {fields.map((f) => (
        <div key={f.name} className="w-44">
          <Field field={f} value={filters[f.name]} onChange={set} />
        </div>
      ))}
      <Button variant="secondary" size="sm" onClick={() => setFilters(Object.fromEntries(fields.map((f) => [f.name, ''])))}>
        Reset
      </Button>
    </div>
  );
}

function toCsv(columns, rows, name) {
  const cell = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = [columns.map((c) => c.header).join(','), ...rows.map((r) => columns.map((c) => cell(c.csv ? c.csv(r) : r[c.key])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([`﻿${text}`], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Commision → Excel commision (OrderController::excelcommision) */
export function ExcelCommission() {
  const [filters, setFilters] = useState({ staff_id: '', date_range: '', start_date: '', end_date: '' });
  const { data, loading } = useReport('commission/excel', filters);
  const rows = data?.rows ?? [];
  const columns = [
    { key: '_n', header: '#', render: (r) => rows.indexOf(r) + 1, csv: (r) => rows.indexOf(r) + 1 },
    { key: 'staff_name', header: 'Staff Name' },
    { key: 'user_name', header: 'Customer' },
    { key: 'order_number', header: 'Order Number' },
    { key: 'product_name', header: 'Product Name', render: (r) => <span className="block max-w-xs truncate" title={r.product_name}>{r.product_name ?? '—'}</span> },
    { key: 'grand_total', header: 'Order Amount', render: (r) => money(r.grand_total) },
    { key: 'commission_amount', header: 'Commission', render: (r) => money(r.commission_amount) },
    { key: 'created_at', header: 'Date' },
  ];
  return (
    <div>
      <PageHeader
        title="Excel commision"
        subtitle={`${rows.length} entries · total ${money(rows.reduce((s, r) => s + Number(r.commission_amount || 0), 0))}`}
        actions={
          <Button variant="secondary" onClick={() => toCsv(columns, rows, 'commission.csv')} disabled={!rows.length}>
            Download Excel (CSV)
          </Button>
        }
      />
      <Filters
        filters={filters}
        setFilters={setFilters}
        fields={[
          { name: 'staff_id', label: 'Staff', type: 'select', options: (data?.staff ?? []).map((s) => [s.id, s.name]), placeholder: 'All staff' },
          { name: 'date_range', label: 'Period', type: 'select', options: RANGES, placeholder: 'Any time' },
          { name: 'start_date', label: 'From', type: 'date' },
          { name: 'end_date', label: 'To', type: 'date' },
        ]}
      />
      {data?.summary?.length ? (
        <div className="mb-4 flex flex-wrap gap-3">
          {data.summary.map((s) => (
            <div key={s.name} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm">
              <span className="text-slate-500">{s.name}: </span>
              <span className="font-semibold text-slate-900">{money(s.total_commission)}</span>
            </div>
          ))}
        </div>
      ) : null}
      <Table columns={columns} rows={rows} loading={loading} />
    </div>
  );
}

/** Commision → Commision Bank Statment (OrderController::orderbankstatement) */
export function BankStatement() {
  const [filters, setFilters] = useState({ paymentmethod: '', dateRange: '', monthFilter: '', startDateFilter: '', endDateFilter: '' });
  const { data, loading } = useReport('commission/bank-statement', filters);
  const rows = data?.rows ?? [];
  const columns = [
    { key: '_n', header: '#', render: (r) => rows.indexOf(r) + 1, csv: (r) => rows.indexOf(r) + 1 },
    { key: 'order_number', header: 'Order Number' },
    { key: 'payment_mode', header: 'Payment Mode', render: (r) => String(r.payment_mode ?? '—').toUpperCase() },
    { key: 'bankname', header: 'Bank / UPI', render: (r) => r.bankname || r.upi_name || '—', csv: (r) => r.bankname || r.upi_name || '' },
    { key: 'utrnumber', header: 'UTR No.' },
    { key: 'grand_total', header: 'Grand Total', render: (r) => money(r.grand_total) },
    { key: 'partial_amount', header: 'Partial', render: (r) => money(r.partial_amount) },
    { key: 'remaining_amount', header: 'Remaining', render: (r) => money(r.remaining_amount) },
    { key: 'staffpercent', header: 'Commission', render: (r) => money(r.staffpercent) },
    { key: 'created_at', header: 'Date' },
  ];
  const total = rows.reduce((s, r) => s + Number(r.grand_total || 0), 0);
  return (
    <div>
      <PageHeader
        title="Commision Bank Statment"
        subtitle={`${rows.length} POS orders · ${money(total)}`}
        actions={
          <Button variant="secondary" onClick={() => toCsv(columns, rows, 'bank-statement.csv')} disabled={!rows.length}>
            Download (CSV)
          </Button>
        }
      />
      <Filters
        filters={filters}
        setFilters={setFilters}
        fields={[
          { name: 'paymentmethod', label: 'Payment Mode', type: 'select', options: [['cash', 'Cash'], ['bank', 'Bank'], ['upi', 'UPI']], placeholder: 'All' },
          { name: 'dateRange', label: 'Period', type: 'select', options: RANGES.slice(0, 2), placeholder: 'Any time' },
          { name: 'monthFilter', label: 'Month', type: 'select', options: MONTHS, placeholder: 'Any month' },
          { name: 'startDateFilter', label: 'From', type: 'date' },
          { name: 'endDateFilter', label: 'To', type: 'date' },
        ]}
      />
      <Table columns={columns} rows={rows} loading={loading} />
    </div>
  );
}

/** Staff commission (OrderController::employeecommsionproduct): staff see their own POS commission. */
export function StaffCommission() {
  const { isType } = useAuth();
  const [staff, setStaff] = useState([]);
  const [filters, setFilters] = useState({ staff_id: '', monthFilter: '', startDateFilter: '', endDateFilter: '' });
  const { data, loading } = useReport('commission/staff', filters);
  useEffect(() => {
    if (isType('1')) modApi.get('staff').then(setStaff).catch(() => {});
  }, [isType]);
  const rows = data?.rows ?? [];
  return (
    <div>
      <PageHeader title="Staff Commission" subtitle={`${rows.length} orders · total ${money(data?.total)}`} />
      <Filters
        filters={filters}
        setFilters={setFilters}
        fields={[
          ...(isType('1') ? [{ name: 'staff_id', label: 'Staff', type: 'select', options: staff.map((s) => [s.id, s.name]), placeholder: 'All staff' }] : []),
          { name: 'monthFilter', label: 'Month', type: 'select', options: MONTHS, placeholder: 'Any month' },
          { name: 'startDateFilter', label: 'From', type: 'date' },
          { name: 'endDateFilter', label: 'To', type: 'date' },
        ]}
      />
      <Table
        loading={loading}
        rows={rows}
        columns={[
          { key: '_n', header: '#', render: (r) => rows.indexOf(r) + 1, className: 'w-12' },
          { key: 'staff_name', header: 'Staff' },
          { key: 'order_number', header: 'Order Number' },
          { key: 'staffpercent', header: 'Commission', render: (r) => money(r.staffpercent) },
          { key: 'created_at', header: 'Date' },
        ]}
      />
    </div>
  );
}
