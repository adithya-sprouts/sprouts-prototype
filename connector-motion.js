/* Keep connector controls alive during local state changes. No product state
   or action waits for motion; existing SproutsMotion owns overlay entrances. */
window.ConnectorMotion=(()=>{
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const owned=new WeakMap();
  const key=node=>node.nodeType!==1?'':node.id||node.getAttribute('data-cn-key')||
    (node.matches('button,input')?(node.getAttribute('onclick')||node.getAttribute('name')||node.getAttribute('aria-label')||''):'')||
    (node.getAttribute('class')||'').split(/\s+/).find(name=>name&&name!=='sm-tab-group')||'';
  const indicator=node=>node.nodeType===1&&node.classList.contains('sm-tab-indicator');
  const compatible=(a,b)=>a&&a.nodeType===b.nodeType&&(a.nodeType!==1||a.tagName===b.tagName)&&key(a)===key(b);
  function morph(node,next){
    if(node.nodeType!==1){if(node.nodeValue!==next.nodeValue)node.nodeValue=next.nodeValue;return;}
    const oldValue=node.getAttribute('value');
    for(const attr of [...node.attributes]){
      if(!next.hasAttribute(attr.name)&&!(attr.name==='class'&&node.classList.contains('sm-tab-group')))node.removeAttribute(attr.name);
    }
    for(const attr of [...next.attributes]){
      const value=attr.name==='class'&&node.classList.contains('sm-tab-group')?attr.value+' sm-tab-group':attr.value;
      if(node.getAttribute(attr.name)!==value)node.setAttribute(attr.name,value);
    }
    if(node.matches('input')&&oldValue!==next.getAttribute('value'))node.value=next.getAttribute('value')||'';
    if(node.matches('textarea')&&node.textContent!==next.textContent)node.value=next.textContent;
    children(node,next);
  }
  function children(root,next){
    const remaining=[...root.childNodes].filter(n=>!indicator(n));
    let cursor=remaining[0]||root.querySelector?.(':scope > .sm-tab-indicator')||null;
    for(const desired of [...next.childNodes]){
      const id=key(desired);
      let current=id?remaining.find(n=>key(n)===id&&compatible(n,desired)):remaining.find(n=>n===cursor&&compatible(n,desired));
      if(!current){current=desired.cloneNode(true);root.insertBefore(current,cursor);}
      else{
        remaining.splice(remaining.indexOf(current),1);
        if(current!==cursor)root.insertBefore(current,cursor);
        morph(current,desired);
      }
      cursor=current.nextSibling;
      while(cursor&&indicator(cursor))cursor=cursor.nextSibling;
    }
    remaining.forEach(n=>n.remove());
  }
  function update(root,html){
    if(!root)return;
    const template=document.createElement('template');template.innerHTML=html;
    const scrolling=[root,...root.querySelectorAll('*')].filter(n=>n.scrollTop||n.scrollLeft).map(n=>[n,n.scrollTop,n.scrollLeft]);
    const active=document.activeElement;
    children(root,template.content);
    scrolling.forEach(([node,top,left])=>{if(node.isConnected){node.scrollTop=top;node.scrollLeft=left;}});
    // Reordering an existing node can drop focus in some engines.
    if(active?.isConnected&&root.contains(active)&&document.activeElement!==active)active.focus({preventScroll:true});
    window.SproutsMotion?.syncTabs();
  }
  function reveal(node){
    if(!node)return;
    const previous=owned.get(node),opacity=previous?.playState==='running'?getComputedStyle(node).opacity:.7;
    previous?.cancel();
    if(reduced()||!node.animate)return;
    const animation=node.animate([{opacity},{opacity:1}],{duration:160,easing:'cubic-bezier(.4,0,.2,1)'});
    owned.set(node,animation);animation.finished.catch(()=>{});
  }
  // A category change reveals the result surface together, without moving its
  // controls or staggering rows. Repeated choices continue the current motion.
  function library(node){
    if(!node)return;
    const previous=owned.get(node),running=previous?.playState==='running';
    const current=running?getComputedStyle(node):null;
    const from={opacity:current?.opacity??.18,transform:current?.transform??'translateY(8px)'};
    previous?.cancel();
    if(reduced()||!node.animate)return;
    const animation=node.animate([from,{opacity:1,transform:'translateY(0px)'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});
    owned.set(node,animation);
    animation.finished.then(()=>{if(owned.get(node)===animation)owned.delete(node);}).catch(()=>{});
  }
  function resize(card,before){
    if(!card||!before)return;
    owned.get(card)?.cancel();
    const after={height:card.offsetHeight,width:card.offsetWidth};
    if(reduced()||!card.animate||Math.abs(before.height-after.height)+Math.abs(before.width-after.width)<1)return;
    const animation=card.animate([{height:before.height+'px',width:before.width+'px'},{height:after.height+'px',width:after.width+'px'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});
    owned.set(card,animation);animation.finished.catch(()=>{});
  }
  return {update,reveal,library,resize};
})();
