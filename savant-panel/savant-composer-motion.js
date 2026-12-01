/* Short, interruptible layout/presence transitions for the custom composer. */
(() => {
  const ease='cubic-bezier(.16,1,.3,1)',duration=240;
  function create(composer){
    const animations=new Set(),layouts=new Set(),ghosts=new Set();
    const motionPreference=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
    let depth=0,suspended=0,frame=0,follow=false,releaseFollow=()=>{};
    const pane=()=>composer.closest('#topbar-frame')?.querySelector('#topbar-conversation');
    const enabled=()=>!motionPreference?.matches&&!suspended&&composer.getClientRects().length&&typeof composer.animate==='function';
    function animate(node,keys,options={},done){
      const animation=node.animate(keys,{duration,easing:ease,...options});animations.add(animation);
      const finish=()=>{animations.delete(animation);layouts.delete(animation);done?.();};
      animation.onfinish=finish;animation.oncancel=finish;return animation;
    }
    function stopLayout(){releaseFollow();releaseFollow=()=>{};cancelAnimationFrame(frame);frame=0;for(const animation of [...layouts])animation.cancel();}
    function cancel(){releaseFollow();releaseFollow=()=>{};cancelAnimationFrame(frame);frame=0;for(const animation of [...animations])animation.cancel();for(const ghost of ghosts)ghost.remove();ghosts.clear();}
    function capture(){
      const rect=composer.getBoundingClientRect(),scale=rect.width/(composer.offsetWidth||rect.width)||1;
      const children=[...composer.children,...composer.querySelectorAll('.input-attachment,.si-merged .input-bottom > *,.si-session-dock > *')].filter(el=>!el.matches('.savant-idle-wash,.si-mode-ghost,input[type=file]')&&el.getClientRects().length);
      return {height:rect.height/scale,positions:new Map(children.map(el=>{const r=el.getBoundingClientRect();return [el,{x:(r.left-rect.left)/scale,y:(r.top-rect.top)/scale,width:r.width/scale,height:r.height/scale,clipPath:el.id==='input-message'&&typeof getComputedStyle==='function'?getComputedStyle(el).clipPath:'none'}];}))};
    }
    function change(callback){
      if(depth||!enabled())return callback();
      const before=capture(),conversation=pane();
      follow=!!conversation&&conversation.scrollHeight-conversation.scrollTop-conversation.clientHeight<72;
      stopLayout();depth++;
      try{callback();}finally{depth--;}
      const after=capture();
      if(Math.abs(before.height-after.height)>.5)layouts.add(animate(composer,[{height:before.height+'px',overflow:'clip'},{height:after.height+'px',overflow:'clip'}]));
      const toolbarTop=snapshot=>{
        const controls=[...snapshot.positions].filter(([el])=>el.id==='input-add'||el.id==='input-send'||el.classList.contains('input-plan')||el.hasAttribute?.('data-input-mode'));
        return controls.length?Math.min(...controls.map(([,pos])=>pos.y)):null;
      };
      const merged=!!composer.closest('.si-merged');
      const expanded=merged&&composer.classList.contains('si-expanded')&&!composer.classList.contains('is-dictating');
      for(const [el,pos] of after.positions){
        const old=before.positions.get(el)||(el.id==='input-dictation'?{x:pos.x,y:pos.y+before.height-after.height}:null);
        if(el.id==='input-message'&&merged&&(!old||Math.abs(old.width-pos.width)>.5||Math.abs(old.height-pos.height)>.5||(old.clipPath&&old.clipPath!=='none'))){
          // A resized textarea already contains the final wrapped text. Moving
          // that whole box to the old compact lane would paint through buttons.
          // Reveal it above the moving toolbar instead; clipping never changes
          // grid geometry, so toolbar FLIP remains the only position owner.
          const fromTop=toolbarTop(before),toTop=toolbarTop(after);
          if(expanded&&fromTop!==null&&toTop!==null){
            const gap=Math.max(0,toTop-pos.y-pos.height);
            const bottom=Math.max(0,pos.height-(fromTop-pos.y-gap));
            if(bottom>.5)layouts.add(animate(el,[{clipPath:`inset(0px 0px ${bottom}px 0px)`},{clipPath:'inset(0px 0px 0px 0px)'}]));
          }
          // On return to the compact lane, final x/width already avoid the
          // toolbar. Translating from the old full-width origin would not.
          continue;
        }
        if(!old)continue;
        // The attachment strip itself and its items cannot both translate.
        if(el.classList.contains('input-attachments')||(composer.closest('.si-merged')&&(el.classList.contains('input-bottom')||el.classList.contains('si-session-dock'))))continue;
        const x=old.x-pos.x,y=old.y-pos.y;
        if(Math.abs(x)+Math.abs(y)>.5)layouts.add(animate(el,[{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}]));
      }
      let lastScroll=conversation?.scrollTop||0;
      const onScroll=()=>{if(conversation.scrollTop<lastScroll-1)follow=false;lastScroll=conversation.scrollTop;};
      if(conversation){conversation.addEventListener('scroll',onScroll,{passive:true});releaseFollow=()=>conversation.removeEventListener('scroll',onScroll);}
      const started=performance.now();
      const tick=now=>{if(follow&&conversation){conversation.scrollTop=conversation.scrollHeight;lastScroll=conversation.scrollTop;}if(now-started<duration)frame=requestAnimationFrame(tick);else{frame=0;releaseFollow();releaseFollow=()=>{};}};
      if(conversation)frame=requestAnimationFrame(tick);
    }
    function enter(node){
      if(!enabled())return;
      animate(node,[{opacity:0},{opacity:1}]);
      const visual=node.querySelector('.input-attachment-art,.input-text-card')||node;
      animate(visual,[{opacity:0,transform:'translateY(5px) scale(.94)'},{opacity:1,transform:'translateY(0) scale(1)'}]);
      const remove=node.querySelector('.input-attachment-remove');if(remove)animate(remove,[{opacity:0},{opacity:1}],{duration:160});
    }
    function exit(node,onFinish){
      if(node.dataset.attachmentSending==='true'||!enabled()){onFinish?.();return;}
      const r=node.getBoundingClientRect(),scale=r.width/(node.offsetWidth||r.width)||1;
      const opacity=typeof getComputedStyle==='function'?getComputedStyle(node).opacity:'1';
      const ghost=node.cloneNode(true);ghost.classList.add('input-attachment-ghost');ghost.inert=true;ghost.setAttribute('aria-hidden','true');
      ghost.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));ghost.removeAttribute('id');
      Object.assign(ghost.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:node.offsetWidth+'px',height:node.offsetHeight+'px',margin:'0',zIndex:'40',pointerEvents:'none',transformOrigin:'top left'});
      const sourceVisual=node.querySelector('.input-attachment-art,.input-text-card'),ghostVisual=ghost.querySelector('.input-attachment-art,.input-text-card');
      if(sourceVisual&&ghostVisual&&typeof getComputedStyle==='function'){const style=getComputedStyle(sourceVisual);ghostVisual.style.opacity=style.opacity;ghostVisual.style.transform=style.transform;}
      document.body.append(ghost);ghosts.add(ghost);
      const anchorTop=composer.getBoundingClientRect().top;let ghostFrame=0;
      const followShell=()=>{ghost.style.top=(r.top+composer.getBoundingClientRect().top-anchorTop)+'px';ghostFrame=requestAnimationFrame(followShell);};
      ghostFrame=requestAnimationFrame(followShell);
      animate(ghost,[{opacity,transform:`scale(${scale})`},{opacity:0,transform:`translateY(3px) scale(${scale*.92})`}],{duration:160},()=>{cancelAnimationFrame(ghostFrame);ghost.remove();ghosts.delete(ghost);onFinish?.();});
    }
    const stopFollowing=event=>{if(event.type==='wheel'&&event.deltaY>=0)return;follow=false;};
    document.addEventListener('wheel',event=>{if(pane()?.contains(event.target))stopFollowing(event);},{passive:true});
    document.addEventListener('pointerdown',event=>{if(pane()?.contains(event.target))follow=false;},{passive:true});
    motionPreference?.addEventListener('change',event=>{if(event.matches)cancel();});
    window.addEventListener('pagehide',cancel);window.addEventListener('hashchange',cancel);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
    return composer.motionController={change,enter,exit,cancel,suspend(callback){cancel();suspended++;try{return callback();}finally{suspended--;}}};
  }
  window.SavantComposerMotion={create};
})();
