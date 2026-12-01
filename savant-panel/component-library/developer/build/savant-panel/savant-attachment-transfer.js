/* A visual handoff only: the composer and conversation keep ownership of files,
   controls, focus and layout. Nothing here delays submission or revokes URLs. */
(() => {
  'use strict';
  const duration=420,stagger=14;
  const properties=['display','position','inset','top','left','right','bottom','box-sizing','width','height','min-width','min-height','max-width','max-height','padding','gap','flex','flex-direction','align-items','justify-content','overflow','background','color','border','border-radius','box-shadow','object-fit','object-position','font','text-align'];
  function snapshot(source){
    const clone=source.cloneNode(true);
    const originals=[source,...source.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
    originals.forEach((node,index)=>{
      const copy=copies[index],style=getComputedStyle(node);
      properties.forEach(property=>copy.style.setProperty(property,style.getPropertyValue(property)));
      copy.removeAttribute('id');copy.removeAttribute('title');copy.removeAttribute('data-tooltip');
      copy.style.animation='none';copy.style.transition='none';
    });
    clone.querySelectorAll('.sv-attachment-type,.input-attachment-remove').forEach(node=>node.remove());
    Object.assign(clone.style,{position:'relative',inset:'auto',width:'100%',height:'100%',minWidth:'0',minHeight:'0',maxWidth:'none',maxHeight:'none',margin:'0',transform:'none',opacity:'1'});
    return clone;
  }
  function create(input,conversation,topbar){
    let entries=[],frame=0,running=false,prepared=[];
    function cancel(){
      cancelAnimationFrame(frame);frame=0;running=false;
      entries.forEach(entry=>{entry.ghost?.remove();if(entry.target)entry.target.style.opacity=entry.opacity;});
      prepared.forEach(node=>delete node.dataset.attachmentSending);
      entries=[];prepared=[];
    }
    function prepare(files){
      cancel();
      if(document.hidden||!conversation.getClientRects().length)return;
      const ids=new Set(files.filter(file=>!file.text).map(file=>String(file.id)));
      const strip=input.querySelector('#input-attachments');if(!strip)return;
      const bounds=strip.getBoundingClientRect();
      for(const node of strip.children){
        if(!ids.has(node.dataset.attachmentId))continue;
        // The transfer replaces removal presence, including offscreen strip items.
        node.dataset.attachmentSending='true';prepared.push(node);
        const visual=node.querySelector('.sv-attachment-cover,.input-attachment-art');if(!visual)continue;
        const rect=visual.getBoundingClientRect();
        const visible=rect.width&&rect.height&&rect.left>=bounds.left-1&&rect.right<=bounds.right+1&&rect.top>=0&&rect.bottom<=innerHeight;
        entries.push({id:node.dataset.attachmentId,rect,visual:visible?snapshot(visual):null});
      }
    }
    function play(row){
      if(!row||!entries.length){cancel();return;}
      const cards=[...row.querySelectorAll('.panel-sent-attachments > [data-attachment-id]')];
      entries=entries.filter(entry=>{
        const target=cards.find(card=>card.dataset.attachmentId===entry.id);
        if(!target)return false;
        entry.target=target;entry.opacity=target.style.opacity;target.style.opacity='0';
        if(!entry.visual)return true;
        const ghost=document.createElement('div');ghost.className='savant-attachment-flight';ghost.inert=true;ghost.setAttribute('aria-hidden','true');
        Object.assign(ghost.style,{position:'fixed',left:'0',top:'0',width:entry.rect.width+'px',height:entry.rect.height+'px',zIndex:'60',pointerEvents:'none',transformOrigin:'0 0',borderRadius:'10px',overflow:'hidden',willChange:'transform',transform:`translate3d(${entry.rect.left}px,${entry.rect.top}px,0)`});
        ghost.append(entry.visual);document.body.append(ghost);entry.ghost=ghost;target.style.opacity='0';return true;
      });
      if(!entries.length){cancel();return;}
      running=true;const start=performance.now();
      function tick(now){
        if(!running)return;
        if(document.hidden||!conversation.getClientRects().length||entries.some(entry=>!entry.target.isConnected)){cancel();return;}
        // Read every destination before any style writes. The shell/scroll owners
        // may still be moving it; an old endpoint would land in empty space.
        const destinations=entries.map(entry=>{
          const target=entry.target.querySelector('.sv-attachment-cover,img')||entry.target;
          return target.getBoundingClientRect();
        });
        const pane=conversation.getBoundingClientRect();
        let finished=true;
        entries.forEach((entry,index)=>{
          const p=Math.min(1,Math.max(0,(now-start-Math.min(index,3)*stagger)/(entry.ghost?duration:200)));
          if(!entry.ghost){entry.target.style.opacity=String(p);if(p<1)finished=false;return;}
          const eased=1-Math.pow(1-p,3),to=destinations[index],from=entry.rect;
          if(to.top<pane.top||to.bottom>pane.bottom||to.left<pane.left||to.right>pane.right){entry.ghost.style.opacity='0';entry.target.style.opacity=entry.opacity;return;}
          const x=from.left+(to.left-from.left)*eased,y=from.top+(to.top-from.top)*eased;
          const sx=1+(to.width/from.width-1)*eased,sy=1+(to.height/from.height-1)*eased;
          entry.ghost.style.transform=`translate3d(${x}px,${y}px,0) scale(${sx},${sy})`;
          const reveal=Math.max(0,(p-.82)/.18);
          entry.ghost.style.opacity=String(1-reveal);entry.target.style.opacity=String(reveal);
          if(p<1)finished=false;
        });
        if(finished)cancel();else frame=requestAnimationFrame(tick);
      }
      frame=requestAnimationFrame(tick);
    }
    // Initial synchronous send renders happen before play(). Later rerenders,
    // user navigation or layout interruptions settle immediately and reveal files.
    topbar.addEventListener('savant-before-render',()=>{if(running)cancel();});
    ['pagehide','hashchange','resize'].forEach(type=>window.addEventListener(type,cancel));
    document.addEventListener('savant-spatial-change',cancel);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
    document.addEventListener('pointerdown',()=>{if(running)cancel();},{passive:true});
    conversation.addEventListener('focusin',event=>{if(running&&entries.some(entry=>entry.target===event.target||entry.target.contains(event.target)))cancel();});
    conversation.addEventListener('wheel',()=>{if(running)cancel();},{passive:true});
    return {prepare,play,cancel};
  }
  window.SavantAttachmentTransfer={create};
})();
