import {makeParams,advanceParams,createGpuRenderer,createCanvasFallback,palettes} from './renderer.js';
import {StateMotion} from './motion.js';
import {VoiceEnvelope,MembraneMotion,demoInput,silence} from './audio.js';
// The default merged V2 voice input is scripted. Its listening state keeps the
// deterministic signal; only an explicitly started opt-in mic can override it.
const entries=new Map(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
// Local preview QA override; never changes device or OS preferences.
const forceReduced=new URLSearchParams(location.search).get('savantMotion')==='reduce';
const force2d=new URLSearchParams(location.search).get('savantRenderer')==='2d';
document.documentElement.classList.toggle('savant-reduced-motion',forceReduced);
let disposed=false,frameId=0,last=0,time=0,renderer;
let source=document.createElement('canvas');source.style.cssText='position:fixed;left:-1000px;top:0;width:128px;height:128px;pointer-events:none';source.setAttribute('aria-hidden','true');document.body.append(source);
function fallback(){renderer?.destroy();const next=source.cloneNode();source.replaceWith(next);source=next;renderer=createCanvasFallback(source,'light');document.documentElement.dataset.membraneRenderer='2D approximation';}
try{if(force2d)throw Error('2D QA override');const shader=await fetch(new URL('./voice-membrane.wgsl',import.meta.url)).then(r=>{if(!r.ok)throw Error('Shader unavailable');return r.text()});renderer=await createGpuRenderer(source,shader,fallback);document.documentElement.dataset.membraneRenderer='WebGPU';}catch{fallback();}
function attach(){for(const host of document.querySelectorAll('.handoff-orb')){if(entries.has(host))continue;const canvas=document.createElement('canvas');canvas.className='savant-membrane-canvas';canvas.width=canvas.height=192;canvas.setAttribute('aria-hidden','true');host.append(canvas);entries.set(host,{canvas,ctx:canvas.getContext('2d'),params:makeParams('light'),motion:new StateMotion(),envelope:new VoiceEnvelope(),shape:new MembraneMotion(),phase:0,state:null,replayToken:null,successAt:0});}}
const observer=new MutationObserver(attach);observer.observe(document.body,{childList:true,subtree:true});attach();
function frame(now){if(disposed)return;const dt=Math.min(.1,last?(now-last)/1000:1/60);if(last&&now-last<30){frameId=requestAnimationFrame(frame);return;}last=now;if(!document.hidden){time+=dt;for(const [host,e]of entries){if(!host.isConnected){entries.delete(host);continue;}const rect=host.getBoundingClientRect();if(!rect.width||!rect.height||rect.bottom<0||rect.top>innerHeight)continue;
 const state=['idle','listening','speaking','thinking','success','paused'].includes(host.dataset.state)?host.dataset.state:'idle';
 if(e.state!==state||e.replayToken!==host.dataset.replay){e.state=state;e.replayToken=host.dataset.replay;if(state==='success')e.successAt=time;}
 const theme=host.closest('[data-orb-theme="dark"]')?'dark':host.dataset.theme==='dark'||document.documentElement.dataset.theme==='dark'||document.body.dataset.theme==='dark'?'dark':'light';
 Object.assign(e.params,palettes[theme],{glassOpacity:theme==='light'?.58:.48,thinkingVariation:1.8,previewScale:1.27});
 const frozen=forceReduced||reduced.matches||host.dataset.state==='paused';host.dataset.motion=frozen?'reduced':'full';const elapsed=frozen?0:dt;
 // The opt-in Savant panel may supply live, local microphone analysis for its
 // own orb. All legacy orbs and the default V2 panel keep the same demo input.
 const input=window.__savantMembraneInput;
 let raw={rms:0,...silence()};
 if(state==='listening'||state==='speaking'){
  try{raw=input?.host===host&&input.active?.()===true?input.read():demoInput(time);}
  catch{raw={rms:0,...silence()};}
 }
 const bands=e.envelope.update(raw,dt);
 e.params.motion=e.motion.update(state,e.shape.update(bands,dt),elapsed,state==='speaking'?1.15:1,2.6);if(frozen){e.params.motion.mix=state==='thinking'?1:0;e.params.motion.voice=silence();e.params.motion.pulse=0;}e.phase+=elapsed*e.params.speed;advanceParams(e.params,state,elapsed);
 const successPulse=state==='success'&&!frozen?Math.max(0,1-(time-e.successAt)/1.45)*.44:0;
 try{renderer.draw(e.params,e.params.motion.voice,e.phase,1.4);e.ctx.clearRect(0,0,192,192);e.ctx.drawImage(source,0,0,192,192);host.classList.add('membrane-ready');host.style.setProperty('--membrane-pulse',String(Math.max(e.params.motion.pulse*.7,successPulse)));}catch{fallback();}
 }}frameId=requestAnimationFrame(frame);}
frameId=requestAnimationFrame(frame);
function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frameId);observer.disconnect();renderer?.destroy();source.remove();entries.clear();}
window.addEventListener('pagehide',dispose,{once:true});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
