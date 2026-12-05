import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { modApi, publicAsset } from '../../api/admin';
import { env } from '../../config/env';

export const inputCls =
  'block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-50';

function Wrap({ id, label, error, hint, children, className = '' }) {
  return (
    <div className={className}>
      {label ? (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="mt-1 text-sm text-red-600">{error}</p> : hint ? <p className="mt-1 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

/**
 * One form field. field: { name, label, type, options:[[value,label]], hint, required, dir (image folder), rows, placeholder }
 * types: text | email | url | number | textarea | richtext | select | radio | checkbox | image | file | date | datetime-local | color
 */
export function Field({ field, value, onChange, error, existing }) {
  const id = useId();
  const { type = 'text', label, hint, options = [], required, placeholder, rows = 4 } = field;
  const set = (v) => onChange(field.name, v);

  if (type === 'checkbox') {
    return (
      <Wrap error={error} hint={hint} className={field.className}>
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600" checked={Boolean(Number(value) || value === true)} onChange={(e) => set(e.target.checked ? 1 : 0)} />
          {label}
        </label>
      </Wrap>
    );
  }
  if (type === 'radio') {
    return (
      <Wrap label={label} error={error} hint={hint} className={field.className}>
        <div className="flex flex-wrap gap-4" role="radiogroup" aria-label={label}>
          {options.map(([v, l]) => (
            <label key={v} className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input type="radio" name={`${id}-${field.name}`} className="h-4 w-4 border-slate-300 text-brand-600 focus:ring-brand-600" checked={String(value ?? '') === String(v)} onChange={() => set(v)} />
              {l}
            </label>
          ))}
        </div>
      </Wrap>
    );
  }
  if (type === 'select') {
    return (
      <Wrap id={id} label={label} error={error} hint={hint} className={field.className}>
        <select id={id} className={inputCls} value={value ?? ''} required={required} onChange={(e) => set(e.target.value)}>
          <option value="">{placeholder ?? `Select ${label ?? ''}`}</option>
          {options.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Wrap>
    );
  }
  if (type === 'textarea') {
    return (
      <Wrap id={id} label={label} error={error} hint={hint} className={field.className}>
        <textarea id={id} rows={rows} className={inputCls} value={value ?? ''} required={required} placeholder={placeholder} onChange={(e) => set(e.target.value)} />
      </Wrap>
    );
  }
  if (type === 'richtext') {
    return (
      <Wrap label={label} error={error} hint={hint} className={field.className}>
        <RichText value={value ?? ''} onChange={set} label={label} />
      </Wrap>
    );
  }
  if (type === 'image' || type === 'file') {
    return (
      <Wrap id={id} label={label} error={error} hint={hint} className={field.className}>
        <FilePicker id={id} accept={field.accept ?? (type === 'image' ? 'image/*' : undefined)} file={value instanceof File ? value : null} existing={existing ? (field.storage ? `${env.apiUrl}/storage/${existing}` : field.dir ? publicAsset(`${field.dir}/${existing}`) : null) : null} image={type === 'image'} onChange={set} existingName={existing} />
      </Wrap>
    );
  }
  return (
    <Wrap id={id} label={label} error={error} hint={hint} className={field.className}>
      <input
        id={id}
        type={type}
        step={type === 'number' ? field.step ?? 'any' : undefined}
        className={type === 'color' ? 'h-10 w-20 rounded border border-slate-300' : inputCls}
        value={value ?? ''}
        required={required}
        placeholder={placeholder}
        readOnly={field.readOnly}
        onChange={(e) => set(e.target.value)}
      />
    </Wrap>
  );
}

function FilePicker({ id, accept, file, existing, existingName, image, onChange }) {
  const preview = useMemo(() => (file && image ? URL.createObjectURL(file) : null), [file, image]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  const shown = preview ?? (image ? existing : null);
  return (
    <div className="flex items-center gap-3">
      {shown ? <img src={shown} alt="" className="h-14 w-14 shrink-0 rounded border border-slate-200 object-cover" /> : null}
      <div className="min-w-0 flex-1">
        <input
          id={id}
          type="file"
          accept={accept}
          onChange={(e) => onChange(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
        />
        {!file && existingName && !image ? (
          <a href={existing ?? '#'} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-xs text-brand-600 hover:underline">
            Current: {existingName}
          </a>
        ) : null}
      </div>
    </div>
  );
}

const TOOLS = [
  ['bold', 'B', 'Bold'],
  ['italic', 'I', 'Italic'],
  ['underline', 'U', 'Underline'],
  ['insertUnorderedList', '• List', 'Bulleted list'],
  ['insertOrderedList', '1. List', 'Numbered list'],
  ['formatBlock:h3', 'H', 'Heading'],
  ['formatBlock:p', '¶', 'Paragraph'],
  ['createLink', 'Link', 'Insert link'],
  ['removeFormat', 'Clear', 'Clear formatting'],
];

/** Small HTML editor (replaces Summernote) with photo upload and a "HTML" toggle for raw editing. */
export function RichText({ value, onChange, label }) {
  const ref = useRef(null);
  const fileRef = useRef(null);
  const savedRange = useRef(null);
  const [html, setHtml] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) ref.current.innerHTML = value || '';
  }, [value, html]);
  function run(cmd) {
    ref.current?.focus();
    if (cmd === 'createLink') {
      const url = window.prompt('Link URL');
      if (url) document.execCommand('createLink', false, url);
    } else if (cmd.startsWith('formatBlock:')) document.execCommand('formatBlock', false, cmd.split(':')[1]);
    else document.execCommand(cmd, false);
    onChange(ref.current?.innerHTML ?? '');
  }
  function pickPhoto() {
    // remember the cursor so the photo goes where the user was typing
    const sel = window.getSelection();
    savedRange.current = sel && sel.rangeCount && ref.current?.contains(sel.anchorNode) ? sel.getRangeAt(0) : null;
    setError('');
    fileRef.current?.click();
  }
  async function upload(file) {
    if (!file) return;
    setUploading(true);
    try {
      const res = await modApi.postForm('editor-image', { file });
      const url = res.data?.url;
      if (!url) throw new Error('Upload failed');
      const alt = (file.name || 'photo').replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
      const tag = `<img src="${url}" alt="${alt.replace(/"/g, '')}" style="max-width:100%;height:auto">`;
      if (html) {
        onChange(`${value || ''}\n<p>${tag}</p>`);
      } else {
        ref.current?.focus();
        const sel = window.getSelection();
        if (savedRange.current && sel) {
          sel.removeAllRanges();
          sel.addRange(savedRange.current);
          document.execCommand('insertHTML', false, `<p>${tag}</p>`);
        } else if (ref.current) {
          ref.current.insertAdjacentHTML('beforeend', `<p>${tag}</p>`);
        }
        onChange(ref.current?.innerHTML ?? '');
      }
    } catch (err) {
      setError(err.message || 'Could not upload the photo');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }
  return (
    <div className="rounded-md border border-slate-300 bg-white focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-600/20">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 px-2 py-1">
        {!html
          ? TOOLS.map(([cmd, text, title]) => (
              <button key={cmd} type="button" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={() => run(cmd)} className="rounded px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100">
                {text}
              </button>
            ))
          : null}
        <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={pickPhoto} disabled={uploading} className="rounded px-2 py-1 text-xs font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-60" title="Add a photo">
          {uploading ? 'Uploading…' : '🖼 Photo'}
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
        <button type="button" onClick={() => setHtml((v) => !v)} className="ml-auto rounded px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100">
          {html ? 'Editor' : 'HTML'}
        </button>
      </div>
      {error ? <p className="px-3 pt-2 text-xs text-red-600">{error}</p> : null}
      {html ? (
        <textarea aria-label={label} className="block min-h-48 w-full rounded-b-md p-3 font-mono text-xs focus:outline-none" value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <div
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => onChange(e.currentTarget.innerHTML)}
          className="prose-sm min-h-48 max-w-none p-3 text-sm focus:outline-none [&_a]:text-brand-600 [&_a]:underline [&_h3]:text-base [&_h3]:font-semibold [&_img]:my-2 [&_img]:max-h-80 [&_img]:rounded-lg [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5"
        />
      )}
    </div>
  );
}

/** Field grid used by forms. fields with `full: true` span both columns. */
export function FieldGrid({ fields, values, errors = {}, onChange, existing = {} }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields
        .filter((f) => !f.hidden || !f.hidden(values))
        .map((f) => (
          <div key={f.name} className={f.full || ['textarea', 'richtext'].includes(f.type) ? 'sm:col-span-2' : ''}>
            <Field field={f} value={values[f.name]} onChange={onChange} error={errors[f.name]?.[0]} existing={existing[f.column ?? f.name]} />
          </div>
        ))}
    </div>
  );
}
