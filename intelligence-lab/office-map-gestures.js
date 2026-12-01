/* Local map interaction; the existing office records and projection own content. */
(() => {
  let drag=null,space=false,wheelRestore=null,wheelUntil=0;
  // The research surface is nested in a same-origin iframe. Preserve page scroll
  // while gestures belong to the map, including native iframe focus scrolling.
  function holdPage(){const positions=[];let owner=window;while(owner){positions.push([owner,owner.scrollX,owner.scrollY]);if(owner===owner.parent)break;owner=owner.parent;}return ()=>positions.forEach(([w,x,y])=>w.scrollTo({left:x,top:y,behavior:'instant'}));}
  const viewport=event=>event.target.closest?.('.pai-office-viewport');
  function paint(view){
    const stage=view.querySelector('.pai-office-map-stage');
    if(stage){
      const z=PAPER_AI.officeZoom||1;
      PAPER_AI.officePanX=Math.max(view.clientWidth*(1-z),Math.min(0,PAPER_AI.officePanX||0));
      PAPER_AI.officePanY=Math.max(view.clientHeight*(1-z),Math.min(0,PAPER_AI.officePanY||0));
      stage.style.height=(view.clientHeight*z)+'px';
      stage.style.width=((PAPER_AI.officeZoom||1)*100)+'%';stage.style.transform=`translate(${PAPER_AI.officePanX||0}px,${PAPER_AI.officePanY||0}px)`;}
    const top=view.getBoundingClientRect().top;view.querySelectorAll?.('.pai2-office-marker').forEach(pin=>pin.classList.toggle('tip-below',pin.getBoundingClientRect().top-top<140));
  }
  function zoom(view,next,x,y){
    const old=PAPER_AI.officeZoom||1;
    next=Math.max(1,Math.min(8,next));
    const ratio=next/old;
    PAPER_AI.officePanX=x-(x-(PAPER_AI.officePanX||0))*ratio;
    PAPER_AI.officePanY=y-(y-(PAPER_AI.officePanY||0))*ratio;
    PAPER_AI.officeZoom=next;
    // Reuse the original marker rendering when the close-location cluster splits.
    if((old>=8)!==(next>=8)){
      const template=document.createElement('template');template.innerHTML=paiOfficeMapMarkup();
      view.querySelector('.pai-office-map-stage').replaceWith(template.content.querySelector('.pai-office-map-stage'));
    }
    paint(view);
  }
  document.addEventListener('click',event=>{
    const pin=event.target.closest?.('.pai2-office-marker'),view=viewport(event);if(!pin||!view||space)return;
    event.preventDefault();event.stopImmediatePropagation();const restore=holdPage();
    const px=parseFloat(pin.style.left)/100,py=parseFloat(pin.style.top)/100,cluster=pin.classList.contains('cluster');
    const next=cluster?8:Math.max(3,PAPER_AI.officeZoom||1);
    zoom(view,next,view.clientWidth/2,view.clientHeight/2);
    PAPER_AI.officePanX=view.clientWidth/2-px*view.clientWidth*next;
    PAPER_AI.officePanY=view.clientHeight/2-py*view.clientHeight*next;paint(view);
    const selected=cluster?view.querySelector('.pai2-office-marker.hq'):pin;
    view.querySelectorAll('.office-open').forEach(x=>{x.classList.remove('office-open');x.setAttribute('aria-expanded','false')});
    selected?.classList.add('office-open');selected?.setAttribute('aria-expanded','true');requestAnimationFrame(restore);
  },true);
  document.addEventListener('wheel',event=>{
    const view=viewport(event);if(!view)return;
    event.preventDefault();event.stopPropagation();
    wheelUntil=performance.now()+180;
    if(!wheelRestore){wheelRestore=holdPage();const hold=()=>{wheelRestore?.();if(performance.now()<wheelUntil)requestAnimationFrame(hold);else wheelRestore=null;};requestAnimationFrame(hold);}
    const rect=view.getBoundingClientRect();
    zoom(view,(PAPER_AI.officeZoom||1)*Math.exp(-event.deltaY*(event.deltaMode===1?.04:.002)),event.clientX-rect.left,event.clientY-rect.top);
  },{passive:false});
  document.addEventListener('pointerdown',event=>{
    const view=viewport(event);if(!view||event.button!==0)return;
    if(event.target.closest('button')&&!space)return;
    event.preventDefault();view.setPointerCapture(event.pointerId);
    drag={restore:holdPage(),view,id:event.pointerId,x:event.clientX,y:event.clientY,px:PAPER_AI.officePanX||0,py:PAPER_AI.officePanY||0};
    view.classList.add('is-dragging');
  });
  document.addEventListener('pointermove',event=>{
    if(!drag||event.pointerId!==drag.id)return;
    PAPER_AI.officePanX=drag.px+event.clientX-drag.x;PAPER_AI.officePanY=drag.py+event.clientY-drag.y;paint(drag.view);requestAnimationFrame(drag.restore);
  });
  const end=()=>{if(drag){drag.view.classList.remove('is-dragging');requestAnimationFrame(drag.restore);}drag=null;};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);window.addEventListener('blur',()=>{space=false;end();});
  document.addEventListener('keydown',event=>{
    if(/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||event.target.isContentEditable)return;
    if(event.code==='Space')space=true;
    const view=viewport(event);if(!view)return;
    if(event.code==='Space'){event.preventDefault();return;}
    const steps={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]};
    if(steps[event.key]){event.preventDefault();PAPER_AI.officePanX=(PAPER_AI.officePanX||0)+steps[event.key][0];PAPER_AI.officePanY=(PAPER_AI.officePanY||0)+steps[event.key][1];paint(view);}
    if(['+','=','-','0','Home'].includes(event.key)){
      event.preventDefault();
      if(event.key==='0'||event.key==='Home'){PAPER_AI.officeZoom=1;PAPER_AI.officePanX=0;PAPER_AI.officePanY=0;const t=document.createElement('template');t.innerHTML=paiOfficeMapMarkup();view.querySelector('.pai-office-map-stage').replaceWith(t.content.querySelector('.pai-office-map-stage'));paint(view);}
      else zoom(view,(PAPER_AI.officeZoom||1)*(event.key==='-'?.8:1.25),view.clientWidth/2,view.clientHeight/2);
    }
  });
  window.addEventListener('resize',()=>{const view=document.querySelector('.pai-office-viewport');if(view)paint(view);});
  document.addEventListener('keyup',event=>{if(event.code==='Space')space=false;});
})();
