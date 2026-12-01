/* Shared page-shaped loading states for the primary left navigation. */
(() => {
  const layouts = {
    home:'dashboard', 'get-started':'form', discover:'search', visitors:'table',
    prospects:'table', partners:'table', campaigns:'dashboard', inbox:'split',
    dialer:'split', intelligence:'table', opportunities:'board', agents:'canvas',
    personalization:'form', sources:'cards', settings:'form'
  };
  const labels = {
    home:'Daily Brief', 'get-started':'Get started', discover:'Global Search',
    visitors:'Website Visitors', prospects:'Prospects', partners:'Partners',
    campaigns:'Campaigns', inbox:'Inbox', dialer:'Dialer',
    intelligence:'Account Intelligence', opportunities:'Opportunities',
    agents:'Agents', personalization:'Personalization', sources:'Connectors', settings:'Settings'
  };
  const bone = (width,shape='') => `<span class="nav-bone ${shape}" style="--w:${width}"></span>`;
  const head = (wide=false) => `<div class="nav-skeleton-head"><div class="nav-skeleton-title">${bone(wide?'230px':'170px','h1')}${bone('120px')}</div><div class="nav-skeleton-row">${bone('92px','control')}${bone('34px','circle')}</div></div>`;
  const controls = () => `<div class="nav-skeleton-controls">${bone('100px','control')}${bone('126px','control')}${bone('90px','control')}${bone('180px','control')}</div>`;
  const metrics = (count=3) => `<div class="nav-skeleton-metrics">${Array.from({length:count},()=>`<div class="nav-skeleton-panel nav-skeleton-metric">${bone('80px')}${bone('64px','h1')}${bone('104px','line')}</div>`).join('')}</div>`;
  const table = () => `<div class="nav-skeleton-panel" aria-hidden="true"><div class="nav-skeleton-row header">${bone('18px')}${bone('150px')}${bone('95px')}${bone('85px')}${bone('105px')}</div>${Array.from({length:9},(_,i)=>`<div class="nav-skeleton-row">${bone('18px')}${bone('34px','avatar')}${bone(i%3===0?'140px':'112px')}${bone('88px')}${bone('64px')}${bone('100px')}${bone('70px','grow')}</div>`).join('')}</div>`;
  const cards = (count=6) => `<div class="nav-skeleton-grid">${Array.from({length:count},()=>`<div class="nav-skeleton-panel nav-skeleton-card">${bone('34px','avatar')}${bone('66%','h2')}${bone('90%')}${bone('56%')}${bone('84px','control')}</div>`).join('')}</div>`;
  const board = () => `<div class="nav-skeleton-columns">${Array.from({length:3},()=>`<div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('110px','h2')}${Array.from({length:3},()=>`<div class="nav-skeleton-panel nav-skeleton-card">${bone('72%','h2')}${bone('90%')}${bone('56%')}</div>`).join('')}</div>`).join('')}</div>`;
  const split = () => `<div class="nav-skeleton-split"><div class="nav-skeleton-panel">${Array.from({length:7},()=>`<div class="nav-skeleton-row">${bone('34px','circle')}<div class="nav-skeleton-title">${bone('130px')}${bone('90px','line')}</div></div>`).join('')}</div><div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('210px','h2')}${bone('360px')}${bone('80%')}${bone('65%')}<div class="nav-skeleton-chart"></div>${bone('100%','control')}</div></div>`;
  const form = () => `<div class="nav-skeleton-form"><div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('40%','h2')}${bone('72%')}${bone('100%','control')}${bone('100%','control')}</div><div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('32%','h2')}${bone('85%')}${bone('100%','control')}${bone('100%','control')}${bone('90px','control')}</div></div>`;
  const dashboard = () => `${metrics(3)}<div class="nav-skeleton-grid"><div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('52%','h2')}${bone('90%')}${bone('76%')}<div class="nav-skeleton-chart"></div></div><div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('60%','h2')}${Array.from({length:4},()=>`<div class="nav-skeleton-row">${bone('30px','circle')}${bone('75%')}</div>`).join('')}</div><div class="nav-skeleton-panel pad nav-skeleton-stack">${bone('48%','h2')}${bone('82%')}${bone('64%')}<div class="nav-skeleton-chart"></div></div></div>`;
  const search = () => `<div class="nav-skeleton-hero">${bone('90px')}${bone('68%','h1')}${bone('80%')}<div class="nav-skeleton-search">${bone('74%','h2')}</div><div class="nav-skeleton-controls">${bone('100px','control')}${bone('120px','control')}${bone('90px','control')}</div></div>`;
  const body = layout => ({search,table:()=>`${controls()}${table()}`,dashboard,split,board:()=>`${controls()}${board()}`,cards:()=>`${controls()}${cards()}`,canvas:()=>`${controls()}${cards(3)}<div class="nav-skeleton-panel pad" style="margin-top:16px">${bone('34%','h2')}<div class="nav-skeleton-chart" style="margin-top:18px"></div></div>`,form})[layout]();
  let sequence=0, sizeObserver, liveObserver, refreshFrame, revealTimer;
  const initialPreview=new URLSearchParams(location.search).get('skeleton');
  let previewEnabled=!!layouts[initialPreview];
  function markup(route){
    const layout=layouts[route]; if(!layout)return '';
    return `<section class="nav-skeleton" data-skeleton-route="${route}" role="status" aria-label="Loading ${labels[route]}"><span class="sr-only">Loading ${labels[route]}</span>${layout==='search'?'':head(route==='intelligence')}${body(layout)}</section>`;
  }
  function liveMarkup(route,content){
    const root=content.getBoundingClientRect(),canvasHeight=Math.max(root.height,content.scrollHeight);
    if(root.width<1||root.height<1)return '';
    const surfaces=[],tableSurfaces=[],bones=[],occupied=[],blocked=new Set();
    const clip=(el,rect)=>{
      let left=Math.max(root.left,rect.left),right=Math.min(root.right,rect.right);
      let top=Math.max(root.top,rect.top),bottom=Math.min(root.top+canvasHeight,rect.bottom);
      for(let parent=el.parentElement;parent&&parent!==content;parent=parent.parentElement){
        const style=getComputedStyle(parent),bounds=parent.getBoundingClientRect();
        if(/auto|hidden|scroll|clip/.test(style.overflowX)){left=Math.max(left,bounds.left);right=Math.min(right,bounds.right);}
        if(/auto|hidden|scroll|clip/.test(style.overflowY)){top=Math.max(top,bounds.top);bottom=Math.min(bottom,bounds.bottom);}
      }
      return right-left>3&&bottom-top>3?{left,top,width:right-left,height:bottom-top,right,bottom}:null;
    };
    const box=rect=>`left:${(rect.left-root.left).toFixed(1)}px;top:${(rect.top-root.top).toFixed(1)}px;width:${rect.width.toFixed(1)}px;height:${rect.height.toFixed(1)}px`;
    const visible=(el,style)=>style.display!=='none'&&style.visibility!=='hidden'&&!el.closest('[hidden],[data-nav-skeleton-inert],.sr-only');
    const addBone=(el,rect,kind='text')=>{
      const r=clip(el,rect);if(!r||r.width<18||r.height<5)return;
      if(occupied.some(other=>Math.max(0,Math.min(r.right,other.right)-Math.max(r.left,other.left))*Math.max(0,Math.min(r.bottom,other.bottom)-Math.max(r.top,other.top))>Math.min(r.width*r.height,other.width*other.height)*.48))return;
      occupied.push(r);bones.push(`<span class="nav-live-bone ${kind}" style="${box(r)}"></span>`);
    };
    const tables=[...content.querySelectorAll('table,[role="table"],[role="grid"]')].filter(el=>!el.closest('.nav-skeleton')&&visible(el,getComputedStyle(el)));
    for(const el of content.querySelectorAll('*')){
      if(el.closest('.nav-skeleton,table,[role="table"],[role="grid"]'))continue;
      if([...blocked].some(parent=>parent.contains(el)))continue;
      const style=getComputedStyle(el),r=clip(el,el.getBoundingClientRect());
      if(!r||!visible(el,style))continue;
      const tag=el.tagName.toLowerCase(),area=r.width*r.height;
      const isMedia=/^(img|svg|canvas|video|iframe)$/.test(tag)||(style.backgroundImage!=='none'&&!el.children.length&&area<root.width*canvasHeight*.18);
      if(isMedia){
        if(r.width>=28&&r.height>=28&&area<root.width*canvasHeight*.28){addBone(el,r,'media');blocked.add(el);}
        continue;
      }
      if(tag==='textarea'||tag==='input'&&r.width>250){
        addBone(el,{left:r.left+16,top:r.top+Math.min(18,r.height/2),right:r.left+16+Math.min(180,r.width-32),bottom:r.top+Math.min(28,r.height/2+10),width:Math.min(180,r.width-32),height:10});
        blocked.add(el);continue;
      }
      const isControl=/^(input|select)$/.test(tag)||((tag==='button'||el.getAttribute('role')==='button')&&(r.width<=280&&r.height<=64||area<4000));
      if(isControl){
        const width=Math.min(r.width,Math.max(36,Math.min(148,r.width*.88)));
        addBone(el,{left:r.left,top:r.top+(r.height-Math.min(32,r.height))/2,right:r.left+width,bottom:r.top+(r.height+Math.min(32,r.height))/2,width,height:Math.min(32,r.height)},'control');
        blocked.add(el);continue;
      }
      const painted=style.backgroundColor!=='transparent'&&style.backgroundColor!=='rgba(0, 0, 0, 0)';
      if((painted||style.borderTopStyle!=='none')&&parseFloat(style.borderTopLeftRadius)>=8&&area>7000&&area<root.width*canvasHeight*.75&&surfaces.length<36){
        surfaces.push(`<span class="nav-live-surface" style="${box(r)};border-radius:${style.borderRadius}"></span>`);
      }
      let lines=0;
      for(const child of el.childNodes){
        if(child.nodeType!==Node.TEXT_NODE||!child.textContent.trim())continue;
        const range=document.createRange();range.selectNodeContents(child);
        for(const line of range.getClientRects()){
          if(line.width<28||line.height<6||lines++>=2)continue;
          const heading=/^H[1-6]$/.test(tag),height=heading?18:10,width=Math.min(line.width*.86,heading?320:200);
          addBone(el,{left:line.left,top:line.top+(line.height-height)/2,right:line.left+width,bottom:line.top+(line.height+height)/2,width,height},heading?'heading':'text');
        }
      }
      if(bones.length>1000)break;
    }
    for(const table of tables){
      const tableRect=clip(table,table.getBoundingClientRect());
      if(!tableRect||tableRect.width<120||tableRect.height<60)continue;
      tableSurfaces.push(`<span class="nav-live-table" style="${box(tableRect)}"></span>`);
      let rowCount=0;
      for(const row of table.querySelectorAll('tr,[role="row"]')){
        const rowRect=clip(row,row.getBoundingClientRect());if(!rowRect||rowRect.height<15||rowCount++>24)continue;
        if(rowCount>1)tableSurfaces.push(`<span class="nav-live-divider" style="left:${(tableRect.left-root.left).toFixed(1)}px;top:${(rowRect.top-root.top).toFixed(1)}px;width:${tableRect.width.toFixed(1)}px"></span>`);
        const cells=[...row.children].filter(cell=>/^(TH|TD)$/.test(cell.tagName)||cell.getAttribute('role')==='cell');
        for(let index=0;index<cells.length;index++){
          const cell=cells[index],cellRect=clip(cell,cell.getBoundingClientRect());
          if(!cellRect||cellRect.width<24)continue;
          const header=cell.tagName==='TH',check=cellRect.width<48||/check|select/i.test(cell.className);
          const y=cellRect.top+(cellRect.height-(header?8:10))/2;
          if(check){addBone(cell,{left:cellRect.left+Math.min(12,(cellRect.width-16)/2),top:y-3,right:cellRect.left+Math.min(12,(cellRect.width-16)/2)+16,bottom:y+13,width:16,height:16},'avatar');continue;}
          const identity=!header&&(/company|contact|account|person/i.test(cell.className)||index===1);
          let x=cellRect.left+Math.min(16,cellRect.width*.08);
          if(identity&&cellRect.width>90){addBone(cell,{left:x,top:cellRect.top+(cellRect.height-28)/2,right:x+28,bottom:cellRect.top+(cellRect.height+28)/2,width:28,height:28},'avatar');x+=40;}
          const width=Math.min(160,Math.max(36,(cellRect.right-x)*.58));
          addBone(cell,{left:x,top:y,right:x+width,bottom:y+(header?8:10),width,height:header?8:10});
        }
      }
    }
    if(bones.length<3)return '';
    return `<section class="nav-skeleton nav-skeleton-live" data-skeleton-route="${route}" role="status" aria-label="Loading ${labels[route]}"><span class="sr-only">Loading ${labels[route]}</span><div class="nav-live-geometry" style="min-height:${canvasHeight.toFixed(1)}px" aria-hidden="true">${surfaces.join('')}${tableSurfaces.join('')}${bones.join('')}</div></section>`;
  }
  function clear(immediate=true){
    const content=document.getElementById('content');if(!content)return;
    clearTimeout(revealTimer);
    liveObserver?.disconnect();liveObserver=null;
    if(refreshFrame)cancelAnimationFrame(refreshFrame);refreshFrame=null;
    sizeObserver?.disconnect();sizeObserver=null;
    const overlay=content.querySelector('.nav-skeleton');
    const restore=()=>{
      overlay?.remove();
      content.querySelectorAll('[data-nav-skeleton-inert]').forEach(node=>{node.inert=false;node.removeAttribute('data-nav-skeleton-inert');});
      content.removeAttribute('aria-busy');content.classList.remove('nav-skeleton-revealing');
    };
    if(!immediate&&overlay&&window.matchMedia('(prefers-reduced-motion: reduce)').matches===false){
      overlay.getBoundingClientRect();
      content.classList.add('nav-skeleton-revealing');
      content.querySelectorAll('[data-nav-skeleton-inert]').forEach(node=>node.inert=false);
      revealTimer=setTimeout(restore,300);
    }else restore();
  }
  function show(route){
    const content=document.getElementById('content');if(!content||!layouts[route])return false;
    clear();
    const live=typeof S!=='undefined'&&S.module===route?liveMarkup(route,content):'';
    [...content.children].forEach(node=>{if(!node.inert){node.inert=true;node.setAttribute('data-nav-skeleton-inert','');}});
    content.setAttribute('aria-busy','true');
    content.insertAdjacentHTML('beforeend',live||markup(route));
    let measuredWidth=content.clientWidth;
    const updateSize=()=>{
      content.querySelector('.nav-skeleton')?.classList.toggle('compact',content.clientWidth<620);
      if(previewEnabled&&content.querySelector('.nav-skeleton-live')&&Math.abs(content.clientWidth-measuredWidth)>2&&!refreshFrame){
        measuredWidth=content.clientWidth;
        refreshFrame=requestAnimationFrame(()=>{refreshFrame=null;show(route);});
      }
    };
    updateSize();
    sizeObserver=new ResizeObserver(updateSize);sizeObserver.observe(content);
    liveObserver=new MutationObserver(records=>{
      const changed=records.some(record=>!record.target.closest?.('.nav-skeleton')&&[...record.addedNodes,...record.removedNodes].some(node=>node.nodeType!==1||!node.classList.contains('nav-skeleton')));
      if(!changed||refreshFrame)return;
      refreshFrame=requestAnimationFrame(()=>{
        refreshFrame=null;
        if(content.querySelector('.nav-skeleton')?.dataset.skeletonRoute!==route)return;
        show(route);
        if(!previewEnabled&&content.querySelector('.nav-skeleton-live'))requestAnimationFrame(()=>clear(false));
      });
    });
    liveObserver.observe(content,{childList:true,subtree:true});
    document.querySelectorAll('#navScroll .nv-item').forEach(node=>node.classList.toggle('active',node.getAttribute('onclick')?.includes(`navigate('${route}')`)||false));
    return true;
  }
  function updateSwitch(){
    const control=document.getElementById('navSkeletonSwitch');if(!control)return;
    control.setAttribute('aria-checked',String(previewEnabled));
    control.title=previewEnabled?'Show loaded page':'Show skeleton loaders';
  }
  function updatePreviewUrl(route){
    const url=new URL(location.href);
    if(previewEnabled)url.searchParams.set('skeleton',route);
    else url.searchParams.delete('skeleton');
    history.replaceState(history.state,'',url);
  }
  function togglePreview(){
    previewEnabled=!previewEnabled;
    const route=typeof S==='undefined'?'home':S.module;
    if(previewEnabled)show(route);else clear();
    updateSwitch();updatePreviewUrl(route);
  }
  function navigate(route){
    if(route==='dialer'){clear();goModuleHome(route);return;}
    if(window.SproutsCampaigns?.guardDraftNavigation(()=>navigate(route)))return;
    const openRoute=()=>route==='campaigns'&&typeof goModuleHome==='function'?goModuleHome(route):goModule(route);
    if(!layouts[route]){openRoute();return;}
    if(typeof S!=='undefined'&&S.module===route){openRoute();if(previewEnabled)show(route);return;}
    if(window.SproutsSegments?.guardNavigation(()=>navigate(route)))return;
    const content=document.getElementById('content');
    if(!content){openRoute();return;}
    const turn=++sequence;
    show(route);
    requestAnimationFrame(()=>setTimeout(()=>{
      if(turn!==sequence)return;
      openRoute();
      show(route);
      if(previewEnabled)updatePreviewUrl(route);
      else if(content.querySelector('.nav-skeleton-live'))requestAnimationFrame(()=>clear(false));
    },0));
  }
  window.SproutsNavigationSkeleton={layouts,labels,markup,show,clear,navigate,togglePreview,isPreviewing:()=>previewEnabled};
  updateSwitch();
  if(previewEnabled)requestAnimationFrame(()=>{goModule(initialPreview);show(initialPreview);updateSwitch();});
})();
