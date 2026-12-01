import { takeoverMarkup } from './computer-use-markup.js';

// A visual projection of real automation events. This module never clicks,
// selects, navigates, reads records or starts an automation task.
export const computerUseMotion = Object.freeze({travel:220,arrival:180,dwell:120,press:100,feedback:520});
const mounted = new WeakMap();
const asset = path => new URL('../../../'+path, import.meta.url).href;
let sequence = 0;

function stylesheet(document, href) {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(link=>link.href===href)) return;
  const link=document.createElement('link');link.rel='stylesheet';link.href=href;document.head.append(link);
}

export function mountComputerUse({container,onStop}={}) {
  if (!container?.ownerDocument || typeof container.getBoundingClientRect!=='function') throw new TypeError('A workspace container is required.');
  if (mounted.has(container)) throw new Error('Computer use is already mounted on this container.');
  const doc=container.ownerDocument, win=doc.defaultView;
  // The membrane module uses its own document. Mount from the owning window.
  if (doc!==globalThis.document) throw new Error('Mount computer use in the container’s own window.');
  stylesheet(doc,asset('savant-takeover.css'));
  stylesheet(doc,asset('assets/voice-membrane/savant-membrane.css'));
  stylesheet(doc,new URL('./computer-use-native.css',import.meta.url).href);
  const root=doc.createElement('section');root.className='savant-takeover';root.hidden=true;
  root.dataset.nativeTakeover='true';root.setAttribute('aria-label','Savant computer use');
  const prefix='savant-live-cursor-'+(++sequence);
  root.innerHTML=takeoverMarkup.replaceAll('savant-cursor-',prefix+'-');
  root.querySelector('img').src=asset('assets/savant-orb-paused.png');
  const pointer=root.querySelector('.takeover-pointer'), phase=root.querySelector('.takeover-phase');
  const orb=root.querySelector('.takeover-dock-orb'), stopButton=root.querySelector('.takeover-stop');
  pointer.hidden=true;doc.body.append(root);
  // Shared visual renderer; it observes/removes orb entries itself. No speech
  // capture or prototype automation is started by importing this module.
  import(asset('assets/voice-membrane/savant-membrane.js')).catch(()=>{});
  const media=win.matchMedia('(prefers-reduced-motion: reduce)');
  let running=false,disposed=false,point=null,flight=null,raf=0;

  function cancelFlight() {
    win.cancelAnimationFrame(raf);raf=0;
    const pending=flight;flight=null;
    pointer.classList.remove('is-moving','is-acquiring','is-clicking','is-holding');
    pointer.style.setProperty('--cursor-swivel','0deg');
    pending?.resolve(false);
  }
  function syncBounds() {
    const r=container.getBoundingClientRect();
    const left=Math.max(0,r.left),top=Math.max(0,r.top),right=Math.min(win.innerWidth,r.right),bottom=Math.min(win.innerHeight,r.bottom);
    const visible=container.isConnected&&right>left&&bottom>top;
    root.classList.toggle('is-concealed',!visible);
    Object.assign(root.style,{left:left+'px',top:top+'px',width:Math.max(0,right-left)+'px',height:Math.max(0,bottom-top)+'px'});
    root.classList.toggle('is-compact',right-left<480);root.classList.toggle('is-tight',right-left<320);
    orb.dataset.theme=doc.documentElement.dataset.theme==='dark'?'dark':'light';
    return {r,left,top,right,bottom,visible};
  }
  function paint(next,swivel=0) {
    point=next;const bounds=syncBounds();
    // Public coordinates are relative to the container, including when its
    // top or left has scrolled outside the viewport.
    const x=next.x+bounds.r.left-bounds.left,y=next.y+bounds.r.top-bounds.top;
    pointer.hidden=!bounds.visible||x<0||y<0||x>bounds.right-bounds.left||y>bounds.bottom-bounds.top;
    pointer.style.transform=`translate3d(${x}px,${y}px,0)`;
    pointer.style.setProperty('--cursor-swivel',swivel+'deg');
  }
  function stop() {
    if(disposed)return;
    running=false;cancelFlight();root.hidden=true;root.dataset.state='idle';pointer.hidden=true;point=null;
  }
  function requestStop(reason) {
    if(!running)return;stop();onStop?.({reason});
  }
  function setActivity(label) {
    if(disposed)return;
    phase.textContent=String(label||'Savant is using Sprouts');
  }
  function start(label='Savant is using Sprouts') {
    if(disposed)throw new Error('This computer-use view has been disposed.');
    cancelFlight();running=true;root.hidden=false;root.dataset.state='running';
    root.classList.toggle('is-reduced',media.matches);setActivity(label);syncBounds();
  }
  function move({x,y,click=false}={}) {
    if(!Number.isFinite(x)||!Number.isFinite(y)) return Promise.reject(new TypeError('Cursor coordinates must be finite numbers.'));
    cancelFlight();
    if(!running||disposed)return Promise.resolve(false);
    const end={x,y},bounds=syncBounds();
    const startPoint=point||{x:Math.max(32,x-120),y:Math.min(bounds.r.height-150,y+140)};
    if(media.matches){paint(end);return Promise.resolve(true);}
    return new Promise(resolve=>{
      const current={resolve,end,start:startPoint,began:win.performance.now(),pausedAt:null,click:!!click,pressed:false};flight=current;
      const tick=now=>{
        if(flight!==current||!running||disposed)return;
        if(doc.hidden){current.pausedAt??=now;raf=0;return;}
        if(current.pausedAt!==null){current.began+=now-current.pausedAt;current.pausedAt=null;}
        const {travel,arrival,dwell,press,feedback}=computerUseMotion,elapsed=now-current.began;
        const t=Math.min(1,elapsed/travel),e=1-Math.pow(1-t,3),direction=end.x>=startPoint.x?1:-1;
        const bend=Math.sin(Math.PI*e)*Math.min(20,Math.abs(end.x-startPoint.x)*.08+8);
        const settle=Math.max(0,Math.min(1,(elapsed-travel)/arrival));
        const swivel=elapsed<travel?direction*10*Math.sin(Math.PI*t):direction*44*Math.sin(settle*Math.PI*2)*(1-settle);
        paint({x:startPoint.x+(end.x-startPoint.x)*e,y:startPoint.y+(end.y-startPoint.y)*e-bend},swivel);
        pointer.classList.toggle('is-moving',t<1);pointer.classList.toggle('is-acquiring',t===1&&!current.pressed);
        if(elapsed>=travel+arrival+dwell&&!current.pressed){current.pressed=true;pointer.classList.remove('is-acquiring');if(current.click)pointer.classList.add('is-clicking');}
        if(elapsed<travel+arrival+dwell+press+feedback){raf=win.requestAnimationFrame(tick);return;}
        raf=0;flight=null;pointer.classList.remove('is-moving','is-acquiring','is-clicking');pointer.classList.add('is-holding');resolve(true);
      };
      current.tick=tick;raf=win.requestAnimationFrame(tick);
    });
  }
  function preferenceChanged() {
    root.classList.toggle('is-reduced',media.matches);
    if(media.matches&&flight){const pending=flight;flight=null;win.cancelAnimationFrame(raf);raf=0;pointer.classList.remove('is-moving','is-acquiring','is-clicking','is-holding');paint(pending.end);pending.resolve(true);}
  }
  function visibilityChanged() {
    root.classList.toggle('is-paused',doc.hidden);
    if(doc.hidden&&flight){flight.pausedAt??=win.performance.now();win.cancelAnimationFrame(raf);raf=0;}
    else if(flight&&!raf)raf=win.requestAnimationFrame(flight.tick);
  }
  function escape(event){if(event.key==='Escape'&&!event.isComposing&&!event.defaultPrevented&&running){event.preventDefault();requestStop('escape');}}
  const stopClick=()=>requestStop('button');
  const layoutChanged=()=>{syncBounds();if(point)paint(point);};
  const resize=new win.ResizeObserver(layoutChanged);resize.observe(container);
  const theme=new win.MutationObserver(syncBounds);theme.observe(doc.documentElement,{attributes:true,attributeFilter:['data-theme']});
  stopButton.addEventListener('click',stopClick);doc.addEventListener('keydown',escape);
  doc.addEventListener('visibilitychange',visibilityChanged);win.addEventListener('resize',layoutChanged);win.addEventListener('scroll',layoutChanged,true);media.addEventListener('change',preferenceChanged);
  function dispose(){if(disposed)return;stop();disposed=true;resize.disconnect();theme.disconnect();doc.removeEventListener('keydown',escape);doc.removeEventListener('visibilitychange',visibilityChanged);win.removeEventListener('resize',layoutChanged);win.removeEventListener('scroll',layoutChanged,true);media.removeEventListener('change',preferenceChanged);root.remove();mounted.delete(container);}
  const api={start,move,setActivity,stop,dispose};mounted.set(container,api);return api;
}
