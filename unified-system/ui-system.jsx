import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { createRoot } from 'react-dom/client';
let nextRootId = 0;
import { Popover } from '@base-ui/react/popover';
import { Dialog } from '@base-ui/react/dialog';
import { Switch } from '@base-ui/react/switch';
import { Checkbox } from '@base-ui/react/checkbox';
import { Button, Input, Textarea } from '../src/shadcn/ui.jsx';

// One owner per pattern. Screens supply labels, data and callbacks, not markup.
const roots = new Map();
let closePopover = () => {}, closeDialog = () => {}, sequence = 0;
let renderIcon = () => '';
function rootFor(id) {
  let host = document.getElementById(id);
  if (!host) { host = document.createElement('div'); host.id = id; document.body.append(host); }
  if (!roots.has(host)) roots.set(host, createRoot(host, { identifierPrefix: `us-root-${++nextRootId}-` }));
  return roots.get(host);
}
function Icon({ name }) {
  return <span className="us-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: renderIcon(name, 'ic') }} />;
}
function Action({ children, variant = 'outline', ...props }) {
  return <Button type="button" className="us-button" variant={variant} {...props}>{children}</Button>;
}
function Search({ value, onChange, label, inputRef }) {
  return <div className="us-search"><Icon name="search" /><Input ref={inputRef} className="us-input" aria-label={label} placeholder={label} value={value} onChange={e => onChange(e.target.value)} /></div>;
}
function ColumnMenu({ options: o }) {
  const [open, setOpen] = useState(true), [query, setQuery] = useState(''), [, update] = useState(0);
  const search = useRef(null);
  useEffect(() => { closePopover = () => setOpen(false); return () => { closePopover = () => {}; }; }, []);
  const rows = o.getRows(), generatedCount = o.generated?.length || 0, visible = rows.filter(r => r.visible).length + generatedCount;
  const changed = () => { update(n => n + 1); o.onChange?.(); };
  return <Popover.Root open={open} onOpenChange={setOpen} modal="trap-focus">
    <Popover.Portal><Popover.Positioner anchor={o.anchor} side="bottom" align="end" sideOffset={8} collisionPadding={12} className="us-positioner">
      <Popover.Popup className={`us-popover ${o.className || ''}`} data-us-root="" initialFocus={search} finalFocus={() => document.getElementById(o.triggerId) || o.anchor}>
        <div className="us-menu-heading"><Popover.Title>Columns</Popover.Title><span className="us-muted">{visible} of {rows.length + generatedCount} shown</span></div>
        <Popover.Description className="us-sr-only">Choose the columns shown in this view. Changes apply immediately.</Popover.Description>
        <Search inputRef={search} value={query} onChange={setQuery} label="Search columns" />
        <div className="us-menu-list">
          {rows.filter(r => r.label.toLowerCase().includes(query.toLowerCase())).map(r => <label className="us-switch-row" key={r.key}>
            <Icon name={r.icon || 'columns'} /><span>{r.label}</span>
            {r.required ? <span className="us-required">Always shown</span> : <Switch.Root className="us-switch" checked={r.visible} onCheckedChange={v => { o.onToggle(r.key, v); changed(); }}><Switch.Thumb className="us-switch-thumb" /></Switch.Root>}
          </label>)}
          {!rows.some(r => r.label.toLowerCase().includes(query.toLowerCase())) && <p className="us-empty">No matching columns.</p>}
        </div>
        {!!o.generated?.length && <div className="us-generated"><span className="us-label">Savant columns</span>{o.generated.map(c => <div className="us-switch-row" key={c.key}><Icon name="zap" /><span>{c.label}</span><Action variant="ghost" aria-label={`Remove ${c.label}`} onClick={() => { setOpen(false); o.onRemove(c.key); }}>Remove</Action></div>)}</div>}
        <div className="us-menu-footer"><Action variant="ghost" onClick={() => { o.onReset(); changed(); }}>Show all</Action>{o.onCreate && <Action variant="ghost" onClick={() => { setOpen(false); o.onCreate(); }}><Icon name="zap" />Create column</Action>}</div>
      </Popover.Popup>
    </Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}
