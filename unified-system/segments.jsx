import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { createPortal, flushSync } from "react-dom";
import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import { Checkbox } from "@base-ui/react/checkbox";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { Collapsible } from "@base-ui/react/collapsible";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Button, Input as SharedInput, Textarea as SharedTextarea, Table as SharedTable, TableHeader, TableBody, TableRow, TableHead as SharedTableHead, TableCell } from "../src/shadcn/ui.jsx";
import { STORAGE_KEY, FIELDS, OPERATORS, OP_LABEL, uid, copy, unique, rule, validRule, matchesRule, blankSegment, manualSegment, membership, addMembers, removeMembers, statusFor, csvText, DEFAULT_CAMPAIGNS, seedSegments, sampleRecency, sourceContactsDemo, websiteVisitorLifecycleDemo, hydrateWebsiteVisitorJourneys, draftMessages, clarifySampleCopy, enrollmentGate } from "./segments-model.mjs";
import { segmentEmoji, segmentSwitchOptions, sourcePeopleEmptyState, memberResultsEmptyState } from "./segments-presentation.mjs";
import { REQUIRED_PEOPLE_COLUMNS, nextSort, sortRecords, contactFieldState, creationModeDraft, enrollmentRegistry, isActiveEnrollment, activeEnrollmentFor, sequenceGate, editableContact, bulkPlan, approveSelected, queueSelected, composeDrafts } from "./segments-workflow.mjs";
import { JOURNEY_STATES, journeyFor, isDemoEnrollment, canEditJourneyDrafts } from "./segments-journey.mjs";
import {DataColumnHead,useTableColumns} from './table-column-head.jsx';
let bridge, store = { segments: [], campaigns: [], version: 1 }, version = 0, root, host, pickerRoot, storageError = "", navigationGuard = null, currentRoute = null, ownsHost = false;
const listeners = /* @__PURE__ */ new Set();
const accounts = () => bridge.accounts();
const contacts = () => bridge.contacts();
const members = (s) => membership(s, accounts(), contacts(), bridge.personaMatch);
const MEMBER_COLUMNS={
  accounts:[['name','Account','building'],['industry','Industry','building'],['country','Country','globe'],['fit','ICP fit','target'],['eng','Engagement','pulse'],['why','Why it qualifies','filter']],
  people:[['name','Contact','users'],['actions','Actions','more'],['messages','Messages','mail'],['account','Account','building'],['persona','Buying role','target'],['seniority','Seniority','trend'],['email','Email','mail'],['phone','Phone','phone'],['dept','Department','building'],['location','Location','mappin'],['personafit','Persona Fit','target'],['changedjobs','Changed jobs · 6M','briefcase'],['linkedin','LinkedIn activity','li'],['lastactivity','Last activity','pulse'],['owner','Owner','user'],['title','Job title','briefcase'],['country','Country','globe'],['status','Campaign status','send'],['draft','Drafts','edit']]
};
const MEMBER_COLUMN_DEFAULTS={
  visible:{people:MEMBER_COLUMNS.people.map(([key])=>key).filter(key=>!['title','country'].includes(key)),accounts:MEMBER_COLUMNS.accounts.map(([key])=>key)},
  order:{people:MEMBER_COLUMNS.people.map(([key])=>key),accounts:MEMBER_COLUMNS.accounts.map(([key])=>key)},
  sort:{people:{key:null,direction:null},accounts:{key:null,direction:null}},
  widths:{people:{name:228,actions:108,messages:180,account:180,persona:150,seniority:130,email:210,phone:170,dept:165,location:155,personafit:130,changedjobs:180,linkedin:180,lastactivity:190,owner:150,title:190,country:130,status:220,draft:150},accounts:{name:220,industry:180,country:140,fit:110,eng:130,why:240}}
};
const MEMBER_COLUMN_MIN_WIDTHS={
  people:{name:180,actions:100,messages:165,account:150,persona:130,seniority:110,email:180,phone:160,dept:120,location:130,personafit:110,changedjobs:150,linkedin:150,lastactivity:160,owner:130,title:180,country:120,status:180,draft:130},
  accounts:{name:190,industry:150,country:120,fit:104,eng:120,why:200}
};
const MEMBER_STORAGE={visible:'sprouts-segment-columns-session-v1',sort:'sprouts-segment-sort-session-v1',widths:'sprouts-segment-widths-session-v1',order:'sprouts-segment-column-order-v1'};
const PEOPLE_COLUMNS_MIGRATED='sprouts-segment-prospect-columns-v1';
const peopleColumnsMigrated=()=>{try{return localStorage.getItem(PEOPLE_COLUMNS_MIGRATED)==='1'}catch{return false}};
function stored(storage,key,fallback){try{const value=JSON.parse(storage.getItem(key)||'null');return value&&typeof value==='object'?value:fallback;}catch{return fallback;}}
function validColumnState(state,fallback,fillMissing=true){
  const next={};
  for(const kind of ['people','accounts']){
    const allowed=new Set(MEMBER_COLUMNS[kind].map(([key])=>key));
    const values=Array.isArray(state?.[kind])?state[kind].filter(key=>allowed.has(key)):[];
    next[kind]=fillMissing?unique([...values,...fallback[kind].filter(key=>!values.includes(key))]):values;
  }
  return next;
}
function validColumnWidths(state,fallback){
  const next={};
  for(const kind of ['people','accounts']){
    next[kind]={};
    for(const [key,defaultWidth] of Object.entries(fallback[kind])){
      const saved=Number(state?.[kind]?.[key]),minimum=MEMBER_COLUMN_MIN_WIDTHS[kind]?.[key]||120;
      next[kind][key]=Number.isFinite(saved)?Math.max(minimum,Math.min(420,Math.round(saved))):defaultWidth;
    }
  }
  return next;
}
function publish() {
  version++;
  bridge.sync(store.segments.filter((s) => !s.archived));
  listeners.forEach((f) => f());
}
function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    storageError = "";
  } catch {
    storageError = "Browser storage is unavailable. Changes are kept for this session only.";
  }
  publish();
}
function update(segment) {
  store.sequenceEnrollments=enrollmentRegistry(store);
  const i = store.segments.findIndex((s) => s.id === segment.id);
  segment.updatedAt = Date.now();
  if (i < 0) store.segments.unshift(segment);
  else store.segments[i] = segment;
  persist();
}
function useStore() {
  useSyncExternalStore((f) => {
    listeners.add(f);
    return () => listeners.delete(f);
  }, () => version);
  return store;
}
function recordUpdate(next, previous) {
  const before = previous ? members(previous) : { accounts: [], people: [] }, after = members(next);
  const diff = (a, b) => a.filter((x) => !b.some((y) => y.id === x.id)).length;
  const entered = diff(after.accounts, before.accounts), exited = diff(before.accounts, after.accounts);
  next.events = [...next.events || [], { at: Date.now(), entered, exited, peopleAdded: diff(after.people, before.people), peopleRemoved: diff(before.people, after.people) }];
  const valid = new Set(after.people.map((c) => String(c.id)));
  Object.keys(next.enrollment).filter((id) => !valid.has(id)).forEach((id) => delete next.enrollment[id]);
  Object.keys(next.drafts).filter((id) => !valid.has(id)).forEach((id) => delete next.drafts[id]);
  update(next);
  window.SproutsCampaigns?.syncSegmentCampaignAttachments?.();
}
const n = (v) => v.toLocaleString();
function queueGate(s,c,campaign){return sequenceGate(store,s,c,campaign);}
function canEditMember(s,id){return canEditJourneyDrafts(s,id)&&editableContact(store,s,contacts().find(c=>c.id===id));}
function memberJourney(s,contact,campaign){
  const journey=journeyFor(s,contact,campaign), active=activeEnrollmentFor(store,contact);
  if(active){
    const same=active.campaignId===s.campaignId;
    const sequenceSegment=store.segments.find(segment=>segment.id===active.segmentId);
    const sequenceCampaign=store.campaigns.find(item=>item.id===active.campaignId);
    const activeJourney=sequenceSegment?journeyFor(sequenceSegment,contact,sequenceCampaign):journey;
    return {...activeJourney,
      campaignName:sequenceCampaign?.name||activeJourney.campaignName||'Active sequence',
      campaignId:active.campaignId,
      sequenceSegmentId:active.segmentId,
      status:same?active.status:'In another sequence',
      tone:same?'accent':'warning',
      helper:same?'Existing sequence · manage before starting another':queueGate(s,contact,campaign).reason,
      action:null
    };
  }
  return {...journey,campaignId:s.campaignId,sequenceSegmentId:s.id,status:journey.status==='Ready to enroll'?'Approved':journey.status};
}
function memberStatus(s,contact){
  return memberJourney(s,contact,store.campaigns.find(c=>c.id===s.campaignId)).status;
}
function when(t) {
  const mins = Math.floor((Date.now() - t) / 6e4);
  return mins < 1 ? "Just now" : mins < 60 ? `${mins}m ago` : mins < 1440 ? `${Math.floor(mins / 60)}h ago` : new Date(t).toLocaleDateString(void 0, { month: "short", day: "numeric" });
}
function Icon({ name }) {
  return <span className="sx-icon" aria-hidden="true" dangerouslySetInnerHTML={{ __html: bridge.icon(name==='export'?'upload':name, "ic") }} />;
}
function SavantOrb({ className = "" }) {
  return <span className={`sx-savant-orb ${className}`} aria-hidden="true"><img src="./assets/savant-orb-paused.png" alt="" /></span>;
}
// Keep the existing React primitives and the exact native Prospects visual classes.
function Input({className = "", ...props}) { return <SharedInput className={`textinput ${className}`} {...props}/>; }
function Textarea({className = "", ...props}) { return <SharedTextarea className={`textinput ${className}`} {...props}/>; }
function Table({className = "", ...props}) { return <SharedTable className={`grid ${className}`} {...props}/>; }
const fieldIcons = {'Contact':'users','Actions':'more','Messages':'mail','Account':'building','Buying role':'target','Seniority':'trend','Job title':'briefcase','Department':'building','Industry':'building','Country':'globe','Email':'mail','Location':'mappin','Persona Fit':'target','Changed jobs · 6M':'briefcase','LinkedIn activity':'li','Last activity':'pulse','ICP fit':'target','Engagement':'pulse','Campaign status':'send','Segment':'folder','Membership':'refresh','People':'users','Accounts':'building','Campaign':'send','Owner':'user','Updated':'clock','Why it qualifies':'filter','Drafts':'edit','Phone':'phone'};
function TableHead({children, ...props}) { return <SharedTableHead {...props}>{typeof children==='string'&&fieldIcons[children]&&<Icon name={fieldIcons[children]}/>} {children}</SharedTableHead>; }
function SortHead({field,label,icon,sort,onSort,className=''}) {
  if(field==='status')return <TableHead className={className}><Icon name={icon||fieldIcons[label]}/><span>{label}</span></TableHead>;
  const active=sort.key===field, direction=active?sort.direction:null;
  return <TableHead className={className} aria-sort={direction==='asc'?'ascending':direction==='desc'?'descending':'none'}><button className="sx-sort-head" onClick={()=>onSort(nextSort(sort,field))} aria-label={`Sort by ${label}, ${direction==='asc'?'descending':'ascending'}`}><Icon name={icon||fieldIcons[label]}/><span>{label}</span>{active&&<span className="sx-sort-direction on" aria-hidden="true">{direction==='asc'?'↑':'↓'}</span>}</button></TableHead>;
}
function SortMenuHead({field,label,icon,sort,onSort,className=''}) {
  const active=sort.key===field, direction=active?sort.direction:null;
  const apply=(nextDirection)=>onSort({key:field,direction:nextDirection});
  return <TableHead className={className} aria-sort={direction==='asc'?'ascending':direction==='desc'?'descending':'none'}><Popover.Root><Popover.Trigger className={'sx-sort-head sx-sort-menu-trigger'+(active?' on':'')} aria-label={`Sort ${label}`}><Icon name={icon||fieldIcons[label]}/><span>{label}</span>{active&&<span className="sx-sort-direction on" aria-hidden="true">{direction==='asc'?'↑':'↓'}</span>}<Icon name="chevD"/></Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="sx-positioner"><Popover.Popup className="pop sx-menu sx-sort-menu" data-us-root="" data-segments=""><Popover.Title className="pop-head sx-menu-title">Sort {label}</Popover.Title><Popover.Close className="pop-item" onClick={()=>apply('asc')}><Icon name="sortAZ"/><span>Sort A → Z</span>{direction==='asc'&&<span className="rt"><Icon name="check"/></span>}</Popover.Close><Popover.Close className="pop-item" onClick={()=>apply('desc')}><Icon name="sortAZ"/><span>Sort Z → A</span>{direction==='desc'&&<span className="rt"><Icon name="check"/></span>}</Popover.Close></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root></TableHead>;
}
function MemberColumnHead({column,sort,onSort,required,onHide,onMove,onResize,width,index,total}) {
  const [field,label,icon]=column,active=sort?.key===field,direction=active?sort.direction:null;
  const apply=nextDirection=>onSort({key:field,direction:nextDirection});
  const beginColumnMove=event=>{
    if(event.button!==0)return;
    event.preventDefault();event.stopPropagation();
    const grip=event.currentTarget,source=grip.closest('th'),pointerId=event.pointerId,startX=event.clientX,startY=event.clientY;
    let target=field,before=true,moved=false,ghost=null;
    try{grip.setPointerCapture(pointerId)}catch{}
    const clearTargets=()=>document.querySelectorAll('.sx-member-table th.sx-column-drop-before,.sx-member-table th.sx-column-drop-after,.sx-member-table th.sx-column-drop-target').forEach(th=>th.classList.remove('sx-column-drop-before','sx-column-drop-after','sx-column-drop-target'));
    const move=moveEvent=>{
      if(moveEvent.pointerId!==pointerId)return;
      if(!moved&&Math.hypot(moveEvent.clientX-startX,moveEvent.clientY-startY)>=8){
        moved=true;source?.classList.add('sx-column-dragging');grip.setAttribute('aria-grabbed','true');document.body.classList.add('sx-column-drag-active');
        ghost=document.createElement('div');ghost.className='sx-column-drag-preview';ghost.setAttribute('aria-hidden','true');
        const preview=source?.querySelector('.sx-sort-head')?.cloneNode(true);if(preview){preview.removeAttribute('aria-label');ghost.appendChild(preview);}else ghost.textContent=label;
        ghost.style.width=`${Math.min(260,Math.max(150,source?.getBoundingClientRect().width||width))}px`;document.body.appendChild(ghost);
      }
      if(!moved)return;
      moveEvent.preventDefault();
      if(ghost)ghost.style.transform=`translate3d(${Math.round(moveEvent.clientX+14)}px,${Math.round(moveEvent.clientY+12)}px,0)`;
      const th=document.elementFromPoint(moveEvent.clientX,moveEvent.clientY)?.closest('th[data-column-field]');
      clearTargets();
      if(!th?.dataset.columnField||th.dataset.columnField===field){target=field;return;}
      const rect=th.getBoundingClientRect();target=th.dataset.columnField;before=moveEvent.clientX<rect.left+rect.width/2;
      th.classList.add('sx-column-drop-target',before?'sx-column-drop-before':'sx-column-drop-after');
    };
    const cleanup=()=>{
      try{grip.releasePointerCapture(pointerId)}catch{}
      window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',cancel);
      source?.classList.remove('sx-column-dragging');grip.setAttribute('aria-grabbed','false');document.body.classList.remove('sx-column-drag-active');clearTargets();ghost?.remove();ghost=null;
    };
    const end=endEvent=>{if(endEvent.pointerId!==pointerId)return;const shouldMove=moved&&target!==field;cleanup();if(shouldMove)onMove(field,{target,before});};
    const cancel=cancelEvent=>{if(cancelEvent.pointerId===pointerId)cleanup();};
    window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',cancel);
  };
  const beginResize=event=>{
    event.preventDefault();event.stopPropagation();
    const th=event.currentTarget.closest('th'),startX=event.clientX,start=th?.getBoundingClientRect().width||width;
    const move=moveEvent=>onResize(field,Math.min(420,start+moveEvent.clientX-startX));
    const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end,{once:true});
  };
  return <TableHead data-column-field={field} className={'sx-member-col-'+field} style={{width,minWidth:width}} aria-sort={direction==='asc'?'ascending':direction==='desc'?'descending':'none'}>
    <div className="sx-member-head">
      <button type="button" className="sx-column-grip" aria-label={`Reorder ${label} column`} aria-grabbed="false" title={`Drag to reorder ${label} · Alt + arrow keys also work`} onPointerDown={beginColumnMove} onKeyDown={event=>{if(!event.altKey)return;if(event.key==='ArrowLeft'){event.preventDefault();onMove(field,-1)}else if(event.key==='ArrowRight'){event.preventDefault();onMove(field,1)}}}><Icon name="list"/></button>
      <button type="button" className={'sx-sort-head'+(active?' on':'')} onClick={()=>apply(active&&direction==='asc'?'desc':'asc')} aria-label={`Sort by ${label}${active?`, currently ${direction==='asc'?'ascending':'descending'}`:''}`}><Icon name={icon||fieldIcons[label]}/><span>{label}</span>{active&&<span className="sx-sort-direction on" aria-hidden="true">{direction==='asc'?'↑':'↓'}</span>}</button>
      <Popover.Root><Popover.Trigger className="sx-column-menu-trigger" aria-label={`${label} column options`}><Icon name="chevD"/></Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={12} className="sx-positioner"><Popover.Popup className="pop sx-menu sx-column-menu" data-us-root="" data-segments=""><Popover.Title className="pop-head sx-menu-title">{label}</Popover.Title><Popover.Close className="pop-item" onClick={()=>apply('asc')}><Icon name="sortAZ"/><span>Sort ascending</span>{direction==='asc'&&<span className="rt"><Icon name="check"/></span>}</Popover.Close><Popover.Close className="pop-item" onClick={()=>apply('desc')}><Icon name="sortAZ"/><span>Sort descending</span>{direction==='desc'&&<span className="rt"><Icon name="check"/></span>}</Popover.Close><Popover.Close className="pop-item" disabled={!active} onClick={()=>onSort({key:null,direction:null})}><Icon name="x"/><span>Clear sort</span></Popover.Close><div className="pop-sep"/><Popover.Close className="pop-item" disabled={index===0} onClick={()=>onMove(field,-1)}><Icon name="arrowL"/><span>Move left</span></Popover.Close><Popover.Close className="pop-item" disabled={index===total-1} onClick={()=>onMove(field,1)}><Icon name="arrowR"/><span>Move right</span></Popover.Close>{!required&&<Popover.Close className="pop-item" onClick={()=>onHide(field)}><Icon name="eyeOff"/><span>Hide column</span></Popover.Close>}</Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>
      <span className="sx-column-resizer" role="separator" aria-orientation="vertical" aria-label={`Resize ${label} column`} tabIndex="0" onPointerDown={beginResize} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();onResize(field,width+(event.key==='ArrowLeft'?-16:16))}}}/>
    </div>
  </TableHead>;
}
function ContactField({contact,field}) {
  return <span className="sx-contact-field" onClick={event=>{event.stopPropagation();const button=event.target.closest('[data-contact-enrich]');if(button)bridge.enrichContact(contact.id,button,field,publish);}} dangerouslySetInnerHTML={{__html:bridge.contactField(contact,field)}}/>;
}
function Btn({ children, icon, primary = false, quiet = false, className = "", ...props }) {
  return <Button type="button" variant={primary ? "default" : quiet ? "ghost" : "outline"} className={`${quiet ? 'tool' : `btn sm ${primary ? 'primary' : 'ghost'}`} sx-btn ${className}`} {...props}>{icon && <Icon name={icon} />} {children}</Button>;
}
function Check({ label, checked, partial = false, onChange, disabled = false }) {
  return <Checkbox.Root className={`cbox sx-check ${checked?'on':partial?'part':''}`} aria-label={label} checked={checked} indeterminate={partial} onCheckedChange={onChange} disabled={disabled}><Checkbox.Indicator>{partial?<span className="sx-minus"/>:<Icon name="check" />}</Checkbox.Indicator></Checkbox.Root>;
}
// Native-looking, keyboard-accessible choices. No browser-specific option menus.
function Select({children,value,onChange,className='',id,disabled,...props}) {
  const options=React.Children.toArray(children).filter(React.isValidElement).map(child=>({value:String(child.props.value??child.props.children),label:child.props.children}));
  return <SelectPrimitive.Root value={String(value??'')} onValueChange={v=>onChange?.({target:{value:v}})} inputRef={node=>node?.setAttribute('aria-hidden','true')} items={options} disabled={disabled}>
    <SelectPrimitive.Trigger id={id} className={`sx-select ${className}`} {...props}><SelectPrimitive.Value/><Icon name="chevD"/></SelectPrimitive.Trigger>
    <SelectPrimitive.Portal><SelectPrimitive.Positioner align="start" sideOffset={6} collisionPadding={12} alignItemWithTrigger={false} className="sx-select-positioner"><SelectPrimitive.Popup data-us-root="" data-segments="" className="pop sx-select-menu"><SelectPrimitive.List>{options.map(o=><SelectPrimitive.Item key={o.value} value={o.value} className="pop-item sx-select-option"><SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText><SelectPrimitive.ItemIndicator><Icon name="check"/></SelectPrimitive.ItemIndicator></SelectPrimitive.Item>)}</SelectPrimitive.List></SelectPrimitive.Popup></SelectPrimitive.Positioner></SelectPrimitive.Portal>
  </SelectPrimitive.Root>;
}
const OWNER_META={
  'You':{initial:'D',color:'#E36AA0'},
  'Ananya R.':{initial:'A',color:'#5B8DEF'},
  'Marcus L.':{initial:'M',color:'#3FB984'},
  'Priya S.':{initial:'P',color:'#D89A2B'},
  'Unassigned':{initial:'?',color:null}
};
function ownerOption(owner){
  if(typeof owner==='object')return {...OWNER_META[owner.name],...owner};
  return {name:owner,...(OWNER_META[owner]||{initial:String(owner||'?').trim().charAt(0).toUpperCase()||'?',color:'var(--text3)'})};
}
function OwnerAvatar({owner}){
  const option=ownerOption(owner);
  return option.color?<span className="oa sx-owner-avatar" style={{background:option.color}} aria-hidden="true">{option.initial}</span>:<span className="sx-owner-avatar sx-owner-avatar-unassigned" aria-hidden="true"><Icon name="users"/></span>;
}
function OwnerPicker({value,onChange,owners,compact=false}){
  const options=owners.map(ownerOption), selected=options.find(option=>option.name===value)||ownerOption(value);
  return <Popover.Root><Popover.Trigger className={'sx-owner-trigger'+(compact?' sx-owner-chip':'')} aria-label={`Change owner. Current owner ${selected.name}`}><OwnerAvatar owner={selected}/><span>{selected.name}</span>{!compact&&<Icon name="chevD"/>}</Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="sx-positioner"><Popover.Popup className="pop sx-owner-menu" data-us-root="" data-segments=""><Popover.Title className="pop-head">Owner</Popover.Title>{options.map(option=><Popover.Close key={option.name} className={'pop-item sx-owner-option'+(option.name===selected.name?' on':'')} role="menuitemradio" aria-checked={option.name===selected.name} onClick={()=>onChange(option.name)}><OwnerAvatar owner={option}/><span>{option.name}</span><span className="rt">{option.name===selected.name&&<Icon name="check"/>}</span></Popover.Close>)}</Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
function Disclosure({title,description,icon='filter',children,open:initialOpen=false}) {
  const [open,setOpen]=useState(initialOpen),reduced=useReducedMotion(),id=useId();
  return <Collapsible.Root className="sx-disclosure" open={open} onOpenChange={setOpen}><Collapsible.Trigger className="sx-disclosure-trigger" aria-controls={id}><Icon name="chevR"/><span className="sx-section-symbol"><Icon name={icon}/></span><span><strong>{title}</strong>{description&&<small>{description}</small>}</span></Collapsible.Trigger><AnimatePresence initial={false}>{open&&<motion.div id={id} initial={{height:0,opacity:0}} animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}} transition={{duration:reduced?0:.24,ease:[.16,1,.3,1]}} className="sx-disclosure-content"><div>{children}</div></motion.div>}</AnimatePresence></Collapsible.Root>;
}
function SectionHeading({icon,title,description,action}) {
  return <div className="sx-section-title">{icon&&<span className="sx-section-symbol"><Icon name={icon}/></span>}<div><h2>{title}</h2>{description&&<p>{description}</p>}</div>{action}</div>;
}
function Stats({items,label}) {
  return <div className="sx-summary" aria-label={label}>{items.map(item=><div key={item.label}><span className="sx-stat-label"><Icon name={item.icon}/>{item.label}</span><strong>{item.value}</strong><small>{item.detail}</small></div>)}</div>;
}
function Toggle({ items, value, onChange, label }) {
  return <div className="seg sx-toggle" role="group" aria-label={label}>{items.map((i) => <button type="button" key={i.value} aria-pressed={value === i.value} className={value === i.value ? "on" : ""} onClick={() => onChange(i.value)}>{i.label}</button>)}</div>;
}
function Field({ label, hint, children }) {
  const id = useId();
  return <div className="field sx-field"><label className="lbl" htmlFor={id}>{label}</label>{React.cloneElement(children, { id })}{hint && <small className="hint">{hint}</small>}</div>;
}
function Search({ value, onChange, label = "Search segments" }) {
  return <div className="psearch sx-search"><Icon name="search" /><input aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} /></div>;
}
function Badge({ children, tone = "" }) {
  return <span className={`pill ${tone==='positive'?'hi':'lo'} sx-badge ${tone}`}>{children}</span>;
}
function Empty({ title, description, children }) {
  return <div className="sx-empty"><h3>{title}</h3><p>{description}</p>{children}</div>;
}
function ApprovalReviewEmpty({ filtered = false }) {
  const content=filtered?{art:"approval-filter-empty-v3.png",title:"No matching people",description:"Try another status or search."}:{art:"approval-review-empty-v3.png",title:"No people to review",description:"Add people to the segment first."};
  return <div className={'sx-approval-review-empty'+(filtered?' compact':'')} role="status"><img src={'./assets/segment-empty-states/'+content.art} width={filtered?96:160} height={filtered?96:160} alt=""/><div><h3>{content.title}</h3><p>{content.description}</p></div></div>;
}
function MemberResultsEmpty({status,query,messageStatus='all',archived,onClear,onSource}) {
  const state=messageStatus==='all'?memberResultsEmptyState({status,query}):{title:'No people match these filters',description:'No contacts match this message status and the other filters. Change the message status or clear the filters.',canClear:true};
  return <div className="sx-source-empty sx-filter-empty" role="status"><img src="./assets/segment-empty-states/filter-results-v1.png" width="120" height="120" alt=""/><div className="sx-source-empty-copy"><h3>{state.title}</h3><p>{state.description}</p><Btn primary={!state.canClear} icon={state.canClear?'refresh':'plus'} disabled={!state.canClear&&archived} onClick={state.canClear?onClear:onSource}>{state.canClear?'Clear filters':'Source Contacts'}</Btn></div></div>;
}
function CampaignEmptyState({ archived, campaigns, onAttach, onCreate }) {
  return <section className="sx-outreach-empty sx-campaign-state" aria-label="No campaign attached">
    <div className="sx-outreach-empty-body">
      <img className="sx-outreach-art" src="./assets/segment-empty-states/campaign-unattached-v2.png" width="160" height="160" alt=""/>
      <div className="sx-outreach-empty-copy">
        <span className="sx-outreach-empty-label">{archived ? "Archived segment" : "No campaign attached"}</span>
        <h2>Connect this audience to a campaign</h2>
        <p>Attach an existing email and LinkedIn sequence, or create one for this segment. Nothing sends automatically.</p>
      </div>
      <div className="sx-campaign-state-actions">
        <Select aria-label="Attach campaign" value="" disabled={archived} onChange={event=>event.target.value&&onAttach(event.target.value)}><option value="">Attach campaign</option>{campaigns.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</Select>
        <Btn disabled={archived} icon="plus" onClick={onCreate}>Create new campaign</Btn>
      </div>
    </div>
    <footer className="sx-outreach-empty-note"><Icon name="roleShield"/><span>{archived ? "Restore this segment before attaching a campaign." : "You will review each person’s draft before enrollment."}</span></footer>
  </section>;
}
function AttachedCampaignState({ campaign, archived, onReview, onOpen }) {
  return <section className="sx-outreach-empty sx-campaign-state sx-campaign-attached" aria-label="Campaign attached">
    <div className="sx-outreach-empty-body">
      <img className="sx-outreach-art" src="./assets/segment-empty-states/campaign-attached-v2.png" width="160" height="160" alt=""/>
      <div className="sx-outreach-empty-copy">
        <span className="sx-campaign-attached-status"><Icon name="check"/>Campaign attached</span>
        <h2>{campaign.name}</h2>
        <p>{campaign.steps.length} {campaign.steps.length===1?"message step":"message steps"} are ready to personalize for this audience.</p>
      </div>
      <div className="sx-campaign-state-actions">
        <Btn icon="send" onClick={onOpen}>Open campaign<Icon name="arrowR"/></Btn>
        <Btn primary icon="check" disabled={archived} onClick={onReview}>Review approvals</Btn>
      </div>
    </div>
    <footer className="sx-outreach-empty-note"><Icon name="roleShield"/><span>Campaign settings and message steps live in Campaigns.</span></footer>
  </section>;
}
function Person({ record, account = false, showAccountAvatar = false, showTitle = false }) {
  const company=account?record:accounts().find((a) => a.id === record.acct);
  return <span className="sx-person"><span aria-hidden="true" dangerouslySetInnerHTML={{ __html: account ? bridge.accountAvatar(record) : bridge.contactAvatar(record) }} /><span><strong>{record.name}</strong>{showAccountAvatar&&!account?<small className="sx-person-account"><span aria-hidden="true" dangerouslySetInnerHTML={{__html:bridge.accountAvatar(company)}}/><span>{company?.name}</span></small>:<small>{account ? record.domain : showTitle ? record.title : company?.name}</small>}</span></span>;
}
const ModalDepth = React.createContext(0);
function Modal({ title, description, bodyDescription = false, headerActions, onClose, children, footer, wide = false, fullscreen = false, className = '', backdropClassName = '', layer = '' }) {
  const depth=React.useContext(ModalDepth);
  const baseZ=layer==='message-flow'?100010:1700;
  const descriptionNode=description&&<Dialog.Description className="mo-lead">{description}</Dialog.Description>;
  return <ModalDepth.Provider value={depth+1}><Dialog.Root open onOpenChange={(v) => !v && onClose()}><Dialog.Portal>{depth>0?<div className={`scrim sx-backdrop ${backdropClassName}`} aria-hidden="true" style={{zIndex:baseZ+depth*10}}/>:<Dialog.Backdrop className={`scrim sx-backdrop ${backdropClassName}`} style={{zIndex:baseZ}} />}<Dialog.Popup style={{zIndex:baseZ+1+depth*10}} className={`sx-modal ${wide ? "wide" : ""} ${fullscreen ? "fullscreen" : ""} ${className}`} data-us-root="" data-segments=""><header className="mo-head"><div><Dialog.Title render={<h3/>}>{title}</Dialog.Title>{!bodyDescription&&descriptionNode}</div>{headerActions}<Btn quiet icon="x" aria-label="Close dialog" onClick={onClose} /></header><div className="mo-body sx-modal-body">{bodyDescription&&descriptionNode}{children}</div><footer className="mo-foot">{footer || <Btn onClick={onClose}>Close</Btn>}</footer></Dialog.Popup></Dialog.Portal></Dialog.Root></ModalDepth.Provider>;
}
function JourneyBadge({journey}) {
  return <span className={'pill sx-badge sx-journey-badge '+({accent:'stage',success:'hi',warning:'md',danger:'neg'}[journey.tone]||'lo')}>{journey.status}</span>;
}
function journeyStateStory(journey) {
  if(journey.outcome)return {...journey.outcome,eyebrow:journey.status==='Engaged'?'Latest activity':'Journey outcome',icon:journey.status==='Meeting booked'?'cal':journey.status==='Replied'?'mail':journey.outcome.tone==='danger'?'info':'check'};
  const stories={
    'Not enrolled':{title:'Not in a sequence',body:'Attach a campaign when this contact is ready for outreach.',tone:'neutral',icon:'send'},
    'No drafts':{title:'Drafts have not been prepared',body:'Generate messaging for each campaign step before review.',tone:'neutral',icon:'edit'},
    'Awaiting approval':{title:'Drafts are ready for review',body:'Review and approve every message before this contact can be queued.',tone:'warning',icon:'clock'},
    Approved:{title:'Approved and ready to enroll',body:'Every campaign step is approved and the contact passed eligibility checks.',tone:'success',icon:'check'},
    'Approved · held':{title:'Approved, but enrollment is blocked',body:journey.helper,tone:'warning',icon:'info'},
    'Queued (demo)':{title:'Queued locally',body:'The contact is ready to start. No outreach has been sent from this prototype.',tone:'accent',icon:'send'},
    'Paused (demo)':{title:'Sequence paused locally',body:'Nothing is scheduled until this demo enrollment is resumed.',tone:'warning',icon:'clock'},
    Queued:{title:'Queued for enrollment',body:'The sequence is ready to begin with its first scheduled step.',tone:'accent',icon:'send'},
    'In sequence':{title:'Sequence in progress',body:'Outreach is active. The next scheduled step is shown below.',tone:'accent',icon:'send'},
    'In another sequence':{title:'Already in another sequence',body:journey.helper,tone:'warning',icon:'info'},
  };
  return {...(stories[journey.status]||{title:journey.status,body:journey.helper,tone:journey.tone||'neutral',icon:'info'}),eyebrow:'Current state'};
}
function journeyProgressSummary(journey) {
  return ({
    'Meeting booked':'Completed after the contact booked a meeting.',
    Replied:'Stopped after the contact replied.',
    Bounced:'Stopped at the failed delivery.',
    Exited:'Completed with no further outreach scheduled.',
    Engaged:'Engagement recorded; the next step remains scheduled.',
    'In sequence':'Active; the next scheduled step is shown below.',
    'Awaiting approval':'Review every draft before enrollment.',
    Approved:'Approved copy; no messages have been sent.',
    'Approved · held':'Approved copy; enrollment remains blocked.',
    'Queued (demo)':'Queued locally; no messages have been sent.',
    'Paused (demo)':'Paused locally; no messages are scheduled.',
  })[journey.status]||journey.helper;
}
function ContactJourney({segment,people,contactId,onSelect,onClose,onAction,onCampaign}) {
  const index=people.findIndex(c=>c.id===contactId),contact=people[index];
  const [showCampaign,setShowCampaign]=useState(false),[showDrafts,setShowDrafts]=useState(false);
  const reduced=useReducedMotion();
  useEffect(()=>{setShowCampaign(false);setShowDrafts(false);},[contactId]);
  if(!contact)return null;
  const campaign=store.campaigns.find(c=>c.id===segment.campaignId),journey=memberJourney(segment,contact,campaign),account=accounts().find(a=>a.id===contact.acct);
  const actionLabel={attach:'Add to campaign',generate:'Generate drafts',review:journey.status==='Awaiting approval'?'Review drafts':'View drafts'}[journey.action];
  const exampleDrafts=journey.preview&&!['Not enrolled','Bounced','Exited'].includes(journey.status);
  const completed=journey.steps.filter(step=>step.state==='complete').length;
  const stepVisual=step=>step.state==='ready'&&step.detail.startsWith('Scheduled')?'active':step.state;
  const stepLabel=step=>step.state==='complete'?'Completed':step.state==='failed'?'Failed':step.detail.startsWith('Scheduled')?'Scheduled':step.state==='active'?'Up next':step.detail.startsWith('Stopped')?'Stopped':journey.status==='Awaiting approval'?'Needs review':step.state==='ready'?'Ready':'Pending';
  const stepTone=step=>({Completed:'success',Ready:'success',Scheduled:'accent','Up next':'accent',Failed:'danger',Pending:'warning','Needs review':'warning',Stopped:'warning'})[stepLabel(step)]||'neutral';
  const stateStory=journeyStateStory(journey),hasMetrics=journey.metrics.some(metric=>metric.value!=='—');
  const navigate=i=>onSelect(people[i].id);
  return <Dialog.Root open onOpenChange={v=>!v&&onClose()}><Dialog.Portal><Dialog.Backdrop className="scrim sx-backdrop"/><Dialog.Popup data-us-root="" data-segments="" className="sx-journey-drawer" style={reduced?{animation:'none'}:undefined}>
    <header className="sx-journey-header"><div><Dialog.Title render={<h2/>}>Contact journey</Dialog.Title><Dialog.Description>{journey.preview?'Reference preview · no activity is saved':segment.name+' · campaign activity'}</Dialog.Description></div><div className="sx-inline"><Btn quiet icon="chevL" aria-label="Previous contact" disabled={index<=0} onClick={()=>navigate(index-1)}/><span className="sx-muted">{index+1} of {people.length}</span><Btn quiet icon="chevR" aria-label="Next contact" disabled={index===people.length-1} onClick={()=>navigate(index+1)}/><Btn quiet icon="x" aria-label="Close contact journey" onClick={onClose}/></div></header>
    <div className="sx-journey-body" key={contactId} role="region" aria-label="Contact journey details" tabIndex={0}>
      <section className="sx-journey-identity"><div className="sx-journey-person"><span className="sx-journey-avatar" aria-hidden="true" dangerouslySetInnerHTML={{__html:bridge.contactAvatar(contact)}}/><div><h2>{contact.name}</h2><p>{contact.title}{account?' · '+account.name:''}</p></div><Btn onClick={()=>{onClose();bridge.openRecord(contact.id,'people');}}>Contact details</Btn></div><div className="sx-journey-tags">{contact.seniority&&<Badge>{contact.seniority}</Badge>}{contact.email&&<Badge tone={contact.verified?'positive':''}>{contact.verified?'Verified email':'Unverified email'}</Badge>}{contact.phone&&<Badge>Phone on file</Badge>}</div></section>
      <section className="sx-journey-overview"><div className={'sx-journey-state '+stateStory.tone}><div className="sx-journey-state-main"><span className="sx-journey-state-icon"><Icon name={stateStory.icon}/></span><div><span className="sx-journey-eyebrow">{stateStory.eyebrow}</span><h3>{stateStory.title}</h3><p>{stateStory.body}</p></div><JourneyBadge journey={journey}/></div>{journey.reply&&<blockquote className="sx-journey-reply"><span className="sx-journey-eyebrow">Contact reply</span>“{journey.reply}”</blockquote>}</div>
      <div className="sx-journey-campaign"><span className="sx-section-symbol"><Icon name="send"/></span><div><small>CAMPAIGN</small><strong>{journey.campaignName||'No campaign attached'}</strong><p>{journey.status==='Not enrolled'?'Choose a sequence to prepare outreach for this person.':journey.campaignDetail||journey.helper}</p></div>{(journey.preview||(campaign&&journey.sequenceSegmentId===segment.id))&&journey.campaignName&&<Btn quiet onClick={()=>journey.preview?setShowCampaign(v=>!v):onCampaign()}>Open campaign</Btn>}</div>
      {showCampaign&&<div className="sx-journey-preview-detail"><strong>{journey.campaignName}</strong><p>Reference campaign · {journey.steps.length} steps. This preview does not attach a campaign or send outreach.</p></div>}</section>
      <section className="sx-journey-section"><div className="sx-journey-section-head"><div><span className="sx-journey-eyebrow">{journey.status==='Not enrolled'?'Get started':'Campaign progress'}</span><h3>{journey.status==='Not enrolled'?'Entry & next steps':'Sequence journey'}</h3></div><div className="sx-inline">{actionLabel&&<Btn icon={journey.action==='attach'?'plus':journey.action==='generate'?'edit':undefined} disabled={segment.archived} onClick={()=>onAction(journey.action,contact.id)}>{actionLabel}</Btn>}{exampleDrafts&&<Btn icon="edit" onClick={()=>setShowDrafts(v=>!v)}>{journey.status==='Awaiting approval'?'Review example drafts':'View approved drafts'}</Btn>}</div></div>
      <div className="sx-journey-summary"><p>{journey.status==='Not enrolled'?'This person has not entered an outreach sequence.':journeyProgressSummary(journey)}</p>{journey.steps.length>0&&<span>{completed} of {journey.steps.length} completed</span>}</div>
      {journey.steps.length>0&&<div className="sx-journey-progress" aria-hidden="true">{journey.steps.map((step,i)=><span key={i} className={stepVisual(step)}/>)}</div>}
      {journey.steps.length?<ol className="sx-journey-timeline">{journey.steps.map((step,i)=><li className={stepVisual(step)} key={i} aria-current={stepVisual(step)==='active'?'step':undefined}><span className="sx-journey-node">{['complete','failed','active'].includes(stepVisual(step))?<Icon name={step.state==='complete'?'check':step.state==='failed'?'x':'arrowR'}/>:i+1}</span><div className="sx-journey-step"><div className="sx-journey-step-main"><span className="sx-journey-channel"><Icon name={step.channel==='Email'?'mail':step.channel==='LinkedIn'?'linkedin':step.channel==='Call'?'phone':'arrowR'}/>{step.channel}<span>· Step {i+1}</span></span><strong>{step.name}</strong><p>{step.detail}</p></div><div className="sx-journey-step-aside"><time>{step.time&&step.time!=='—'?step.time:''}</time><span className={'sx-journey-step-status '+stepTone(step)}>{stepLabel(step)}</span></div></div></li>)}</ol>:<div className="sx-journey-start"><span className="sx-section-symbol"><Icon name="send"/></span><div><strong>Start with the right sequence</strong><p>Attach a campaign, generate this person’s drafts, and review every step before enrollment.</p></div></div>}
      {showDrafts&&<div className="sx-journey-example-drafts"><p className="sx-muted">Read-only example copy · not saved or approved on this contact</p>{journey.steps.filter(x=>['Email','LinkedIn','Call'].includes(x.channel)).map((step,i)=><article key={i}><strong>{i+1}. {step.name}</strong><p>{step.channel==='Call'?'Discuss the team’s priorities and agree on a useful next step.':`Hi ${contact.name.split(' ')[0]}, I’d like to learn about your team’s priorities and share a relevant example. Would a brief conversation be useful?`}</p></article>)}</div>}
      </section>
      <section className={'sx-journey-engagement'+(hasMetrics?'':' empty')}><div className="sx-journey-section-head"><div><span className="sx-journey-eyebrow">Signals from this sequence</span><h3>Engagement</h3></div></div>{hasMetrics?<dl className="sx-journey-metrics">{journey.metrics.map(metric=><div key={metric.label}><dt><Icon name={{'Last touch':'clock',Opens:'eye',Clicks:'arrowR',LinkedIn:'linkedin'}[metric.label]||'pulse'}/>{metric.label}</dt><dd>{metric.value}</dd></div>)}</dl>:<p className="sx-journey-empty-line"><Icon name="pulse"/>No engagement has been recorded for this contact yet.</p>}</section>
    </div>
  </Dialog.Popup></Dialog.Portal></Dialog.Root>;
}
function Menu({ label = "Segment actions", title = label, children, icon = "more", text, trailing = false, triggerProps = {}, popupClassName = '' }) {
  return <Popover.Root><Popover.Trigger className="tool sx-btn" aria-label={label} {...triggerProps}>{trailing?<>{text}<Icon name={icon}/></>:<><Icon name={icon}/>{text}</>}</Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={12} className="sx-positioner"><Popover.Popup className={`pop sx-menu ${popupClassName}`} data-us-root="" data-segments=""><Popover.Title className="pop-head sx-menu-title">{title}</Popover.Title>{children}</Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
function MenuAction({ children, icon, onClick, disabled = false }) {
  return <Popover.Close className="pop-item" onClick={onClick} disabled={disabled}>{icon&&<Icon name={icon}/>} {children}</Popover.Close>;
}
function BulkMemberActions({ onExport }) {
  return <Popover.Root><Popover.Trigger className="bulk-act icon-only" aria-label="More selected-member actions" title="More selected-member actions"><Icon name="more"/></Popover.Trigger><Popover.Portal><Popover.Positioner side="top" align="end" sideOffset={8} collisionPadding={12} className="sx-positioner"><Popover.Popup className="pop sx-menu sx-bulk-menu" data-us-root="" data-segments=""><Popover.Title className="pop-head sx-menu-title">Selected member actions</Popover.Title><Popover.Close className="pop-item" onClick={onExport}><Icon name="export"/> Export selected members</Popover.Close></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
function download(name, columns, rows) {
  const blob = new Blob([csvText(columns, rows)], { type: "text/csv;charset=utf-8;" }), url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url;
  a.download = name.replace(/[^a-z0-9._-]/gi, "-") + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
function ExportModal({ title, columns, rows, onClose }) {
  const [selected, setSelected] = useState(columns.map((c) => c.key)),[prepared,setPrepared]=useState(false),[copyState,setCopyState]=useState('');
  const csv=csvText(columns.filter(c=>selected.includes(c.key)),rows);
  return <Modal title={`Export ${title}`} description={`${n(rows.length)} ${rows.length===1?'record':'records'}. Choose the columns to include in your CSV.`} onClose={onClose} footer={<><span className="sx-muted">{selected.length} {selected.length===1?'column':'columns'}</span><Btn onClick={onClose}>Close</Btn><Btn primary icon="export" disabled={!rows.length || !selected.length} onClick={() => {
    setPrepared(true);download(title, columns.filter((c) => selected.includes(c.key)), rows);
  }}>Download CSV</Btn></>}><div className="export-column-actions"><span className="lbl">Columns</span><span className="sp"/><Btn onClick={() => setSelected(columns.map((c) => c.key))}>Select all</Btn><Btn onClick={() => setSelected(columns.filter((c) => c.required).map((c) => c.key))}>Required only</Btn></div><div className="export-column-grid">{columns.map((c) => <button type="button" key={c.key} className={`export-column-option ${selected.includes(c.key)?'on':''}`} role="checkbox" aria-checked={selected.includes(c.key)} aria-disabled={!!c.required} onClick={()=>!c.required&&setSelected(p=>p.includes(c.key)?p.filter(k=>k!==c.key):[...p,c.key])}><span className="export-check">{selected.includes(c.key)&&<Icon name="check"/>}</span><Icon name={fieldIcons[c.label]||'columns'}/><span>{c.label}</span>{c.required&&<span className="export-lock">Required</span>}</button>)}</div>{prepared&&<><p className="sx-help" role="status">CSV prepared. Your browser may show a save prompt. If downloads are unavailable in the embedded browser, copy the CSV below.</p><Field label="Prepared CSV"><Textarea className="sx-input sx-textarea" rows={4} readOnly value={csv}/></Field><Btn icon="copy" onClick={async()=>{try{await navigator.clipboard.writeText(csv);setCopyState('CSV copied.');}catch{setCopyState('Select the CSV text above and copy it with your keyboard.');}}}>Copy CSV</Btn>{copyState&&<p role="status" className="sx-help">{copyState}</p>}</>}</Modal>;
}
function Confirm({ title, description, label = "Confirm", onClose, onConfirm }) {
  return <Modal title={title} description={description} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn primary onClick={() => {
    onConfirm();
    onClose();
  }}>{label}</Btn></>} />;
}
function SegmentSwitcher({ segment, onSelect }) {
  const [open,setOpen]=useState(false),[query,setQuery]=useState(''),inputRef=useRef(null);
  const options=segmentSwitchOptions(store.segments,segment.id,query);
  const choose=id=>{setOpen(false);setQuery('');if(id!==segment.id)onSelect(id);};
  const keyboard=e=>{
    if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
    const isInput=e.target===inputRef.current;
    if(isInput&&!['ArrowDown','ArrowUp'].includes(e.key))return;
    const rows=Array.from(e.currentTarget.querySelectorAll('[data-segment-option]'));
    if(!rows.length)return;
    e.preventDefault();
    const i=rows.indexOf(document.activeElement);
    const next=e.key==='Home'?0:e.key==='End'?rows.length-1:e.key==='ArrowDown'?(i+1)%rows.length:(i<=0?rows.length-1:i-1);
    rows[next].focus();rows[next].scrollIntoView({block:'nearest'});
  };
  const row=(s,current=false)=><button type="button" key={s.id} data-segment-option="" className={'pop-item sx-switcher-row'+(current?' on':'')} aria-current={current?'page':undefined} title={s.name} onClick={()=>choose(s.id)}><span className="sx-switcher-emoji" aria-hidden="true">{segmentEmoji(s.name)}</span><span className="sx-switcher-name">{s.name}</span>{current?<Icon name="check"/>:<span className="sx-switcher-type">{s.mode==='dynamic'?'Dynamic':'Static'}</span>}</button>;
  return <Popover.Root open={open} onOpenChange={value=>{setOpen(value);if(!value)setQuery('');}}><h1 className="sx-context-title sx-switcher-heading" aria-label={segment.name}><Popover.Trigger className="qchip sx-switcher-trigger" aria-label={'Switch segment from '+segment.name}><span className="sx-title-emoji" aria-hidden="true">{segmentEmoji(segment.name)}</span><span className="qtxt">{segment.name}</span><Icon name="chevD"/></Popover.Trigger></h1><Popover.Portal><Popover.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={12} className="sx-positioner"><Popover.Popup className="pop sx-switcher" data-us-root="" data-segments="" initialFocus={inputRef} onKeyDown={keyboard}><Popover.Title className="sx-sr">Switch segment</Popover.Title><label className="pop-search sx-switcher-search"><Icon name="search"/><input ref={inputRef} aria-label="Search segments to switch" placeholder="Search segments…" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="sx-switcher-current"><div className="pop-head">Current segment</div>{row(segment,true)}</div><div className="pop-head sx-switcher-count">Other segments · {options.length} available</div><div className="sx-switcher-options">{options.length?options.map(s=>row(s)):<div className="sx-switcher-empty" role="status"><strong>{query?'No matching segments':'No other active segments'}</strong><p>{query?'Try another name.':'Create another segment to switch between audiences.'}</p>{query&&<Btn quiet onClick={()=>{setQuery('');inputRef.current?.focus();}}>Clear search</Btn>}</div>}</div><footer className="sx-switcher-footer">Select a segment to open its workspace.</footer></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
}
function Shell({ name, children, index = false, onIndex, onCreate, identity = false, headerStatus, headerActions, segment, onSegmentSelect }) {
  return <div className={"sx-app"+(identity?" sx-detail-app":"")} data-us-root="" data-segments=""><header className="res-head sx-top"><div className="crumb"><button type="button" className="ent" onClick={()=>bridge.home?.()}><Icon name="users" />Prospects</button><Icon name="chevR" />{index ? <span className="qchip" aria-current="page"><span className="qtxt">Segments</span></span> : <><button className="qchip" onClick={onIndex}>Segments</button><Icon name="chevR" />{identity&&segment?<SegmentSwitcher segment={segment} onSelect={onSegmentSelect}/>:<div className="qchip" aria-current="page">{identity && <span className="sx-title-emoji" aria-hidden="true">{segmentEmoji(name)}</span>}{identity ? <h1 className="qtxt sx-context-title">{name}</h1> : <span className="qtxt">{name}</span>}</div>}</>}</div>{headerStatus}<span className="rh-sp"/>{index ? <Btn primary icon="plus" onClick={onCreate}>Create segment</Btn> : headerActions && <div className="sx-header-actions">{headerActions}</div>}</header>{index && <nav className="res-tools sx-top-nav" aria-label="Prospect views"><div className="seg sx-toggle"><button onClick={() => bridge.navigate("accounts")}><Icon name="building"/>Accounts</button><button onClick={() => bridge.navigate("contacts")}><Icon name="users"/>Contacts</button><button className="on" aria-current="page"><Icon name="folder"/>Segments</button></div></nav>}{storageError && <p className="sx-alert" role="alert">{storageError}</p>}{children}</div>;
}
function App({ initial }) {
  useStore();
  const [route, setRoute] = useState(initial), [notice, setNotice] = useState("");
  useEffect(() => {if(!notice)return;const timer=setTimeout(()=>setNotice(''),6000);return()=>clearTimeout(timer);},[notice]);
  const nav = (r) => {
    if(r.kind === "index" && !document.getElementById("pProspectsSwitchboard")){
      queueMicrotask(() => bridge.navigate("segments"));
      return;
    }
    window.SproutsUI?.closePopover();
    host?.scrollTo({top:0,behavior:'instant'});
    currentRoute = r;
    setRoute(r);
    setNotice("");
    bridge.setActive(r.id || null);
  };
  const notify = (t) => {
    setNotice(t);
  };
  return <>{route.kind === "editor" ? <Editor key={route.id || "new"} id={route.id} nav={nav} notify={notify} /> : route.kind === "detail" ? <Detail key={route.id} id={route.id} initialTab={route.tab} nav={nav} notify={notify} /> : <Index nav={nav} notify={notify} />} {notice && <div className="sx-toast" role="status" data-us-root="" data-segments=""><Icon name="check" />{notice}<Btn quiet icon="x" aria-label="Dismiss notification" onClick={() => setNotice("")} /></div>}</>;
}
function CampaignAvatar({campaign}) {
  return <span className="sx-queue-avatar sx-campaign-avatar" aria-hidden="true">{window.SproutsCampaigns.campaignEmoji(campaign.name)}</span>;
}
function SegmentCampaignCell({segment, campaigns, onDetach}) {
  const campaign=campaigns.find(item=>item.automatic);
  const returnFocus=()=>document.querySelector(`[data-segment-campaign="${CSS.escape(segment.id)}"]`);
  const openPicker=()=>window.SourceContactsFlow.campaign('segments',[],publish,segment.name,{
    segmentId:segment.id,attachment:{current:campaign},returnFocus
  });
  const triggerProps={'data-segment-campaign':segment.id,className:'tool sx-btn sx-campaign-cell'};
  if(!campaigns.length)return segment.archived?<span className="sx-muted">Not attached</span>:<Btn quiet icon="plus" {...triggerProps} aria-label={`Attach campaign to ${segment.name}`} onClick={openPicker}>Attach campaign</Btn>;
  const single=campaigns.length===1?campaigns[0]:null;
  const label=single?.name||`${campaigns.length} campaigns for ${segment.name}`;
  const marks=<AvatarStack overflow={Math.max(0,campaigns.length-3)}>{campaigns.slice(0,3).map(item=><CampaignAvatar key={item.id} campaign={item}/>)}</AvatarStack>;
  return <Menu label={label} title="Campaigns" icon="chevD" trailing text={<>{marks}{single&&<span className="sx-campaign-cell-name" title={label}>{label}</span>}</>} triggerProps={triggerProps} popupClassName="sx-campaign-associations">
    {campaigns.map(item=><MenuAction key={item.id} onClick={()=>window.SproutsCampaigns.openAudience(item.id)}>
      <span className="sx-campaign-association">
        <CampaignAvatar campaign={item}/>
        <span><strong>{item.name}</strong><small>{item.automatic?(item.paused?'Auto-enrollment paused':'Automatic · New members'):`Manual addition${item.archived?' · Archived':''}`}</small></span>
      </span>
    </MenuAction>)}
    {!segment.archived&&<div className="sx-campaign-association-actions">
      <MenuAction icon={campaign?'refresh':'plus'} onClick={openPicker}>{campaign?'Switch campaign':'Attach campaign'}</MenuAction>
      {campaign&&<MenuAction icon="x" onClick={()=>onDetach({segment,campaign,returnFocus})}>Detach campaign</MenuAction>}
    </div>}
  </Menu>;
}
function Index({ nav, notify }) {
  const [query, setQuery] = useState(""), [mode, setMode] = useState("all"), [sort, setSort] = useState({key:"updatedAt",direction:"desc"}), [modal, setModal] = useState(null);
  const definitions=[['name','Segment','folder'],['memberCount','Members','users'],['campaignName','Campaign','send'],['owner','Owner','user'],['updatedAt','Updated','clock']];
  const indexColumns=useTableColumns('segments-index',definitions.map(c=>c[0]));
  const [hidden,setHidden]=useState([]),shown=indexColumns.order.map(key=>definitions.find(c=>c[0]===key)).filter(c=>!hidden.includes(c[0]));
  const active = store.segments.filter((s) => !s.archived), all = mode === "archived" ? store.segments.filter((s) => s.archived) : active;
  const associations=window.SproutsCampaigns?.segmentCampaignAssociations?.()||{};
  const list = sortRecords(all.filter((s) => (mode === "all" || mode === "archived" || s.mode === mode) && `${s.name} ${s.description} ${s.owner}`.toLowerCase().includes(query.toLowerCase())), sort,(s,key)=>key==='memberCount'?members(s).people.length:key==='campaignName'?associations[s.id]?.[0]?.name||'':s[key]);
  const counts = active.map(members), accountTotal = new Set(counts.flatMap((m) => m.accounts.map((a) => a.id))).size, peopleTotal = new Set(counts.flatMap((m) => m.people.map((c) => c.id))).size;
  const entered = active.flatMap((s) => s.events || []).filter((e) => Date.now() - e.at < 7 * 864e5).reduce((sum, e) => sum + e.entered, 0);
  function closeDetach() {
    modal.detach.returnFocus && requestAnimationFrame(()=>modal.detach.returnFocus()?.focus({preventScroll:true}));
    setModal(null);
  }
  function detach() {
    const {segment,campaign}=modal.detach;
    if(!window.SproutsCampaigns.setSegmentCampaignAttachment(null,segment.id,campaign.id)){
      notify("The attachment changed or could not be saved. Try again.");
      return;
    }
    closeDetach();
    notify("Campaign detached. Existing contacts stay in the campaign.");
  }
  function duplicate(s) {
    let name=s.name+' (copy)',index=2;while(store.segments.some(x=>!x.archived&&x.name.toLowerCase()===name.toLowerCase()))name=s.name+' (copy '+index+++')';
    const next = { ...copy(s), id: uid(), name, campaignId: null, drafts: {}, enrollment: {}, history: [], events: [], archived: false, createdAt: Date.now() };
    update(next);
    notify("Segment duplicated without campaign or approvals.");
  }
  return <Shell index onCreate={() => nav({ kind: "editor" })}><main className="sx-main sx-index-main"><Stats label="Segment overview" items={[{icon:"folder",label:"Active segments",value:n(active.length),detail:active.filter(s=>s.mode==="dynamic").length+" dynamic · "+active.filter(s=>s.mode==="static").length+" static"},{icon:"users",label:"Audience reach",value:n(peopleTotal)+" people",detail:n(accountTotal)+" unique accounts"},{icon:"trend",label:"New memberships",value:"+"+n(entered),detail:"Account entries in the last 7 days"},{icon:"send",label:"Connected to campaigns",value:active.filter(s=>associations[s.id]?.some(campaign=>campaign.automatic)).length+" / "+active.length,detail:"Auto-enrollment for new members"}]}/><div className="res-tools sx-toolbar sx-index-toolbar"><Toggle label="Segment membership filter" value={mode} onChange={setMode} items={[{ value: "all", label: "All segments" }, { value: "dynamic", label: "Dynamic" }, { value: "static", label: "Static" }, { value: "archived", label: "Archived" }]} /><span className="sx-spacer" /><Search value={query} onChange={setQuery} /></div><div className="sx-index-table-area"><div className="sx-table-shell"><Table className="sx-table sx-index-table sx-member-table"><TableHeader><TableRow>{shown.map((column,index)=><DataColumnHead key={column[0]} column={column} Icon={Icon} TableHead={TableHead} sort={sort} onSort={setSort} required={column[0]==='name'} onHide={key=>setHidden(old=>[...old,key])} onMove={(key,delta)=>indexColumns.move(key,delta,shown.map(c=>c[0]))} onResize={indexColumns.resize} width={indexColumns.widths[column[0]]||(column[0]==='name'?300:180)} index={index} total={shown.length} actions={hidden.length?[{label:'Show hidden columns',icon:'columns',run:()=>setHidden([])}]:[]}/>)}<TableHead><span className="sx-sr">Actions</span></TableHead></TableRow></TableHeader><TableBody>{list.map((s) => {
    const m = members(s), campaigns = associations[s.id]||[];
    return <TableRow key={s.id}>{shown.map(([key])=><TableCell key={key}>{key==='name'?(<><div className="sx-segment-name"><span className="sx-symbol sx-segment-emoji" aria-hidden="true">{segmentEmoji(s.name)}</span><div><button className="sx-text-button" onClick={() => nav({ kind: "detail", id: s.id })}>{s.name}</button><Badge>{s.mode === "dynamic" ? "Dynamic" : "Static"}</Badge><small title={s.description}>{s.description || "No description"}</small></div></div></>):key==='memberCount'?(<><strong className="sx-number">{n(m.people.length)} people</strong><small>{n(m.accounts.length)} accounts</small></>):key==='campaignName'?<SegmentCampaignCell segment={s} campaigns={campaigns} onDetach={detach=>setModal({detach})}/>:key==='owner'?(<><OwnerPicker compact value={s.owner} owners={bridge.owners()} onChange={owner=>{update({...copy(s),owner});notify(`Owner set to ${owner}.`);}}/></>):key==='updatedAt'?(<>{when(s.updatedAt)}</>):null}</TableCell>)}<TableCell><Menu label={`Actions for ${s.name}`}><MenuAction icon="eye" onClick={() => nav({ kind: "detail", id: s.id })}>Open segment</MenuAction><MenuAction icon="filter" onClick={() => nav({kind:"detail",id:s.id,tab:"rules"})}>Open rules</MenuAction>
      {!s.archived && <MenuAction icon="send" onClick={() => window.SourceContactsFlow.campaign("segments", m.people.map(person => person.id), publish, s.name, {segmentId:s.id,manualOnly:true})}>Add contacts to campaign</MenuAction>}
      {!s.archived && <MenuAction icon="settings" onClick={() => nav({ kind: "editor", id: s.id })}>Edit segment</MenuAction>}<MenuAction icon="copy" onClick={() => duplicate(s)}>Duplicate</MenuAction><MenuAction icon={s.archived ? "undo" : "folder"} onClick={() => setModal({ archive: s })}>{s.archived ? "Restore segment" : "Archive segment"}</MenuAction></Menu></TableCell></TableRow>;
  })}</TableBody></Table>{!list.length && <Empty title={mode === "archived" ? "No archived segments" : "No segments found"} description={query ? "Try a different name or clear your search." : "Create a segment to group accounts and the people you want to reach."}><Btn onClick={() => query ? setQuery("") : nav({ kind: "editor" })}>{query ? "Clear search" : "Create segment"}</Btn></Empty>}<div className="sx-table-footer">{list.length} {list.length === 1 ? "segment" : "segments"}<span>One audience for accounts and people</span></div></div></div></main>{modal?.detach && <Modal className="sx-segment-detach-dialog" title={<span className="sx-segment-picker-title"><span className="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true"><Icon name="link-2-off"/></span>Detach campaign?</span>} description={`New members of ${modal.detach.segment.name} will stop joining ${modal.detach.campaign.name} automatically. Existing contacts stay in the campaign.`} bodyDescription onClose={closeDetach} footer={<><Btn onClick={closeDetach}>Cancel</Btn><Btn primary onClick={detach}>Detach campaign</Btn></>}/>}{modal?.archive && <Confirm title={modal.archive.archived ? "Restore segment?" : "Archive segment?"} description={modal.archive.archived ? "Return this segment to the active list. Drafts remain saved; no campaign starts automatically." : "Hide this segment from active lists and segment pickers. Its members and drafts remain recoverable in Archived. No contacts are deleted."} label={modal.archive.archived ? "Restore" : "Archive"} onClose={() => setModal(null)} onConfirm={() => {
    update({ ...copy(modal.archive), archived: !modal.archive.archived });
    notify(modal.archive.archived ? "Segment restored." : "Segment archived. Restore it from Archived.");
  }} />}</Shell>;
}
function choices(field) {
  const def = FIELDS[field];
  return def.values || unique((def.scope === "person" ? contacts() : accounts()).flatMap((r) => Array.isArray(r[field]) ? r[field] : [r[field]]).filter((v) => v !== void 0 && v !== null)).map(String).sort();
}
function RuleEditor({ scope, rules, onChange, logic, setLogic }) {
  const available = Object.entries(FIELDS).filter(([, f]) => f.scope === scope);
  return <><div className="sx-inline"><span className="sx-muted">Match</span><Toggle label={`${scope} rule matching`} value={logic} onChange={setLogic} items={[{ value: "all", label: "All conditions" }, { value: "any", label: "Any condition" }]} /><span className="sx-spacer" /><Btn icon="plus" onClick={() => onChange([...rules, rule(available[0][0], scope === "account" ? 80 : "", scope === "account" ? "gte" : "contains")])}>Add condition</Btn></div><div className="sx-rule-list">{rules.map((r, i) => {
    const def = FIELDS[r.field];
    return <div className="sx-rule" key={r.id}><span className="sx-rule-join">{i ? logic === "all" ? "AND" : "OR" : "Where"}</span><div className="sx-rule-field"><Select className="sx-select" aria-label={`${scope} condition ${i + 1} field`} value={r.field} onChange={(e) => {
      const f = e.target.value, d = FIELDS[f];
      onChange(rules.map((x) => x.id === r.id ? rule(f, d.type === "number" ? 0 : d.type === "boolean" ? "true" : d.type === "choice" ? choices(f)[0] || "" : "", OPERATORS[d.type][0]) : x));
    }}>{available.map(([key, d]) => <option key={key} value={key}>{d.label}</option>)}</Select></div><div className="sx-rule-operator"><Select className="sx-select" aria-label={`${scope} condition ${i + 1} operator`} value={r.op} onChange={(e) => onChange(rules.map((x) => x.id === r.id ? { ...x, op: e.target.value } : x))}>{OPERATORS[def.type].map((op) => <option key={op} value={op}>{OP_LABEL[op]}</option>)}</Select></div><div className="sx-rule-value">{def.type === "choice" || def.type === "boolean" ? <Select className="sx-select" aria-label={`${scope} condition ${i + 1} value`} value={r.value} onChange={(e) => onChange(rules.map((x) => x.id === r.id ? { ...x, value: e.target.value } : x))}>{(def.type === "boolean" ? ["true", "false"] : choices(r.field)).map((v) => <option key={v} value={v}>{v === "true" ? "Yes" : v === "false" ? "No" : v}</option>)}</Select> : <Input className="sx-input" type={def.type === "number" ? "number" : "text"} aria-label={`${scope} condition ${i + 1} value`} min={def.type === "number" ? 0 : void 0} max={r.field === "fit" ? 100 : undefined} step={r.field === "empCount" ? 1 : "any"} aria-invalid={!validRule(r)} value={r.value} onChange={(e) => onChange(rules.map((x) => x.id === r.id ? { ...x, value: e.target.value } : x))} />}</div><Btn quiet icon="x" aria-label={`Remove ${scope} condition ${i + 1}`} onClick={() => onChange(rules.filter((x) => x.id !== r.id))} /></div>;
  })}{!rules.length && <p className="sx-help">{scope === "account" ? "Add an account condition to preview dynamic membership." : "All known people are included unless you choose a Persona ICP or add a condition."}</p>}</div></>;
}
function SavantSegmentCreate({nav,notify}) {
  const [brief,setBrief]=useState(''),[plan,setPlan]=useState(null),[selected,setSelected]=useState([]),[name,setName]=useState(''),[owner,setOwner]=useState('You'),[stage,setStage]=useState('prompt'),[portalTarget,setPortalTarget]=useState(null);
  const prior=useRef(null),completed=useRef(false);
  const ownerItems=Array.from(new Map((bridge.owners?.()||['You','Unassigned']).map(item=>{const option=ownerOption(item);return [option.name,option];})).values());
  const selectedPeople=contacts().filter(person=>selected.includes(person.id));
  const labelFor=query=>{
    const text=query.toLowerCase();
    if(/revops|revenue operations/.test(text)) return 'RevOps audience';
    if(/finance|fintech/.test(text)) return 'Finance audience';
    if(/salesforce/.test(text)) return 'Salesforce audience';
    if(/website|visitor/.test(text)) return 'Website visitor audience';
    return 'New static audience';
  };
  function prepare(value=brief){
    const query=value.trim();if(!query)return;
    const terms=query.toLowerCase().split(/[^a-z0-9]+/).filter(term=>term.length>2);
    const eligible=contacts().filter(person=>accounts().some(account=>account.id===person.acct&&!account.excluded));
    const matching=eligible.filter(person=>{
      const account=accounts().find(item=>item.id===person.acct),haystack=`${person.name} ${person.title||''} ${person.dept||''} ${account?.name||''} ${account?.industry||''} ${account?.techs||''}`.toLowerCase();
      return terms.some(term=>haystack.includes(term));
    });
    const recommendations=(matching.length?matching:eligible).slice(0,5);
    setPlan({query,count:recommendations.length,ids:recommendations.map(person=>person.id)});setSelected(recommendations.map(person=>person.id));setName(labelFor(query));setStage('review');
  }
  function create(){
    if(!plan||!name.trim()||!selectedPeople.length)return;
    const accountIds=unique(selectedPeople.map(person=>person.acct));
    const next={...blankSegment(),id:uid(),name:name.trim(),description:`Savant-prepared static audience · ${plan.query}`,owner,mode:'static',autoPeople:false,sources:[],accountIds,contactIds:selectedPeople.map(person=>person.id),manualAccountIds:[]};
    recordUpdate(next,null);completed.current=true;nav({kind:'detail',id:next.id});notify(`Static segment created with ${selectedPeople.length} people. Nothing is enrolled.`);
  }
  useEffect(()=>{const pane=document.getElementById('savant'),messages=document.getElementById('svMsgs'),title=document.getElementById('svSession');if(!pane||!messages||!title)return;prior.current={open:pane.classList.contains('open'),html:messages.innerHTML,title:title.textContent};messages.replaceChildren();const slot=document.createElement('div');messages.append(slot);setPortalTarget(slot);pane.classList.add('open');pane.dataset.segmentCreate='true';title.textContent='Create static segment';return()=>{if(pane.dataset.segmentCreate!=='true')return;delete pane.dataset.segmentCreate;if(!completed.current&&prior.current){messages.innerHTML=prior.current.html;title.textContent=prior.current.title;if(!prior.current.open)pane.classList.remove('open');}};},[]);
  const suggestions=['Revenue leaders at high-fit accounts','Finance contacts at expansion accounts','Website visitors ready for follow-up'];
  if(!portalTarget)return null;
  const canApprove=!!name.trim()&&selectedPeople.length>0;
  return createPortal(<div className="sx-savant-segment-thread" aria-label="Create static segment with Savant"><div className="sv-msg savant"><div className="body"><strong>I’ll help you build a static segment.</strong><p>Describe the audience. I’ll prepare a concise list for you to approve.</p></div></div>{stage==='prompt'&&<div className="sv-msg savant sx-savant-question"><div className="body"><strong>Who should be in this segment?</strong><Textarea className="sx-input sx-savant-thread-input" rows={3} maxLength={600} value={brief} onChange={event=>setBrief(event.target.value)} placeholder="e.g. Revenue Operations leaders at high-fit accounts using Salesforce"/><div className="sx-savant-thread-suggestions">{suggestions.map(suggestion=><Btn quiet key={suggestion} onClick={()=>{setBrief(suggestion);prepare(suggestion);}}>{suggestion}</Btn>)}</div><div className="sx-savant-thread-actions"><Btn primary disabled={!brief.trim()} onClick={()=>prepare()}>Prepare audience</Btn><Btn quiet onClick={()=>nav({kind:'index'})}>Cancel</Btn></div></div></div>}{plan&&stage!=='prompt'&&<><div className="sv-msg user"><span className="bubble">{plan.query}</span></div><div className="sv-msg savant sx-savant-question"><div className="body"><strong>I prepared {plan.count} people.</strong><p>Select who to include. You can refine this audience at any time.</p><div className="sx-savant-inline-list">{contacts().filter(person=>plan.ids.includes(person.id)).map(person=>{const checked=selected.includes(person.id);return <label className={'sx-savant-inline-person'+(checked?' on':'')} key={person.id}><Check label={`Include ${person.name}`} checked={checked} onChange={value=>setSelected(current=>value?unique([...current,person.id]):current.filter(id=>id!==person.id))}/><Person record={person}/></label>;})}</div>{stage==='review'&&<div className="sx-savant-thread-actions"><Btn primary disabled={!selectedPeople.length} onClick={()=>setStage('approval')}>Use {selectedPeople.length} people</Btn><Btn quiet icon="refresh" onClick={()=>{setPlan(null);setStage('prompt');setSelected([]);}}>Refine</Btn></div>}{stage==='approval'&&<div className="sx-savant-approval"><strong>Create this static segment?</strong><Field label="Segment name"><Input className="sx-input sx-savant-thread-input" value={name} maxLength={100} onChange={event=>setName(event.target.value)} /></Field><Field label="Owner"><OwnerPicker value={owner} owners={ownerItems} onChange={setOwner}/></Field><p><b>{selectedPeople.length} people</b> across <b>{unique(selectedPeople.map(person=>person.acct)).length} accounts</b>. No campaign, draft, or sequence will start.</p><div className="sx-savant-thread-actions"><Btn primary disabled={!canApprove} onClick={create}>Create segment</Btn><Btn quiet onClick={()=>setStage('review')}>Back</Btn></div></div>}</div></div></>}</div>,portalTarget);
}
function Editor({ id, nav, notify }) {
  const original=store.segments.find(s=>s.id===id), baseline=useRef(original?.mode==='static'?manualSegment(original,accounts(),contacts(),bridge.personaMatch):copy(original||blankSegment(accounts().map(a=>a.source))));
  const [draft,setDraft]=useState(()=>copy(baseline.current)),[discard,setDiscard]=useState(false),[help,setHelp]=useState(''),[leaveAction,setLeaveAction]=useState(null),[picker,setPicker]=useState(null),[step,setStep]=useState(1),[savantBrief,setSavantBrief]=useState(''),[savantPlan,setSavantPlan]=useState(false);
  const owners=Array.from(new Map([...(bridge.owners?.()||['You','Unassigned']),draft.owner].filter(Boolean).map(owner=>{const option=ownerOption(owner);return [option.name,option];})).values());
  const change=values=>setDraft(d=>values.mode&&values.mode!==d.mode&&!original?creationModeDraft(d,values.mode,accounts().map(a=>a.source)):values.mode==='static'&&d.mode==='dynamic'?({...manualSegment(d,accounts(),contacts(),bridge.personaMatch),...values}):({...d,...values}));
  const preview=members(draft),before=original?members(original):null,dirty=JSON.stringify(draft)!==JSON.stringify(baseline.current);
  const invalid=(draft.mode==='dynamic'&&draft.accountRules.some(r=>!validRule(r)))||(draft.autoPeople&&draft.peopleRules.some(r=>!validRule(r)));
  const duplicate=store.segments.some(s=>s.id!==id&&!s.archived&&s.name.trim().toLowerCase()===draft.name.trim().toLowerCase());
  const valid=!original?.archived&&!!draft.name.trim()&&!duplicate&&!invalid&&(draft.mode==='static'||draft.accountRules.length>0);
  const back=()=>nav(original?{kind:'detail',id}:{kind:'index'}),requestBack=()=>dirty?setDiscard(true):back();
  useEffect(()=>{const warn=e=>{if(dirty){e.preventDefault();e.returnValue='';}};addEventListener('beforeunload',warn);return()=>removeEventListener('beforeunload',warn);},[dirty]);
  useEffect(()=>{navigationGuard=action=>{if(!dirty)return false;setLeaveAction(()=>action);setDiscard(true);return true;};return()=>{navigationGuard=null;};},[dirty]);
  function imported(){const imported=bridge.currentRules(),rules=imported.rules||[];if(imported.error){setHelp(imported.error);return;}if(!rules.length){setHelp('No supported account filters are active in Global Search. Add a condition or choose a starting point below.');return;}change({accountRules:rules,logic:"all"});setHelp('Search conditions copied exactly. Review the audience and safety exclusions before saving.');}
  function buildSavantPlan(preset='high-fit'){
    const sources=unique(accounts().map(a=>a.source)),lower=savantBrief.toLowerCase();
    const accountRules=preset==='salesforce'||/salesforce|revops|revenue operations/.test(lower)?[rule('techs','Salesforce'),rule('fit',80,'gte')]:preset==='fintech'||/fintech|finance/.test(lower)?[rule('industry','FinTech'),rule('fit',80,'gte')]:[rule('fit',85,'gte'),rule('eng','High')];
    change({mode:'dynamic',logic:'all',accountRules,sources,autoPeople:true});
    setSavantPlan(true);setHelp('Savant prepared a local audience plan. Review it before creating the segment.');
  }
  function save(){if(!valid)return;const next={...copy(draft),name:draft.name.trim()};recordUpdate(next,original);nav({kind:'detail',id:next.id});notify(original?'Segment saved. Membership is up to date.':'Segment created.');}
  const detailsReady=!!draft.name.trim()&&!duplicate,audienceReady=draft.mode==='static'||draft.accountRules.length>0;
  const footerHint=step===1?!detailsReady?(duplicate?'Choose a unique name.':'Name your segment to continue.'):'Choose how this audience is built.':step===2?!audienceReady?'Ask Savant to prepare the dynamic audience.':'Audience setup is ready to review.':!valid?invalid?'Complete each condition.':'Review the required details.':'Ready to create · nothing is enrolled automatically';
  return <Shell name={original?'Edit segment':'Create segment'} onIndex={requestBack}><main className="sx-editor">
    <div className="sx-editor-scroll" role="region" aria-label="Segment configuration" tabIndex={0}><div className="sx-editor-content">
    <div className="sx-page-title"><div><h1>{original?'Edit segment':'Create a segment'}</h1><p>Set up an audience one decision at a time.</p></div><Badge>{draft.mode==='dynamic'?'Dynamic membership':'Static membership'}</Badge></div>
    <nav className="sx-stepper" aria-label="Create segment steps">{[['Details','folder'],['Audience','users'],['Review','check']].map(([label,icon],index)=>{const number=index+1,available=number===1||number===2&&detailsReady||number===3&&detailsReady&&audienceReady;return <button key={label} type="button" className={'sx-step'+(step===number?' on':'')+(number<step?' done':'')} aria-current={step===number?'step':undefined} disabled={!available} onClick={()=>setStep(number)}><span>{number<step?<Icon name="check"/>:number}</span><strong>{label}</strong></button>})}</nav>
    <div className="sx-editor-layout"><div className="sx-editor-sections">
      {step===1&&<section className="sx-section"><SectionHeading icon="folder" title="Step 1 · Segment details" description="Name the audience, choose an owner, then choose how membership works."/>
        <div className="sx-form-grid"><Field label="Segment name"><Input className="sx-input" placeholder="e.g. High-fit fintech · RevOps leaders" maxLength={100} value={draft.name} onChange={e=>change({name:e.target.value})}/></Field><Field label="Owner"><OwnerPicker value={draft.owner} owners={owners} onChange={owner=>change({owner})}/></Field></div>
        {duplicate&&<p className="sx-error" role="alert">An active segment already has that name.</p>}
        <Field label="Description (optional)"><Input className="sx-input" maxLength={300} value={draft.description} onChange={e=>change({description:e.target.value})} placeholder="What brings these accounts together?"/></Field>
        <div className="sx-type-grid">{['dynamic','static'].map(mode=><button key={mode} type="button" aria-pressed={draft.mode===mode} className={'sx-type '+(draft.mode===mode?'on':'')} onClick={()=>{change({mode});setSavantPlan(false);}}><Icon name={mode==='dynamic'?'sparkle':'folder'}/><span><strong>{mode==='dynamic'?'Dynamic · guided by Savant':'Static · build manually'}</strong><small>{mode==='dynamic'?'Describe the audience and Savant prepares a reviewable plan.':'Start blank, then add people or accounts yourself.'}</small></span><span className="sx-radio">{draft.mode===mode&&<Icon name="check"/>}</span></button>)}</div>
        {original?.mode==='dynamic'&&draft.mode==='static'&&<p className="sx-inline-note"><Icon name="info"/>Saving keeps the current {preview.accounts.length} accounts as a fixed list.</p>}
      </section>}
      {step===2&&draft.mode==='dynamic'&&<section className="sx-section sx-savant-create"><div className="sx-section-title sx-savant-section-title"><SavantOrb className="sx-savant-heading-orb"/><div><h2>Step 2 · Describe the audience</h2><p>Savant turns your goal into account rules, sources, and people criteria for review.</p></div></div>
        <div className="sx-savant-intro"><div><strong>Savant setup</strong><p>Tell Savant who should enter this dynamic segment. This prototype prepares a local plan; nothing is saved or enrolled.</p></div></div>
        <Field label="What should Savant find?"><Textarea className="sx-input sx-textarea" rows={4} maxLength={600} value={savantBrief} onChange={e=>{setSavantBrief(e.target.value);setSavantPlan(false);}} placeholder="e.g. High-fit RevOps leaders at accounts using Salesforce with recent engagement"/></Field>
        <div className="sx-template-row"><small>Try a starting point</small><Btn quiet icon="target" onClick={()=>{setSavantBrief('High-fit accounts with recent engagement');buildSavantPlan('high-fit');}}>High fit + engagement</Btn><Btn quiet icon="building" onClick={()=>{setSavantBrief('RevOps teams using Salesforce');buildSavantPlan('salesforce');}}>RevOps + Salesforce</Btn><Btn quiet icon="folder" onClick={()=>{setSavantBrief('FinTech accounts ready for expansion');buildSavantPlan('fintech');}}>FinTech expansion</Btn></div>
        <Btn primary disabled={!savantBrief.trim()} onClick={()=>buildSavantPlan()}><SavantOrb className="sx-savant-button-orb"/>Create audience plan</Btn>
        {savantPlan&&<div className="sx-savant-plan" role="status"><div><span className="sx-savant-plan-label">Plan ready</span><strong>{draft.accountRules.length} account conditions · {draft.sources.length||'All'} sources</strong><p>Matching people will be included from qualifying accounts. Review the plan next.</p></div><Btn quiet icon="refresh" onClick={()=>{setSavantPlan(false);change({accountRules:[],sources:[]});}}>Reset plan</Btn></div>}
      </section>}
      {step===2&&draft.mode==='static'&&<section className="sx-section"><SectionHeading icon="users" title="Step 2 · Add members" description="This starts blank. Add the people or accounts that belong in this fixed audience."/><div className="sx-inline"><Btn icon="users" onClick={()=>setPicker('people')}>Choose people</Btn><Btn icon="building" onClick={()=>setPicker('accounts')}>Choose accounts</Btn></div><p className="sx-help">{preview.people.length} people · {preview.accounts.length} accounts selected. You can also create this blank and add members later.</p></section>}
      {false&&draft.mode==='dynamic'&&<section className="sx-section"><SectionHeading icon="users" title="People in these accounts" description="Keep all known people, or focus on a saved persona."/>
        <label className="sx-checkbox-row"><Check label="Include matching known people automatically" checked={draft.autoPeople} onChange={autoPeople=>change({autoPeople})}/><span><strong>Include matching people automatically</strong><small>Turn this off to choose individual people after creating the segment.</small></span></label>
        {draft.autoPeople&&<><Field label="Persona ICP" hint="Uses your saved persona models."><Select value={draft.persona} onChange={e=>change({persona:e.target.value})}><option value="">All personas</option>{bridge.personas().map(p=><option key={p}>{p}</option>)}</Select></Field><Disclosure title="Additional people conditions" description={draft.peopleRules.length?draft.peopleRules.length+' conditions applied':'Narrow by title, department, seniority, or email availability'} icon="filter" open={draft.peopleRules.length>0}><RuleEditor scope="person" rules={draft.peopleRules} onChange={peopleRules=>change({peopleRules})} logic={draft.peopleLogic} setLogic={peopleLogic=>change({peopleLogic})}/></Disclosure></>}
      </section>}
      {step===3&&<section className="sx-section sx-settings-section"><SectionHeading title="Step 3 · Review and create" description="Confirm membership, data sources, and protections before the segment is created."/>
        {draft.mode==='dynamic'&&<div className="sx-review-plan sx-review-plan-savant"><div className="sx-review-plan-heading"><SavantOrb className="sx-savant-review-orb"/><div><span className="sx-eyebrow">Savant audience plan</span><strong>{draft.accountRules.length} account conditions</strong></div></div><div className="sx-rule-summary">{draft.accountRules.map(item=><span key={item.id}>{FIELDS[item.field]?.label||item.field} {OP_LABEL[item.op]} {String(item.value)}</span>)}</div><p>{draft.sources.length?draft.sources.join(' · '):'All available sources'} · matching known people included automatically</p></div>}
        {draft.mode==='static'&&<div className="sx-review-plan"><span className="sx-eyebrow">Static audience</span><strong>{n(preview.people.length)} people · {n(preview.accounts.length)} accounts</strong><p>Membership stays fixed until a teammate adds or removes members.</p></div>}
        <Disclosure title="Safety exclusions" description={Object.values(draft.exclusions).filter(Boolean).length+' protections applied · checked before manual additions'} icon="roleShield" open>
          <div className="sx-exclusions">{[['blocklist','Accounts on the exclusion list'],['customers','Current customers'],['opportunities','Accounts with an open opportunity'],['campaigns','Accounts in another campaign']].map(([key,label])=><label key={key}><span>{label}</span><Check label={'Exclude '+label.toLowerCase()} checked={draft.exclusions[key]} onChange={v=>change({exclusions:{...draft.exclusions,[key]:v}})}/></label>)}</div>
        </Disclosure>
      </section>}
    </div><aside className="sx-preview"><div className="sx-preview-head"><Icon name="eye"/><h2>Audience preview</h2><span className="sx-live-dot" title="Recalculates as you edit"/></div><div className="sx-preview-counts" aria-live="polite"><div><strong>{n(preview.accounts.length)}</strong><span>Accounts</span></div><div><strong>{n(preview.people.length)}</strong><span>People</span></div></div>
      {before&&<p className="sx-preview-delta">Previously {before.accounts.length} accounts · {before.people.length} people</p>}
      <div className="sx-preview-members">{preview.accounts.length?<><span className="sx-eyebrow">Matching accounts</span>{preview.accounts.slice(0,5).map(a=><div className="sx-preview-person" key={a.id}><Person record={a} account/></div>)}{preview.accounts.length>5&&<span className="sx-muted">+{n(preview.accounts.length-5)} more accounts</span>}</>:<div className="sx-preview-empty"><Icon name={draft.mode==='static'?'folder':'filter'}/><strong>{draft.mode==='static'?'Your curated audience starts here':'Build your matching audience'}</strong><p>{draft.mode==='static'?'Choose people or accounts to build this fixed audience.':draft.accountRules.length?'No accounts match yet. Try broadening your conditions.':'Add a condition to see matching accounts and people.'}</p></div>}</div>
      <div className="sx-preview-foot"><Icon name="info"/><span>Based on available records. Changes apply when you save.</span></div>
    </aside></div></div></div>
    <footer className="sx-editor-footer"><span className="sx-muted">{footerHint}</span><Btn onClick={step===1?requestBack:()=>setStep(step-1)}>{step===1?'Cancel':'Back'}</Btn>{step<3?<Btn primary disabled={step===1?!detailsReady:!audienceReady} onClick={()=>setStep(step+1)}>Continue</Btn>:<Btn primary disabled={!valid} onClick={save}>{original?'Save changes':'Create segment'}</Btn>}</footer>
  </main>{picker&&<MemberPicker segment={draft} kind={picker} allPeople={draft.mode==='static'} onClose={()=>setPicker(null)} onAdded={next=>setDraft(next)}/>} {discard&&<Confirm title="Discard unsaved changes?" description="Your saved segment will not change." label="Discard changes" onClose={()=>{setDiscard(false);setLeaveAction(null);}} onConfirm={()=>{navigationGuard=null;(leaveAction||back)();}}/>}</Shell>;
}
function Detail({ id, initialTab, nav, notify }) {
  const [journeyId,setJourneyId]=useState(null),[memberSorts,setMemberSorts]=useState(()=>stored(sessionStorage,MEMBER_STORAGE.sort,MEMBER_COLUMN_DEFAULTS.sort));
  const [reviewPerson,setReviewPerson]=useState(null),[visibleCols,setVisibleCols]=useState(()=>{const cols=validColumnState(stored(sessionStorage,MEMBER_STORAGE.visible,MEMBER_COLUMN_DEFAULTS.visible),MEMBER_COLUMN_DEFAULTS.visible,false);return peopleColumnsMigrated()?cols:{...cols,people:MEMBER_COLUMN_DEFAULTS.visible.people}});
  const [,setMessageVersion]=useState(0);
  useEffect(()=>{const update=()=>setMessageVersion(value=>value+1);window.addEventListener('prospect-messages-updated',update);window.addEventListener('prospect-contact-updated',update);return()=>{window.removeEventListener('prospect-messages-updated',update);window.removeEventListener('prospect-contact-updated',update)}},[]);
  useEffect(()=>{try{localStorage.setItem(PEOPLE_COLUMNS_MIGRATED,'1')}catch{}},[]);
  const [columnAnnouncement,setColumnAnnouncement]=useState('');
  const [columnOrder,setColumnOrder]=useState(()=>{const saved=stored(localStorage,MEMBER_STORAGE.order,MEMBER_COLUMN_DEFAULTS.order),cols=validColumnState(saved,MEMBER_COLUMN_DEFAULTS.order);return peopleColumnsMigrated()?cols:{...cols,people:MEMBER_COLUMN_DEFAULTS.order.people}});
  const [columnWidths,setColumnWidths]=useState(()=>validColumnWidths(stored(sessionStorage,MEMBER_STORAGE.widths,MEMBER_COLUMN_DEFAULTS.widths),MEMBER_COLUMN_DEFAULTS.widths));
  const columnsRef=useRef(visibleCols);columnsRef.current=visibleCols;
  const s = store.segments.find((x) => x.id === id), [tab, setTab] = useState(initialTab||"members"), [kind, setKind] = useState("people"), [query, setQuery] = useState(""), [status, setStatus] = useState("all"), [messageStatus, setMessageStatus] = useState("all"), [selected, setSelected] = useState([]), [page, setPage] = useState(1), [size, setSize] = useState(20), [modal, setModal] = useState(null);
  const memberScrollRef = useRef(null);
  useEffect(()=>{setStatus('all');setMessageStatus('all');},[tab,kind]);
  useEffect(() => { memberScrollRef.current?.scrollTo({ top: 0, behavior: "instant" }); }, [page, size, kind, query, status, messageStatus]);
  useEffect(()=>{try{sessionStorage.setItem(MEMBER_STORAGE.sort,JSON.stringify(memberSorts));}catch{}},[memberSorts]);
  useEffect(()=>{try{sessionStorage.setItem(MEMBER_STORAGE.visible,JSON.stringify(visibleCols));}catch{}},[visibleCols]);
  useEffect(()=>{try{sessionStorage.setItem(MEMBER_STORAGE.widths,JSON.stringify(columnWidths));}catch{}},[columnWidths]);
  useEffect(()=>{try{localStorage.setItem(MEMBER_STORAGE.order,JSON.stringify(columnOrder));}catch{}},[columnOrder]);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>{
      const scroll=memberScrollRef.current;
      if(!scroll)return;
      scroll.scrollLeft=Math.min(scroll.scrollLeft,Math.max(0,scroll.scrollWidth-scroll.clientWidth));
    });
    return()=>cancelAnimationFrame(frame);
  },[kind,visibleCols,columnWidths,columnOrder]);
  if (!s) return <Shell name="Segment unavailable" onIndex={() => nav({ kind: "index" })}><Empty title="Segment not found" description="Return to the segment list." /></Shell>;
  const m = members(s), campaign = store.campaigns.find((c) => c.id === s.campaignId);
  const journeyForMember=c=>memberJourney(s,c,campaign);
  const matchesMember=r=>`${r.name} ${r.title || r.domain} ${r.dept || r.industry}`.toLowerCase().includes(query.toLowerCase())&&(kind==='accounts'||(status==='all'||journeyForMember(r).status===status)&&(messageStatus==='all'||(bridge.messageCount(r)>0)===(messageStatus==='generated')));
  const actionPlan=bulkPlan(store,s,m.people.filter(c=>selected.includes(c.id)&&matchesMember(c)),campaign);
  const memberSort=memberSorts[kind]||{key:null,direction:null},setMemberSort=value=>setMemberSorts(old=>({...old,[kind]:value}));
  const rows = sortRecords((kind === "people" ? m.people : m.accounts).filter(matchesMember),memberSort,(r,key)=>key==='messages'?bridge.messageCount(r):key==='account'?accounts().find(a=>a.id===r.acct)?.name:key==='status'?journeyForMember(r).status:key==='draft'?(s.drafts[r.id]?.length||0):key==='why'?(s.mode==='static'?'Curated account':s.accountRules.filter(rule=>matchesRule(r,rule)).map(rule=>rule.field).join(' ')):bridge.contactColumnValue?.(r,key)??r[key]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / size))), visible = rows.slice((currentPage - 1) * size, currentPage * size), chosen = selected.filter((id2) => rows.some((r) => r.id === id2));
  const selectedIds = new Set(chosen);
  const selectionRows = kind === "people" ? rows : visible;
  const selectionIds = selectionRows.map(row => row.id);
  const scopedSelection = new Set(selectionIds);
  const selectedCount = selectionIds.filter(id => selectedIds.has(id)).length;
  const selectionScope = kind === "accounts" ? "on this page" : rows.length < m.people.length ? "matching contacts" : "contacts in this segment";
  const lifecyclePlan=bulkPlan(store,s,m.people,campaign);
  const ready=lifecyclePlan.ready, pending=lifecyclePlan.pending;
  const defs=MEMBER_COLUMNS[kind];
  const required=key=>key==='name'||kind==='people'&&(['actions','messages'].includes(key)||REQUIRED_PEOPLE_COLUMNS.includes(key));
  const columnMinWidth=key=>MEMBER_COLUMN_MIN_WIDTHS[kind]?.[key]||120;
  const orderedDefs=columnOrder[kind].map(key=>defs.find(([candidate])=>candidate===key)).filter(Boolean);
  const shown=orderedDefs.filter(([key])=>required(key)||visibleCols[kind].includes(key));
  const openColumns=e=>window.SproutsUI.openColumns({anchor:e.currentTarget,className:'sx-columns-menu',getRows:()=>defs.map(([key,label,icon])=>({key,label,icon,required:required(key),visible:required(key)||columnsRef.current[kind].includes(key)})),onToggle:(key,visible)=>{if(required(key))return;setVisibleCols(old=>{const next={...old,[kind]:visible?unique([...old[kind],key]):old[kind].filter(k=>k!==key)};columnsRef.current=next;return next;});},onReset:()=>setVisibleCols(old=>{const next={...old,[kind]:defs.map(([key])=>key)};columnsRef.current=next;return next;})});
  const review=id=>{setReviewPerson(id);setTab('approvals');reset();};
  const hideColumn=key=>{if(required(key))return;setVisibleCols(old=>({...old,[kind]:old[kind].filter(item=>item!==key)}));};
  const settleColumn=key=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    const cells=[...document.querySelectorAll(`.sx-member-table .sx-member-col-${key}`)];
    cells.forEach(cell=>cell.classList.remove('sx-column-dropped'));
    const header=cells.find(cell=>cell.tagName==='TH');if(!header)return;
    void header.offsetWidth;cells.forEach(cell=>cell.classList.add('sx-column-dropped'));
    const position=[...document.querySelectorAll('.sx-member-table thead th[data-column-field]')].findIndex(cell=>cell.dataset.columnField===key)+1;
    const label=defs.find(([candidate])=>candidate===key)?.[1]||key;setColumnAnnouncement(`${label} moved to column ${position}.`);
    header.addEventListener('animationend',()=>cells.forEach(cell=>cell.classList.remove('sx-column-dropped')),{once:true});
  }));
  const moveColumn=(key,deltaOrTarget)=>{setColumnAnnouncement('');setColumnOrder(old=>{
    const current=[...old[kind]],from=current.indexOf(key);if(from<0)return old;
    let to;
    if(typeof deltaOrTarget==='number'){
      const visibleOrder=current.filter(candidate=>required(candidate)||visibleCols[kind].includes(candidate));
      const visibleFrom=visibleOrder.indexOf(key),target=visibleOrder[visibleFrom+deltaOrTarget];
      to=target===undefined?-1:current.indexOf(target);
    }else if(deltaOrTarget&&typeof deltaOrTarget==='object'){
      const target=deltaOrTarget.target;
      current.splice(from,1);
      to=current.indexOf(target);
      if(to<0)return old;
      if(!deltaOrTarget.before)to++;
      current.splice(to,0,key);
      return {...old,[kind]:current};
    }else to=current.indexOf(deltaOrTarget);
    if(to<0||to>=current.length||to===from)return old;
    current.splice(from,1);current.splice(to,0,key);return {...old,[kind]:current};
  });settleColumn(key);};
  const resizeColumn=(key,width)=>setColumnWidths(old=>({...old,[kind]:{...old[kind],[key]:Math.max(columnMinWidth(key),Math.min(420,Math.round(width)))}}));
  const openCampaign=()=>bridge.openCampaign(campaign,s,m.people.length);
  const attachCampaign=campaignId=>{const selectedCampaign=store.campaigns.find(item=>item.id===campaignId);if(!selectedCampaign)return;update({ ...copy(s), campaignId: selectedCampaign.id, drafts: {}, enrollment: {}, history: [...s.history, { at: Date.now(), action: `Attached ${selectedCampaign.name}` }] });setTab("campaign");notify(`${selectedCampaign.name} attached. Nothing has been sent.`);};
  const reason=a=>{if(s.mode==='static')return 'Curated account';if(s.manualAccountIds.includes(a.id)||s.contactIds.some(id=>contacts().find(c=>c.id===id)?.acct===a.id))return 'Manually included';return s.accountRules.filter(r=>matchesRule(a,r)).map(r=>`${FIELDS[r.field].label} ${OP_LABEL[r.op]} ${r.value}`).join(' · ');};
  const memberCell=(r,key)=>{
    if(key==='name')return <button className="sx-record-link" onClick={()=>bridge.openRecord(r.id,kind)}><Person record={r} account={kind==='accounts'} showTitle={kind==='people'}/></button>;
    if(key==='actions')return <span className="sx-member-actions"><button type="button" className="act-ic" aria-label={`View ${r.name}`} title="View contact" onClick={()=>bridge.openRecord(r.id,'people')}><Icon name="eye"/></button><button type="button" className="act-ic" aria-label={`Assign owner for ${r.name}`} title="Assign owner" onClick={e=>bridge.openOwner(r.id,e.currentTarget)}><Icon name="user"/></button><button type="button" className="act-ic" aria-label={`Add ${r.name} to segments`} title="Add to segments" onClick={()=>bridge.addToSegments(r.id)}><Icon name="folder"/></button></span>;
    if(key==='messages')return bridge.messageCount(r)?<Btn quiet icon="mail" aria-label={`View ${bridge.messageCount(r)} messages for ${r.name}`} onClick={()=>bridge.openMessages(r.id)}>View messages <span className="badge">{bridge.messageCount(r)}</span></Btn>:<Btn quiet icon="sparkle" aria-label={`Generate message for ${r.name}`} onClick={()=>bridge.openMessageGeneration([r])}>Generate message</Btn>;
    if(key==='account'){const account=accounts().find(a=>a.id===r.acct);return account?<span className="sx-member-account"><span aria-hidden="true" dangerouslySetInnerHTML={{__html:bridge.accountAvatar(account)}}/><span>{account.name}</span></span>:'—';}
    if(key==='persona')return <Badge>{bridge.contactColumnValue(r,key)}</Badge>;
    if(key==='personafit')return <Badge>{bridge.contactColumnValue(r,key)}</Badge>;
    if(key==='owner'){const owner=bridge.contactOwner(r);return <button type="button" className="sx-member-owner" onClick={e=>bridge.openOwner(r.id,e.currentTarget)} aria-label={`Change owner for ${r.name}`}>{owner[0]==='Unassigned'?<><Icon name="plus"/>Assign</>:<><span className="sx-member-owner-avatar" style={{background:owner[2]||'var(--accent)'}}>{owner[1]}</span>{owner[0]}</>}</button>;}
    if(['location','changedjobs','linkedin','lastactivity'].includes(key))return <span className="sx-member-data" title={bridge.contactColumnValue(r,key)}>{bridge.contactColumnValue(r,key)}</span>;
    if(key==='fit')return <Badge tone={r.fit>=80?'positive':''}>{r.fit}</Badge>;
    if(key==='eng')return <Badge>{r.eng}</Badge>;
    if(key==='why')return <span className="sx-qualification" title={reason(r)}><Icon name="check"/>{reason(r)}</span>;
    if(key==='email'||key==='phone')return <ContactField contact={r} field={key}/>;
    if(key==='status')return <button className="sx-journey-status-link" aria-label={`${r.name}: ${journeyForMember(r).status}. Open contact journey`} onClick={()=>setJourneyId(r.id)}><JourneyBadge journey={journeyForMember(r)}/><small>{journeyForMember(r).helper}</small></button>;
    if(key==='draft')return campaign?<Btn quiet icon={s.drafts[r.id]?.length?'arrowR':'edit'} disabled={s.archived||(!s.drafts[r.id]?.length&&!canEditMember(s,r.id))} onClick={()=>s.drafts[r.id]?.length?review(r.id):setModal({generate:[r.id]})}>{s.drafts[r.id]?.length?'Review '+s.drafts[r.id].length+' steps':'Generate'}</Btn>:<span className="sx-muted">No campaign</span>;
    return r[key]||'—';
  };
  const reset = () => {
    setSelected([]);
    setPage(1);
  };
  const columnWidth=key=>columnWidths[kind]?.[key]||MEMBER_COLUMN_DEFAULTS.widths[kind][key]||140;
  const tableWidth=42+shown.reduce((sum,[key])=>sum+columnWidth(key),0);
  const columns = kind === "accounts" ? [{ key: "name", label: "Account", required: true, get: (a) => a.name }, { key: "domain", label: "Domain", get: (a) => a.domain }, { key: "industry", label: "Industry", get: (a) => a.industry }, { key: "country", label: "Country", get: (a) => a.country }, { key: "fit", label: "ICP fit", get: (a) => a.fit }, { key: "eng", label: "Engagement", get: (a) => a.eng }] : MEMBER_COLUMNS.people.filter(([key])=>key!=="actions").map(([key,label])=>({key,label,required:key==="name",get:c=>key==="account"?accounts().find(a=>a.id===c.acct)?.name:key==="messages"?bridge.messageCount(c):key==="owner"?bridge.contactOwner(c)[0]:key==="status"?memberStatus(s,c):key==="draft"?s.drafts[c.id]?.length||0:bridge.contactColumnValue(c,key)??c[key]}));

  return <Shell name={s.name} identity segment={s} onSegmentSelect={id=>nav({kind:"detail",id})} headerStatus={<><Badge>{s.mode === "dynamic" ? "Dynamic" : "Static"}</Badge>{s.archived && <Badge>Archived</Badge>}</>} headerActions={<><Btn icon="plus" disabled={s.archived} onClick={() => {setStatus("all");setModal({add:"accounts"});}}>Add accounts</Btn><Btn icon="edit" disabled={s.archived} onClick={() => nav({ kind: "editor", id })}>Edit segment</Btn></>} onIndex={() => nav({ kind: "index" })}><main className={"sx-main sx-detail-main "+(tab==="members"?" sx-member-main":"")}><div className="sx-detail-meta"><p>{s.description || "Accounts and people grouped for a focused outreach motion."}</p><span>Owned by {s.owner} · Updated {when(s.updatedAt)}</span></div><div className="res-tools sx-workspace-tools"><div className="seg sx-workspace-tabs" role="tablist" aria-label="Segment workspace">{[["members", "Members"], ["rules", "Rules & activity"]].map(([key, label]) => <button type="button" className={tab===key?"on":""} role="tab" id={"sx-tab-"+key} aria-controls="sx-active-panel" tabIndex={tab===key?0:-1} aria-selected={tab === key} key={key} onKeyDown={e=>{const keys=["members","rules"];let i=keys.indexOf(tab);if(e.key==="ArrowRight")i=(i+1)%2;else if(e.key==="ArrowLeft")i=(i+1)%2;else if(e.key==="Home")i=0;else if(e.key==="End")i=1;else return;e.preventDefault();setTab(keys[i]);reset();e.currentTarget.parentElement.querySelectorAll("[role=tab]")[i].focus();}} onClick={() => {
    setTab(key);
    reset();
  }}><Icon name={{members:"users",rules:"filter",approvals:"check",campaign:"send"}[key]}/>{label}{key === "approvals" && pending.length > 0 && <span className="n">{pending.length}</span>}</button>)}</div></div>
  <div id="sx-active-panel" className={"sx-workspace-panel sx-panel-"+tab} role="tabpanel" aria-labelledby={"sx-tab-"+tab}>{tab === "members" && <><div className="res-tools sx-toolbar sx-member-tools"><Toggle label="Member type" value={kind} onChange={(v) => {
    setKind(v);
    
    setQuery("");
    setStatus("all");
    reset();
  }} items={[{ value: "accounts", label: <><Icon name="building"/>Accounts <span className="n">{m.accounts.length}</span></> }, { value: "people", label: <><Icon name="users"/>People <span className="n">{m.people.length}</span></> }]} /><span className="sx-spacer" />{kind === "people" && <Select className="sx-select" aria-label="Campaign status" value={status} onChange={(e) => {
    setStatus(e.target.value);
    reset();
  }}><option value="all">All statuses</option>{unique([...JOURNEY_STATES,"No drafts","Approved","In another sequence","Approved · held","Queued (demo)","Paused (demo)"]).map((x) => <option key={x}>{x}</option>)}</Select>}{kind === "people" && <Select className="sx-select sx-message-status-select" aria-label="Message status" value={messageStatus} onChange={e=>{setMessageStatus(e.target.value);reset();}}><option value="all">All messages</option><option value="generated">Generated</option><option value="not-generated">Not generated</option></Select>}<Btn quiet icon="columns" onClick={openColumns}>Columns <span className="badge">{shown.length}</span></Btn><span className="tdiv" aria-hidden="true"/><Search label={`Search ${kind}`} value={query} onChange={(v) => {
    setQuery(v);
    reset();
  }} /><Menu label="More member actions"><MenuAction icon="export" disabled={!rows.length} onClick={() => setModal("export")}>{chosen.length ? "Export selected members" : `Export ${kind}`}</MenuAction></Menu><span className="sx-visually-hidden" role="status" aria-live="polite">{columnAnnouncement}</span></div><div className="sx-member-table-area"><div className="sx-table-shell sx-member-table-shell"><div className="sx-member-scroll" ref={memberScrollRef} role="region" aria-label={`${kind === "people" ? "People" : "Accounts"} in ${s.name}`} tabIndex={0}><Table className="sx-table sx-member-table" style={{width:'100%',minWidth:tableWidth}}><colgroup><col style={{width:42}}/>{shown.map(([key])=><col key={key} style={{width:columnWidth(key)}}/>)}</colgroup><TableHeader><TableRow><TableHead className="sx-select-cell"><Check label={`Select all ${selectionIds.length} ${selectionScope}`} checked={selectionIds.length > 0 && selectedCount === selectionIds.length}
      partial={selectedCount > 0 && selectedCount < selectionIds.length} disabled={!selectionIds.length}
      onChange={checked => setSelected(checked ? unique([...chosen, ...selectionIds]) : chosen.filter(id => !scopedSelection.has(id)))}/></TableHead>{shown.map((column,index)=>column[0]==="actions"?<SharedTableHead key="actions" className="sx-member-col-actions">Actions</SharedTableHead>:<MemberColumnHead key={column[0]} column={column} index={index} total={shown.length} width={columnWidth(column[0])} required={required(column[0])} sort={memberSort} onSort={value=>{setMemberSort(value);setPage(1);}} onHide={hideColumn} onMove={moveColumn} onResize={resizeColumn}/>)}</TableRow></TableHeader><TableBody>{visible.map(r=><TableRow key={r.id} data-selected={chosen.includes(r.id)||undefined}><TableCell><Check label={'Select '+r.name} checked={chosen.includes(r.id)} onChange={v=>setSelected(v?unique([...chosen,r.id]):chosen.filter(id=>id!==r.id))}/></TableCell>{shown.map(([key])=><TableCell className={'sx-member-col-'+key} key={key}>{memberCell(r,key)}</TableCell>)}</TableRow>)}</TableBody></Table>{!rows.length && (kind==='people'?<MemberResultsEmpty status={status} messageStatus={messageStatus} query={query} archived={s.archived} onClear={()=>{setQuery("");setStatus("all");setMessageStatus("all");reset();}} onSource={()=>{setModal({add:"people"});}}/>:<Empty title={query || status !== "all" ? "No matching members" : `No ${kind} yet`} description={query || status !== "all" ? "Clear the search or status filter to see more." : kind === "people" ? "Source known contacts from these accounts, or adjust your people rules." : "Add accounts manually or edit the entry rules."}><Btn onClick={() => query || status !== "all" ? (setQuery(""), setStatus("all")) : setModal({ add: kind })}>{query || status !== "all" ? "Clear filters" : kind === "people" ? "Source people" : "Add accounts"}</Btn></Empty>)}</div><div className="sx-table-footer"><span>{rows.length ? `${(currentPage - 1) * size + 1}–${Math.min(currentPage * size, rows.length)} of ${n(rows.length)}` : "0 records"}{chosen.length ? ` · ${chosen.length} selected` : ""}</span><div className="sx-inline"><Select className="sx-select" aria-label="Rows per page" value={size} onChange={(e) => {
    setSize(+e.target.value);
    setPage(1);
  }}>{[20, 50, 100].map((v) => <option key={v} value={v}>{v} rows</option>)}</Select><Btn quiet icon="chevL" aria-label="Previous page" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)} /><Btn quiet icon="chevR" aria-label="Next page" disabled={currentPage * size >= rows.length} onClick={() => setPage(currentPage + 1)} /></div></div></div></div>
  {chosen.length > 0 && <div className="sx-bulk-anchor"><div className="bulkbar sx-bulk"><span className="cnt num">{chosen.length} selected</span>
    {kind==="accounts"&&<button className="bulk-act" aria-label={`Source contacts for ${chosen.length} selected accounts`} title="Source contacts from selected accounts" disabled={s.archived} onClick={()=>setModal({source:[...chosen]})}><Icon name="users"/><span>Source contacts</span></button>}
    {kind==="people"&&<button className="bulk-act icon-only" aria-label={`Add ${chosen.length} selected contact${chosen.length===1?'':'s'} to a campaign`} title="Add selected contacts to a campaign" disabled={s.archived} onClick={()=>window.SourceContactsFlow.campaign('segments',[...chosen],()=>reset(),s.name)}><Icon name="send"/></button>}
    {kind==="people"&&<button className="bulk-act icon-only" aria-label={`Add ${chosen.length} selected contacts to a segment`} title="Add selected contacts to segments" onClick={()=>bridge.addContactsToSegments(chosen)}><Icon name="folder"/></button>}
    {kind==="people"&&<button className="bulk-act icon-only" aria-label={`Generate messages for ${chosen.length} selected contact${chosen.length===1?'':'s'}`} title="Generate external messages" onClick={()=>bridge.openMessageGeneration(m.people.filter(c=>chosen.includes(c.id)))}><Icon name="mail"/></button>}
    <button className="bulk-act icon-only" aria-label="Remove from segment" title="Remove from segment" disabled={s.archived} onClick={()=>setModal("remove")}><Icon name="trash"/></button><BulkMemberActions onExport={()=>setModal("export")}/><span className="bulk-div"/><button className="bulk-x" aria-label="Clear selection" title="Clear selection" onClick={reset}><Icon name="x"/></button>
  </div></div>}</>}
  {tab === "rules" && <RulesPanel segment={s} onEdit={() => nav({ kind: "editor", id })} onReset={() => setModal("reset")} />}
  {tab === "approvals" && <Approvals initialActive={reviewPerson} segment={s} campaign={campaign} onAttach={() => setModal("campaign")} onGenerate={(ids) => setModal({ generate: ids })} notify={notify} />}
  {tab === "campaign" && (!campaign ? <CampaignEmptyState archived={s.archived} campaigns={store.campaigns} onAttach={attachCampaign} onCreate={()=>setModal({campaign:true,creating:true})}/> : <AttachedCampaignState campaign={campaign} archived={s.archived} onReview={()=>setTab("approvals")} onOpen={openCampaign}/>)}
  </div></main>{modal === "export" && <ExportModal title={`${s.name}-${kind}`} columns={columns} rows={chosen.length ? rows.filter((r) => chosen.includes(r.id)) : rows} onClose={() => setModal(null)} />} {modal?.add && <MemberPicker segment={s} kind={modal.add} onClose={() => setModal(null)} onAdded={(next) => {
    recordUpdate(next, s);
    notify("Membership updated. Exclusions remain in effect.");
  }} />}{modal?.source && <MemberPicker segment={s} kind="people" accountScopeIds={modal.source} onClose={() => setModal(null)} onAdded={(next) => {
    recordUpdate(next, s);
    reset();
    notify("Selected contacts added to this segment. Exclusions remain in effect.");
  }} />}{modal?.addToSegments && <AddToSegment options={{kind:"people",ids:modal.addToSegments}} onClose={() => setModal(null)} />}{modal === "campaign" && <CampaignPicker segment={s} onClose={() => setModal(null)} onSaved={() => {
    setTab("campaign");
    notify("Campaign attached. Nothing has been sent.");
  }} />}{modal?.campaign && <CampaignPicker segment={s} startCreating={!!modal.creating} onClose={() => setModal(null)} onSaved={() => {setTab("campaign");notify("Campaign created and attached. Nothing has been sent.");}} />}{modal?.generate && <DraftGenerationFlow segment={s} campaign={campaign} ids={modal.generate} onClose={()=>setModal(null)} onSaved={ids=>{setModal(null);if(tab==='members'){setStatus('Awaiting approval');setSelected(ids);}notify(`${ids.length} draft sequences saved for approval. Nothing sent.`);}}/>}
  {modal?.approve&&<ApprovalConfirmation segment={s} people={m.people.filter(c=>modal.approve.includes(c.id))} campaign={campaign} onClose={()=>setModal(null)} onApproved={ids=>{setModal(null);setStatus('all');setSelected(ids);notify(`${ids.length} sequences approved. Ready contacts can be pushed to a sequence.`);}}/>}
  {modal?.queue&&<QueueConfirmation segment={s} people={m.people.filter(c=>modal.queue.includes(c.id))} campaign={campaign} onClose={()=>setModal(null)} onQueued={ids=>{setModal(null);setStatus('all');setSelected(ids);notify(`${ids.length} contacts queued locally. No outreach sent.`);}}/>}{modal === "remove" && <Confirm title={`Remove ${chosen.length} ${kind} from this segment?`} description="Their records remain in the product. They will stay excluded from this segment, including dynamic matches, until you add them again or clear manual exceptions. Associated campaign drafts are removed." label="Remove members" onClose={() => setModal(null)} onConfirm={() => {
    recordUpdate(removeMembers(s, kind, chosen, contacts()), s);
    reset();
    notify("Members removed from this segment only.");
  }} />}{modal === "reset" && <Confirm title="Clear manual exceptions?" description="Remove manually added accounts and contacts, and clear membership exclusions. Dynamic rules will decide membership again. Static account selections remain." label="Clear exceptions" onClose={() => setModal(null)} onConfirm={() => recordUpdate({ ...copy(s), manualAccountIds: [], contactIds: [], excludedAccountIds: [], excludedContactIds: [] }, s)} />}{modal === "detach" && <Confirm title="Detach campaign?" description="This segment’s drafts and approvals will be removed. Active sequence memberships stay reserved at workspace level; detaching does not stop a sequence. Members and the campaign remain available." label="Detach campaign" onClose={() => setModal(null)} onConfirm={() => {
    update({ ...copy(s), campaignId: null, drafts: {}, enrollment: {}, history: [...s.history, { at: Date.now(), action: `Detached ${campaign.name}` }] });
    notify("Campaign detached.");
  }} />}{journeyId!==null&&<ContactJourney segment={s} people={rows} contactId={journeyId} onSelect={setJourneyId} onClose={()=>setJourneyId(null)} onCampaign={()=>{setJourneyId(null);setTab('campaign');}} onAction={(action,personId)=>{setJourneyId(null);if(action==='attach')window.SourceContactsFlow.campaign('segments',[personId],()=>reset(),s.name);else if(action==='generate')setModal({generate:[personId]});else review(personId);}}/>}</Shell>;
}
const RULE_FIELD_ICONS = { fit: "target", eng: "pulse", industry: "building", country: "globe", empCount: "users", revenue: "dollar", stage: "trend", techs: "plug", hiring: "briefcase", spiked: "zap", title: "briefcase", dept: "building", seniority: "user", verified: "mail" };
function RuleSummary({ rules, label }) {
  return <ul className="sx-rule-summary" aria-label={label}>{rules.map(r => <li key={r.id}><span className="sx-rule-summary-field"><Icon name={RULE_FIELD_ICONS[r.field] || "filter"}/><strong>{FIELDS[r.field].label}</strong></span><span className="sx-rule-summary-operator">{OP_LABEL[r.op]}</span><strong className="sx-rule-summary-value">{FIELDS[r.field].type === "boolean" ? String(r.value) === "true" ? "Yes" : String(r.value) === "false" ? "No" : r.value : r.value}</strong></li>)}</ul>;
}
function RulesPanel({ segment: s, onEdit, onReset }) {
  const exclusions = Object.entries(s.exclusions).filter(([, value]) => value).map(([key]) => ({blocklist: "Excluded accounts", customers: "Current customers", opportunities: "Open opportunities", campaigns: "Already in a campaign"})[key]);
  const removed = s.excludedAccountIds.length + s.excludedContactIds.length;
  return <div className="sx-rules-layout">
    <section className="sx-section sx-membership-card" aria-label="Membership rules">
      <header className="sx-membership-header">
        <div className="sx-membership-title"><span className="sx-section-symbol"><Icon name="flow"/></span><div><div className="sx-membership-title-line"><h2>Membership rules</h2><Badge>{s.mode === "dynamic" ? "Dynamic" : "Static"}</Badge></div><p>{s.mode === "dynamic" ? "Recalculated from local records as your audience changes." : "A curated audience, maintained through manual changes."}</p></div></div>
        <div className="sx-inline sx-membership-actions"><Btn icon="search" disabled={s.archived} onClick={() => bridge.openSearch(s)}>View as search</Btn><Btn icon="edit" disabled={s.archived} onClick={onEdit}>Edit rules</Btn></div>
      </header>
      <section className="sx-membership-accounts">
        <div className="sx-rule-group-heading"><Icon name="building"/><h3>Account eligibility</h3><Badge>{s.mode === "dynamic" ? s.logic === "all" ? "Match all conditions" : "Match any condition" : "Manually maintained"}</Badge></div>
        {s.mode === "dynamic" ? <>
          <p className="sx-rule-group-description">{s.logic === "all" ? "Accounts must meet every condition below." : "Accounts must meet at least one condition below."}</p>
          {s.accountRules.length ? <RuleSummary rules={s.accountRules} label="Account conditions"/> : <p className="sx-rule-empty">No conditions configured. Accounts are not added automatically.</p>}
          <div className="sx-rule-source"><Icon name="sources"/><span>Sources</span><strong>{s.sources.join(", ") || "All available sources"}</strong></div>
        </> : <p className="sx-rule-group-description">Accounts remain until manually added or removed. This list does not automatically admit new accounts.</p>}
      </section>
      <div className="sx-membership-groups">
        <section className="sx-membership-group">
          <div className="sx-rule-group-heading"><Icon name="users"/><h3>People</h3><Badge>{s.autoPeople ? "Automatic" : "Manual only"}</Badge></div>
          <p className="sx-rule-group-description">{s.autoPeople ? "Include matching known contacts from member accounts." : "Only manually added people are included."}</p>
          <dl className="sx-rule-properties"><div><dt>Persona ICP</dt><dd>{s.persona || "All personas"}</dd></div></dl>
          {s.peopleRules.length > 0 && <><p className="sx-rule-subtitle">{s.autoPeople ? s.peopleLogic === "all" ? "Match all people conditions" : "Match any people condition" : "Saved conditions · not applied to manual additions"}</p><RuleSummary rules={s.peopleRules} label="People conditions"/></>}
        </section>
        <section className="sx-membership-group">
          <div className="sx-rule-group-heading"><Icon name="roleShield"/><h3>Exclusions</h3><Badge>{exclusions.length} {exclusions.length === 1 ? "rule" : "rules"}</Badge></div>
          <p className="sx-rule-group-description">Applied to automatic matches and manual additions.</p>
          {exclusions.length ? <ul className="sx-rule-exclusions">{exclusions.map(label => <li key={label}><Icon name="check"/>{label}</li>)}</ul> : <p className="sx-rule-empty">No safety exclusions are enabled.</p>}
        </section>
      </div>
      <footer className="sx-rule-exceptions">
        <div><strong className="sx-rule-exceptions-title"><Icon name="edit"/>Manual exceptions</strong><div className="sx-rule-exception-counts"><span><b>{s.manualAccountIds.length}</b> manual accounts</span><span><b>{s.contactIds.length}</b> pinned people</span><span><b>{removed}</b> removed members</span></div></div>
        <Btn quiet disabled={s.archived} onClick={onReset}>Clear exceptions</Btn>
      </footer>
    </section>
    <aside className="sx-section"><h2>Activity</h2><p className="sx-help">Membership changes recorded in this browser.</p><ol className="sx-activity">{[...(s.events || []).map((e) => ({ at: e.at, text: `${e.entered} accounts added · ${e.exited} removed · ${e.peopleAdded} people added${e.peopleRemoved !== undefined ? " · "+e.peopleRemoved+" removed" : ""}` })), ...(s.history || []).map((h) => ({ at: h.at, text: h.action }))].sort((a, b) => b.at - a.at).slice(0, 15).map((e, i) => <li key={i}><Icon name="clock" /><div>{e.text}<small>{when(e.at)}</small></div></li>)}</ol>{!s.events.length && !s.history.length && <p className="sx-muted">No changes recorded yet.</p>}</aside>
  </div>;
}
function SourcePeopleEmpty({ availableCount, knownCount, accountCount, onClear }) {
  const state = sourcePeopleEmptyState({ availableCount, knownCount, accountCount });
  return <div className="sx-source-empty">
    <img src="./assets/segment-empty-states/source-people-v1.png" width="120" height="120" alt=""/>
    <div className="sx-source-empty-copy"><h3>{state.title}</h3><p>{state.description}</p>{state.canClear && <Btn icon="refresh" onClick={onClear}>Clear filters</Btn>}</div>
  </div>;
}
function MemberPicker({segment:s,kind,onClose,onAdded,allPeople=false,accountScopeIds=null}) {
  const [query,setQuery]=useState(''),[persona,setPersona]=useState(s.persona||''),[dept,setDept]=useState(''),[seniority,setSeniority]=useState(''),[country,setCountry]=useState(''),[recordScope,setRecordScope]=useState('all'),[selection,setSelection]=useState([]),[page,setPage]=useState(1);
  const pickerDefs=kind==='people'?[['name','Contact','users'],['title','Job title','briefcase'],['email','Email status','mail']]:[['name','Account','building'],['industry','Industry','building'],['country','Country','globe']];
  const pickerColumns=useTableColumns('member-picker-'+kind,pickerDefs.map(c=>c[0])),[pickerSort,setPickerSort]=useState({key:null,direction:null}),[pickerHidden,setPickerHidden]=useState([]);
  const pickerShown=pickerColumns.order.map(key=>pickerDefs.find(c=>c[0]===key)).filter(c=>!pickerHidden.includes(c[0]));
  const m=members(s),existing=new Set((kind==='people'?m.people:m.accounts).map(r=>r.id)),accountIds=new Set(accountScopeIds?.length?accountScopeIds:m.accounts.map(a=>a.id));
  const allowed=a=>!(s.exclusions.blocklist&&a.excluded)&&!(s.exclusions.customers&&a.customer)&&!(s.exclusions.opportunities&&a.openOpportunity)&&!(s.exclusions.campaigns&&a.otherCampaign);
  const knownPeople=kind==='people'?contacts().filter(c=>allPeople?accounts().some(a=>a.id===c.acct&&allowed(a)):accountIds.has(c.acct)):[];
  const pool=(kind==='people'?knownPeople:accounts().filter(allowed)).filter(r=>!existing.has(r.id));
  const list=pool.filter(r=>(kind==='accounts'?[r.name,r.domain,r.industry,r.country].filter(Boolean).join(' '):r.name+' '+(r.title||r.domain)).toLowerCase().includes(query.toLowerCase())&&(kind==='accounts'||(!persona||bridge.personaMatch(r,persona))&&(!dept||r.dept===dept)&&(!seniority||r.seniority===seniority)&&(!country||r.country===country)&&(recordScope==='all'||!!accounts().find(a=>a.id===r.acct)?.inProspects===(recordScope==='saved'))));
  const pickerRows=sortRecords(list,pickerSort,(row,key)=>key==='email'?row.email?(row.verified?'Verified':'Unverified'):'Unavailable':row[key]);
  const currentPage=Math.min(page,Math.max(1,Math.ceil(list.length/20))),visible=pickerRows.slice((currentPage-1)*20,currentPage*20),selected=selection.filter(id=>pool.some(r=>r.id===id));
  const setFilter=(fn,value)=>{fn(value);setPage(1);};
  const clear=()=>{setQuery('');setPersona('');setDept('');setSeniority('');setCountry('');setRecordScope('all');setPage(1);};
  const scopeCount=accountScopeIds?.length||m.accounts.length;
  const scopedAccounts=accountScopeIds?.length?accountScopeIds.length:allPeople?new Set(knownPeople.map(c=>c.acct)).size:m.accounts.length;
  const scopeDescription=accountScopeIds?.length?`Find known contacts at the ${scopeCount} selected ${scopeCount===1?'account':'accounts'}.`:`Find known contacts across the ${scopeCount} ${scopeCount===1?'account':'accounts'} in ${s.name}.`;
  if(kind==='accounts')return <Modal className="sx-account-picker-modal" title={<span className="sx-segment-picker-title"><span className="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true"><Icon name="building"/></span>Add accounts</span>} onClose={onClose} footer={<><span className="sx-muted">{selected.length} selected</span><Btn onClick={onClose}>Cancel</Btn><Btn primary disabled={!selected.length} onClick={()=>{onAdded(addMembers(s,kind,selected,accounts(),contacts()));onClose();}}>Add {selected.length||''} {selected.length===1?'account':'accounts'}</Btn></>}>
    <Search value={query} label="Search accounts" onChange={value=>setFilter(setQuery,value)}/>
    <div className="sx-account-picker-list" role="group" aria-label="Available accounts">{visible.map(account=><label className="sx-account-picker-row" key={account.id} data-selected={selected.includes(account.id)||undefined}><Check label={`Choose ${account.name}`} checked={selected.includes(account.id)} onChange={checked=>setSelection(checked?unique([...selected,account.id]):selected.filter(id=>id!==account.id))}/><Person record={account} account/></label>)}{!list.length&&<div className="sx-account-picker-empty"><strong>{pool.length?'No matching accounts':'All eligible accounts are already included'}</strong>{pool.length>0&&<Btn quiet onClick={()=>setQuery('')}>Clear search</Btn>}</div>}</div>
    <div className="sx-account-picker-pagination"><span>{list.length?`${(currentPage-1)*20+1}–${Math.min(currentPage*20,list.length)} of ${list.length}`:'0 available'}</span><div className="sx-inline"><Btn quiet icon="chevL" aria-label="Previous available page" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}/><Btn quiet icon="chevR" aria-label="Next available page" disabled={currentPage*20>=list.length} onClick={()=>setPage(currentPage+1)}/></div></div>
  </Modal>;
  return <Modal wide title={kind==='people'?(allPeople?'Choose people':'Source Contacts'):'Add accounts'} description={kind==='people'?(allPeople?'Filter available people, then select who belongs in this fixed audience.':scopeDescription):'Choose accounts to add to '+s.name+'. Safety exclusions stay applied.'} onClose={onClose} footer={<><span className="sx-muted">{selected.length} selected · joins this segment’s {kind==='people'?'People':'Accounts'} view</span><Btn onClick={onClose}>Cancel</Btn><Btn primary disabled={!selected.length} onClick={()=>{onAdded(addMembers(s,kind,selected,accounts(),contacts()));onClose();}}>Add {selected.length||''} {selected.length===1?(kind==="people"?"person":"account"):kind}</Btn></>}>
    {kind==='people'&&<div className="sx-source-scope"><Toggle label="Contact source scope" value={recordScope} onChange={v=>setFilter(setRecordScope,v)} items={[{value:'all',label:'All known contacts'},{value:'new',label:'Net-new accounts'},{value:'saved',label:'Prospect accounts'}]}/><Badge>{scopedAccounts} accounts in scope</Badge></div>}
    <div className="sx-toolbar"><span className="sx-muted">{list.length} available {kind}</span><span className="sx-spacer"/><Search value={query} label={'Find '+kind} onChange={v=>setFilter(setQuery,v)}/></div>
    {kind==='people'&&<div className="sx-source-filters"><Field label="Persona ICP"><Select value={persona} onChange={e=>setFilter(setPersona,e.target.value)}><option value="">All personas</option>{bridge.personas().map(p=><option key={p}>{p}</option>)}</Select></Field><Field label="Department"><Select value={dept} onChange={e=>setFilter(setDept,e.target.value)}><option value="">All departments</option>{choices('dept').map(p=><option key={p}>{p}</option>)}</Select></Field><Field label="Seniority"><Select value={seniority} onChange={e=>setFilter(setSeniority,e.target.value)}><option value="">All seniorities</option>{choices('seniority').map(p=><option key={p}>{p}</option>)}</Select></Field><Field label="Country"><Select value={country} onChange={e=>setFilter(setCountry,e.target.value)}><option value="">All countries</option>{unique(pool.map(c=>c.country)).filter(Boolean).sort().map(c=><option key={c}>{c}</option>)}</Select></Field></div>}
    <div className={"sx-table-shell sx-source-table"+(kind==='people'&&!list.length?' sx-source-table-empty':'')}><Table className="sx-table sx-member-table"><TableHeader><TableRow><TableHead className="sx-select-cell"><Check label="Select available page" checked={!!visible.length&&visible.every(r=>selected.includes(r.id))} partial={visible.some(r=>selected.includes(r.id))&&!visible.every(r=>selected.includes(r.id))} onChange={v=>setSelection(v?unique([...selected,...visible.map(r=>r.id)]):selected.filter(id=>!visible.some(r=>r.id===id)))}/></TableHead>{pickerShown.map((column,index)=><DataColumnHead key={column[0]} column={column} Icon={Icon} TableHead={TableHead} sort={pickerSort} onSort={next=>{setPickerSort(next);setPage(1)}} required={column[0]==='name'} onHide={key=>setPickerHidden(old=>[...old,key])} onMove={(key,delta)=>pickerColumns.move(key,delta,pickerShown.map(c=>c[0]))} onResize={pickerColumns.resize} width={pickerColumns.widths[column[0]]||200} index={index} total={pickerShown.length} actions={pickerHidden.length?[{label:'Show hidden columns',icon:'columns',run:()=>setPickerHidden([])}]:[]}/>)}</TableRow></TableHeader><TableBody>{visible.map(r=><TableRow key={r.id} data-selected={selected.includes(r.id)||undefined}><TableCell><Check label={'Add '+r.name} checked={selected.includes(r.id)} onChange={v=>setSelection(v?unique([...selected,r.id]):selected.filter(id=>id!==r.id))}/></TableCell>{pickerShown.map(([key])=><TableCell key={key}>{key==='name'?<Person record={r} account={kind==='accounts'}/>:key==='email'?<Badge tone={r.email&&r.verified?'positive':''}>{r.email?(r.verified?'Verified':'Unverified'):'Unavailable'}</Badge>:r[key]}</TableCell>)}</TableRow>)}</TableBody></Table>{!list.length&&(kind==='people'?<SourcePeopleEmpty availableCount={pool.length} knownCount={knownPeople.length} accountCount={m.accounts.length} onClear={clear}/>:<Empty title="No additional matches" description={pool.length?'Try broadening your filters or clearing your search.':kind==='people'?'All available people are already included, or these accounts have no more known contacts.':'All eligible accounts are already included.'}>{pool.length>0&&<Btn onClick={clear}>Clear filters</Btn>}</Empty>)}
      <div className="sx-table-footer"><span>{selected.length?selected.length+' selected':list.length+' available'}{selected.length>0&&<Btn quiet onClick={()=>setSelection([])}>Clear</Btn>}</span><div className="sx-inline"><span>Page {currentPage} of {Math.max(1,Math.ceil(list.length/20))}</span><Btn quiet icon="chevL" aria-label="Previous available page" disabled={currentPage===1} onClick={()=>setPage(currentPage-1)}/><Btn quiet icon="chevR" aria-label="Next available page" disabled={currentPage*20>=list.length} onClick={()=>setPage(currentPage+1)}/></div></div>
    </div><p className="sx-inline-note"><Icon name="info"/>{kind==='people'?'Uses known contact records. Live enrichment is not connected and no credits are consumed.':'Accounts blocked by your safety exclusions are not offered for selection.'}</p>
  </Modal>;
}
const campaignChannelIcon=channel=>channel === "Email" ? "mail" : channel === "Call" ? "phone" : "linkedin";
const campaignStepDay=index=>index ? index * 3 + 1 : 1;
function CampaignPicker({ segment: s, startCreating = false, onClose, onSaved }) {
  const [id, setId] = useState(s.campaignId || ""), [creating, setCreating] = useState(startCreating), [name, setName] = useState(""), [steps, setSteps] = useState([{ channel: "Email", name: "Introduction" }]), [confirm, setConfirm] = useState(false);
  const selected = store.campaigns.find((c) => c.id === id), valid = creating ? name.trim() && steps.length && steps.every((s2) => s2.name.trim()) : !!selected;
  function save() {
    let campaign = selected;
    if (creating) {
      campaign = { id: uid(), name: name.trim(), status: "Draft", steps: copy(steps) };
      store.campaigns.push(campaign);
    }
    if (campaign.id !== s.campaignId) update({ ...copy(s), campaignId: campaign.id, drafts: {}, enrollment: {}, history: [...s.history, { at: Date.now(), action: `Attached ${campaign.name}` }] });
    onSaved();
    onClose();
  }
  return <Modal wide className="sx-campaign-dialog" title={creating ? "Create campaign" : "Change campaign"} description={creating ? "Name the campaign and shape its outreach sequence." : "Choose the campaign this segment should prepare drafts from."} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn primary disabled={!valid} onClick={() => s.campaignId && (creating || id !== s.campaignId) ? setConfirm(true) : save()}>{creating ? "Create & attach" : "Use campaign"}</Btn></>}>
    <div className="sx-campaign-source"><Toggle label="Campaign source" value={creating ? "new" : "existing"} onChange={(v) => setCreating(v === "new")} items={[{ value: "existing", label: "Existing campaigns" }, { value: "new", label: "Create new" }]} /></div>
    {creating ? <div className="sx-campaign-create"><Field label="Campaign name"><Input className="sx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. RevOps introduction" /></Field><div className="sx-campaign-builder-head"><div><span className="sx-eyebrow">Sequence</span><h3>Message steps</h3></div><span>{steps.length} of 6</span></div><ol className="sx-campaign-step-editors">{steps.map((step, i) => <li key={i}><div className="sx-campaign-editor-head"><span className="sx-campaign-channel"><Icon name={campaignChannelIcon(step.channel)}/></span><div><strong>Step {i + 1}</strong><small>Day {campaignStepDay(i)}</small></div><Btn quiet className="sx-campaign-remove-step" icon="x" aria-label={`Remove step ${i + 1}`} disabled={steps.length === 1} onClick={() => setSteps(steps.filter((_, j) => j !== i))} /></div><div className="sx-campaign-editor-fields"><Field label="Channel"><Select className="sx-select" aria-label={`Step ${i + 1} channel`} value={step.channel} onChange={(e) => setSteps(steps.map((s2, j) => j === i ? { ...s2, channel: e.target.value } : s2))}>{["Email", "LinkedIn", "Call"].map((c) => <option key={c}>{c}</option>)}</Select></Field><Field label="Step name"><Input className="sx-input" aria-label={`Step ${i + 1} name`} value={step.name} onChange={(e) => setSteps(steps.map((s2, j) => j === i ? { ...s2, name: e.target.value } : s2))} /></Field></div></li>)}</ol><Btn className="sx-campaign-add-step" icon="plus" disabled={steps.length >= 6} onClick={() => setSteps([...steps, { channel: "Email", name: "Follow-up" }])}>Add another step</Btn></div> : <div className="sx-campaign-options">{store.campaigns.map((c) => <button key={c.id} className={`sx-type sx-campaign-option ${id === c.id ? "on" : ""}`} aria-pressed={id === c.id} onClick={() => setId(c.id)}><span className="sx-campaign-option-icon"><Icon name="send" /></span><span className="sx-campaign-option-copy"><strong>{c.name}</strong><small>{c.steps.length} {c.steps.length===1?'step':'steps'} · Draft</small><span>{c.steps.map((s2) => s2.channel).filter((x, i, a) => a.indexOf(x) === i).map(channel=><em key={channel}><Icon name={campaignChannelIcon(channel)}/>{channel}</em>)}</span></span><span className="sx-radio">{id === c.id && <Icon name="check" />}</span></button>)}</div>}
    {confirm && <Confirm title="Replace the attached campaign?" description="This segment’s drafts and approvals will be cleared. Active sequence memberships remain reserved; replacing the campaign does not stop those sequences. Segment members stay the same." label="Replace campaign" onClose={() => setConfirm(false)} onConfirm={save} />}
  </Modal>;
}
function Approvals({ initialActive, segment: s, campaign, onAttach, onGenerate, notify }) {
  const [filter, setFilter] = useState("all"), [query, setQuery] = useState(""), [active, setActive] = useState(initialActive||null), [queue, setQueue] = useState(false), [approve, setApprove] = useState(false);
  const people = members(s).people, rows = people.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) && (filter === "all" || memberStatus(s,c) === filter)), current = rows.find((c) => c.id === active) || rows[0];
  const drafts = current ? s.drafts[current.id] || [] : [], ready = people.filter(c=>queueGate(s,c,campaign).ready), held=people.filter(c=>statusFor(s,c.id)==="Ready to enroll"&&!queueGate(s,c,campaign).ready);
  const editable = canEditMember(s,current?.id), missingDraftPeople = people.filter(c=>canEditMember(s,c.id)&&!s.drafts[c.id]?.length);
  function modify(i, values) {
    if (!canEditMember(s,current?.id)) return;
    // An edited approval must not disappear and switch the editor to a different person.
    setActive(current.id);
    setFilter('all');
    const next = copy(s);
    next.drafts[current.id][i] = { ...next.drafts[current.id][i], ...values, approved: false };
    delete next.enrollment[current.id];
    update(next);
  }
  function approvePerson() {
    if (!canEditMember(s,current?.id) || !drafts.length) return;
    const next = copy(s);
    next.drafts[current.id] = next.drafts[current.id].map((d) => ({ ...d, approved: true }));
    delete next.enrollment[current.id];
    update(next);
    notify(`${current.name}'s drafts approved. Nothing has been sent.`);
  }
  if (!campaign) return <CampaignEmptyState approvals archived={s.archived} onAttach={onAttach}/>;
  return <><div className="sx-toolbar"><Search label="Search people to review" value={query} onChange={setQuery} /><Select className="sx-select" aria-label="Approval status" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option>{unique([...JOURNEY_STATES,"No drafts", "Approved", "In another sequence", "Approved · held", "Queued (demo)", "Paused (demo)"]).map((x) => <option key={x}>{x}</option>)}</Select><span className="sx-spacer" /><Btn icon="edit" disabled={!missingDraftPeople.length} onClick={() => {const ids=missingDraftPeople.filter(c=>canEditMember(s,c.id)).map(c=>c.id);if(ids.length)onGenerate(ids);}}>Generate missing drafts</Btn><BulkApproval segment={s} people={rows.filter(c=>canEditMember(s,c.id))} notify={notify}/><Btn primary disabled={s.archived || !ready.length} onClick={() => setQueue(true)}>Push to sequence ({ready.length})</Btn></div><div className="sx-review-notice"><Icon name="roleShield"/><span>Review before enrollment. Editing a message resets its approval. No messages are sent from this prototype.</span>{held.length>0&&<Badge>{held.length} held for eligibility</Badge>}</div><div className="sx-review"><aside className="sx-review-list">{rows.map((c) => <button key={c.id} className={current?.id === c.id ? "on" : ""} onClick={() => setActive(c.id)}><Person record={c} showAccountAvatar /><JourneyBadge journey={memberJourney(s,c,campaign)}/></button>)}{!rows.length && <ApprovalReviewEmpty filtered />}</aside><section className="sx-review-content">{current ? <><div className="sx-section-title"><div className="sx-review-person-head"><span className="sx-review-person-avatar" aria-hidden="true" dangerouslySetInnerHTML={{__html:bridge.contactAvatar(current)}}/><div><h2>{current.name}</h2><p>{current.title} · {accounts().find((a) => a.id === current.acct)?.name}</p></div></div><div className="sx-inline sx-review-navigation"><Btn quiet icon="chevL" aria-label="Previous person" disabled={rows.indexOf(current)===0} onClick={()=>setActive(rows[rows.indexOf(current)-1].id)}/><span className="sx-muted">{rows.indexOf(current)+1} of {rows.length}</span><Btn quiet icon="chevR" aria-label="Next person" disabled={rows.indexOf(current)===rows.length-1} onClick={()=>setActive(rows[rows.indexOf(current)+1].id)}/><JourneyBadge journey={memberJourney(s,current,campaign)}/></div></div>{memberStatus(s,current)==="Approved · held"&&<p className="sx-inline-note"><Icon name="roleShield"/>{queueGate(s,current,campaign).reason} This person stays in the segment.</p>}{drafts.length ? <div className="sx-approval-draft-list">{drafts.map((d, i) => <MessageComposer key={d.id} draft={d} index={i} onChange={editable?change=>modify(i,change):undefined} headerActions={<><JourneyBadge journey={{status:d.approved?'Approved':'Needs review',tone:d.approved?'success':'warning'}}/><Btn disabled={!editable||d.approved||!d.body.trim()||(d.channel==="Email"&&!d.subject.trim())} onClick={()=>{if(!canEditMember(s,current?.id))return;const next=copy(s);next.drafts[current.id][i].approved=true;update(next);}}>Approve</Btn></>}/>)}</div> : <div className="sx-approval-empty"><img src="./assets/segment-empty-states/draft-approval-empty-v1.png" width="132" height="132" alt=""/><div><h3>No drafts yet</h3><p>Generate a draft for each campaign step, then review and approve.</p></div><Btn disabled={!editable} icon="sparkle" onClick={() => {if(canEditMember(s,current?.id))onGenerate([current.id]);}}>Generate drafts</Btn></div>}<div className="sx-inline sx-review-footer-actions">{drafts.length > 0 && <Btn disabled={!editable} icon="refresh" onClick={() => {if(canEditMember(s,current?.id))onGenerate([current.id]);}}>Regenerate drafts</Btn>}{drafts.length > 0 && <Btn primary disabled={!editable || drafts.some((d) => !d.body.trim() || d.channel === "Email" && !d.subject.trim()) || drafts.every((d) => d.approved)} icon="check" onClick={() => setApprove(true)}>Approve all steps for this person</Btn>}{isDemoEnrollment(s.enrollment[current.id]) && <Btn disabled={s.archived} onClick={() => {
    if(s.archived || !isDemoEnrollment(s.enrollment[current.id])) return;
    const next = copy(s);
    if(next.enrollment[current.id] === "Queued (demo)") next.enrollment[current.id]="Paused (demo)"; else {delete next.enrollment[current.id];const active=activeEnrollmentFor(store,current);if(active&&active.campaignId!==campaign.id){notify('This person belongs to another active sequence.');return;}const gate=enrollmentGate(next,current,campaign);if(!gate.ready){notify(gate.reason);return;}next.enrollment[current.id]="Queued (demo)";}
    store.sequenceEnrollments[current.id]={...store.sequenceEnrollments[current.id],campaignId:campaign.id,segmentId:s.id,status:next.enrollment[current.id]};
    update(next);
  }}>{s.enrollment[current.id] === "Queued (demo)" ? "Pause demo enrollment" : "Resume demo enrollment"}</Btn>}</div></> : <ApprovalReviewEmpty />}</section></div>{approve && editable && <Confirm title={`Approve ${current.name}'s sequence?`} description={`Confirm you have reviewed all ${drafts.length} steps. Approval marks the copy as reviewed. Enrollment eligibility is checked separately; nothing is sent or queued.`} label="Approve sequence" onClose={() => setApprove(false)} onConfirm={approvePerson} />} {queue && <QueueConfirmation segment={s} people={people.filter(c=>statusFor(s,c.id)==='Ready to enroll')} campaign={campaign} onClose={()=>setQueue(false)} onQueued={ids=>{setQueue(false);notify(`${ids.length} contacts queued locally. No outreach sent.`);}}/>}</>;
}
function DraftPerson({record}) {
  const portraits=['alan-prescott','aria-novak','arun-nair','claire-donovan','daniel-cohen','elena-vasquez'];
  const index=Array.from(String(record.id)).reduce((sum,char)=>sum+char.charCodeAt(0),0)%portraits.length;
  const photo=record.photo||`./assets/avatars/${portraits[index]}.png`;
  return <Person record={{...record,photo}}/>;
}
function AvatarStack({children,overflow}) {
  return <span className="sx-queue-avatar-stack" aria-hidden="true">
    {children}
    {!!overflow&&<span className="sx-queue-avatar sx-queue-avatar-overflow">+{overflow}</span>}
  </span>;
}
function QueueAvatarStack({people,total}) {
  return <AvatarStack overflow={Math.max(0,total-people.length)}>
    {people.map(c=><span className="sx-queue-avatar" key={c.id} dangerouslySetInnerHTML={{__html:bridge.contactAvatar(c)}}/>)}
  </AvatarStack>;
}
function MessageComposer({draft,index,onChange,animateRevision=0,headerActions=null}) {
  const reduced=useReducedMotion();
  const icon=draft.channel==='Email'?'mail':draft.channel==='Call'?'phone':'linkedin';
  return <article className="sx-mail-composer">
    <header><span className="sx-sequence-number">{index+1}</span><Icon name={icon}/><span className="sx-composer-title"><strong>{draft.channel}</strong><small>{draft.name}</small></span>{headerActions&&<span className="sx-composer-actions">{headerActions}</span>}</header>
    {draft.channel==='Email'&&<div className="sx-mail-subject"><span>Subject</span>{onChange?<Input aria-label={`Email ${index+1} subject`} value={draft.subject} onChange={e=>onChange({subject:e.target.value})}/>:<strong>{draft.subject}</strong>}</div>}
    {onChange?<motion.div layout={!reduced} transition={{duration:reduced?0:.36,ease:[.16,1,.3,1]}}><motion.div key={animateRevision} initial={animateRevision&&!reduced?{opacity:0,y:6}:false} animate={{opacity:1,y:0}} transition={{duration:reduced?0:.36}}><Textarea className="sx-mail-body" aria-label={`${draft.channel} ${index+1} message`} rows={Math.max(5,Math.min(14,draft.body.split("\n").length))} value={draft.body} onChange={e=>onChange({body:e.target.value})}/></motion.div></motion.div>:<div className="sx-mail-body">{draft.body}</div>}
  </article>;
}
function ApprovalConfirmation({segment:s,people,campaign,onClose,onApproved}) {
  const [confirmed,setConfirmed]=useState(false),[active,setActive]=useState(null);
  const eligible=bulkPlan(store,s,people,campaign).pending;
  return <Modal wide className="sx-approval-dialog" title="Review and approve drafts" description={`${eligible.length} ${eligible.length===1?'contact':'contacts'} · ${campaign?.name||'Selected campaign'}`} onClose={onClose} footer={<><span className="sx-muted">Approval makes drafts ready for enrollment.</span><Btn onClick={onClose}>Cancel</Btn><Btn primary icon="check" disabled={!eligible.length||!confirmed} onClick={()=>{const result=approveSelected(store,s,eligible,campaign);update(result.segment);onApproved(result.ids);}}>Approve {eligible.length} {eligible.length===1?'contact':'contacts'}</Btn></>}>
    {eligible.length<people.length&&<p className="sx-inline-note">{people.length-eligible.length} contacts have no pending, editable drafts.</p>}
    <div className="sx-approval-contacts">{eligible.map(c=><section className="sx-approval-contact" key={c.id}>
      <button className="sx-review-contact-trigger" aria-expanded={active===c.id} onClick={()=>setActive(active===c.id?null:c.id)}><DraftPerson record={c}/><span className="sx-review-contact-meta">{s.drafts[c.id].length} messages</span><JourneyBadge journey={{status:'Awaiting approval',tone:'warning'}}/><Icon name={active===c.id?'chevD':'chevR'}/></button>
      {active===c.id&&<div className="sx-review-messages">{s.drafts[c.id].map((draft,index)=><MessageComposer key={draft.id} draft={draft} index={index}/>)}</div>}
    </section>)}</div>
    <label className="sx-checkbox-row sx-approval-check"><Check label="I have reviewed and approve these drafts" checked={confirmed} onChange={setConfirmed}/><span>I have reviewed and approve these drafts.</span></label>
  </Modal>;
}
function QueueConfirmation({segment:s,people,campaign,onClose,onQueued}) {
  const ready=people.filter(c=>queueGate(s,c,campaign).ready), held=people.filter(c=>!queueGate(s,c,campaign).ready);
  const reasonGroups=Object.values(held.reduce((groups,c)=>{const reason=queueGate(s,c,campaign).reason;groups[reason]??={reason,count:0,people:[]};groups[reason].count++;if(groups[reason].people.length<3)groups[reason].people.push(c);return groups;},{}));
  const visibleReady=ready.slice(0,5);
  return <Modal className="sx-queue-dialog" title="Push to sequence" description={campaign?.name||'Attach a campaign to continue.'} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn primary icon="send" disabled={!ready.length} onClick={()=>{const result=queueSelected(store,s,people,campaign);store.sequenceEnrollments=result.registry;update(result.segment);onQueued(result.ids);}}>Push {ready.length} {ready.length===1?'contact':'contacts'}</Btn></>}>
    <section className="sx-queue-ready" aria-labelledby="sx-queue-ready-title"><div className="sx-queue-section-head"><span className="sx-section-symbol"><Icon name="check"/></span><div><h4 id="sx-queue-ready-title">{ready.length} ready to enroll</h4><p>Approved and eligible for {campaign?.name||'this sequence'}.</p></div></div><div className="sx-queue-ready-list">{visibleReady.map(c=><div className="sx-sequence-person" key={c.id}><DraftPerson record={c}/></div>)}{ready.length>visibleReady.length&&<p className="sx-queue-more">+ {ready.length-visibleReady.length} more ready contacts</p>}{!ready.length&&<p className="sx-queue-no-results">No selected contacts are currently eligible.</p>}</div></section>
    {!!held.length&&<Disclosure title={`${held.length} need attention`} description="Excluded from this push" icon="info"><div className="sx-queue-reason-groups">{reasonGroups.map(group=><div className="sx-queue-reason" key={group.reason}><QueueAvatarStack people={group.people} total={group.count}/><div className="sx-queue-reason-copy"><strong>{group.reason}</strong><small>{group.people.map(c=>c.name).join(', ')}{group.count>group.people.length?` + ${group.count-group.people.length} more`:''}</small></div></div>)}</div></Disclosure>}
    <p className="sx-help">Only the {ready.length} ready {ready.length===1?'contact':'contacts'} will be queued. Nothing is sent.</p>
  </Modal>;
}
function DraftPreviewEmpty({hasPeople}) {
  return <div className="sx-draft-preview-empty">
    <img src="./assets/segment-empty-states/draft-approval-empty-v1.png" width="132" height="132" alt=""/>
    <div><h3>{hasPeople?'Your drafts will appear here':'Select contacts to get started'}</h3><p>{hasPeople?'Review and edit each message before saving for approval.':'Choose recipients from the contact selector above.'}</p></div>
  </div>;
}
function DraftContactContext({person,account,campaign,index,total,onPrevious,onNext}) {
  const accountDetail=[account?.industry,account?.country].filter(Boolean).join(' · ')||'Account context is ready for drafting.';
  return <aside className="sx-draft-context-rail" aria-label="Contact context">
    <div className="sx-draft-contact-nav"><span>Contacts</span><div><Btn quiet icon="chevL" aria-label="Previous contact" disabled={index===0} onClick={onPrevious}/><Btn quiet icon="chevR" aria-label="Next contact" disabled={index>=total-1} onClick={onNext}/></div></div>
    <section className="sx-draft-profile-card"><span className="sx-draft-profile-avatar" dangerouslySetInnerHTML={{__html:person?bridge.contactAvatar(person):''}}/><strong>{person?.name||'Selected contact'}</strong><p>{person?.title||'Contact'}{account?.name?` · ${account.name}`:''}</p><div className="sx-draft-profile-channels"><span><Icon name="mail"/>Email ready</span><span><Icon name="linkedin"/>LinkedIn</span></div></section>
    <section className="sx-context-block"><span className="sx-assistant-label">Contact context</span><p>{person?.title?`${person.name} is a ${person.title} at ${account?.name||'this account'}.`:account?.name||'Account context will guide the draft.'}</p><button type="button" className="sx-context-link" onClick={()=>document.querySelector('[aria-label="Outreach context"]')?.focus()}><Icon name="edit"/>Add context</button></section>
    <section className="sx-context-block"><span className="sx-assistant-label">Account</span><strong>{account?.name||'Account'}</strong><p>{accountDetail}</p><dl className="sx-context-facts"><div><dt>Fit</dt><dd>High</dd></div><div><dt>Signal</dt><dd>Recent visit</dd></div></dl></section>
    <section className="sx-context-block sx-context-campaign"><span className="sx-assistant-label">Campaign sequence</span><strong>{campaign?.name||'No campaign'}</strong><ol>{campaign?.steps.map((step,stepIndex)=><li key={`${step.name}-${stepIndex}`}><span>{stepIndex+1}</span><Icon name={campaignChannelIcon(step.channel)}/><em>{step.name}</em></li>)}</ol></section>
    <footer>{total?`${index+1} of ${total} selected contacts`:''}</footer>
  </aside>;
}
function GenerationCreditConfirmation({campaign,people,onClose,onConfirm}) {
  const [selected,setSelected]=useState(()=>campaign.steps.map((_,index)=>index));
  const total=people.length*selected.length;
  const toggle=index=>setSelected(current=>current.includes(index)?current.filter(value=>value!==index):[...current,index].sort((a,b)=>a-b));
  return <Modal className="sx-generation-credit-dialog" title="Generate campaign drafts" description={`${people.length} ${people.length===1?'contact':'contacts'} · ${campaign.name}`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><Btn primary icon="sparkle" disabled={!selected.length} onClick={()=>onConfirm(selected)}>Generate {selected.length} {selected.length===1?'step':'steps'}</Btn></>}>
    <div className="sx-credit-summary"><span className="sx-section-symbol"><SavantOrb/></span><div><strong>Review generation scope</strong><p>Select the campaign steps to prepare. Drafts remain editable and are never sent automatically.</p></div><Badge tone="positive">{total} estimated credits</Badge></div>
    <div className="sx-credit-meter" aria-label={`${total} estimated generation credits`}><span style={{width:`${Math.min(100,Math.max(12,total*12))}%`}}/></div>
    <div className="sx-credit-step-list">{campaign.steps.map((step,index)=><label key={`${step.channel}-${step.name}`} className={`sx-credit-step ${selected.includes(index)?'on':''}`}><Check label={`Generate ${step.name}`} checked={selected.includes(index)} onChange={()=>toggle(index)}/><span className="sx-credit-channel"><Icon name={campaignChannelIcon(step.channel)}/></span><span><strong>{step.name}</strong><small>{step.channel} · 1 credit per contact</small></span><span className="sx-credit-count">{people.length} credits</span></label>)}</div>
    <p className="sx-credit-note"><Icon name="roleShield"/>This prototype shows estimated usage only. No credits are charged and no outreach is sent.</p>
  </Modal>;
}
function DraftGenerationFlow({segment,campaign,ids,onClose,onSaved}) {
  const available=members(segment).people.filter(person=>canEditMember(segment,person.id));
  const people=available.filter(person=>ids.includes(person.id));
  const [scope,setScope]=useState(null);
  return scope===null?<GenerationCreditConfirmation campaign={campaign} people={people} onClose={onClose} onConfirm={setScope}/>:<DraftStudio segment={segment} campaign={campaign} ids={ids} initialSteps={scope} onClose={onClose} onSaved={onSaved}/>;
}
function DraftStudio({segment:s,campaign,ids,initialSteps,onClose,onSaved}) {
  const reducedMotion=useReducedMotion(),workTimer=useRef(null),workLock=useRef(false);
  const [working,setWorking]=useState(''),[animationRevision,setAnimationRevision]=useState(0),[resultNote,setResultNote]=useState('');
  useEffect(()=>()=>clearTimeout(workTimer.current),[]);
  function stopWork(){clearTimeout(workTimer.current);workLock.current=false;setWorking('');setResultNote('Stopped. Your previous drafts are unchanged.');}
  const available=members(s).people.filter(c=>canEditMember(s,c.id));
  const [recipientIds,setRecipientIds]=useState(ids),[recipientQuery,setRecipientQuery]=useState('');
  const people=available.filter(c=>recipientIds.includes(c.id));
  const [brief,setBrief]=useState(()=>({context:'',tone:'friendly',length:'standard',...s.draftBrief}));
  const initialPreview=useRef(people.length&&people.every(c=>s.drafts[c.id]?.length)?Object.fromEntries(people.map(c=>[c.id,copy(s.drafts[c.id])])):null);
  const [input,setInput]=useState(''),[messages,setMessages]=useState([]),[preview,setPreview]=useState(initialPreview.current),[active,setActive]=useState(people[0]?.id),[discard,setDiscard]=useState(false),[generationMode,setGenerationMode]=useState('smart'),[enabledSteps,setEnabledSteps]=useState(()=>initialSteps||campaign.steps.map((_,index)=>index)),[assistantOpen,setAssistantOpen]=useState(true);
  const current=people.find(c=>c.id===active)||people[0],dirty=JSON.stringify(preview)!==JSON.stringify(initialPreview.current)||!!input.trim();
  function prepare(nextBrief=brief,message='Prepare drafts') {
    if(!campaign||!people.length||workLock.current)return;
    workLock.current=true;
    setWorking(message==='Make it shorter'?'Shortening drafts…':message==='Use a formal greeting'?'Adjusting tone…':message==='Use a direct call to action'?'Making drafts more direct…':preview?'Updating drafts…':'Preparing drafts…');
    setResultNote('');
    workTimer.current=setTimeout(()=>{
    const output={...preview};
    people.forEach(c=>{output[c.id]=composeDrafts(campaign,c,accounts().find(a=>a.id===c.acct),nextBrief,(s.drafts[c.id]?.[0]?.revision??-1)+1).filter((_,index)=>enabledSteps.includes(index));});
    const countWords=data=>Object.values(data||{}).flat().reduce((sum,d)=>sum+d.body.trim().split(/\s+/).length,0);
    const before=countWords(preview),after=countWords(output);
    setBrief(nextBrief);setPreview(output);setInput('');setAnimationRevision(value=>value+1);
    setResultNote(before&&after<before?`Drafts shortened · ${before-after} fewer words`:'Drafts ready to review');
    setMessages([]);workLock.current=false;setWorking('');
    },reducedMotion?300:1100);
  }
  useEffect(()=>{if(!initialPreview.current&&people.length&&enabledSteps.length)prepare();},[]);
  function send(){if(input.trim())prepare({...brief,context:input.trim()},input.trim());}
  function refine(change,label){const next={...brief,...change,...(input.trim()?{context:input.trim()}:{})};if(preview)prepare(next,label);else setBrief(next);}
  function save(){
    if(!preview)return;
    const next=copy(s),saved=[];
    for(const c of people){if(!canEditMember(s,c.id)||!preview[c.id]?.length)continue;next.drafts[c.id]=copy(preview[c.id]).map(d=>({...d,approved:false}));delete next.enrollment[c.id];saved.push(c.id);}
    next.draftBrief=brief;next.history.push({at:Date.now(),action:`Prepared drafts for ${saved.length} contacts for approval`});update(next);onSaved(saved);
  }
  const valid=preview&&people.length&&enabledSteps.length&&people.every(c=>preview[c.id]?.length&&preview[c.id].every(d=>d.body.trim()&&(d.channel!=='Email'||d.subject.trim())));
  const reviseDraft=(index,change)=>setPreview(old=>({...old,[current.id]:old[current.id].map((draft,i)=>i===index?{...draft,...change}:draft)}));
  const needsPreparation=people.some(c=>!preview?.[c.id]?.length);
  const hasContext=!!input.trim();
  const toggleStep=index=>setEnabledSteps(current=>current.includes(index)?current.filter(value=>value!==index):[...current,index].sort((a,b)=>a-b));
  const currentIndex=Math.max(0,people.indexOf(current));
  const currentAccount=current&&accounts().find(account=>account.id===current.acct);
  const recipientSelector=<Popover.Root><Popover.Trigger disabled={!!working} className="sx-audience-trigger" aria-label="Select contacts for drafts"><Icon name="users"/><strong>{people.length} {people.length===1?'contact':'contacts'}</strong><Icon name="chevD"/></Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="end" sideOffset={8} className="sx-positioner sx-studio-positioner"><Popover.Popup className="pop sx-recipient-menu" data-us-root="" data-segments=""><div className="pop-head">Draft recipients</div><Input aria-label="Search draft recipients" placeholder="Search contacts…" value={recipientQuery} onChange={e=>setRecipientQuery(e.target.value)}/><div className="sx-recipient-options">{available.filter(c=>c.name.toLowerCase().includes(recipientQuery.toLowerCase())).map(c=><label className="sx-recipient-option" key={c.id}><Check label={`Include ${c.name}`} checked={recipientIds.includes(c.id)} onChange={checked=>setRecipientIds(old=>checked?unique([...old,c.id]):old.filter(id=>id!==c.id))}/><DraftPerson record={c}/></label>)}</div><div className="sx-recipient-footer"><span>{people.length} selected</span><Popover.Close className="btn primary sm">Done</Popover.Close></div></Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>;
  const workspaceHeaderActions=<div className="sx-studio-header-actions"><div className="sx-studio-progress" aria-label="Draft workflow"><span className="on"><b>1</b> Draft</span><i/><span><b>2</b> Review</span></div>{recipientSelector}</div>;
  return <Modal wide fullscreen className="sx-studio-dialog" headerActions={workspaceHeaderActions} title={people.some(c=>s.drafts[c.id]?.length)?'Refine contact drafts':'Prepare contact drafts'} description={campaign?.name||'No campaign attached'} onClose={()=>{stopWork();dirty?setDiscard(true):onClose();}} footer={<><Btn onClick={()=>working?stopWork():dirty?setDiscard(true):onClose()}>{working?'Stop':'Cancel'}</Btn><span className="sx-spacer"/>{preview&&!working&&<Btn icon="refresh" onClick={()=>prepare(brief,'Regenerate drafts')}>Regenerate</Btn>}{working?<Btn primary disabled>{working}</Btn>:needsPreparation||hasContext||!preview?<Btn primary icon="sparkle" disabled={!people.length||!campaign} onClick={()=>hasContext?send():prepare()}>{needsPreparation||!preview?'Prepare drafts':'Update drafts'}</Btn>:<Btn primary icon="check" disabled={!valid} onClick={save}>Save for approval</Btn>}</>}>

    <fieldset disabled={!!working} className="sx-draft-studio-shell"><div className={`sx-draft-studio ${preview?'has-preview':'is-empty'} ${assistantOpen?'assistant-open':''}`}>
      <DraftContactContext person={current} account={currentAccount} campaign={campaign} index={currentIndex} total={people.length} onPrevious={()=>currentIndex>0&&setActive(people[currentIndex-1].id)} onNext={()=>currentIndex<people.length-1&&setActive(people[currentIndex+1].id)}/>
    <section className="sx-draft-workspace" aria-label="Generated draft preview" aria-busy={!!working}><div className="sx-generation-status" role="status">{working?<><span className="sx-work-spinner"/>{working}</>:resultNote?<><Icon name="check"/>{resultNote}</>:null}</div>{working&&!preview&&<div className="sx-draft-skeleton" aria-hidden="true"><span/><span/><span/><span/></div>}
      {working&&!preview?null:!preview||!current?<DraftPreviewEmpty hasPeople={people.length>0}/>:<>
      <div className="sx-workspace-overview"><div><span className="sx-eyebrow">Sequence preview</span><h2>Drafts for {current.name}</h2><p>{enabledSteps.length} selected {enabledSteps.length===1?'step':'steps'} · Review and edit every message before approval.</p></div><Badge tone="positive"><Icon name="check"/>Ready to review</Badge></div>
      <div className="sx-preview-contact-bar"><Popover.Root><Popover.Trigger className="sx-preview-contact-trigger" aria-label="Choose preview contact"><DraftPerson record={current}/><Icon name="chevD"/></Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="start" sideOffset={6} className="sx-positioner sx-studio-positioner"><Popover.Popup className="pop sx-preview-contact-menu" data-us-root="" data-segments="">{people.map(c=><Popover.Close key={c.id} className="pop-item" onClick={()=>setActive(c.id)}><DraftPerson record={c}/>{c.id===current?.id&&<Icon name="check"/>}</Popover.Close>)}</Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root><span className="sx-preview-label">Preview · {people.indexOf(current)+1} of {people.length}</span></div>
      {current&&!preview[current.id]&&<DraftPreviewEmpty hasPeople={people.length>0}/>} 
      {current&&preview[current.id]?.map((draft,index)=><React.Fragment key={current.id+index}><MessageComposer animateRevision={animationRevision} draft={draft} index={index} onChange={change=>reviseDraft(index,change)}/><div className="sx-draft-rationale"><SavantOrb/><span><strong>Why this message</strong>{draft.channel==='Call'?' Focuses the conversation on the account’s active buying signal.':' Grounds the message in this contact’s role, account context, and selected campaign step.'}</span></div></React.Fragment>)}</>}
    </section><aside className="sx-draft-companion">
      <div className="sx-generation-contact"><span className="sx-generation-contact-avatar" dangerouslySetInnerHTML={{__html:current?bridge.contactAvatar(current):''}}/><div><span className="sx-eyebrow">Generating for</span><strong>{current?.name||'Selected contacts'}</strong><small>{current?.title}{current?' · ':''}{current&&accounts().find(account=>account.id===current.acct)?.name}</small></div></div>
      <div className="sx-refine-heading"><h3><SavantOrb/>Savant generation</h3><button className="sx-assistant-toggle" type="button" aria-expanded={assistantOpen} onClick={()=>setAssistantOpen(value=>!value)}><Icon name={assistantOpen?'chevL':'chevR'}/></button></div>
      {assistantOpen&&<><p className="sx-refine-intro">Choose the steps and guidance Savant should use. Generated drafts stay in review until approved.</p>
      <Toggle label="Generation method" value={generationMode} onChange={setGenerationMode} items={[{value:'smart',label:'Smart generate'},{value:'prompt',label:'Write your own'}]}/>
      <div className="sx-assistant-section"><span className="sx-assistant-label">Message steps</span>{campaign.steps.map((step,index)=><label className="sx-assistant-step" key={`${step.name}-${index}`}><Check label={`Include ${step.name}`} checked={enabledSteps.includes(index)} onChange={()=>toggleStep(index)}/><Icon name={campaignChannelIcon(step.channel)}/><span>{step.name}</span></label>)}</div>
      <div className="sx-assistant-section"><span className="sx-assistant-label">Tone</span><Toggle label="Message tone" value={brief.tone} onChange={tone=>refine({tone},'Update message tone')} items={[{value:'friendly',label:'Friendly'},{value:'formal',label:'Professional'},{value:'direct',label:'Direct'}]}/></div>
      <div className="sx-draft-conversation" role="log" aria-label="Draft conversation">{messages.slice(-2).map((message,i)=><div className={'sx-brief-message '+message.role} key={i}><small>{message.role==='user'?'You':'Savant'}</small><p>{message.text}</p></div>)}</div>
      {generationMode==='smart'?<div className="sx-refine-input"><Textarea aria-label="Outreach context" rows={4} maxLength={1200} placeholder={preview?'e.g. Lead with the benefit and keep it concise':'e.g. Focus on their recent website visit'} value={input} onChange={e=>setInput(e.target.value)}/><div className="sx-inline-refinements"><Btn icon="edit" aria-pressed={brief.length==='short'} disabled={!!working||!people.length} onClick={()=>refine({length:brief.length==='short'?'standard':'short'},'Make it shorter')}>Shorter</Btn><Btn icon="target" aria-pressed={brief.tone==='direct'} disabled={!!working||!people.length} onClick={()=>refine({tone:brief.tone==='direct'?'friendly':'direct'},'Use a direct call to action')}>More direct</Btn></div></div>:<div className="sx-refine-input sx-custom-prompt"><Textarea aria-label="Custom generation prompt" rows={6} maxLength={1200} placeholder="Describe the message you want Savant to prepare…" value={input} onChange={e=>setInput(e.target.value)}/><Btn icon="sparkle" disabled={!input.trim()} onClick={()=>refine({context:input.trim()},'Apply custom prompt')}>Improve prompt</Btn></div>}</>}

    </aside></div></fieldset>{discard&&<Confirm title="Discard unsaved draft changes?" description="Your saved drafts will stay unchanged." label="Discard changes" onClose={()=>setDiscard(false)} onConfirm={onClose}/>} 
  </Modal>;
}
function BulkApproval({segment:s,people,notify}){
  const [open,setOpen]=useState(false), campaign=store.campaigns.find(c=>c.id===s.campaignId);
  const eligible=bulkPlan(store,s,people,campaign).pending;
  return <><Btn disabled={!eligible.length} icon="check" onClick={()=>setOpen(true)}>Bulk approve ({eligible.length})</Btn>{open&&<ApprovalConfirmation segment={s} people={eligible} campaign={campaign} onClose={()=>setOpen(false)} onApproved={ids=>{setOpen(false);notify(`${ids.length} sequences approved. Nothing sent.`);}}/>}</>;
}
function AddToSegment({ options, onClose }) {
  useStore();
  const motion=options.motionOrigin==='global-search',reducedMotion=useReducedMotion(),closeTimer=useRef(0),closing=useRef(false);
  const returnFocus=useRef(options.returnFocus || null);
  function finishClose(){
    onClose();
    if(motion)requestAnimationFrame(()=>{const target=returnFocus.current;if(target?.isConnected)target.focus({preventScroll:true});});
  }
  const [motionPhase,setMotionPhase]=useState(motion&&!reducedMotion?'entering':'settled');
  useEffect(()=>{if(motionPhase!=='entering')return;const frame=requestAnimationFrame(()=>setMotionPhase('settled'));return()=>cancelAnimationFrame(frame);},[motionPhase]);
  useEffect(()=>()=>clearTimeout(closeTimer.current),[]);
  function dismiss(){
    if(closing.current)return;
    closing.current=true;
    if(!motion||reducedMotion){finishClose();return;}
    setMotionPhase('closing');closeTimer.current=setTimeout(finishClose,240);
  }
  const choosing = typeof options.onSelect === "function";
  const [selected, setSelected] = useState(options.selectedIds || []), [query, setQuery] = useState(""), [name, setName] = useState(""), [error, setError] = useState("");
  const kind = options.kind === "people" ? "people" : "accounts", ids = options.ids || [], list = store.segments.filter((s) => !s.archived && s.name.toLowerCase().includes(query.toLowerCase())), duplicate = store.segments.some((s) => !s.archived && s.name.toLowerCase() === name.trim().toLowerCase());
  function save() {
    if (choosing) { dismiss(); options.onSelect(selected); return; }
    if (!ids.length) return;
    const targets = store.segments.filter((s) => selected.includes(s.id));
    if (name.trim()) {
      if (duplicate) {
        setError("A segment with that name already exists.");
        return;
      }
      targets.push({ ...blankSegment(), name: name.trim(), mode: "static", autoPeople: kind === "accounts" });
    }
    let added = 0;
    targets.forEach((s) => {
      const before = members(s), next = addMembers(s, kind, ids, accounts(), contacts());
      recordUpdate(next, s);
      added += kind === "people" ? members(next).people.length - before.people.length : members(next).accounts.length - before.accounts.length;
    });
    bridge.onAdded?.(kind, ids);
    bridge.toast(`Saved to ${targets.length} segments. ${added} new memberships; exclusions respected.`);
    options.onSaved?.();
    dismiss();
  }
  const motionClass=motion?`sx-global-search-segment-modal is-${motionPhase}`:'';
  const backdropClass=motion?`sx-global-search-segment-backdrop is-${motionPhase}`:'';
  return <Modal title={choosing ? "Active segments" : <span className="sx-segment-picker-title"><span className="ag-colored-glyph sx-segment-picker-icon" data-tone="blue" aria-hidden="true"><Icon name="folder" /></span>Add to segments</span>} description={choosing ? "Choose segments to add to this campaign." : options.overlayContext==='message-flow'?ids.length===1?"For this contact in the draft group.":`For all ${ids.length} contacts in this draft group.`:null} onClose={dismiss} className={motionClass} backdropClassName={backdropClass} layer={options.overlayContext} footer={<><span className="sx-muted">{selected.length + (name.trim() ? 1 : 0)} destinations</span><Btn onClick={dismiss}>Cancel</Btn><Btn primary disabled={!choosing && (!ids.length || !selected.length && !name.trim() || duplicate)} onClick={save}>{choosing ? "Apply audience" : "Add to segments"}</Btn></>}><Search value={query} onChange={setQuery} /><div className="sx-destination-list">{list.map((s) => <label key={s.id} className="sx-picker-row"><Check label={`Choose ${s.name}`} checked={selected.includes(s.id)} onChange={(v) => setSelected(v ? [...selected, s.id] : selected.filter((id) => id !== s.id))} /><span className="sx-symbol sx-segment-emoji" aria-hidden="true">{segmentEmoji(s.name)}</span><span><strong>{s.name}</strong><small>{s.mode === "dynamic" ? "Dynamic" : "Static"}</small></span></label>)}</div>{!choosing && <Field label="Create a new segment"><Input className="sx-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="New segment name" /></Field>}{(duplicate || error) && <p className="sx-error" role="alert">{error || "An active segment already has that name."}</p>}</Modal>;
}
function mount(route, target = null, options = {}) {
  if (root) root.unmount();
  const prepare = options.prepare !== false, activate = options.activate !== false;
  if (prepare) bridge.prepare();
  if (activate) bridge.setActive(route.id || null);
  currentRoute = route;
  ownsHost = !target;
  host = target || document.createElement("div");
  host.classList.add("sx-root");
  host.replaceChildren();
  if (ownsHost) document.getElementById("content").replaceChildren(host);
  root = createRoot(host, { identifierPrefix: 'sx-workspace-' });
  flushSync(() => root.render(<App initial={route} />));
}
window.SproutsSegments = {
  guardNavigation(action){return navigationGuard?.(action)||false;},
  configure(b) {
    bridge = b;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = JSON.parse(raw || "null");
      if (saved?.version === 1 && Array.isArray(saved.segments) && Array.isArray(saved.campaigns)) {
        const segments=saved.segments.map((s) => clarifySampleCopy({ ...blankSegment(), ...s, exclusions: { ...blankSegment().exclusions, ...s.exclusions } }));
        const hasSourceDemo=segments.some(segment=>segment.id==='source-contacts-demo');
        const nextSegments=hasSourceDemo?segments:[...segments,sourceContactsDemo(accounts())];
        const lifecycleSegments=saved.visitorLifecycleSeeded?nextSegments:websiteVisitorLifecycleDemo(nextSegments,accounts(),contacts(),saved.campaigns);
        const journeySegments=saved.visitorJourneyEvidenceSeeded?lifecycleSegments:hydrateWebsiteVisitorJourneys(lifecycleSegments,saved.campaigns);
        store = saved.recencySeeded ? {...saved,visitorLifecycleSeeded:true,visitorJourneyEvidenceSeeded:true,segments:journeySegments} : {...saved,recencySeeded:true,visitorLifecycleSeeded:true,visitorJourneyEvidenceSeeded:true,segments:sampleRecency(journeySegments)};
        if(!saved.recencySeeded||!hasSourceDemo||!saved.visitorLifecycleSeeded||!saved.visitorJourneyEvidenceSeeded)localStorage.setItem(STORAGE_KEY,JSON.stringify(store));
      }
      else {
        const campaigns=copy(DEFAULT_CAMPAIGNS);
        store={version:1,recencySeeded:true,visitorLifecycleSeeded:true,visitorJourneyEvidenceSeeded:true,
          segments:websiteVisitorLifecycleDemo(seedSegments(accounts(),contacts(),b.legacy,b.legacyMembers),accounts(),contacts(),campaigns),campaigns};
        // Campaigns can reference default segments before a person edits them.
        if(raw===null){
          try{localStorage.setItem(STORAGE_KEY,JSON.stringify(store));}
          catch{storageError="Browser storage is unavailable. Changes are kept for this session only.";}
        }
      }
    } catch {
      storageError = "Saved segment data could not be loaded. Your existing browser data has not been overwritten.";
      {const campaigns=copy(DEFAULT_CAMPAIGNS);store = { version: 1, visitorLifecycleSeeded:true,visitorJourneyEvidenceSeeded:true, segments: websiteVisitorLifecycleDemo(seedSegments(accounts(), contacts(), b.legacy, b.legacyMembers),accounts(),contacts(),campaigns), campaigns };}
    }
    store.sequenceEnrollments=enrollmentRegistry(store);
    window.SproutsSegments.ready = true;
    publish();
  },
  index() {
    mount({ kind: "index" });
  },
  indexIn(target) {
    if (!target) return false;
    mount({ kind: "index" }, target, { prepare: false, activate: false });
    return true;
  },
  mountedIn(target) {
    return !!root && host === target;
  },
  routeKind() {
    return currentRoute?.kind || null;
  },
  create() {
    mount({ kind: "editor" });
  },
  open(id) {
    mount({ kind: "detail", id });
  },
  unmount() {
    if (root) {
      root.unmount();
      root = null;
    }
    if (host && !ownsHost) host.classList.remove("sx-root");
    host = null;
    ownsHost = false;
    currentRoute = null;
  },
  list() {
    return store.segments.filter((s) => !s.archived);
  },
  emoji(name) {
    return segmentEmoji(name);
  },
  // Save the reviewed Savant contact scope as a real static segment. This is a
  // data API only: callers own confirmation and navigation. Existing safety
  // exclusions remain active, and the receipt reports actual membership.
  saveList({ name, ids } = {}) {
    const label=String(name||'').trim();
    if(!bridge || !label)return {error:'Enter a list name before saving.'};
    if(!Array.isArray(ids)||!ids.length)return {error:'There are no contacts in this list to save.'};
    const requested=unique(ids.map(String)),catalog=new Map(contacts().map(contact=>[String(contact.id),contact]));
    if(requested.some(id=>!catalog.has(id)))return {error:'Some contacts are no longer available. Refresh the search before saving.'};
    const selected=requested.map(id=>catalog.get(id).id);
    const base={...blankSegment(),name:label,description:'Contact list saved from Savant',mode:'static',autoPeople:false,sources:[]};
    const next=addMembers(base,'people',selected,accounts(),contacts());
    const actual=members(next).people.map(person=>person.id);
    if(!actual.length)return {error:'These contacts are excluded by the segment safety rules. No list was saved.'};
    recordUpdate(next,null);
    bridge.onAdded?.('people',actual);
    return {id:next.id,name:next.name,count:actual.length,recordIds:actual,requestedCount:selected.length,excludedCount:selected.length-actual.length};
  },
  addAccounts(id, ids) {
    const s = store.segments.find(s => s.id === id && !s.archived);
    if (!s) return false;
    recordUpdate(addMembers(s, 'accounts', ids, accounts(), contacts()), s);
    bridge.onAdded?.('accounts', ids);
    return true;
  },
  members(id) {
    const s = store.segments.find((s2) => s2.id === id);
    return s ? members(s) : { accounts: [], people: [] };
  },
  contactAssociations(ids) {
    const targets = new Set((ids || []).map(String));
    if (!targets.size) return { segments: [], sequences: [] };
    const segments = store.segments.filter(s => !s.archived && members(s).people.some(person => targets.has(String(person.id)))).map(s => ({ id: s.id, name: s.name, mode: s.mode }));
    const seen = new Set(), sequences = [];
    for (const [contactId, enrollment] of Object.entries(enrollmentRegistry(store))) {
      if (!targets.has(String(contactId)) || !isActiveEnrollment(enrollment?.status) || !enrollment.campaignId || seen.has(enrollment.campaignId)) continue;
      seen.add(enrollment.campaignId);
      const campaign = store.campaigns.find(item => item.id === enrollment.campaignId);
      sequences.push({ id: enrollment.campaignId, name: campaign?.name || 'Unnamed sequence', status: enrollment.status, segmentId: enrollment.segmentId || null });
    }
    return { segments, sequences };
  },
  picker(options) {
    if (!pickerRoot) {
      const el = document.createElement("div");
      document.body.append(el);
      pickerRoot = createRoot(el, { identifierPrefix: 'sx-picker-' });
    }
    pickerRoot.render(<AddToSegment key={uid()} options={options} onClose={() => pickerRoot.render(null)} />);
  }
};
