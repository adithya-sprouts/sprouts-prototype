/* Canvas camera and visual layout only. Campaign steps, order and routes remain model-owned. */
window.CampaignCanvas = (() => {
  const DEFAULT_ZOOM = .75;
  const views = new Map();
  const layouts = new Map();
  function attachLayout(canvas,nodes,key,on,camera,paint,fit) {
    const cards=[...nodes.querySelectorAll('.cp-start-node,.cp-canvas-node,.cp-end-node')];
    if(!cards.length)return null;
    let state=layouts.get(key);
    if(!state){let offsets={};try{offsets=JSON.parse(sessionStorage.getItem('cp-canvas-layout:'+key)||'{}');}catch(_){}if(!offsets||typeof offsets!=='object'||Array.isArray(offsets))offsets={};for(const [id,o] of Object.entries(offsets)){if(!o||!Number.isFinite(Number(o.x))||!Number.isFinite(Number(o.y)))delete offsets[id];else offsets[id]={x:Number(o.x),y:Number(o.y)};}state={offsets,past:[],future:[]};layouts.set(key,state);}
    const ids=cards.map((el,i)=>el.dataset.stepRow||(i===0?'start':'end'));
    for(const id of Object.keys(state.offsets))if(!ids.includes(id))delete state.offsets[id];
    const snapshot=()=>JSON.stringify(state.offsets);
    const persist=()=>{try{sessionStorage.setItem('cp-canvas-layout:'+key,snapshot());}catch(_){}};
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.classList.add('cp-layout-links');svg.setAttribute('aria-hidden','true');nodes.prepend(svg);nodes.classList.add('cp-layout-enabled');
    const controls=document.createElement('div');controls.className='cp-layout-tools';controls.setAttribute('aria-label','Canvas layout');controls.innerHTML='<button type="button" data-layout="undo" aria-label="Undo canvas layout" title="Undo layout · Command or Control Z">Undo</button><button type="button" data-layout="redo" aria-label="Redo canvas layout" title="Redo layout · Command or Control Shift Z">Redo</button><button type="button" data-layout="tidy" title="Restore visual sequence layout without changing step order">Tidy</button>';canvas.append(controls);
    const map=document.createElement('div');map.className='cp-minimap';
    const mapToggle=document.createElement('button');mapToggle.type='button';mapToggle.className='cp-minimap-toggle';mapToggle.setAttribute('aria-label','Toggle campaign minimap');mapToggle.innerHTML='Minimap <svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const mapBody=document.createElement('button');mapBody.type='button';mapBody.className='cp-minimap-body';mapBody.setAttribute('aria-label','Navigate campaign minimap. Click to navigate or press Enter to fit the sequence.');mapBody.append(document.createElementNS('http://www.w3.org/2000/svg','svg'));map.append(mapToggle);map.append(mapBody);canvas.append(map);mapBody.hidden=canvas.clientWidth<360;mapToggle.setAttribute('aria-expanded',String(!mapBody.hidden));
    on(mapToggle,'click',e=>{e.preventDefault();e.stopPropagation();mapBody.hidden=!mapBody.hidden;mapToggle.setAttribute('aria-expanded',String(!mapBody.hidden));});
    let rects=[],bounds={left:0,top:0,width:424,height:500},drag=null;
    function record(before){if(before===snapshot())return;state.past.push(before);if(state.past.length>50)state.past.shift();state.future=[];persist();update();}
    function history(direction){const from=direction==='undo'?state.past:state.future,to=direction==='undo'?state.future:state.past;if(!from.length)return;to.push(snapshot());state.offsets=JSON.parse(from.pop());persist();update();paint();}
    function position(el,id){const o=state.offsets[id]||{x:0,y:0};return {id,el,x:el.offsetLeft+(Number(o.x)||0),y:el.offsetTop+(Number(o.y)||0),w:el.offsetWidth,h:el.offsetHeight};}
    const branchGroups=[...nodes.querySelectorAll('.cp-condition-branches')];
    let branchRects=[];
    const branchOffset=branch=>branch==='yes'?.32:branch==='no'?.68:.5;
    function pointPath(a,b,branch,lane){
      const x1=a.x+a.w*branchOffset(branch),y1=a.y+a.h,x2=b.x+b.w/2,y2=b.y;
      const bend=Math.max(32,Math.abs(y2-y1)/2);
      const path=lane===undefined
        ? `M ${x1} ${y1} C ${x1} ${y1+bend}, ${x2} ${y2-bend}, ${x2} ${y2}`
        : `M ${x1} ${y1} C ${x1} ${y1+26}, ${lane} ${y1+8}, ${lane} ${y1+34} L ${lane} ${y2-34} C ${lane} ${y2-8}, ${x2} ${y2-28}, ${x2} ${y2}`;
      return `<path ${branch?'data-branch="'+branch+'"':''} d="${path}"/>`;
    }
    function update(){
      cards.forEach((el,i)=>{const o=state.offsets[ids[i]];el.style.transform=o?`translate(${Number(o.x)||0}px,${Number(o.y)||0}px)`:'';});
      rects=cards.map((el,i)=>position(el,ids[i]));
      const branches=new Map();
      branchRects=branchGroups.flatMap(group=>{
        const offset=state.offsets[group.dataset.conditionId]||{x:0,y:0};
        group.style.transform=`translate(${offset.x}px,${offset.y}px)`;
        const entries=[...group.querySelectorAll('.cp-branch-node')].map(el=>[el.dataset.branch,{
          el,x:group.offsetLeft+el.offsetLeft+offset.x,y:group.offsetTop+el.offsetTop+offset.y,w:el.offsetWidth,h:el.offsetHeight
        }]);
        branches.set(group.dataset.conditionId,Object.fromEntries(entries));
        return entries.map(([,rect])=>rect);
      });
      const allRects=[...rects,...branchRects];
      const left=Math.min(0,...allRects.map(r=>r.x)),right=Math.max(424,...allRects.map(r=>r.x+r.w));
      const top=Math.min(0,...allRects.map(r=>r.y))-32,bottom=Math.max(...allRects.map(r=>r.y+r.h))+64;
      const lanes={yes:[],no:[]};
      let minX=left,maxX=right;
      svg.innerHTML=rects.slice(0,-1).map((a,i)=>{
        if(a.el.dataset.channel!=='Condition')return pointPath(a,rects[i+1]);
        return [['yes',a.el.dataset.routeYes],['no',a.el.dataset.routeNo]].map(([branch,route])=>{
          const branchNode=branches.get(a.id)?.[branch];
          const split=branchNode?pointPath(a,branchNode,branch):'';
          const from=branchNode||a;
          const j=route==='Next step'?i+1:route==='Exit campaign'?rects.length-1:rects.findIndex(r=>r.id===route);
          if(j<=i)return split;
          const target=rects[j];
          if(j===i+1)return split+pointPath(from,target,branch);
          // Route jumps around intervening steps so the curve never implies they are on this path.
          const occupied=lanes[branch];
          const available=occupied.findIndex(last=>last<=i);
          const slot=available<0?occupied.length:available;
          occupied[slot]=j;
          const lane=branch==='yes'?left-24-slot*16:right+24+slot*16;
          minX=Math.min(minX,lane);
          maxX=Math.max(maxX,lane);
          return split+pointPath(from,target,branch,lane);
        }).join('');
      }).join('');
      bounds={left:minX-32,top,width:maxX-minX+64,height:bottom-top};
      [...nodes.querySelectorAll('.cp-node-connector')].forEach((el,i)=>{
        const a=rects[i],b=rects[i+1];
        if(!a||!b)return;
        const branchPair=branches.get(a.id);
        const previousBottom=branchPair?Math.max(...Object.values(branchPair).map(r=>r.y+r.h)):a.y+a.h;
        const x=(a.x+a.w/2+b.x+b.w/2)/2,y=(previousBottom+b.y)/2;
        el.style.transform=`translate(${x-el.offsetLeft}px,${y-el.offsetTop-el.offsetHeight/2}px)`;
      });
      controls.querySelector('[data-layout=undo]').disabled=!state.past.length;controls.querySelector('[data-layout=redo]').disabled=!state.future.length;controls.querySelector('[data-layout=tidy]').disabled=!Object.values(state.offsets).some(o=>o.x||o.y);
      paintMap();
    }
    function paintMap(){const v=mapBody.querySelector('svg');v.setAttribute('viewBox',`${bounds.left} ${bounds.top} ${bounds.width} ${bounds.height}`);v.innerHTML=[...rects,...branchRects].map(r=>`<rect data-node="true" data-selected="${r.el.getAttribute('aria-current')==='true'}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="12"/>`).join('')+`<rect class="cp-mini-viewport" x="${-camera.x/camera.z}" y="${-camera.y/camera.z}" width="${canvas.clientWidth/camera.z}" height="${canvas.clientHeight/camera.z}"/>`;}
    cards.forEach((el,i)=>{
      if(!el.classList.contains('cp-canvas-node'))return;
      const handle=document.createElement('button');handle.type='button';handle.className='cp-node-drag';handle.setAttribute('aria-label','Move step '+i+' on canvas. Drag or use arrow keys. Step order stays unchanged.');handle.innerHTML='<svg class="ic sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="9" cy="5" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="19" r="1"/></svg>';el.append(handle);
      const portIn=document.createElement('span');portIn.className='cp-layout-port is-in';portIn.setAttribute('aria-hidden','true');el.append(portIn);
      for(const branch of el.dataset.channel==='Condition'?['yes','no']:['next']){
        const port=document.createElement('button');
        const label=branch==='next'?'Configure step':`Configure ${branch==='yes'?'If':'Else'} destination`;
        port.type='button';port.className='cp-layout-port is-out';port.dataset.cp='edit-step';port.dataset.id=ids[i];port.dataset.branch=branch;
        port.style.left=`calc(${branchOffset(branch)*100}% - 5px)`;
        port.setAttribute('aria-label',label);port.title=label;el.append(port);
      }
      on(handle,'pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();const o=state.offsets[ids[i]]||{x:0,y:0};drag={id:ids[i],pointer:e.pointerId,x:e.clientX,y:e.clientY,origin:{...o},before:snapshot()};handle.setPointerCapture(e.pointerId);handle.focus({preventScroll:true});});
      on(handle,'pointermove',e=>{if(!drag||drag.pointer!==e.pointerId)return;e.preventDefault();e.stopPropagation();state.offsets[drag.id]={x:drag.origin.x+(e.clientX-drag.x)/camera.z,y:drag.origin.y+(e.clientY-drag.y)/camera.z};update();});
      const finish=e=>{if(!drag||drag.pointer!==e.pointerId)return;e.stopPropagation();const before=drag.before;drag=null;record(before);};on(handle,'pointerup',finish);on(handle,'pointercancel',e=>{if(!drag||drag.pointer!==e.pointerId)return;state.offsets=JSON.parse(drag.before);drag=null;update();});on(handle,'lostpointercapture',finish);
      on(handle,'click',e=>{e.preventDefault();e.stopPropagation();});on(handle,'dragstart',e=>{e.preventDefault();e.stopPropagation();});
      on(handle,'keydown',e=>{if(e.key==='Escape'&&drag){e.preventDefault();e.stopPropagation();state.offsets=JSON.parse(drag.before);drag=null;update();return;}if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();const before=snapshot(),o=state.offsets[ids[i]]||{x:0,y:0},n=e.shiftKey?40:8;state.offsets[ids[i]]={x:o.x+(e.key==='ArrowRight'?n:e.key==='ArrowLeft'?-n:0),y:o.y+(e.key==='ArrowDown'?n:e.key==='ArrowUp'?-n:0)};record(before);});
    });
    on(controls,'click',e=>{const action=e.target.closest('[data-layout]')?.dataset.layout;if(!action)return;e.stopPropagation();if(action==='tidy'){const before=snapshot();state.offsets={};record(before);fit();}else history(action);});
    on(mapBody,'click',e=>{e.preventDefault();e.stopPropagation();if(e.detail===0){fit();return;}const svgMap=mapBody.querySelector('svg'),point=svgMap.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const matrix=svgMap.getScreenCTM();if(!matrix)return;const p=point.matrixTransform(matrix.inverse());camera.initialFit=false;camera.x=canvas.clientWidth/2-p.x*camera.z;camera.y=canvas.clientHeight/2-p.y*camera.z;paint();});
    let mapPointer=null;
    function navigateMap(e){const svgMap=mapBody.querySelector('svg'),matrix=svgMap.getScreenCTM();if(!matrix)return;const point=svgMap.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(matrix.inverse());camera.initialFit=false;camera.x=canvas.clientWidth/2-p.x*camera.z;camera.y=canvas.clientHeight/2-p.y*camera.z;paint();}
    on(mapBody,'pointerdown',e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();mapPointer=e.pointerId;mapBody.setPointerCapture(e.pointerId);navigateMap(e);});
    on(mapBody,'pointermove',e=>{if(mapPointer!==e.pointerId)return;e.preventDefault();e.stopPropagation();navigateMap(e);});
    on(mapBody,'pointerup',()=>{mapPointer=null;});on(mapBody,'pointercancel',()=>{mapPointer=null;});on(mapBody,'lostpointercapture',()=>{mapPointer=null;});
    update();return {paint:paintMap,update,history,bounds:()=>bounds,dispose(){controls.remove();map.remove();}};
  }
  function attach(canvas, key) {
    const nodes=canvas.querySelector('.cp-canvas-nodes'), wrap=canvas.parentElement;
    const abort=new AbortController(), signal=abort.signal;
    const on=(el,type,fn,opts={})=>el.addEventListener(type,fn,{...opts,signal});
    const initialZoom=Math.min(DEFAULT_ZOOM,Math.max(.15,(canvas.clientWidth-32)/360));
    const camera=views.get(key)||{x:(canvas.clientWidth-424*initialZoom)/2,y:0,z:initialZoom,initialFit:true};
    if(Number.isFinite(camera.width))camera.x+=(canvas.clientWidth-camera.width)/2;
    camera.width=canvas.clientWidth;
    views.set(key,camera);
    let space=false,hover=false,pan=null,suppressClick=false,disposed=false,layout=null;
    const editable=el=>el?.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]');
    const active=()=>canvas.isConnected&&!document.querySelector('dialog[open]')&&(hover||canvas.contains(document.activeElement));
    canvas.classList.add('cp-navigable');canvas.tabIndex=0;
    on(canvas,'blur',()=>canvas.classList.remove('cp-pan-focus'));
    canvas.setAttribute('aria-label','Campaign canvas. Scroll to pan. Command or Control plus scroll to zoom. Hold Space and drag to pan. Plus and minus zoom, Shift 1 fits the flow, Shift 0 resets.');
    nodes.style.zoom='';
    const toolbar=wrap.querySelector('.cp-zoom');
    const hint=document.createElement('span');hint.className='cp-canvas-help';hint.textContent='Scroll to pan · ⌘ / Ctrl + scroll to zoom · Space + drag to pan';wrap.append(hint);
    const fitButton=document.createElement('button');fitButton.type='button';fitButton.className='btn ghost sm';fitButton.dataset.cp='zoom-fit';fitButton.textContent='Fit';fitButton.setAttribute('aria-label','Fit campaign sequence to canvas');toolbar.append(fitButton);
    toolbar.querySelector('[data-cp="zoom-in"]').setAttribute('aria-label','Zoom in');toolbar.querySelector('[data-cp="zoom-out"]').setAttribute('aria-label','Zoom out');
    const glow=document.createElement('div');glow.className='cp-grid-hover';glow.setAttribute('aria-hidden','true');canvas.prepend(glow);
    function paint(){
      nodes.style.transform=`translate(${camera.x}px,${camera.y}px) scale(${camera.z})`;
      canvas.style.setProperty('--cp-grid-size',`${24*camera.z}px`);
      canvas.style.setProperty('--cp-grid-x',`${camera.x}px`);canvas.style.setProperty('--cp-grid-y',`${camera.y}px`);
      layout?.paint();
      toolbar.querySelector('output').textContent=Math.round(camera.z*100)+'%';
      toolbar.querySelector('[data-cp="zoom-in"]').disabled=camera.z>=3;
      toolbar.querySelector('[data-cp="zoom-out"]').disabled=camera.z<=.15;
    }
    // Keep the selected step beside its inspector without resetting manual zoom.
    const selected=canvas.querySelector('.cp-canvas-node[aria-current="true"],.cp-start-node[aria-current="true"]');
    const selection=selected?(selected.dataset.stepRow||'start'):null;
    const selectionChanged=camera.selection!==selection;
    camera.selection=selection;
    function revealSelection(){
      if(!selected||!canvas.clientWidth||!canvas.clientHeight)return;
      const viewport=canvas.getBoundingClientRect(),rect=selected.getBoundingClientRect(),margin=24;
      let dx=0,dy=0;
      if(rect.width>viewport.width-margin*2)dx=viewport.left+viewport.width/2-(rect.left+rect.width/2);
      else if(rect.left<viewport.left+margin)dx=viewport.left+margin-rect.left;
      else if(rect.right>viewport.right-margin)dx=viewport.right-margin-rect.right;
      if(rect.height>viewport.height-margin*2)dy=viewport.top+margin-rect.top;
      else if(rect.top<viewport.top+margin)dy=viewport.top+margin-rect.top;
      else if(rect.bottom>viewport.bottom-margin)dy=viewport.bottom-margin-rect.bottom;
      if(dx||dy){camera.x+=dx;camera.y+=dy;paint();}
    }
    function zoomTo(value,x=canvas.clientWidth/2,y=canvas.clientHeight/2){
      camera.initialFit=false;
      const z=Math.max(.15,Math.min(3,value)),ratio=z/camera.z;
      camera.x=x-(x-camera.x)*ratio;camera.y=y-(y-camera.y)*ratio;camera.z=z;paint();
    }
    function revealBranches(id) {
      const branchGroup=[...nodes.querySelectorAll('.cp-condition-branches')].find(group=>group.dataset.conditionId===id);
      const condition=branchGroup?.previousElementSibling;
      if(!condition)return;
      const viewport=canvas.getBoundingClientRect();
      const head=condition.getBoundingClientRect(), branches=branchGroup.getBoundingClientRect();
      const x=(Math.min(head.left,branches.left)-viewport.left-camera.x)/camera.z;
      const y=(head.top-viewport.top-camera.y)/camera.z;
      const width=(Math.max(head.right,branches.right)-Math.min(head.left,branches.left))/camera.z;
      const height=(branches.bottom-head.top)/camera.z;
      const inset=52;
      camera.initialFit=false;
      camera.z=Math.max(.15,Math.min(Math.max(camera.z,DEFAULT_ZOOM),(canvas.clientWidth-32)/width,(canvas.clientHeight-inset*2)/height));
      camera.x=(canvas.clientWidth-width*camera.z)/2-x*camera.z;
      camera.y=Math.max(inset,(canvas.clientHeight-height*camera.z)/2)-y*camera.z;
      paint();
    }
    function reset(){camera.initialFit=false;camera.z=DEFAULT_ZOOM;camera.x=(canvas.clientWidth-424*DEFAULT_ZOOM)/2;camera.y=0;paint();}
    function fitFlow(){
      camera.initialFit=false;
      const b=layout?.bounds()||{left:0,top:0,width:424,height:nodes.offsetHeight};
      camera.z=Math.max(.15,Math.min(1,(canvas.clientWidth-64)/b.width,(canvas.clientHeight-80)/b.height));
      camera.x=(canvas.clientWidth-b.width*camera.z)/2-b.left*camera.z;camera.y=24-b.top*camera.z;paint();
    }
    function cursor(){canvas.classList.toggle('cp-pan-ready',space);canvas.classList.toggle('cp-panning',!!pan);}
    function end(){if(pan){const id=pan.id;pan=null;if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}cursor();}
    function clear(){space=false;end();}
    on(canvas,'pointerenter',()=>{hover=true;});on(canvas,'pointerleave',()=>{hover=false;glow.classList.remove('is-active');});
    on(canvas,'pointermove',e=>{if(e.pointerType==='touch'||pan||e.target.closest('.cp-minimap,.cp-layout-tools'))return;const r=canvas.getBoundingClientRect();canvas.style.setProperty('--cp-hover-x',`${e.clientX-r.left}px`);canvas.style.setProperty('--cp-hover-y',`${e.clientY-r.top}px`);glow.classList.add('is-active');});
    on(canvas,'wheel',e=>{
      camera.initialFit=false;
      e.preventDefault();const box=canvas.getBoundingClientRect();
      const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
      const delta=e.deltaY*unit;
      if(e.metaKey||e.ctrlKey){
        zoomTo(camera.z*Math.exp(-Math.max(-150,Math.min(150,delta))*.002),e.clientX-box.left,e.clientY-box.top);
      }else{
        camera.x-=(e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX)*unit;
        if(!e.shiftKey||e.deltaX)camera.y-=delta;
        paint();
      }
    },{passive:false});
    on(document,'keydown',e=>{
      if(editable(e.target)||document.querySelector('dialog[open]'))return;
      if(e.code==='Space'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&canvas.isConnected){
        if(e.target.closest('button,[role="button"],a[href],summary'))return;
        if(active())e.preventDefault();space=true;cursor();return;
      }
      if(!active())return;
      if(e.key==='Escape'){clear();return;}
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();layout?.history(e.shiftKey?'redo':'undo');return;}
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      if(['+','=','-'].includes(e.key)){e.preventDefault();zoomTo(camera.z+(e.key==='-'?-.15:.15));}
      if(e.shiftKey&&e.code==='Digit1'){e.preventDefault();fitFlow();}
      if(e.shiftKey&&e.code==='Digit0'){e.preventDefault();reset();}
      if(e.target===canvas&&e.key.startsWith('Arrow')){camera.initialFit=false;e.preventDefault();camera.x+=e.key==='ArrowLeft'?40:e.key==='ArrowRight'?-40:0;camera.y+=e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0;paint();}
    });
    on(document,'keyup',e=>{if(e.code==='Space')clear();});
    on(window,'blur',clear);on(document,'visibilitychange',()=>{if(document.hidden)clear();});
    on(canvas,'pointerdown',e=>{
      if(e.target.closest('.cp-node-drag,.cp-minimap,.cp-layout-tools'))return;
      suppressClick=false;
      // Space may be pressed before the pointer enters the canvas.
      if((e.button!==0||!space)&&e.button!==1)return;
      e.preventDefault();e.stopImmediatePropagation();
      camera.initialFit=false;
      pan={id:e.pointerId,x:e.clientX,y:e.clientY,originX:camera.x,originY:camera.y};
      if(document.activeElement!==canvas)canvas.classList.add('cp-pan-focus');
      suppressClick=true;canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);cursor();
    },{capture:true});
    on(canvas,'pointermove',e=>{if(!pan||e.pointerId!==pan.id)return;e.preventDefault();camera.x=pan.originX+e.clientX-pan.x;camera.y=pan.originY+e.clientY-pan.y;paint();});
    on(canvas,'pointerup',end);on(canvas,'pointercancel',clear);on(canvas,'lostpointercapture',end);
    on(canvas,'click',e=>{if(suppressClick||space){e.preventDefault();e.stopImmediatePropagation();suppressClick=false;}},{capture:true});
    on(canvas,'auxclick',e=>{if(e.button===1)e.preventDefault();});
    on(canvas,'dragstart',e=>{if(space||pan){e.preventDefault();e.stopImmediatePropagation();}},{capture:true});
    on(toolbar,'click',e=>{
      const action=e.target.closest('[data-cp]')?.dataset.cp;
      if(!['zoom-in','zoom-out','zoom-reset','zoom-fit'].includes(action))return;
      e.preventDefault();e.stopPropagation();
      if(action==='zoom-fit')fitFlow();else if(action==='zoom-reset')reset();else zoomTo(Math.round((camera.z+(action==='zoom-in'?.15:-.15))*100)/100);
    });
    let width=canvas.clientWidth;
    const resize=new ResizeObserver(()=>{
      if(camera.initialFit){camera.z=Math.min(DEFAULT_ZOOM,Math.max(.15,(canvas.clientWidth-32)/360));camera.x=(canvas.clientWidth-424*camera.z)/2;}
      else camera.x+=(canvas.clientWidth-width)/2;
      const changed=width!==canvas.clientWidth;
      width=canvas.clientWidth;camera.width=width;paint();
      if(changed){layout?.update();revealSelection();}
    });resize.observe(canvas);
    function dispose(){if(disposed)return;disposed=true;clear();abort.abort();resize.disconnect();removed.disconnect();layout?.dispose();}
    const removed=new MutationObserver(()=>{if(!canvas.isConnected)dispose();});removed.observe(document.body,{childList:true,subtree:true});
    layout=attachLayout(canvas,nodes,key,on,camera,paint,fitFlow);
    paint();if(selectionChanged)revealSelection();return {dispose,revealBranches};
  }
  return {attach};
})();
