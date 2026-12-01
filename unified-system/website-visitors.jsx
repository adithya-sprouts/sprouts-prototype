import React, { useState, useEffect, useRef, useId } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog } from '@base-ui/react/dialog';
import { Popover } from '@base-ui/react/popover';
import { Checkbox } from '@base-ui/react/checkbox';
import { Collapsible } from '@base-ui/react/collapsible';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Button, Input, Textarea, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../src/shadcn/ui.jsx';
import {DataColumnHead,useTableColumns} from './table-column-head.jsx';
import { STORAGE_KEY, TABS, STATUSES, STAGES, BUYING_STAGES, connectedDomains, emptyData, classifyPage, FIELDS, COLUMNS, DEFAULT_COLUMNS, PLAYBOOKS, seed, clone, uid, condition, records, metrics, matches, validRule, domainName, duration, age, csv, money, normalizeSaved } from './visitors-model.mjs';
let bridge,
  root,
  data,
  requestAutomationDraft,
  saveError = '';
const n = x => Number(x || 0).toLocaleString();
function I({
  name
}) {
  return <span className="wv-icon" aria-hidden="true" dangerouslySetInnerHTML={{
    __html: bridge.icon(({pencil:'edit',file:'sources'})[name] || name, 'ic')
  }} />;
}
function Btn({
  children,
  icon,
  primary,
  quiet,
  ...p
}) {
  return <Button type="button" variant={primary ? 'default' : quiet ? 'ghost' : 'outline'} className={quiet ? 'tool' : 'btn sm ' + (primary ? 'primary' : 'ghost')} {...p}>{icon && <I name={icon} />} {children}</Button>;
}
function Check({
  label,
  checked,
  partial,
  onChange
}) {
  return <Checkbox.Root className={`cbox ${checked ? 'on' : partial ? 'part' : ''}`} aria-label={label} checked={checked} indeterminate={partial} onCheckedChange={onChange}><Checkbox.Indicator>{partial ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12" /></svg> : <I name="check" />}</Checkbox.Indicator></Checkbox.Root>;
}
function Field({
  label,
  hint,
  children
}) {
  const id = useId();
  return <div className="field"><label className="lbl" htmlFor={id}>{label}</label>{React.cloneElement(children, {
      id
    })}{hint && <p className="hint">{hint}</p>}</div>;
}
function Select(p) {
  return <select className="textinput" {...p} />;
}
function Text(p) {
  return <Input className="textinput" {...p} />;
}
function Area(p) {
  return <Textarea className="textinput" {...p} />;
}
function Search({
  value,
  onChange,
  label
}) {
  return <div className="psearch"><I name="search" /><input value={value} onChange={e => onChange(e.target.value)} placeholder={label} aria-label={label} /></div>;
}
function Badge({
  children,
  tone = ''
}) {
  return <span className={'pill ' + (tone || 'lo')}>{children}</span>;
}
function Tabs({
  values,
  value,
  onChange,
  label
}) {
  return <div className="seg" role="group" aria-label={label}>{values.map(v => <button type="button" key={v} className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{v}</button>)}</div>;
}
function Modal({
  title,
  description,
  children,
  onClose,
  footer,
  wide = false,
  drawer = false,
  identity,
  back
}) {
  return <Dialog.Root open onOpenChange={v => !v && onClose()}><Dialog.Portal><Dialog.Backdrop className="scrim wv-backdrop" /><Dialog.Popup data-us-root="" data-visitors="" className={`wv-modal ${wide ? 'wide' : ''} ${drawer ? 'wv-drawer' : ''}`}><header className="mo-head">{back && <Btn quiet icon="arrowL" aria-label="Back to visitor" onClick={back}/>}<div className="wv-modal-heading"><Dialog.Title render={<h3 />}>{identity || title}</Dialog.Title><Dialog.Description className="mo-lead">{description}</Dialog.Description></div><Btn quiet icon="x" aria-label="Close dialog" onClick={onClose} /></header><div className="mo-body wv-modal-body">{children}</div><footer className="mo-foot">{footer || <Btn onClick={onClose}>Close</Btn>}</footer></Dialog.Popup></Dialog.Portal></Dialog.Root>;
}
function Menu({
  label,
  icon = 'more',
  trigger,
  children
}) {
  return <Popover.Root><Popover.Trigger className={trigger?'bulk-act wv-segment-trigger':'tool'} aria-label={label} title={label}><I name={icon} />{trigger&&<><span>{trigger}</span><I name="chevD"/></>}</Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={12} className="wv-positioner"><Popover.Popup className="pop wv-menu" data-us-root="" data-visitors=""><Popover.Title className="pop-head">{label}</Popover.Title>{children}</Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
function Item({
  children,
  icon,
  onClick
}) {
  return <Popover.Close className="pop-item" onClick={onClick}>{icon && <I name={icon} />} {children}</Popover.Close>;
}
function Empty({
  title = 'No matching records',
  description = 'Try another search or clear the filters.',
  illustration = false,
  children
}) {
  return <div className={'wv-empty'+(illustration?' wv-connect-empty':'')}>{illustration?<img className="wv-connect-art" src="./assets/website-visitors-connect-glass-v2.png" width="200" height="200" alt=""/>:<I name="search" />}<h3>{title}</h3><p>{description}</p><div className="wv-empty-actions">{children}</div></div>;
}
function Disclosure({children,className='',open:initialOpen=false}){
  const [open,setOpen]=useState(initialOpen), reduced=useReducedMotion(), id=useId();
  const parts=React.Children.toArray(children), heading=parts.shift();
  return <Collapsible.Root className={'wv-disclosure '+className} open={open} onOpenChange={setOpen}>
    <Collapsible.Trigger className="wv-disclosure-trigger" aria-controls={id} aria-expanded={open}>{heading.props.children}</Collapsible.Trigger>
    <AnimatePresence initial={false}>{open&&<motion.div key="content" id={id} className="wv-disclosure-content" initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={{duration:reduced?0:.24,ease:[.16,1,.3,1]}}><div>{parts}</div></motion.div>}</AnimatePresence>
  </Collapsible.Root>;
}
function Panel({
  title,
  description,
  action,
  children,
  className = '',
  icon,
  ...props
}) {
  const sectionIcon = icon || ({'Identified accounts':'building','Moved down-funnel':'trend','Data health':'roleShield','Products':'layers','Topics':'tag','Industries':'building','Countries':'globe','Funnel stages':'filter','Pages':'sources','Automations':'flow','Your automations':'flow','Tracked sites':'globe','Qualification rules':'check','Excluded from signals':'eyeOff','Archived items':'undo','Traffic rules':'filter','Discover':'search','Evaluate':'eye','Decide':'target','Unclassified':'help','Simulation history':'clock'})[title] || 'layers';
  return <section className={'wv-panel '+className} {...props}><header className="wv-panel-head"><span className="wv-section-icon"><I name={sectionIcon}/></span><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</header>{children}</section>;
}
function Identity({
  v
}) {
  const a = bridge.accounts().find(a => a.id === v.accountId);
  return <span className="co-cell"><span dangerouslySetInnerHTML={{
      __html: bridge.accountAvatar(a)
    }} /><span><strong className="co-nm">{v.name}</strong><small className="wv-sub">{v.domain}</small></span></span>;
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    saveError = '';
  } catch {
    saveError = 'Storage unavailable. Changes will last only for this browser session.';
  }
}
function App() {
  const [version, rerender] = useState(0),
    [tab, setTab] = useState('Overview'),
    [domain, setDomain] = useState('all'),
    [days, setDays] = useState('30'),
    [query, setQuery] = useState(''),
    [filters, setFilters] = useState({}),
    [selected, setSelected] = useState([]),
    [page, setPage] = useState(1),
    [pageSize, setPageSize] = useState(20),
    [sort, setSort] = useState({
      key: 'sessions',
      dir: -1
    }),
    [filterRail, setFilterRail] = useState(false),
    [modal, setModal] = useState(null),
    [pageMode, setPageMode] = useState('Funnel'),
    [catalogQuery, setCatalogQuery] = useState(''),
    [setup, setSetup] = useState('Sites'),
    [interestTab,setInterestTab] = useState('Products'),
    [bulkSegment,setBulkSegment] = useState(''),
    [dragStage,setDragStage] = useState('');
  const hasConnectedSite=connectedDomains(data).length>0;
  const tableColumns=useTableColumns('website-visitors',COLUMNS.map(c=>c.key));
  const pageDrag=useRef(null);
  const filterHost = useRef(null),
    contextRows = records(data, {
      domain,
      days
    }),
    rows = records(data, {
      domain,
      days,
      query,
      filters
    }),
    m = metrics(contextRows),
    visible = tableColumns.order.map(key=>COLUMNS.find(c=>c.key===key)).filter(c => data.columns.includes(c.key)),
    sorted = [...rows].sort((a, b) => {
      const x = a[sort.key],
        y = b[sort.key];
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir;
    }),
    lastPage = Math.max(1, Math.ceil(rows.length / pageSize)),
    currentPage = Math.min(page, lastPage),
    slice = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const change = (fn, message) => {
    fn(data);
    persist();
    rerender(v => v + 1);
    if (message) bridge.toast(message);
  };
  const go = t => {
    if(t!=='Automations')bridge.clearAutomationScope?.();
    setTab(t);
    setCatalogQuery('');
    setSelected([]);
    window.SproutsUI.closePopover();
  };
  const assignStage=(id,stage)=>change(d=>{const p=d.pages.find(p=>p.id===id);if(p)classifyPage(p,stage);},'Page classified as '+stage+'. Scoring is up to date.');
  const stageMenu=(event,p)=>bridge.openFilter(event.currentTarget,{label:'Classify '+p.title,searchable:false,allLabel:'Unclassified',value:p.stage==='Unclassified'?'':p.stage,values:BUYING_STAGES,onChange:value=>assignStage(p.id,value||'Unclassified')});
  const pageCard=p=><div key={p.id} className={'wv-list-row wv-page-card '+(p.recommendedStage?'wv-recommended':'')} draggable onDragStart={e=>{e.dataTransfer.setData('application/x-sprouts-page',p.id);e.dataTransfer.effectAllowed='move';}} onDragEnd={()=>setDragStage('')}>
    <span className="wv-page-drag" title={'Drag '+p.title+' to a buying stage'} aria-hidden="true" onPointerDown={e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);pageDrag.current={id:p.id,x:e.clientX,y:e.clientY};}} onPointerMove={e=>{if(!pageDrag.current)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-page-stage]');setDragStage(target?.dataset.pageStage||'');}} onPointerUp={e=>{const start=pageDrag.current;pageDrag.current=null;if(!start)return;const stage=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-page-stage]')?.dataset.pageStage;if(stage&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>6)assignStage(start.id,stage);setDragStage('');}} onPointerCancel={()=>{pageDrag.current=null;setDragStage('');}}>⠿</span>
    <button className="wv-page-card-main" onClick={()=>setModal({type:'page',id:p.id})}><strong className="wv-page-mark"><I name="sources"/>{p.title}</strong><small>{p.path}</small><small>{p.recommendedStage?'Suggested · review before scoring':contextRows.filter(v=>v.pageIds.includes(p.id)).length+' accounts'+(p.included?'':' · Excluded')}</small></button>
    <button className="tool wv-stage-choice" aria-label={'Classify '+p.title} aria-haspopup="dialog" onClick={e=>stageMenu(e,p)}><I name={p.recommendedStage?'check':'chevD'}/>{p.recommendedStage?'Review':'Move'}</button>
  </div>;
  const filter = (key, value) => {
    setFilters(f => ({
      ...f,
      [key]: value
    }));
    setPage(1);
    setSelected([]);
  };
  const drill = (key, value) => {
    setFilters({[key]:value});
    setPage(1);
    setSelected([]);
    setQuery('');
    setTab('Visitors');
  };
  const addSegments = ids => {
    if (!ids.length) return bridge.toast('Select at least one account first.');
    setModal(null);
    window.SproutsSegments.picker({
      kind: 'accounts',
      ids
    });
  };
  const qualify = ids => {
    const eligible = contextRows.filter(v=>ids.includes(v.accountId)&&!v.isExcluded).map(v=>v.accountId);
    if (!eligible.length) return bridge.toast('No eligible accounts. Excluded traffic cannot qualify.');
    change(d=>{
      d.visitors.filter(v=>eligible.includes(v.accountId)).forEach(v=>{v.manualStatus='Qualified';v.addedToProspects=true;});
      bridge.qualify(eligible);
    },`${eligible.length} account${eligible.length===1?'':'s'} qualified and saved to Prospects.`);
  };
  const remove = (collection, item) => setModal({
    type: 'remove',
    collection,
    item
  });
  const exclude = (type, value) => setModal({
    type: 'exclude',
    excludeType: type,
    value
  });
  const columns = e => window.SproutsUI.openColumns({
    className: 'wv-columns-menu',
    anchor: e.currentTarget,
    triggerId: 'wvColumns',
    getRows: () => COLUMNS.map(c => ({
      ...c,
      visible: data.columns.includes(c.key)
    })),
    onToggle: (key, v) => {
      data.columns = v ? [...data.columns, key] : data.columns.filter(k => k !== key);
    },
    onReset: () => {
      data.columns = COLUMNS.map(c => c.key);
    },
    onChange: () => change(() => {})
  });
  const rowIds = rows.map(v=>v.id).join('|');
  useEffect(()=>{setSelected(previous=>previous.filter(id=>rows.some(v=>v.id===id)));},[rowIds]);
  useEffect(()=>{if(domain!=='all'&&!data.domains.some(d=>d.name===domain&&!d.archived))setDomain('all');},[version,domain]);
  useEffect(() => {
    if (!filterRail || !filterHost.current) return;
    window.SproutsUI.renderFilters(filterHost.current, {
      count: rows.length,
      entity: 'accounts',
      applied: Object.entries(filters).filter(([, v]) => v).map(([key, value]) => ({
        key,
          label: `${FIELDS[key] || 'Page'} is ${key==='pageId' ? data.pages.find(p=>p.id===value)?.path || value : value}`,
        onRemove: () => filter(key, '')
      })),
      groups: [{
        label: 'Visitor filters',
        fields: ['status', 'product', 'topic', 'industry', 'country', 'stage'].map(key => ({
          key,
          label: FIELDS[key],
          icon: ({country:'globe',industry:'building',product:'layers',topic:'tag',status:'check',stage:'filter'})[key],
          onClick: e => bridge.openFilter(e.currentTarget, {
            label:FIELDS[key],value:filters[key]||'',
            values:key==='status'?STATUSES:key==='stage'?STAGES:[...new Set(contextRows.flatMap(v=>Array.isArray(v[key])?v[key]:[v[key]]))].filter(Boolean).sort(),
            onChange:value=>filter(key,value)
          })
        }))
      }],
      onClose: () => setFilterRail(false),
      onClear: () => setFilters({}),
      onSave: () => addSegments(rows.map(v => v.accountId)),
      saveLabel: 'Add results to segments'
    });
  }, [tab, filterRail, filters, rows.length, version, domain, days]);
  useEffect(()=>{const host=filterHost.current;return()=>{if(host)queueMicrotask(()=>window.SproutsUI.unmountFilters?.(host));};},[tab,filterRail]);
  const summary = <div className="wv-metrics">{[['Sessions', m.sessions, 'pulse'], ['Unique visitors', m.visitors, 'users'], ['Companies identified', m.companies, 'building'], ['Match your ICP', m.fit, 'target']].map(([label, value, icon]) => <div key={label}><span><I name={icon} />{label}</span><strong className="num">{n(value)}</strong></div>)}</div>;
  const trackedPages=data.pages.filter(p=>!p.archived), unclassified=trackedPages.filter(p=>p.stage==='Unclassified').length;
  const classified=Math.round((trackedPages.length-unclassified)/Math.max(1,trackedPages.length)*100);
  const health = <div className="wv-health-body"><div className="wv-health-stats"><div><I name="building"/><strong>{n(m.companies)}</strong><span>Identified companies</span></div><div><I name="clock"/><strong>{n(m.sessions)}</strong><span>Resolved sessions</span></div><div><I name="sources"/><strong>{trackedPages.length?classified+'%':'—'}</strong><span>Pages classified</span></div></div><div className="wv-health-action"><span className="wv-section-icon"><I name="info"/></span><div><strong>Identifiable-company coverage: not available</strong><p>Resolved sessions are visits linked to the companies shown in this scope. Total traffic, including unresolved sessions, is not supplied by this sample, so a coverage percentage cannot be calculated.</p></div></div><div className="wv-health-exclusions"><I name="sources"/><span><strong>{trackedPages.length-unclassified} of {trackedPages.length} tracked pages classified</strong><small>Classification coverage across the page catalog. {data.exclusions.length} exclusion rules retain traffic but keep it out of intent and scoring.</small></span></div></div>;
  function aggregates(key) {
    const map = new Map();
    contextRows.filter(v=>!v.isExcluded).forEach(v => (Array.isArray(v[key]) ? v[key] : [v[key]]).forEach(value => {
      if (!value) return;
      const old = map.get(value) || {
        name: value,
        count: 0,
        sessions: 0
      };
      old.count++;
      old.sessions += v.sessions;
      map.set(value, old);
    }));
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  }
  const exportRows = selected.length ? rows.filter(v => selected.includes(v.id)) : rows;
  useEffect(()=>{requestAutomationDraft=request=>{const index=/docs|integration|technical/i.test(request)?5:/crm|notify|repeat/i.test(request)?2:/compar|battle/i.test(request)?1:/anonymous|identif/i.test(request)?4:/decide|alert/i.test(request)?3:0;setTab('Automations');setModal({type:'automation',play:PLAYBOOKS[index],request});};return()=>{requestAutomationDraft=null;};},[]);
  return <div data-visitors="" data-us-root="" className="wv-app"><header className="res-head"><div className="crumb"><button type="button" className="ent" onClick={()=>go('Overview')}><I name="globe" />Website visitors</button><I name="chevR" /><span className="wv-title">{tab}</span></div><span className="rh-sp" /><Btn quiet icon="zap" disabled={!hasConnectedSite} onClick={() => {
        setDays('7');
        drill('stage', 'Decide');
      }}>This week’s intent</Btn><Btn icon="settings" onClick={() => go('Setup')}>Setup</Btn></header>
 <div className="res-tools wv-nav"><Tabs values={TABS} value={tab} onChange={go} label="Website Visitors sections" /><span className="sp" /><button className="tool wv-domain-trigger" aria-label="Tracked domain" aria-haspopup="dialog" onClick={e=>bridge.openFilter(e.currentTarget,{label:'Tracked domains',searchable:false,allLabel:'All domains',onAdd:()=>setModal({type:'domain'}),value:domain==='all'?'':domain,values:data.domains.filter(d=>!d.archived).map(d=>d.name),onChange:value=>{setDomain(value||'all');setSelected([]);setPage(1);}})}><I name="globe"/><span>{domain==='all'?'All domains':domain}</span><I name="chevD"/></button><div className="wv-period"><span className="wv-period-label"><I name="cal"/>Activity in the last</span><Tabs values={['1', '7', '30', '90']} value={days} onChange={v => {
        setDays(v);
        setPage(1);
        setSelected([]);
      }} label="Activity in the last (days)" /><span className="wv-period-label">days</span></div></div>
 {saveError && <div className="wv-warning" role="alert">{saveError}</div>}
 {!hasConnectedSite && tab!=='Setup' && <main className="wv-main"><Empty illustration title="Connect your website to see visitor activity" description="Add a domain and verify tracking to unlock visitors, buying signals and page classification."><Btn primary icon="plus" onClick={()=>{go('Setup');setSetup('Sites');setModal({type:'domain'});}}>Connect website</Btn><Btn onClick={()=>{go('Setup');setSetup('Sites');}}>Open setup</Btn>{!data.domains.length&&!data.visitors.length&&!data.pages.length&&<div className="wv-empty-secondary"><Btn quiet onClick={()=>change(d=>Object.assign(d,seed(bridge.accounts())),'Sample data loaded locally. No tracking service is connected.')}>Explore sample data</Btn></div>}</Empty></main>}
 {hasConnectedSite && ['Overview', 'Visitors'].includes(tab) && <div className="wv-summary">{summary}</div>}
 {hasConnectedSite && tab === 'Overview' && <main className="wv-main"><Panel title="Identified accounts" description="Every account belongs to exactly one status. Click to explore."><div className="wv-distribution" aria-hidden="true">{STATUSES.map(status=><span key={status} style={{width:(m.buckets[status]/Math.max(1,m.companies)*100)+'%'}}/>)}</div><div className="wv-buckets">{STATUSES.map((s, i) => <button key={s} onClick={() => drill('status', s)}><span className={'wv-dot tone' + i} /><span><strong>{n(m.buckets[s])}</strong><small>{s}</small></span><I name="chevR" /></button>)}</div></Panel><div className="wv-two wv-overview-primary"><Panel className="wv-priority" title="Ready for a closer look" icon="trend" description={'Accounts reaching a decision page in the last '+days+' days.'} action={<Btn quiet onClick={()=>drill('stage','Decide')}>View all<I name="arrowR"/></Btn>}><div className="wv-opportunity-head"><span>Account / latest decision page</span><span>Intent</span></div><div className="wv-opportunity-list">{contextRows.filter(v=>v.stage==='Decide'&&!v.isExcluded).sort((a,b)=>b.score-a.score).slice(0,5).map(v=>{const decision=v.events.flatMap(e=>e.pageIds.map(id=>({page:data.pages.find(p=>p.id===id&&!p.archived&&p.included&&p.stage==='Decide'),age:e.age}))).find(x=>x.page);return <button className="wv-opportunity-row" key={v.id} onClick={()=>setModal({type:'visitor',id:v.id})}><Identity v={v}/><span className="wv-decision-context"><span className="wv-page-mark"><I name="sources"/>{decision?.page.path||'Decision page'}</span><small>{decision?age(decision.age):''} · {v.sessions} sessions</small></span><Badge tone="hi">{v.score}</Badge><I name="chevR"/></button>;})}</div>{!contextRows.some(v=>v.stage==='Decide'&&!v.isExcluded)&&<Empty title="No decision-page visits yet" description="Try a wider activity window or another domain."/>}<footer className="wv-card-foot"><I name="target"/><span>Ranked by intent from included activity and account fit.</span></footer></Panel><Panel title="Data health" icon="roleShield" description="Visibility into resolved traffic and classification coverage.">{health}</Panel></div><div className="wv-insights-grid">
  <Panel title="Buying interests" icon="layers" description="Topics and products attracting your accounts." className="wv-interest-panel" action={<Tabs values={['Products','Topics']} value={interestTab} onChange={setInterestTab} label="Interest breakdown"/>}>
    <div className="wv-breakdown-heading"><span>{interestTab==='Products'?'Product':'Topic'}</span><span>Accounts</span></div>
    <div className="wv-ranked-list">{aggregates(interestTab==='Products'?'product':'topic').map((x,i)=><button key={x.name} className="wv-ranked-row" onClick={()=>drill(interestTab==='Products'?'product':'topic',x.name)}><span className="wv-rank">{i+1}</span><span className="wv-ranked-copy"><strong>{x.name}</strong><span className="wv-meter"><i style={{width:x.count/Math.max(1,contextRows.filter(v=>!v.isExcluded).length)*100+'%'}}/></span></span><span className="wv-ranked-count"><strong>{x.count}</strong><small>{x.sessions} sessions</small></span><I name="chevR"/></button>)}</div>
    {!aggregates(interestTab==='Products'?'product':'topic').length&&<Empty title="No interest signals yet" description="Try a wider date range or map your tracked pages."/>}
    <footer className="wv-card-foot"><span>Accounts may match more than one interest.</span><Btn quiet onClick={()=>go(interestTab)}>Manage <I name="arrowR"/></Btn></footer>
  </Panel>
  <Panel title="Top pages" icon="sources" description="Ranked by identified accounts in this scope." action={<Btn quiet onClick={()=>go('Pages')}>All pages <I name="arrowR"/></Btn>}>
    <div className="wv-breakdown-heading"><span>Page / funnel stage</span><span>Accounts</span></div>
    <div className="wv-ranked-list">{data.pages.filter(p=>!p.archived&&(domain==='all'||p.domain===domain)).map(p=>({...p,count:contextRows.filter(v=>v.pageIds.includes(p.id)).length})).filter(p=>p.count>0).sort((a,b)=>b.count-a.count).slice(0,5).map(p=><button key={p.id} className="wv-ranked-row" onClick={()=>drill('pageId',p.id)}><span className="wv-section-icon"><I name="sources"/></span><span className="wv-ranked-copy"><strong title={p.domain+p.path}>{p.path==='/'?'Homepage':p.path}</strong><small>{p.stage}{!p.included?' · Excluded':''}</small></span><span className="wv-ranked-count"><strong>{p.count}</strong></span><I name="chevR"/></button>)}</div>
    {!contextRows.length&&<Empty title="No page visits in this scope" description="Choose another domain or a wider date range."/>}
    <footer className="wv-card-foot"><I name="info"/><span>Page visits include excluded traffic.</span></footer>
  </Panel>
  <Panel title="Audience & journey" icon="users" description="Who is researching, and how far they reached.">
    {['industry','country'].map(key=><section className="wv-audience-section" key={key}><h3><I name={key==='industry'?'building':'globe'}/>{key==='industry'?'Industries':'Countries'}</h3>{aggregates(key).slice(0,3).map(x=><div className="wv-audience-row" key={x.name}><button className="wv-text-button" onClick={()=>drill(key,x.name)}>{x.name}<strong>{x.count} <small>accounts</small></strong></button><Menu label={x.name+' options'}><Item icon="eyeOff" onClick={()=>exclude(key==='industry'?'Industry':'Country',x.name)}>Exclude from signals</Item></Menu></div>)}{!aggregates(key).length&&<p>No included accounts in this scope.</p>}</section>)}
    <section className="wv-audience-section"><h3><I name="filter"/>Funnel stage</h3><div className="wv-stage-breakdown">{STAGES.map(stage=>{const count=contextRows.filter(v=>!v.isExcluded&&v.stage===stage).length;return <button key={stage} disabled={!count} onClick={()=>drill('stage',stage)}><span className={'wv-stage-dot '+stage.toLowerCase()}/><span>{stage}</span><strong>{count}</strong><I name="chevR"/></button>;})}</div></section>
  </Panel>
 </div></main>}
 {hasConnectedSite && tab === 'Visitors' && <><div className="res-tools"><Tabs values={['All visitors', 'Qualified', 'Unreviewed', 'Already in CRM', 'Disqualified']} value={filters.status || 'All visitors'} onChange={v => filter('status', v === 'All visitors' ? '' : v)} label="Visitor views" /><span className="sp" /><Btn quiet icon="filter" onClick={() => setFilterRail(!filterRail)}>Filters {Object.values(filters).filter(Boolean).length || ''}</Btn><button className="tool" id="wvColumns" onClick={columns}><I name="columns" />Columns <span className="badge">{visible.length}</span></button><Search value={query} onChange={v => {
          setQuery(v);
          setPage(1);
          setSelected([]);
        }} label="Search account or domain" /><Menu label="Visitor actions"><Item icon="export" onClick={() => setModal({
            type: 'export',
            rows: exportRows
          })}>Export {selected.length ? 'selected' : 'results'}</Item><Item icon="folder" onClick={() => addSegments(rows.map(v => v.accountId))}>Add results to segments</Item></Menu></div>
 {Object.values(filters).some(Boolean) && <div className="wv-chips">{Object.entries(filters).filter(([, v]) => v).map(([k, v]) => <span className="fchip" key={k}>{FIELDS[k] || 'Page'} <b>{k === 'pageId' ? data.pages.find(p => p.id === v)?.path : v}</b><button className="x" aria-label={`Remove ${FIELDS[k] || 'Page'} filter`} onClick={() => filter(k, '')}><I name="x" /></button></span>)}<Btn quiet onClick={() => setFilters({})}>Clear all</Btn></div>}
 <div className="res-body wv-table-area">{filterRail && <aside className="wv-filter-host" ref={filterHost} />}<div className="tablecard"><div className="tscroll"><Table className="grid wv-table sx-member-table" style={{minWidth:visible.reduce((n,c)=>n+(tableColumns.widths[c.key]||180),76)}}><TableHeader><TableRow><TableHead className="col-check"><Check label="Select page" checked={slice.length > 0 && slice.every(v => selected.includes(v.id))} partial={slice.some(v => selected.includes(v.id)) && !slice.every(v => selected.includes(v.id))} onChange={v => setSelected(v ? [...new Set([...selected, ...slice.map(v => v.id)])] : selected.filter(id => !slice.some(v => v.id === id)))} /></TableHead>{visible.map((c,index) => <DataColumnHead key={c.key} column={[c.key,c.label,c.icon]} Icon={I} TableHead={TableHead} sort={{key:sort.key,direction:sort.dir===1?'asc':'desc'}} onSort={next=>{setSort({key:next.key,dir:next.direction==='asc'?1:-1});setPage(1)}} required={c.required} onHide={key=>change(d=>{if(!COLUMNS.find(c=>c.key===key)?.required)d.columns=d.columns.filter(k=>k!==key)})} onMove={(key,delta)=>tableColumns.move(key,delta,visible.map(c=>c.key))} onResize={tableColumns.resize} width={tableColumns.widths[c.key]||180} index={index} total={visible.length} actions={[{label:'Manage columns…',icon:'columns',run:()=>columns({currentTarget:document.getElementById('wvColumns')})}]}/>)}<TableHead> </TableHead></TableRow></TableHeader><TableBody>{slice.map(v => <TableRow key={v.id} className={selected.includes(v.id) ? 'sel' : ''} onClick={() => setModal({
                  type: 'visitor',
                  id: v.id
                })}><TableCell className="col-check" onClick={e => e.stopPropagation()}><Check label={`Select ${v.name}`} checked={selected.includes(v.id)} onChange={on => setSelected(on ? [...selected, v.id] : selected.filter(id => id !== v.id))} /></TableCell>{visible.map(c => <TableCell key={c.key} className={c.key === 'name' ? 'col-company' : ''}>{c.key === 'name' ? <button className="wv-text-button" onClick={e => {
                      e.stopPropagation();
                      setModal({
                        type: 'visitor',
                        id: v.id
                      });
                    }}><Identity v={v} /></button> : c.key === 'status' ? <Badge tone={v.status === 'Qualified' ? 'hi' : v.status === 'Disqualified' ? 'lo' : 'stage'}>{v.status}</Badge> : c.key === 'score' ? <button className="wv-text-button wv-score-trigger" aria-label={'Explain score '+v.score+' for '+v.name} onClick={e=>{e.stopPropagation();setModal({type:'visitor',id:v.id,explain:true});}}><Badge tone={v.score >= 70 ? 'hi' : 'lo'}>{v.score}</Badge><I name="info"/></button> : c.key === 'revenue' ? money(v.revenue) : c.key === 'duration' ? duration(v.duration) : ['last', 'first'].includes(c.key) ? age(v[c.key]) : Array.isArray(v[c.key]) ? <span title={v[c.key].join(', ')}>{v[c.key][0] || '—'}{v[c.key].length > 1 && <span className="wv-muted"> +{v[c.key].length - 1}</span>}</span> : String(v[c.key] ?? '—')}</TableCell>)}<TableCell onClick={e => e.stopPropagation()}><Menu label={`${v.name} actions`}><Item icon="check" onClick={() => qualify([v.accountId])}>Qualify account</Item><Item icon="folder" onClick={() => addSegments([v.accountId])}>Add to segments</Item>{[['Domain', v.domain], ['Country', v.country], ['Industry', v.industry], ['ISP provider', v.isp]].map(([type, value]) => <Item key={type} icon="x" onClick={() => exclude(type, value)}>Exclude {value}</Item>)}</Menu></TableCell></TableRow>)}</TableBody></Table></div>{!rows.length && <Empty><Btn onClick={() => {
              setQuery('');
              setFilters({});
            }}>Clear filters</Btn></Empty>}<div className="tfoot"><span>{rows.length ? `${(currentPage - 1) * pageSize + 1} to ${Math.min(currentPage * pageSize, rows.length)} of ${rows.length}` : '0'} accounts</span><span className="sp" /><select className="rowsel" value={pageSize} aria-label="Rows per page" onChange={e => {
              setPageSize(+e.target.value);
              setPage(1);
            }}>{[10, 20, 50, 100].map(x => <option key={x} value={x}>{x} rows</option>)}</select><button className="pgbtn" disabled={currentPage === 1} aria-label="Previous page" onClick={() => setPage(currentPage - 1)}><I name="chevL" /></button><span>{currentPage} / {lastPage}</span><button className="pgbtn" disabled={currentPage === lastPage} aria-label="Next page" onClick={() => setPage(currentPage + 1)}><I name="chevR" /></button></div></div></div>
 {!!selected.length && <div className="bulkbar wv-bulkbar"><span className="cnt num">{selected.length} selected</span>{selected.length<rows.length&&<button className="bulk-act" onClick={()=>setSelected(rows.map(v=>v.id))}>Select all {rows.length}</button>}<button className="bulk-act" onClick={()=>setSelected([])}>Clear</button><span className="bulk-div"/><button className="bulk-act" disabled={!exportRows.some(v=>!v.isExcluded)} onClick={()=>{qualify(exportRows.map(v=>v.accountId));setSelected([]);}}><I name="check"/>Qualify only</button><Menu label="Choose destination segment" icon="folder" trigger={window.SproutsSegments.list().find(s=>s.id===bulkSegment)?.name||'Choose segment'}>{window.SproutsSegments.list().map(s=><Item key={s.id} icon={s.id===bulkSegment?'check':'folder'} onClick={()=>setBulkSegment(s.id)}>{s.name}</Item>)}</Menu><button className="bulk-act wv-bulk-primary" disabled={!bulkSegment||!exportRows.some(v=>!v.isExcluded)} onClick={()=>{const destination=window.SproutsSegments.list().find(s=>s.id===bulkSegment);if(!destination)return bridge.toast('Choose an available segment.');const ids=exportRows.filter(v=>!v.isExcluded).map(v=>v.accountId);qualify(ids);window.SproutsSegments.addAccounts(bulkSegment,ids);setSelected([]);bridge.toast(ids.length+' accounts qualified and added to '+destination.name+'.');}}><I name="plus"/>Qualify & add to segment</button><button className="bulk-x" aria-label="Clear selection" onClick={()=>setSelected([])}><I name="x"/></button></div>}</>}
 {hasConnectedSite && tab === 'Pages' && <main className="wv-main"><div className="wv-toolbar"><div><h2>Tracked pages</h2><p>Map each page to a buying stage. Excluded pages still count as traffic.</p></div><span className="sp" /><Tabs values={['Funnel', 'All pages']} value={pageMode} onChange={setPageMode} label="Page view" /><Search value={catalogQuery} onChange={setCatalogQuery} label="Search pages" /><Btn primary icon="plus" onClick={() => setModal({
          type: 'pageEdit'
        })}>Add page</Btn></div>
 {data.pages.some(p => p.suggested && !p.archived) && <Disclosure className="wv-panel wv-suggestions"><summary><I name="sparkle" />Suggested exclusions <Badge>{data.pages.filter(p => p.suggested && !p.archived).length}</Badge><span className="wv-muted">Review non-buying traffic</span><I name="chevD" /></summary><div className="wv-list">{data.pages.filter(p => p.suggested && !p.archived).map(p => <div className="wv-list-row" key={p.id}><div><strong>{p.path}</strong><small>{p.reason}</small></div><Btn quiet onClick={() => change(() => {
              p.suggested = false;
            }, 'Page kept in signals.')}>Keep</Btn><Btn onClick={() => change(() => {
              p.included = false;
              p.suggested = false;
            }, 'Page excluded from intent and scoring.')}>Exclude</Btn></div>)}<div className="wv-pad"><Btn onClick={() => change(d => d.pages.filter(p => p.suggested).forEach(p => {
              p.included = false;
              p.suggested = false;
            }), 'Suggested pages excluded.')}>Exclude all suggestions</Btn></div></div></Disclosure>}
 {pageMode === 'Funnel' ? <>
 <div className="wv-classification-note"><I name="info"/><span>Drag a page into a buying stage, or use its Move / Review menu. Muted cards are sample AI recommendations, not live analysis; they do not affect scoring until reviewed.</span></div>
 <div className="wv-funnel">{BUYING_STAGES.map(stage=><Panel key={stage} data-page-stage={stage} aria-label={stage+' pages'} className={'wv-funnel-column stage-'+stage.toLowerCase()+(dragStage===stage?' wv-drop-active':'')} title={stage} description={({Discover:'Early research',Evaluate:'Comparing solutions',Decide:'Ready to take action'})[stage]} action={<Badge>{data.pages.filter(p=>!p.archived&&(p.stage===stage||p.recommendedStage===stage)).length}</Badge>} onDragOver={e=>{if(e.dataTransfer.types.includes('application/x-sprouts-page')){e.preventDefault();e.dataTransfer.dropEffect='move';setDragStage(stage);}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setDragStage('');}} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-sprouts-page');if(data.pages.some(p=>p.id===id&&!p.archived))assignStage(id,stage);setDragStage('');}}>
 <div className="wv-list">{data.pages.filter(p=>!p.archived&&(p.stage===stage||p.recommendedStage===stage)&&(domain==='all'||p.domain===domain)&&(p.title+' '+p.path).toLowerCase().includes(catalogQuery.toLowerCase())).map(pageCard)}</div><div className="wv-funnel-foot"><Btn icon="plus" aria-label={'Add page to '+stage} onClick={()=>setModal({type:'pageEdit',stage})}>Add page</Btn></div></Panel>)}</div>
 {data.pages.some(p=>!p.archived&&p.stage==='Unclassified'&&!p.recommendedStage)&&<Disclosure className="wv-panel wv-unclassified" open><summary><I name="sources"/>Unclassified pages <Badge>{data.pages.filter(p=>!p.archived&&p.stage==='Unclassified'&&!p.recommendedStage).length}</Badge><span className="wv-muted">Review or keep outside the buying funnel</span><I name="chevD"/></summary><div className="wv-unclassified-list">{data.pages.filter(p=>!p.archived&&p.stage==='Unclassified'&&!p.recommendedStage&&(domain==='all'||p.domain===domain)&&(p.title+' '+p.path).toLowerCase().includes(catalogQuery.toLowerCase())).map(pageCard)}</div></Disclosure>}
 </> : <CatalogTable columns={['Page', 'Stage', 'Accounts', 'Signals', 'Status', 'Actions']} rows={data.pages.filter(p => !p.archived && `${p.path} ${p.title}`.toLowerCase().includes(catalogQuery.toLowerCase())).map(p => [<button className="wv-text-button" onClick={() => setModal({
        type: 'page',
        id: p.id
      })}><strong className="wv-page-mark"><I name="sources"/>{p.title}</strong><small>{p.domain}{p.path === '/' ? '' : p.path}</small></button>, <Badge>{p.recommendedStage?'Suggested: '+p.recommendedStage:p.stage}</Badge>, contextRows.filter(v => v.pageIds.includes(p.id)).length, <button className={'sw ' + (p.included ? 'on' : '')} role="switch" aria-checked={p.included} aria-label={`Include ${p.path} in signals`} onClick={() => change(() => {
        p.included = !p.included;
      })} />, <Badge tone="hi">{p.crawl}</Badge>, <span className="wv-inline"><Btn quiet icon="pencil" aria-label={`Edit ${p.title}`} onClick={() => setModal({
          type: 'pageEdit',
          item: p
        })} /><Btn quiet icon="trash" aria-label={`Archive ${p.title}`} onClick={() => remove('pages', p)} /></span>])} />}
 </main>}
 {hasConnectedSite && ['Topics', 'Products'].includes(tab) && <main className="wv-main"><div className="wv-toolbar"><div><h2>{tab === 'Topics' ? 'Buyer-intent topics' : 'Products & topics'}</h2><p>{tab === 'Topics' ? 'Keywords found across tracked pages.' : 'Map topics to products to understand account-level interest.'}</p></div><span className="sp" /><Search value={catalogQuery} onChange={setCatalogQuery} label={`Search ${tab.toLowerCase()}`} /><Btn primary icon="plus" onClick={() => setModal({
          type: 'catalog',
          collection: tab.toLowerCase()
        })}>Add {tab === 'Topics' ? 'topic' : 'product'}</Btn></div><CatalogTable key={tab} columns={tab === 'Topics' ? ['Topic & keywords', 'Pages', 'Actions'] : ['Product', 'Matched topics', 'Accounts', 'Actions']} rows={data[tab.toLowerCase()].filter(x => !x.archived && x.name.toLowerCase().includes(catalogQuery.toLowerCase())).map(x => tab === 'Topics' ? [<Disclosure><summary><I name="chevR" />{x.name}</summary><div className="wv-chips">{x.keywords.map(k => <Badge key={k}>{k}</Badge>)}</div></Disclosure>, data.pages.filter(p => !p.archived && p.topics.includes(x.id)).length, <CatalogActions item={x} collection="topics" setModal={setModal} remove={remove} />] : [<Disclosure><summary><I name="chevR"/><strong>{x.name}</strong></summary><div className="wv-catalog-detail"><p>{x.description}</p><Btn quiet icon="layers" onClick={()=>drill('product',x.name)}>View matching accounts</Btn></div></Disclosure>, <div className="wv-chips">{x.topics.map(id => <Badge key={id}>{data.topics.find(t => t.id === id && !t.archived)?.name || 'Unmapped topic'}</Badge>)}</div>, contextRows.filter(v => v.product.includes(x.name)).length, <CatalogActions item={x} collection="products" setModal={setModal} remove={remove} />])} /></main>}
 {hasConnectedSite && tab === 'Automations' && <main className="wv-main wv-automations">
 <div className="wv-toolbar"><div><h2>Automations</h2><p>Turn buying signals into a clear next step for your team.</p></div><span className="sp"/><Badge>{data.automations.filter(a=>a.active&&!a.archived).length} active</Badge><Btn primary icon="plus" onClick={()=>setModal({type:'automation'})}>Create automation</Btn></div>
 <section className="wv-savant-card"><span className="wv-savant-identity" aria-hidden="true" dangerouslySetInnerHTML={{__html:bridge.orb()}}/><div className="wv-savant-copy"><span className="wv-savant-eyebrow">BUILD WITH SAVANT</span><h2>Describe the signal. Savant helps shape the next step.</h2><p>Build an automation in conversation, then review its conditions and actions here.</p><div className="wv-savant-examples"><button onClick={()=>bridge.askAutomation('When a high-fit account visits pricing twice, source two contacts')}>Turn pricing visits into outreach<I name="arrowR"/></button><button onClick={()=>bridge.askAutomation('Notify the account owner when a CRM account returns three times')}>Alert me when target accounts return<I name="arrowR"/></button></div></div><Btn onClick={()=>bridge.askAutomation()}><span className="wv-savant-button-orb" aria-hidden="true" dangerouslySetInnerHTML={{__html:bridge.orb()}}/>Build with Savant<I name="arrowR"/></Btn></section>
  {!!data.automations.filter(a => !a.archived).length && <Panel title="Your automations"><CatalogTable columns={['Automation', 'Status', 'Matched accounts', 'Action', 'Manage']} rows={data.automations.filter(a => !a.archived).map(a => [<div><strong>{a.name}</strong><small>{a.conditions.length} conditions · {a.match === 'all' ? 'All' : 'Any'} match</small></div>, <Badge tone={a.active ? 'hi' : 'lo'}>{a.active ? 'Active · simulation' : 'Paused'}</Badge>, contextRows.filter(v => !v.isExcluded && matches(v, a)).length, a.action, <span className="wv-inline"><Btn quiet icon="pencil" aria-label={`Edit ${a.name}`} onClick={() => setModal({
            type: 'automation',
            item: a
          })} /><Btn quiet onClick={() => change(() => {
            a.active = !a.active;
          }, a.active ? 'Automation paused.' : 'Automation activated in simulation.')}>{a.active ? 'Pause' : 'Activate'}</Btn><Btn quiet icon="play" aria-label={`Test ${a.name}`} onClick={() => setModal({
            type: 'run',
            item: a
          })} /><Btn quiet icon="trash" aria-label={`Archive ${a.name}`} onClick={() => remove('automations', a)} /></span>])} /></Panel>}
 <div className="wv-toolbar wv-playbook-heading"><div><h2>Start with a playbook</h2><p>Purpose-built for the signals your visitors leave behind.</p></div><span className="sp"/><span className="wv-muted">6 templates · nothing runs until you activate</span></div>
 <div className="wv-three wv-playbooks">{PLAYBOOKS.map((p,i)=><section className="wv-panel wv-playbook" key={p.name}><header><img src={'./assets/visitor-automations/'+(['outreach','compare','notify','qualify','identify','audience'][i])+'-v1.png'} alt=""/><div><span className="wv-playbook-kind">{['Engage buyers','Win evaluations','Alert your team','Qualify intent','Identify accounts','Build an audience'][i]}</span><h2>{p.name.split(' → ')[0]}</h2><p>{p.description}</p></div></header><div className="wv-playbook-flow"><div><span className="wv-flow-node"><I name="sources"/></span><div><small>WHEN</small><strong>{p.conditions.map(([k,op,v])=>FIELDS[k]+' '+(op==='gte'?'≥':op==='eq'?'is':'contains')+' '+v).join(' · ')}</strong></div></div><div><span className="wv-flow-node"><I name={['send','send','bell','check','search','folder'][i]}/></span><div><small>THEN</small><strong>{p.action}</strong></div></div></div><footer><span><I name="zap"/>{p.credits?p.credits+' credits / match':'No credits required'}</span><Btn onClick={()=>setModal({type:'automation',play:p})}>Use playbook<I name="arrowR"/></Btn></footer></section>)}</div>
 {!!data.runs.filter(r=>!r.archived).length&&<Panel title="Simulation history" description="Test results only. No live outreach is sent."><CatalogTable columns={['Automation','Matched','Result','When','']} rows={data.runs.filter(r=>!r.archived).map(r=>[r.name,r.count,r.result,new Date(r.at).toLocaleString(),<Btn quiet icon="x" aria-label={'Hide run '+r.name} onClick={()=>change(()=>{r.archived=true;},'Run hidden from history.')}/>])}/></Panel>}
 </main>}
 {tab === 'Setup' && <main className="wv-main"><div className="wv-toolbar"><div><h2>Tracking & qualification</h2><p>Configure domains, qualification and exclusions. Changes here are saved locally.</p></div></div><Tabs values={['Sites', 'Qualification', 'Traffic rules', 'Exclusions', 'Data health', 'Archived']} value={setup} onChange={setSetup} label="Setup sections" /><div className="wv-setup">
 {setup === 'Sites' && <Panel title="Tracked sites" description="One snippet per domain. Pausing preserves history." action={<Btn primary icon="plus" onClick={() => setModal({
          type: 'domain'
        })}>Add domain</Btn>}><CatalogTable columns={['Domain', 'Tracking', 'Connection', 'Actions']} rows={data.domains.filter(d => !d.archived).map(d => [<strong>{d.name}</strong>, <button className={'sw ' + (d.tracking ? 'on' : '')} role="switch" aria-checked={d.tracking} aria-label={`Track ${d.name}`} onClick={() => change(() => {
            d.tracking = !d.tracking;
          }, 'Tracking preference saved locally.')} />, <Badge tone={d.verified ? 'hi' : 'lo'}>{d.verified ? 'Sample connected' : 'Not installed'}</Badge>, <span className="wv-inline"><Btn icon="code" onClick={() => setModal({
              type: 'snippet',
              item: d
            })}>Snippet</Btn><Btn quiet icon="trash" aria-label={`Archive ${d.name}`} onClick={() => remove('domains', d)} /></span>])} /></Panel>}
 {setup === 'Qualification' && <Panel title="Qualification rules" description="Match all or any conditions. Excluded accounts cannot qualify." action={<Btn primary icon="plus" onClick={() => setModal({
          type: 'rule'
        })}>Add rule</Btn>}><CatalogTable columns={['Rule', 'Conditions', 'Status', 'Matches', 'Actions']} rows={data.rules.filter(r => !r.archived).map(r => [r.name, r.conditions.length + ' · ' + r.match, <Badge tone={r.active ? 'hi' : 'lo'}>{r.active ? 'Active' : 'Paused'}</Badge>, contextRows.filter(v => !v.isExcluded && matches(v, r)).length, <span className="wv-inline"><Btn quiet icon="pencil" aria-label={`Edit ${r.name}`} onClick={() => setModal({
              type: 'rule',
              item: r
            })} /><Btn quiet onClick={() => change(() => {
              r.active = !r.active;
            })}>{r.active ? 'Pause' : 'Activate'}</Btn><Btn quiet icon="trash" aria-label={`Archive ${r.name}`} onClick={() => remove('rules', r)} /></span>])} /></Panel>}
 {setup === 'Traffic rules' && <TrafficEditor change={change} />}
 {setup === 'Exclusions' && <Panel title="Excluded from signals" description="Traffic remains visible and counted, but does not feed intent, qualification or automation." action={<Btn primary icon="plus" onClick={() => exclude('Domain', '')}>Add exclusion</Btn>}><CatalogTable columns={['Type', 'Value', 'Reason', 'Actions']} rows={data.exclusions.map(x => [x.type, x.value, x.reason || 'User exclusion', <Btn quiet icon="undo" onClick={() => change(d => {
            d.exclusions = d.exclusions.filter(e => e.id !== x.id);
          }, 'Exclusion removed. Signals restored.')}>Stop excluding</Btn>])} /><div className="wv-pad"><Btn onClick={() => go('Pages')}>Manage page exclusions <I name="arrowR" /></Btn></div></Panel>}
 {setup === 'Data health' && <Panel title="Data health">{health}</Panel>}
 {setup === 'Archived' && <Panel title="Archived items" description="Restore archived settings, rules and catalog records."><CatalogTable columns={['Item', 'Type', 'Actions']} rows={['domains', 'rules', 'automations', 'pages', 'topics', 'products'].flatMap(collection => data[collection].filter(x => x.archived).map(x => [x.name || x.title, collection, <Btn icon="undo" onClick={() => change(() => {
            x.archived = false;
            if ('active' in x) x.active = false;
          }, 'Restored. Rules and automations are restored paused.')}>Restore</Btn>]))} /></Panel>}
 </div></main>}
 {modal && <VisitorModal key={modal.type + (modal.id || modal.item?.id || '')} spec={modal} onClose={() => setModal(null)} setModal={setModal} change={change} contextRows={contextRows} allRows={records(data)} drill={drill} qualify={qualify} addSegments={addSegments} remove={remove} />}
 </div>;
}
function CatalogActions({
  item,
  collection,
  setModal,
  remove
}) {
  return <span className="wv-inline"><Btn quiet icon="pencil" aria-label={`Edit ${item.name}`} onClick={() => setModal({
      type: 'catalog',
      collection,
      item
    })} /><Btn quiet icon="trash" aria-label={`Archive ${item.name}`} onClick={() => remove(collection, item)} /></span>;
}
function CatalogTable({
  columns,
  rows
}) {
  const dataColumns=columns.filter(key=>key&&key!=='Actions');
  const controls=useTableColumns('visitor-catalog-'+columns.join('|'),dataColumns),[sort,setSort]=useState({key:null,direction:null}),[hidden,setHidden]=useState([]);
  const shown=[...controls.order.filter(key=>!hidden.includes(key)),...columns.filter(key=>!key||key==='Actions')];
  const text=node=>node==null||typeof node==='boolean'?'':typeof node==='string'||typeof node==='number'?String(node):Array.isArray(node)?node.map(text).join(' '):text(node.props?.children);
  const sorted=sort.key?[...rows].sort((a,b)=>text(a[columns.indexOf(sort.key)]).localeCompare(text(b[columns.indexOf(sort.key)]),undefined,{numeric:true,sensitivity:'base'})*(sort.direction==='asc'?1:-1)):rows;
  return rows.length ? <div className="wv-catalog-scroll"><Table className={"grid wv-catalog sx-member-table"+(["Product","Topic & keywords"].includes(columns[0])?" wv-expandable-catalog":"")}><TableHeader><TableRow>{shown.map((key,index)=>key&&key!=='Actions'?<DataColumnHead key={key} column={[key,key,'columns']} Icon={I} TableHead={TableHead} sort={sort} onSort={setSort} required={key===columns[0]} onHide={key=>setHidden(old=>[...old,key])} onMove={(key,delta)=>controls.move(key,delta,shown.filter(key=>key&&key!=='Actions'))} onResize={controls.resize} width={controls.widths[key]||200} index={index} total={shown.filter(key=>key&&key!=='Actions').length} actions={hidden.length?[{label:'Show hidden columns',icon:'columns',run:()=>setHidden([])}]:[]}/>:<TableHead key={key}>{key}</TableHead> )}</TableRow></TableHeader><TableBody>{sorted.map((row, i) => <TableRow key={rows.indexOf(row)}>{shown.map(key=><TableCell key={key}>{row[columns.indexOf(key)]}</TableCell>)}</TableRow>)}</TableBody></Table></div> : <Empty title="Nothing here yet" description="Add an item to get started." />;
}
function RuleFields({
  draft,
  setDraft
}) {
  return <><div className="wv-inline"><span className="lbl">Trigger when</span><Select aria-label="Condition matching" value={draft.match} onChange={e => setDraft({
        ...draft,
        match: e.target.value
      })}><option value="all">All conditions match</option><option value="any">Any condition matches</option></Select></div><div className="wv-conditions">{draft.conditions.map((c, i) => <div className="wv-condition" key={c.id}><span className="wv-muted">{i + 1}</span><Select aria-label={`Condition ${i + 1} field`} value={c.field} onChange={e => setDraft({
          ...draft,
          conditions: draft.conditions.map(x => x.id === c.id ? {
            ...x,
            field: e.target.value
          } : x)
        })}>{Object.entries(FIELDS).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</Select><Select aria-label={`Condition ${i + 1} operator`} value={c.op} onChange={e => setDraft({
          ...draft,
          conditions: draft.conditions.map(x => x.id === c.id ? {
            ...x,
            op: e.target.value
          } : x)
        })}>{[['eq', 'is'], ['contains', 'contains'], ['not', 'does not contain'], ['gte', 'at least'], ['lte', 'at most']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select><Text aria-label={`Condition ${i + 1} value`} value={c.value} onChange={e => setDraft({
          ...draft,
          conditions: draft.conditions.map(x => x.id === c.id ? {
            ...x,
            value: e.target.value
          } : x)
        })} /><Btn quiet icon="x" disabled={draft.conditions.length === 1} aria-label={`Remove condition ${i + 1}`} onClick={() => setDraft({
          ...draft,
          conditions: draft.conditions.filter(x => x.id !== c.id)
        })} /></div>)}</div><div className="wv-inline wv-wrap"><Btn icon="plus" onClick={() => setDraft({
        ...draft,
        conditions: [...draft.conditions, condition('fit', 'gte', '80')]
      })}>Add condition</Btn>{['/pricing', '/contact', '/testimonials'].map(p => <Btn quiet key={p} onClick={() => setDraft({
        ...draft,
        conditions: [...draft.conditions, condition('page', 'contains', p)]
      })}>+ {p}</Btn>)}</div></>;
}
function TrafficEditor({
  change
}) {
  const [draft, setDraft] = useState(clone(data.traffic)),
    [saved, setSaved] = useState(false);
  const fields = ['Page hit threshold', 'Domain reveal threshold', 'Page URL', 'Page name / title', 'Device type', 'Time zone', 'Country', 'IP address'];
  const invalid = Object.entries(draft).some(([key, r]) => r.enabled && (!String(r.value || '').trim() || key.includes('threshold') && (!Number.isInteger(+r.value) || +r.value < 1)));
  return <Panel title="Traffic rules" description="Capture thresholds and allow/block filters. Saved for integration; no live tracking service is connected." action={<Btn primary disabled={invalid} onClick={() => {
    change(d => {
      d.traffic = draft;
    }, 'Traffic rules saved locally.');
    setSaved(true);
  }}>Save rules</Btn>}><div className="wv-list">{fields.map((key, i) => {
        const row = draft[key] || {
          enabled: false,
          value: '',
          frequency: 'Daily',
          mode: 'Block'
        };
        const set = values => {
          setDraft({
            ...draft,
            [key]: {
              ...row,
              ...values
            }
          });
          setSaved(false);
        };
        return <div className="wv-pad wv-traffic" key={key}><div className="wv-inline"><strong>{key}</strong><span className="sp" /><button role="switch" aria-checked={row.enabled} aria-label={`Enable ${key}`} className={'sw ' + (row.enabled ? 'on' : '')} onClick={() => set({
              enabled: !row.enabled
            })} /></div>{row.enabled && <div className="wv-traffic-fields"><Field label={i < 2 ? 'Limit' : 'Values'} hint={i < 2 ? 'Positive whole number.' : 'Separate multiple values with commas.'}><Text type={i < 2 ? 'number' : 'text'} min={1} value={row.value} placeholder={i < 2 ? '10000' : key === 'IP address' ? '192.0.2.0/24' : 'Enter values'} onChange={e => set({
                value: e.target.value
              })} /></Field><Field label={i < 2 ? 'Reset frequency' : 'Rule'}><Select value={i < 2 ? row.frequency : row.mode} onChange={e => set(i < 2 ? {
                frequency: e.target.value
              } : {
                mode: e.target.value
              })}>{(i < 2 ? ['Daily', 'Weekly', 'Monthly'] : ['Block', 'Allow only']).map(v => <option key={v}>{v}</option>)}</Select></Field></div>}</div>;
      })}</div>{invalid && <p className="wv-error wv-pad" role="alert">Complete each enabled rule with a valid value.</p>}{saved && <p className="wv-pad" role="status">Rules saved. Live enforcement requires the tracking backend.</p>}</Panel>;
}
function VisitorModal({
  spec: s,
  onClose,
  setModal,
  change,
  contextRows,
  allRows,
  drill,
  qualify,
  addSegments
}) {
  const [draft, setDraft] = useState(() => clone(s.item || s.play ? s.item || {
      id: uid(),
      name: s.play.name,
      description: s.play.description,
      match: 'all',
      conditions: s.play.conditions.map(c => condition(...c)),
      action: s.play.action,
      contacts: s.play.contacts,
      credits: s.play.credits,
      active: true,
      segmentId: ''
    } : {
      id: uid(),
      name: '',
      description: '',
      match: 'all',
      conditions: [condition()],
      action: 'Add to segment',
      contacts: 0,
      credits: 0,
      active: true,
      segmentId: '',
      path: '',
      domain: data.domains.find(d => !d.archived)?.name || '',
      title: '',
      stage: s.stage || 'Unclassified',
      product: '',
      topics: [],
      keywords: [],
      included: true,
      excludeType: s.excludeType || 'Domain',
      value: s.value || '',
      trigger: 'Qualification rule',
      ruleId: data.rules.find(r => !r.archived)?.id || ''
    })),
    [error, setError] = useState(''),
    [status, setStatus] = useState(''),
    [query, setQuery] = useState(''),
    [selectedColumns, setSelectedColumns] = useState(COLUMNS.map(c => c.key)),
    [exported, setExported] = useState(false);
  const update = v => {
    setDraft({
      ...draft,
      ...v
    });
    setError('');
  };
  const save = (collection, value = draft) => {
    change(d => {
      const i = d[collection].findIndex(x => x.id === value.id);
      if (i >= 0) d[collection][i] = value;else d[collection].push(value);
    }, 'Changes saved.');
    onClose();
  };
  const common = {
    onClose
  };
  const cancel = <Btn onClick={onClose}>Cancel</Btn>;
  const err = error && <p className="wv-error" role="alert">{error}</p>;
  const duplicate = (collection, name) => data[collection].some(x => !x.archived && x.id !== draft.id && x.name?.toLowerCase() === name.trim().toLowerCase());
  if (s.type === 'visitor') {
    const v = contextRows.find(v => v.id === s.id) || allRows.find(v => v.id === s.id);
    if (!v) return <Modal {...common} title="No sessions in this scope" description="Choose a wider date range." />;
    const saved=bridge.isProspect(v.accountId),eligible=!v.isExcluded;
    const decidePages=data.pages.filter(p=>v.pageIds.includes(p.id)&&p.included&&!p.archived&&p.stage==='Decide');
    return <Modal {...common} drawer title={v.name} identity={<Identity v={v}/>} description="Website activity · current domain and date scope" footer={<>
      <Btn icon="folder" onClick={()=>addSegments([v.accountId])}>Add to segments</Btn>
      {saved?<Btn primary icon="arrowR" onClick={()=>{onClose();bridge.viewProspect(v.accountId);}}>View in Prospects</Btn>:<Btn primary icon="check" disabled={!eligible} onClick={()=>qualify([v.accountId])}>Qualify account</Btn>}
    </>}>
      <div className="wv-drawer-status"><Badge tone={v.status==='Qualified'?'hi':v.status==='Unreviewed'?'mid':'lo'}><I name={v.isExcluded?'eyeOff':v.status==='Qualified'?'check':'building'}/>{v.status}</Badge><span><I name="roleShield"/>{v.confidence}% company match confidence</span><Btn quiet icon="external" onClick={()=>{onClose();bridge.openAccount(v.accountId);}}>Account overview</Btn></div>
      <div className={'wv-intent-summary '+(v.isExcluded?'excluded':'')}><span className="wv-section-icon"><I name={v.isExcluded?'eyeOff':'trend'}/></span><div><strong>{v.isExcluded?'Excluded from buying signals':decidePages.length?'Showing buying intent':v.stage==='Evaluate'?'Actively evaluating':'Exploring your website'}</strong><p>{v.isExcluded?'Traffic is retained, but qualification and automation are blocked.':`${v.sessions} sessions · ${v.pages} pages viewed${decidePages.length?' · reached '+decidePages.map(p=>p.path).slice(0,2).join(' and '):''}.`}</p></div></div>
      <div className="wv-detail-score">{[['Intent score',v.score,'pulse'],['ICP fit',v.fit+'%','target'],['Avg. session',duration(v.duration),'clock']].map(([label,value,icon])=><div key={label}><small><I name={icon}/>{label}</small><strong>{value}</strong></div>)}</div>
      <Disclosure className="wv-score-note" open={s.explain}><summary><I name="info"/>How this score works · Behavior, Intent & Fit<I name="chevD"/></summary><div className="wv-score-breakdown">{[["Behavior",v.scoreDetails.behavior,v.scoreDetails.sessions+" included sessions × 7"],["Intent",v.scoreDetails.intent,v.scoreDetails.pages+" included pages × 3"],["Fit",v.scoreDetails.fit,v.fit+"% ICP fit × 0.25"]].map(([label,points,formula])=><div key={label}><span><strong>{label}</strong><small>{formula}</small></span><b>+{points}</b></div>)}<div><strong>Final score</strong><b>{v.score} / 100</b></div><p>{v.scoreDetails.blocked?"Scoring is suppressed: this account is excluded or has no included pages.":"The sum is rounded and capped at 100."} Pending recommendations contribute no page intent until reviewed. Score helps prioritize; qualification uses your separate Setup rules. This is an illustrative local model, not a production prediction.</p></div></Disclosure>
      <section className="wv-drawer-section"><h3><I name="building"/>Company details</h3><div className="wv-detail-facts">{[['Industry',v.industry,'building'],['Location',v.location,'mappin'],['Employees',n(v.employees),'users'],['Est. revenue',money(v.revenue),'dollar']].map(([label,value,icon])=><div key={label}><small><I name={icon}/>{label}</small><strong>{value}</strong></div>)}</div></section>
      <section className="wv-drawer-section"><div className="wv-section-title"><h3><I name="clock"/>Session activity <Badge>{v.sessions}</Badge></h3><span className="wv-muted">Newest first</span></div><div className="wv-sessions">{v.events.map((e,i)=><Disclosure key={e.id} open={i===0}><summary><span className={'wv-session-symbol '+(e.known?'known':'')}><I name={e.known?'user':'globe'}/></span><span><strong>{e.person}</strong><small>{age(e.age)} · {e.source}</small></span><span className="wv-session-meta"><strong>{duration(e.seconds)}</strong><small>{e.pageIds.length} pages · {e.device}</small></span><I name="chevD"/></summary><div className="wv-session-path">{e.pageIds.map((id,index)=>{const p=data.pages.find(p=>p.id===id);return p&&<button className="wv-session-page" key={index} onClick={()=>setModal({type:'page',id,back:v.id})}><span className="wv-step"><I name="sources"/></span><span><strong>{p.path}</strong><small>{p.domain} · {index===0?'Entry':index===e.pageIds.length-1?'Exit':'Page view'}</small></span><Badge tone={p.stage==='Decide'?'hi':p.stage==='Evaluate'?'stage':'lo'}>{p.included&&!p.archived?p.stage:'Excluded'}</Badge><I name="chevR"/></button>;})}<div className="wv-session-attribution"><span><I name="mappin"/>{v.location}</span><span><I name="globe"/>{v.isp}</span><span><I name="link"/>{e.utmSource} / {e.utmMedium} / {e.utmCampaign}</span></div></div></Disclosure>)}</div></section>
      <section className="wv-drawer-section"><h3><I name="layers"/>Product interest</h3><div className="wv-interest-list">{v.products.map(x=><button key={x} onClick={()=>{onClose();drill('product',x);}}><I name="layers"/>{x}<I name="chevR"/></button>)}</div>{!v.products.length&&<p>No product interest from included pages yet.</p>}</section>
      <section className="wv-drawer-section"><h3><I name="tag"/>Topics & keywords</h3><div className="wv-chips">{v.topic.map(x=><button key={x} className="pill lo" onClick={()=>{onClose();drill('topic',x);}}><I name="tag"/>{x}</button>)}</div><p className="wv-keywords">{data.topics.filter(t=>!t.archived&&v.topic.includes(t.name)).flatMap(t=>t.keywords).slice(0,8).join(' · ')||'No topics mapped yet.'}</p></section>
    </Modal>;
  }
  if (s.type === 'page') {
    const p = data.pages.find(p => p.id === s.id),
      viewers = contextRows.filter(v => v.pageIds.includes(p.id));
    return <Modal {...common} drawer back={s.back?()=>setModal({type:'visitor',id:s.back}):undefined} title={<span className="wv-page-mark"><I name="sources"/>{p.title}</span>} description={`${p.domain}${p.path}`} footer={<><Btn icon="pencil" onClick={() => setModal({
        type: 'pageEdit',
        item: p
      })}>Edit page</Btn><Btn primary onClick={() => {
        onClose();
        drill('pageId', p.id);
      }}>See visiting accounts <I name="arrowR" /></Btn></>}><div className="wv-inline"><Badge>{p.stage}</Badge><Badge tone={p.included ? 'hi' : 'lo'}>{p.included ? 'Included in signals' : 'Excluded from signals'}</Badge></div><div className="wv-detail-facts"><div><small>Accounts</small><strong>{viewers.length}</strong></div><div><small>Sessions with this page</small><strong>{viewers.reduce((n, v) => n + v.events.filter(e => e.pageIds.includes(p.id)).length, 0)}</strong></div><div><small>Analysis</small><strong>{p.crawl}</strong></div></div><h3>Mapped topics</h3><div className="wv-chips">{p.topics.map(id => <Badge key={id}>{data.topics.find(t => t.id === id)?.name}</Badge>)}</div><h3>Product</h3><p>{data.products.find(x => x.id === p.product)?.name || 'No product assigned'}</p><h3>Accounts on this page</h3><div className="wv-list">{viewers.map(v => <button className="wv-list-row" key={v.id} onClick={() => setModal({
          type: 'visitor',
          id: v.id
        })}><Identity v={v} /><Badge>{v.sessions} sessions</Badge><I name="chevR" /></button>)}</div>{!viewers.length && <Empty title="No visits in this scope" description="Newly added pages start with no sample visits." />}</Modal>;
  }
  if (s.type === 'pageEdit') return <Modal {...common} wide title={s.item ? 'Edit tracked page' : 'Add tracked page'} description="Assign a stage and topics so visits have useful context." footer={<>{cancel}<Btn primary onClick={() => {
      if (!draft.title.trim() || !/^\/(?!\/)[^\s?#]*$/.test(draft.path) || !data.domains.some(d=>d.name===draft.domain&&!d.archived)) return setError('Enter a page title and a path starting with /.');
      if (data.pages.some(p => !p.archived && p.id !== draft.id && p.domain === draft.domain && p.path === draft.path)) return setError('This page is already tracked.');
      save('pages', {
        ...draft,
        title: draft.title.trim(),
        crawl: 'Analyzed',
        suggested: false,
        recommendedStage: null
      });
    }}>Save page</Btn></>}><div className="wv-form-two"><Field label="Domain"><Select value={draft.domain} onChange={e => update({
          domain: e.target.value
        })}>{data.domains.filter(d => !d.archived).map(d => <option key={d.id}>{d.name}</option>)}</Select></Field><Field label="Page path"><Text placeholder="/pricing" value={draft.path} onChange={e => update({
          path: e.target.value
        })} /></Field></div><Field label="Page title"><Text value={draft.title} onChange={e => update({
        title: e.target.value
      })} /></Field><div className="wv-form-two"><Field label="Funnel stage"><Select value={draft.stage} onChange={e => update({
          stage: e.target.value
        })}>{STAGES.map(x => <option key={x}>{x}</option>)}</Select></Field><Field label="Product"><Select value={draft.product} onChange={e => update({
          product: e.target.value
        })}><option value="">No product</option>{data.products.filter(p => !p.archived).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field></div><h3>Topics</h3><TopicPicker value={draft.topics} onChange={topics => update({
      topics
    })} /><label className="wv-inline"><Check label="Include page in signals" checked={draft.included} onChange={included => update({
        included
      })} />Include in intent, scoring and automation</label><p className="hint">Analysis is sample data in this prototype; no website is crawled.</p>{err}</Modal>;
  if (s.type === 'catalog') {
    const isProduct = s.collection === 'products';
    return <Modal {...common} title={`${s.item ? 'Edit' : 'Add'} ${isProduct ? 'product' : 'topic'}`} description={isProduct ? 'Link topics to the product they represent.' : 'Define the keywords that identify this topic.'} footer={<>{cancel}<Btn primary onClick={() => {
        if (!draft.name.trim()) return setError('Enter a name.');
        if (duplicate(s.collection, draft.name)) return setError('This name is already in use.');
        save(s.collection, {
          ...draft,
          name: draft.name.trim()
        });
      }}>Save {isProduct ? 'product' : 'topic'}</Btn></>}><Field label="Name"><Text value={draft.name} onChange={e => update({
          name: e.target.value
        })} /></Field>{isProduct ? <><Field label="Description"><Area rows={3} value={draft.description} onChange={e => update({
            description: e.target.value
          })} /></Field><h3>Matched topics</h3><TopicPicker value={draft.topics} onChange={topics => update({
          topics
        })} /></> : <Field label="Keywords" hint="Separate keywords with commas."><Area rows={4} value={draft.keywordText ?? draft.keywords.join(', ')} onChange={e => update({
          keywordText: e.target.value,
          keywords: e.target.value.split(',').map(s => s.trim()).filter(Boolean)
        })} /></Field>}{err}</Modal>;
  }
  if (s.type === 'domain') return <Modal {...common} title="Add tracked domain" description="Create a local setup record, then copy the installation snippet." footer={<>{cancel}<Btn primary onClick={() => {
      const name = domainName(draft.name);
      if (!name) return setError('Enter a valid domain, such as example.com.');
      if (data.domains.some(d => !d.archived && d.name === name)) return setError('This domain is already tracked.');
      const record = {
        id: draft.id,
        name,
        tracking: false,
        verified: false
      };
      change(d => d.domains.push(record));
      setModal({
        type: 'snippet',
        item: record
      });
    }}>Add domain</Btn></>}><Field label="Domain"><Text value={draft.name} placeholder="example.com" onChange={e => update({
        name: e.target.value
      })} /></Field>{err}</Modal>;
  if (s.type === 'snippet') {
    const d = data.domains.find(d => d.id === draft.id);
    const snippet = `<!-- Prototype only: replace with your production tracking snippet. -->\n<script async src="https://px.sprouts.ai/s.js" data-site="${d.name.replace(/\./g, '-')}"></script>`;
    return <Modal {...common} wide title={`Install tracking · ${d.name}`} description="Place the production snippet before the closing </head> on each page. This sample is not a live installation." footer={<><Btn onClick={onClose}>Close</Btn><Btn primary onClick={() => {
        change(() => {
          d.verified = true;
          d.tracking = true;
        });
        setStatus('Demo verification passed. No website or network connection was checked.');
      }}>Simulate verification</Btn></>}><Field label="Sample tracking snippet"><Area rows={5} readOnly value={snippet} /></Field><Btn icon="copy" onClick={async () => {
        try {
          await navigator.clipboard.writeText(snippet);
          setStatus('Sample snippet copied.');
        } catch {
          setStatus('Select the snippet and copy it with your keyboard.');
        }
      }}>Copy snippet</Btn><div className="wv-warning">Production integration requires an issued site ID, consent handling and a verified tracker endpoint. Do not install this sample on a live site.</div>{status && <p role="status">{status}</p>}</Modal>;
  }
  if (s.type === 'exclude') return <Modal {...common} title="Exclude from signals" description="Visits remain counted. Matching accounts stop contributing to intent, qualification and auto-add." footer={<>{cancel}<Btn primary onClick={() => {
      if (!draft.value.trim()) return setError('Enter an exclusion value.');
      if (data.exclusions.some(x => x.type === draft.excludeType && x.value.toLowerCase() === draft.value.trim().toLowerCase())) return setError('This exclusion already exists.');
      change(d => d.exclusions.push({
        id: uid(),
        type: draft.excludeType,
        value: draft.value.trim(),
        reason: draft.description
      }), 'Exclusion added. You can undo it in Setup.');
      onClose();
    }}>Add exclusion</Btn></>}><Field label="Exclusion type"><Select value={draft.excludeType} onChange={e => update({
        excludeType: e.target.value
      })}>{['Domain', 'Account', 'Country', 'Industry', 'ISP provider', 'IP address'].map(x => <option key={x}>{x}</option>)}</Select></Field><Field label="Value"><Text value={draft.value} placeholder={draft.excludeType === 'Domain' ? '*.example.com' : 'Enter exact value'} onChange={e => update({
        value: e.target.value
      })} /></Field><Field label="Reason (optional)"><Text value={draft.description} onChange={e => update({
        description: e.target.value
      })} /></Field>{draft.excludeType === 'IP address' && <p className="hint">IP filtering requires server-side enforcement. The rule is saved; no private IP data is collected in this prototype.</p>}{err}</Modal>;
  if (s.type === 'remove') return <Modal {...common} title={`Archive ${s.item.name || s.item.title || 'this rule'}?`} description="This item will stop applying. It can be restored from Setup → Archived. Historical visits are kept." footer={<>{cancel}<Btn primary onClick={() => {
      change(() => {
        s.item.archived = true;
        if ('active' in s.item) s.item.active = false;
      }, 'Archived. Restore it from Setup → Archived.');
      onClose();
    }}>Archive</Btn></>}><p>Nothing is permanently deleted.</p></Modal>;
  if (s.type === 'filter') {
    const options = [...new Set(contextRows.flatMap(v => Array.isArray(v[s.key]) ? v[s.key] : [v[s.key]]))].filter(Boolean).sort();
    return <Modal {...common} title={`Filter by ${FIELDS[s.key]}`} description="Choose a value to narrow the current visitor list."><Search label="Search values" value={query} onChange={setQuery} /><div className="wv-choice-list">{options.filter(v => v.toLowerCase().includes(query.toLowerCase())).map(v => <button className="pop-item" key={v} onClick={() => {
          onClose();
          drill(s.key, v);
        }}><I name="filter" />{v}<span className="sp" /><span className="wv-muted">{contextRows.filter(x => Array.isArray(x[s.key]) ? x[s.key].includes(v) : x[s.key] === v).length}</span></button>)}</div></Modal>;
  }
  if (['rule', 'automation'].includes(s.type)) {
    const automation = s.type === 'automation',
      matched = contextRows.filter(v => !v.isExcluded && matches(v, draft)),
      segments = window.SproutsSegments.list();
    return <Modal {...common} wide title={`${s.item ? 'Edit' : automation ? 'Review' : 'New'} ${automation ? 'automation' : 'qualification rule'}`} description={automation ? 'Review the conditions, action and estimate. Activation enables a local simulation only.' : 'Rules evaluate included page activity and account context.'} footer={<>{cancel}<Btn primary disabled={!validRule(draft)} onClick={() => {
        if (duplicate(automation ? 'automations' : 'rules', draft.name)) return setError('A rule with this name already exists.');
        if (automation && draft.action === 'Add to segment' && !draft.segmentId) return setError('Choose a destination segment.');
        save(automation ? 'automations' : 'rules', draft);
      }}>{automation ? draft.active ? 'Activate simulation' : 'Save paused' : 'Save rule'}</Btn></>}>
  {s.request && <div className="wv-warning">Suggested from: “{s.request}”. Review every field below.</div>}<Field label={automation ? 'Automation name' : 'Rule name'}><Text value={draft.name} onChange={e => update({
          name: e.target.value
        })} /></Field><RuleFields draft={draft} setDraft={setDraft} />{automation && <><Field label="Then"><Select value={draft.action} onChange={e => update({
            action: e.target.value
          })}>{[...new Set(PLAYBOOKS.map(p => p.action))].map(a => <option key={a}>{a}</option>)}</Select></Field>{draft.action === 'Add to segment' && <Field label="Destination segment"><Select value={draft.segmentId} onChange={e => update({
            segmentId: e.target.value
          })}><option value="">Select a segment</option>{segments.map(seg => <option value={seg.id} key={seg.id}>{seg.name}</option>)}</Select></Field>}{/Source|Qualify/.test(draft.action) && <Field label="Contacts per account"><Text type="number" min="1" max="5" value={draft.contacts || 1} onChange={e => update({
            contacts: Math.max(1, Math.min(5, +e.target.value)),
            credits: Math.max(1, Math.min(5, +e.target.value)) * 3
          })} /></Field>}</>}
  <div className="wv-preview"><strong>{matched.length} matching sample accounts</strong><span>{automation ? `${matched.length * (draft.credits || 0)} estimated credits · no credits charged` : 'Preview uses the current domain and date scope.'}</span>{matched.slice(0, 4).map(v => <Badge key={v.id}>{v.name}</Badge>)}</div><label className="wv-inline"><Check label="Active on save" checked={draft.active} onChange={active => update({
          active
        })} />{automation ? 'Activate simulation on save' : 'Active on save'}</label>{err}</Modal>;
  }
  if (s.type === 'run') {
    const matched = contextRows.filter(v => !v.isExcluded && matches(v, s.item));
    return <Modal {...common} wide title="Test automation" description="This acts only on sample data. It never sends messages or spends credits." footer={<>{cancel}<Btn primary disabled={!matched.length || !!status || !s.item.active} onClick={() => {
        let result = 'Preview complete — external execution not connected.';
        if (s.item.action === 'Add to segment') {
          const ok = window.SproutsSegments.addAccounts(s.item.segmentId, matched.map(v => v.accountId));
          result = ok ? 'Sample accounts added to destination segment.' : 'Destination segment is unavailable.';
        } else if (/Qualify/.test(s.item.action)) {
          qualify(matched.map(v => v.accountId));
          result = 'Sample accounts qualified and added to Prospects. No notification sent.';
        } else if (/Source/.test(s.item.action)) {
          result = `Prepared ${matched.length} sample sourcing requests. No contacts enriched or outreach sent.`;
        } else if (/Notify/.test(s.item.action)) result = 'Notification preview prepared. No notification sent.';
        change(d => d.runs.unshift({
          id: uid(),
          name: s.item.name || 'Automation',
          count: matched.length,
          result,
          at: Date.now()
        }));
        setStatus(result);
      }}>Run simulation</Btn></>}><p>{matched.length} eligible sample accounts. Exclusions are respected.</p><div className="wv-choice-list">{matched.map(v => <div className="wv-list-row" key={v.id}><Identity v={v} /><Badge>{v.score} intent</Badge></div>)}</div>{!s.item.active && <p className="wv-warning">Activate this rule before testing it.</p>}{status && <p role="status" className="wv-warning">{status}</p>}</Modal>;
  }
  if (s.type === 'export') {
    const cols = COLUMNS.filter(c => selectedColumns.includes(c.key)),
      content = csv(cols, s.rows);
    return <Modal {...common} title="Export visitors" description={`${s.rows.length} accounts. Choose the columns to include.`} footer={<>{cancel}<Btn primary disabled={!cols.length || !s.rows.length} icon="export" onClick={() => {
        const url = URL.createObjectURL(new Blob([content], {
          type: 'text/csv;charset=utf-8;'
        }));
        const a = document.createElement('a');
        a.href = url;
        a.download = 'website-visitors.csv';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setExported(true);
      }}>Download CSV</Btn></>}><div className="export-column-actions"><span className="lbl">Columns</span><span className="sp" /><Btn quiet onClick={() => setSelectedColumns(COLUMNS.map(c => c.key))}>Select all</Btn><Btn quiet onClick={() => setSelectedColumns(['name'])}>Required only</Btn></div><div className="export-column-grid">{COLUMNS.map(c => <button className={'export-column-option ' + (selectedColumns.includes(c.key) ? 'on' : '')} role="checkbox" aria-checked={selectedColumns.includes(c.key)} aria-disabled={c.key === 'name'} key={c.key} onClick={() => c.key !== 'name' && setSelectedColumns(selectedColumns.includes(c.key) ? selectedColumns.filter(k => k !== c.key) : [...selectedColumns, c.key])}><span className="export-check">{selectedColumns.includes(c.key) && <I name="check" />}</span><I name={c.icon} /><span>{c.label}</span>{c.key === 'name' && <span className="export-lock">Required</span>}</button>)}</div>{exported && <><p role="status">CSV prepared. If this browser does not show a download, copy the CSV below.</p><Area rows={4} value={content} readOnly aria-label="Prepared CSV" /><Btn icon="copy" onClick={async () => {
          try {
            await navigator.clipboard.writeText(content);
            setStatus('CSV copied.');
          } catch {
            setStatus('Select the text and copy with your keyboard.');
          }
        }}>Copy CSV</Btn>{status && <p role="status">{status}</p>}</>}</Modal>;
  }
  return null;
}
function TopicPicker({
  value,
  onChange
}) {
  return <div className="wv-topic-picker">{data.topics.filter(t => !t.archived).map(t => <label className="wv-inline" key={t.id}><Check label={t.name} checked={value.includes(t.id)} onChange={on => onChange(on ? [...value, t.id] : value.filter(x => x !== t.id))} />{t.name}</label>)}</div>;
}
window.SproutsVisitors = {
  draftAutomation(request){if(!requestAutomationDraft)return false;requestAutomationDraft(request);return true;},
  configure(b) {
    bridge = b;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      data = normalizeSaved(saved,bridge.accounts());
      bridge.qualify(data.visitors.filter(v=>v.addedToProspects).map(v=>v.accountId));
    } catch {
      data = emptyData(bridge.accounts());
      saveError = 'Saved visitor data could not be read. Existing storage was not overwritten.';
    }
  },
  mount() {
    this.unmount();
    bridge.prepare();
    const host = document.createElement('div');
    host.className = 'wv-root';
    document.getElementById('content').replaceChildren(host);
    root = createRoot(host, { identifierPrefix: 'wv-workspace-' });
    root.render(<App />);
  },
  unmount() {
    bridge.clearAutomationScope?.();
    if (root) {
      root.unmount();
      root = null;
    }
    window.SproutsUI?.closePopover();
  }
};
