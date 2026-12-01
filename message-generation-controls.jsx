import React, {useState, useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {Popover} from '@base-ui/react/popover';
import {Checkbox} from '@base-ui/react/checkbox';
import {animate} from 'motion';

// Keep the owning dialog and focused trigger in place; only reveal its local content.
const channelAnimations=new WeakMap();
function scrollChannelIntoView(element,reduced){
  const list=element.closest('.mg-shape-channels'),card=element.closest('.mg-shape-channel');
  if(!list||!card)return;
  const viewport=list.getBoundingClientRect(),bounds=card.getBoundingClientRect(),inset=8;
  const top=viewport.top+inset,bottom=viewport.bottom-inset;
  // Scroll only the owned list, not scrollIntoView's chain of page ancestors.
  const delta=bounds.height>bottom-top||bounds.top<top?bounds.top-top:Math.max(0,bounds.bottom-bottom);
  if(Math.abs(delta)>1)list.scrollTo({top:Math.max(0,list.scrollTop+delta),behavior:reduced?'instant':'smooth'});
}
function revealChannel(element,open){
  const height=element.hidden?0:element.getBoundingClientRect().height;
  const opacity=element.hidden?0:Number(getComputedStyle(element).opacity);
  channelAnimations.get(element)?.stop();
  channelAnimations.delete(element);
  element.hidden=false;
  element.inert=!open;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const list=element.closest('.mg-shape-channels');
  if(list)list.scrollTo({top:list.scrollTop,behavior:'instant'});
  const finish=()=>{element.hidden=!open;element.style.height='';element.style.opacity='';channelAnimations.delete(element);if(open)scrollChannelIntoView(element,reduced)};
  if(reduced){finish();return}
  const target=open?element.firstElementChild.getBoundingClientRect().height:0;
  const animation=animate(element,{height:[height,target],opacity:[opacity,open?1:0]},{duration:.24,ease:[.16,1,.3,1]});
  channelAnimations.set(element,animation);
  animation.then(()=>{if(channelAnimations.get(element)===animation)finish()});
}
window.SproutsMessageMotion={revealChannel};

// Uses the same Base UI popover/checkbox primitives as V2's column controls.
let mounted;
function Picker({options:o}) {
  const [open,setOpen]=useState(true),[query,setQuery]=useState(''),[selected,setSelected]=useState(o.selected||[]);
  const search=useRef(null);
  const items=o.items.map(item=>typeof item==='string'?{value:item,label:item}:item);
  const matches=items.filter(item=>[item.label,item.description].filter(Boolean).join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  function rowContent(item){return <>{o.variant==='people'&&(item.photo?<img className="mg-avatar" src={item.photo} alt="" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.nextElementSibling.hidden=false}}/>:null)}{o.variant==='people'&&<span className="mg-avatar mg-initials" hidden={!!item.photo}>{item.label.split(' ').map(s=>s[0]).slice(0,2).join('')}</span>}{o.variant==='actions'&&item.icon&&<span className="mg-action-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:o.iconMarkup(item.icon)}}/>}{o.variant==='model'&&<span className="mg-model-mark" dangerouslySetInnerHTML={{__html:o.providerLogo(item.label)}}/>}<span className={o.variant==='people'?'mg-picker-person-copy':o.variant==='model'?'mg-model-name':o.variant==='actions'?'mg-action-copy':undefined}>{item.label}{item.description&&<small>{item.description}</small>}</span></>}
  function close(){setOpen(false);o.anchor.setAttribute('aria-expanded','false');const action=o.anchor.dataset.action,value=o.anchor.dataset.value;queueMicrotask(()=>{o.onClose?.();if(action!=='field-menu'){const trigger=[...o.container.querySelectorAll('[data-action]')].find(el=>el.dataset.action===action&&el.dataset.value===value);trigger?.focus({preventScroll:true});}});}
  function choose(value){
    const next=o.multiple?(selected.includes(value)?selected.filter(x=>x!==value):[...selected,value]):[value];
    setSelected(next);o.onSelect(value,next);if(!o.multiple)close();
  }
  function toggleWithKeyboard(event,value){
    if(event.key!==' ')return;
    event.preventDefault();event.preventBaseUIHandler?.();event.stopPropagation();
    if(event.type==='keydown'&&!event.repeat)choose(value);
  }
  return <Popover.Root open={open} onOpenChange={v=>{if(!v)close()}} modal="trap-focus">
    <Popover.Portal container={o.container}><Popover.Positioner anchor={o.anchor} side="bottom" align="start" sideOffset={6} collisionPadding={12} className="mg-picker-positioner">
      <Popover.Popup className={`mg-picker ${o.variant==='people'?'mg-people-picker':o.variant==='actions'?'mg-action-picker':o.variant==='model'?'mg-model-picker':''}`} initialFocus={o.searchable===false?undefined:search} finalFocus={o.anchor} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)&&!(e.target===search.current&&['Home','End'].includes(e.key))){const rows=[...e.currentTarget.querySelectorAll('[data-picker-row]')];if(!rows.length)return;let i=rows.indexOf(document.activeElement);i=e.key==='Home'?0:e.key==='End'?rows.length-1:e.key==='ArrowDown'?(i+1)%rows.length:(i<0?rows.length-1:(i-1+rows.length)%rows.length);e.preventDefault();rows[i]?.focus()}}}>
        <Popover.Title className="mg-picker-title">{o.title}</Popover.Title>
        <Popover.Description className="mg-sr-only">{o.description|| (o.variant==='actions'?'Choose an export format.':o.variant==='model'?'Choose a model for the next generation.':`Search and select ${o.multiple?'one or more items':'an item'}.`)}</Popover.Description>
        {o.searchable!==false&&<input ref={search} className="mg-picker-search" value={query} onChange={e=>setQuery(e.target.value)} aria-label={`Search ${o.title.toLowerCase()}`} placeholder="Search…" />}
        <div className="mg-picker-list">{matches.map(item=>o.multiple?<label className="mg-picker-row" key={item.value}><Checkbox.Root data-picker-row="" className="mg-checkbox" checked={selected.includes(item.value)} onCheckedChange={()=>choose(item.value)} onKeyDown={e=>toggleWithKeyboard(e,item.value)} onKeyUp={e=>toggleWithKeyboard(e,item.value)}><Checkbox.Indicator aria-hidden="true">✓</Checkbox.Indicator></Checkbox.Root>{rowContent(item)}</label>:<button data-picker-row="" className="mg-picker-row" key={item.value} onClick={()=>choose(item.value)} aria-pressed={selected.includes(item.value)}>{rowContent(item)}{selected.includes(item.value)&&<span className="mg-picker-check">✓</span>}</button>)}{!matches.length&&<p className="mg-picker-empty" role="status">{o.emptyLabel||'No matching items'}</p>}</div>
        {o.multiple&&<footer><span role="status">{selected.length} selected{o.selectionSummary&&<small>{o.selectionSummary(selected)}</small>}</span><button className="btn ghost sm" onClick={close}>Done</button></footer>}
      </Popover.Popup>
    </Popover.Positioner></Popover.Portal>
  </Popover.Root>;
}
window.SproutsMessageControls={open(options){this.close();const host=document.createElement('div');options.container.append(host);const reactRoot=createRoot(host);mounted={host,reactRoot};options.anchor.setAttribute('aria-expanded','true');reactRoot.render(<Picker options={options}/>);},close(){if(mounted){mounted.reactRoot.unmount();mounted.host.remove();mounted=null;}}};
