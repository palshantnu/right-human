import { useCallback, useEffect, useMemo, useState } from 'react';
import { modApi } from '../../api/admin';
import { useToast } from '../../context/ToastContext';
import { ActionMenu } from '../ui/ActionMenu';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';
import { Table } from '../ui/Table';
import { FieldGrid } from './Fields';

/**
 * List + add/edit modal for a generic admin resource (/api/admin/r/:resource).
 * config: {
 *   resource, title, subtitle, columns: [{ key, header, render }], fields: [{ name, column?, type, ... }],
 *   status?: column, canCreate?, canEdit?, canDelete?, query?, filter?(rows), defaults?, addLabel?, toolbar?
 * }
 */
export function ResourcePage({ config }) {
  const toast = useToast();
  const { resource, title, subtitle, columns, fields, status, query, canCreate = true, canEdit = true, canDelete = true } = config;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // {} for new, row for edit
  const [deleting, setDeleting] = useState(null);
  const queryKey = JSON.stringify(query ?? {});

  const load = useCallback(() => {
    setLoading(true);
    modApi
      .list(resource, JSON.parse(queryKey))
      .then(setRows)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [resource, queryKey, toast]);
  useEffect(load, [load]);

  async function toggle(row) {
    try {
      toast.success(await modApi.status(resource, row.id, Number(row[status]) === 1 ? 0 : 1));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const shown = config.filter ? config.filter(rows) : rows;
  const allColumns = useMemo(() => {
    const cols = [{ key: '_n', header: '#', render: (row) => shown.indexOf(row) + 1, className: 'w-12' }, ...columns];
    if (status) {
      cols.push({
        key: '_status',
        header: 'Status',
        render: (row) => (
          <button type="button" onClick={() => toggle(row)} title="Click to change">
            {Number(row[status]) === 1 ? <Badge tone="green">Active</Badge> : <Badge tone="red">Inactive</Badge>}
          </button>
        ),
      });
    }
    if (canEdit || canDelete || config.rowActions) {
      cols.push({
        key: '_actions',
        header: 'Action',
        render: (row) => (
          <div className="flex items-center gap-1.5">
            {canEdit ? (
              <Button size="sm" variant="secondary" onClick={() => setEditing(row)}>
                Edit
              </Button>
            ) : null}
            <ActionMenu
              items={[
                ...(config.rowActions ? config.rowActions(row, load) : []),
                ...(canDelete ? [{ label: 'Delete', danger: true, onClick: () => setDeleting(row) }] : []),
              ]}
            />
          </div>
        ),
      });
    }
    return cols;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns, shown, status, canEdit, canDelete]);

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle ?? `${shown.length} records`}
        actions={
          <>
            {config.toolbar ? config.toolbar(load) : null}
            {canCreate ? <Button onClick={() => setEditing({})}>{config.addLabel ?? `Add ${config.singular ?? title}`}</Button> : null}
          </>
        }
      />
      {config.intro ?? null}
      <Table columns={allColumns} rows={shown} loading={loading} />
      <ResourceForm
        open={Boolean(editing)}
        row={editing}
        config={config}
        onClose={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          load();
        }}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        message="Delete this record? This cannot be undone."
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await modApi.remove(resource, deleting.id));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

/** Values for the form from a DB row (request key ← column). Files start empty. */
export function initialValues(fields, row, defaults = {}) {
  const out = { ...defaults };
  for (const f of fields) {
    if (f.type === 'image' || f.type === 'file') out[f.name] = null;
    else if (row && (f.column ?? f.name) in row) {
      const v = row[f.column ?? f.name] ?? '';
      // date inputs need YYYY-MM-DD (DB gives "YYYY-MM-DD HH:MM:SS")
      out[f.name] = f.type === 'date' && v ? String(v).slice(0, 10) : v;
    }
    else if (!(f.name in out)) out[f.name] = f.type === 'checkbox' ? 0 : '';
  }
  return out;
}

function ResourceForm({ open, row, config, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(row?.id);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setValues(initialValues(config.fields, isEdit ? row : null, config.defaults));
      setErrors({});
    }
  }, [open, row, isEdit, config.fields, config.defaults]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = config.beforeSubmit ? config.beforeSubmit(values, row) : values;
      const result = isEdit ? await modApi.update(config.resource, row.id, body) : await modApi.create(config.resource, body);
      toast.success(result.message);
      onSaved();
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const existing = isEdit ? row : {};
  return (
    <Modal open={open} onClose={onClose} title={`${isEdit ? 'Edit' : 'Add'} ${config.singular ?? config.title}`} size="lg">
      <form onSubmit={submit} className="space-y-5">
        <div className="max-h-[65vh] overflow-y-auto pr-1">
          <FieldGrid fields={config.fields} values={values} errors={errors} existing={existing} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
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
    </Modal>
  );
}
