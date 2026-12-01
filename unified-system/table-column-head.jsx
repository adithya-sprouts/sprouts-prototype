import React, {useState} from 'react';
import {Popover} from '@base-ui/react/popover';
const widthsByScope=new Map();
export function useTableColumns(scope,keys){
  const [order,setOrder]=useState(keys),[widths,setWidths]=useState(()=>widthsByScope.get(scope)||{});
  return {order: [...order.filter(k=>keys.includes(k)),...keys.filter(k=>!order.includes(k))],widths,
    resize:(key,width)=>setWidths(old=>{const next={...old,[key]:Math.max(100,Math.min(640,width))};widthsByScope.set(scope,next);return next}),
    move:(key,delta,visibleKeys)=>setOrder(old=>{const current=[...old],at=current.indexOf(key);if(at<0)return old;
      if(typeof delta==='number'){const available=visibleKeys||current,to=available.indexOf(key)+delta;if(to<0||to>=available.length)return old;const target=available[to];current.splice(at,1);current.splice(current.indexOf(target)+(delta>0?1:0),0,key)}
      else{const to=current.indexOf(delta.target);if(to<0)return old;current.splice(at,1);current.splice(current.indexOf(delta.target)+(delta.before?0:1),0,key)}return current;})
  };
}
export function DataColumnHead({column,sort,onSort,required,onHide,onMove,onResize,width,index,total,Icon,TableHead,actions=[]}) {
  const [field,label,icon]=column,active=sort?.key===field,direction=active?sort.direction:null;
  const apply=nextDirection=>onSort({key:field,direction:nextDirection});
  const beginColumnMove=event=>{
    if(event.button!==0)return;
    event.preventDefault();event.stopPropagation();
    const grip=event.currentTarget,source=grip.closest('th'),pointerId=event.pointerId,startX=event.clientX,startY=event.clientY;
    let target=field,before=true,moved=false,ghost=null;
    try{grip.setPointerCapture(pointerId)}catch{}
    const clearTargets=()=>source.closest('table').querySelectorAll('.sx-member-table th.sx-column-drop-before,.sx-member-table th.sx-column-drop-after,.sx-member-table th.sx-column-drop-target').forEach(th=>th.classList.remove('sx-column-drop-before','sx-column-drop-after','sx-column-drop-target'));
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
      if(!th?.dataset.columnField||th.closest('table')!==source.closest('table')||th.dataset.columnField===field){target=field;return;}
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
    if(event.button!==0)return;
    event.preventDefault();event.stopPropagation();
    const th=event.currentTarget.closest('th'),startX=event.clientX,start=th?.getBoundingClientRect().width||width;
    const move=moveEvent=>onResize(field,Math.min(420,start+moveEvent.clientX-startX));
    const end=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',end,{once:true});window.addEventListener('pointercancel',end,{once:true});
  };
  return <TableHead data-column-field={field} className={'sx-member-col-'+field} style={{width,minWidth:width,position:'relative'}} aria-sort={direction==='asc'?'ascending':direction==='desc'?'descending':'none'}>
    <div className="sx-member-head">
      <button type="button" className="sx-column-grip" aria-label={`Reorder ${label} column`} aria-grabbed="false" title={`Drag to reorder ${label} · Alt + arrow keys also work`} onPointerDown={beginColumnMove} onKeyDown={event=>{if(!event.altKey)return;if(event.key==='ArrowLeft'){event.preventDefault();onMove(field,-1)}else if(event.key==='ArrowRight'){event.preventDefault();onMove(field,1)}}}><Icon name="list"/></button>
      <button type="button" className={'sx-sort-head'+(active?' on':'')} onClick={()=>apply(active&&direction==='asc'?'desc':'asc')} aria-label={`Sort by ${label}${active?`, currently ${direction==='asc'?'ascending':'descending'}`:''}`}><Icon name={icon}/><span>{label}</span>{active&&<span className="sx-sort-direction on" aria-hidden="true">{direction==='asc'?'↑':'↓'}</span>}</button>
      <Popover.Root><Popover.Trigger className="sx-column-menu-trigger" aria-label={`${label} column options`}><Icon name="chevD"/></Popover.Trigger><Popover.Portal><Popover.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={12} className="sx-positioner"><Popover.Popup className="pop sx-menu sx-column-menu" data-us-root="" data-segments=""><Popover.Title className="pop-head sx-menu-title">{label}</Popover.Title><Popover.Close className="pop-item" onClick={()=>apply('asc')}><Icon name="sortAZ"/><span>Sort ascending</span>{direction==='asc'&&<span className="rt"><Icon name="check"/></span>}</Popover.Close><Popover.Close className="pop-item" onClick={()=>apply('desc')}><Icon name="sortAZ"/><span>Sort descending</span>{direction==='desc'&&<span className="rt"><Icon name="check"/></span>}</Popover.Close><Popover.Close className="pop-item" disabled={!active} onClick={()=>onSort({key:null,direction:null})}><Icon name="x"/><span>Clear sort</span></Popover.Close><div className="pop-sep"/><Popover.Close className="pop-item" disabled={index===0} onClick={()=>onMove(field,-1)}><Icon name="arrowL"/><span>Move left</span></Popover.Close><Popover.Close className="pop-item" disabled={index===total-1} onClick={()=>onMove(field,1)}><Icon name="arrowR"/><span>Move right</span></Popover.Close>{!required&&<Popover.Close className="pop-item" onClick={()=>onHide(field)}><Icon name="eyeOff"/><span>Hide column</span></Popover.Close>}{actions.length>0&&<div className="pop-sep"/>}{actions.map(action=><Popover.Close key={action.label} className="pop-item" onClick={action.run}><Icon name={action.icon}/><span>{action.label}</span></Popover.Close>)}</Popover.Popup></Popover.Positioner></Popover.Portal></Popover.Root>
      <span className="sx-column-resizer" role="separator" aria-orientation="vertical" aria-label={`Resize ${label} column`} tabIndex="0" onPointerDown={beginResize} onKeyDown={event=>{if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();onResize(field,width+(event.key==='ArrowLeft'?-16:16))}}}/>
    </div>
  </TableHead>;
}