function FilterPanel({ options: o }) {
  const [query, setQuery] = useState('');
  const reduce=useReducedMotion();
  return <section className="us-filter-panel" aria-label="Filters" data-us-root="">
    <header className="us-filter-heading"><h3>Filters</h3><Action variant="ghost" aria-label="Close filters" onClick={o.onClose}><Icon name="chevL" /></Action></header>
    <div className="us-filter-body">
      <div className="us-result-summary"><strong>{o.count.toLocaleString()} {o.entity}</strong><span>{o.applied.length ? `${o.applied.length} applied filter${o.applied.length === 1 ? '' : 's'}` : 'Add filters to narrow this view'}</span></div>
      {o.onAsk && <Action onClick={o.onAsk}><Icon name="zap" />Ask Savant to filter</Action>}
      <AnimatePresence initial={false}>{!!o.applied.length && <motion.section key="applied" className="us-filter-section" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} transition={{duration:reduce?0:.16}}><div className="us-section-heading"><span className="us-label">Applied filters</span><Action variant="ghost" onClick={o.onClear}>Clear all</Action></div><motion.div layout={!reduce} className="us-applied"><AnimatePresence initial={false}>{o.applied.map(a => <motion.button layout={!reduce} initial={{opacity:0,scale:reduce?1:.97}} animate={{opacity:1,scale:1}} exit={{opacity:0,scale:reduce?1:.97}} transition={{duration:reduce?0:.16}} className="us-filter-chip" type="button" key={a.key} onClick={a.onRemove} aria-label={`Remove ${a.label}`}><span>{a.label}</span><Icon name="x" /></motion.button>)}</AnimatePresence></motion.div></motion.section>}</AnimatePresence>
      <section className="us-filter-section"><label className="us-label">Add a filter</label><Search value={query} onChange={setQuery} label="Search filters" />
        {o.groups.map(g => { const fields = g.fields.filter(f => f.label.toLowerCase().includes(query.toLowerCase())); return fields.length ? <div className="us-filter-group" key={g.label}><h4>{g.label}</h4>{fields.map(f => <button className="us-field-option" type="button" key={f.key} onClick={e => f.onClick(e)}><Icon name={f.icon || 'filter'} /><span>{f.label}</span><Icon name="plus" /></button>)}</div> : null; })}
        {!o.groups.some(g => g.fields.some(f => f.label.toLowerCase().includes(query.toLowerCase()))) && <p className="us-empty">No matching filters.</p>}
      </section>
    </div>
    <footer className="us-filter-footer"><Action onClick={o.onSave}><Icon name="bookmark" />{o.saveLabel}</Action></footer>
  </section>;
}
function DialogShell({ title, description, size = 'standard', children, footer, onSubmit }) {
  const [open, setOpen] = useState(true);
  useEffect(() => { closeDialog = () => setOpen(false); return () => { closeDialog = () => {}; }; }, []);
  return <Dialog.Root open={open} onOpenChange={setOpen}>
    <Dialog.Portal><Dialog.Backdrop className="us-backdrop" /><Dialog.Popup className={`us-dialog us-dialog-${size}`} data-us-root="">
      <form onSubmit={e => { e.preventDefault(); onSubmit?.(); }}>
        <header className="us-dialog-header"><div><Dialog.Title className="us-dialog-title">{title}</Dialog.Title><Dialog.Description className="us-dialog-description">{description}</Dialog.Description></div><Action variant="ghost" aria-label="Close dialog" onClick={() => setOpen(false)}><Icon name="x" /></Action></header>
        <div className="us-dialog-body">{children}</div>
        <footer className="us-dialog-footer">{footer(() => setOpen(false))}</footer>
      </form>
    </Dialog.Popup></Dialog.Portal>
  </Dialog.Root>;
}
function ExportDialog({ options: o }) {
  const [selected, setSelected] = useState(new Set(o.selected));
  const id = useId();
  const submit = () => { if (o.count && selected.size) { closeDialog(); o.onConfirm([...selected]); } };
  return <DialogShell title={`Export ${o.entity}`} description={`Choose the columns for ${o.count.toLocaleString()} ${o.scope === 'selected' ? 'selected ' : ''}${o.entity}. Identity fields stay included.`} onSubmit={submit} footer={close => <><span className="us-muted" aria-live="polite">{selected.size} columns selected</span><div className="us-footer-actions"><Action onClick={close}>Cancel</Action><Button className="us-button" type="submit" disabled={!o.count || !selected.size}>Continue</Button></div></>}>
    <div className="us-section-heading"><h3 className="us-label">Columns</h3><div><Action variant="ghost" onClick={() => setSelected(new Set(o.columns.map(c => c.key)))}>Select all</Action><Action variant="ghost" onClick={() => setSelected(new Set(o.columns.filter(c => c.required).map(c => c.key)))}>Required only</Action></div></div>
    <div className="us-export-grid">{o.columns.map(c => <label className="us-checkbox-row" htmlFor={`${id}-${c.key}`} key={c.key}><Checkbox.Root id={`${id}-${c.key}`} className="us-checkbox" checked={selected.has(c.key)} disabled={c.required} onCheckedChange={v => setSelected(prev => { const next = new Set(prev); v ? next.add(c.key) : next.delete(c.key); return next; })}><Checkbox.Indicator><Icon name="check" /></Checkbox.Indicator></Checkbox.Root><span>{c.label}</span>{c.required && <span className="us-required">Required</span>}</label>)}</div>
    <p className="us-form-hint">Prototype: this prepares an export configuration. No file is downloaded.</p>
  </DialogShell>;
}
function FormDialog({ options: o }) {
  const [values, setValues] = useState(Object.fromEntries(o.fields.map(f => [f.key, f.value || '']))), [drafted, setDrafted] = useState(false);
  const id = useId(), valid = o.fields.every(f => !f.required || values[f.key].trim());
  const submit = () => { if (valid) { closeDialog(); o.onSubmit(values); } };
  return <DialogShell title={o.title} description={o.description} size={o.size || 'editor'} onSubmit={submit} footer={close => <><span className="us-muted">{o.footerNote || 'Changes apply to this prototype session.'}</span><div className="us-footer-actions"><Action onClick={close}>Cancel</Action><Button className="us-button" type="submit" disabled={!valid}>{o.submitLabel}</Button></div></>}>
    {o.fields.map(f => <div className="us-form-field" key={f.key}><div className="us-section-heading"><label className="us-label" htmlFor={`${id}-${f.key}`}>{f.label}{f.required ? ' *' : ''}</label>{f.draft && <Action variant="ghost" disabled={!values.name?.trim()} onClick={() => { setValues(v => ({ ...v, [f.key]: f.draft(v) })); setDrafted(true); }}><img src="assets/savant-orb-paused.png" alt="" className="us-orb" onError={e => { e.currentTarget.hidden = true; }} />Use starter template</Action>}</div>{f.multiline ? <Textarea className="us-input us-textarea" id={`${id}-${f.key}`} required={f.required} placeholder={f.placeholder} value={values[f.key]} onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))} /> : <Input className="us-input" id={`${id}-${f.key}`} required={f.required} placeholder={f.placeholder} value={values[f.key]} onChange={e => setValues(v => ({ ...v, [f.key]: e.target.value }))} />}{f.hint && <p className="us-form-hint">{f.hint}</p>}</div>)}
    {drafted && <p className="us-form-hint" role="status">Starter template added. Review and adapt it before saving.</p>}
  </DialogShell>;
}
window.SproutsUI = {
  configure({ icon }) { renderIcon = icon; },
  openColumns(options) { closePopover(); rootFor('unified-popover-root').render(<ColumnMenu key={++sequence} options={options} />); },
  closePopover() { closePopover(); },
  renderFilters(host, options) { if (!roots.has(host)) { host.replaceChildren(); roots.set(host, createRoot(host, { identifierPrefix: `us-root-${++nextRootId}-` })); } roots.get(host).render(<FilterPanel options={options} />); },
  unmountFilters(host) { const root=roots.get(host); if(root){root.unmount();roots.delete(host);} },
  openExport(options) { rootFor('unified-dialog-root').render(<ExportDialog key={++sequence} options={options} />); },
  openForm(options) { rootFor('unified-dialog-root').render(<FormDialog key={++sequence} options={options} />); },
  closeDialog() { closeDialog(); },
};
