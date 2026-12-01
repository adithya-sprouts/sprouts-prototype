import {stylePresets} from './vendor/presets.js';
import {writeOrbUniforms} from './vendor/orb-uniforms.js';
export const profiles={
 idle:{speed:1.4,warp:2.6,contourDeform:0,exposure:1.35,edgeGlow:.025,radius:.70,ridgeAmt:.46},
 listening:{speed:1.6,warp:2.6,contourDeform:0,exposure:1.35,edgeGlow:.025,radius:.70,ridgeAmt:.46},
 speaking:{speed:1.8,warp:2.7,contourDeform:0,exposure:1.4,edgeGlow:.04,radius:.70,ridgeAmt:.46},
 thinking:{speed:2.6,warp:3.1,contourDeform:0,exposure:1.35,edgeGlow:.025,radius:.70,ridgeAmt:.46},
 success:{speed:1.2,warp:2.6,contourDeform:0,exposure:1.5,edgeGlow:.06,radius:.70,ridgeAmt:.46},
 paused:{speed:1.4,warp:2.6,contourDeform:0,exposure:1.35,edgeGlow:.025,radius:.70,ridgeAmt:.46},
};
export const palettes={
 light:{canvasColor:'#FFFFFF',colorA:'#A9C2FA',colorB:'#2E63E7',colorC:'#4E80F0',colorD:'#1D46A8',highlightColor:'#EBF1FE',shellInner:'#FFFFFF',shellMid:'#9BB9F9',shellEdge:'#2E63E7',sheenColor:'#FFFFFF',specColor:'#FFFFFF',glowColor:'#4E80F0'},
 dark:{canvasColor:'#13161C',colorA:'#071327',colorB:'#2E63E7',colorC:'#9BB9F9',colorD:'#4E80F0',highlightColor:'#EBF1FE',shellInner:'#13161C',shellMid:'#4E80F0',shellEdge:'#9BB9F9',sheenColor:'#EBF1FE',specColor:'#FFFFFF',glowColor:'#4E80F0'}
};
export function makeParams(mode,variant='refined'){return {...stylePresets.voiceWave,style:'voiceWave',...palettes[mode],...(variant==='refined'?profiles.listening:{}),variant:variant==='baseline'?0:1,glassOpacity:mode==='light'?.58:.48,chromaticShift:.1};}
export function advanceParams(params,state,dt){if(params.variant===0)return params;const a=1-Math.exp(-dt/.28);for(const [k,v]of Object.entries(profiles[state]))params[k]+=(v-params[k])*a;return params;}
export async function createGpuRenderer(canvas,shader,onLost){
 if(!navigator.gpu)throw Error('WebGPU is not available in this browser.');
 const adapter=await navigator.gpu.requestAdapter();if(!adapter)throw Error('No WebGPU adapter is available.');
 const device=await adapter.requestDevice();let disposed=false;
 try{
 const context=canvas.getContext('webgpu');if(!context)throw Error('Cannot initialize WebGPU canvas.');
 const format=navigator.gpu.getPreferredCanvasFormat();context.configure({device,format,alphaMode:'premultiplied'});
 const module=device.createShaderModule({code:shader,label:'LerSent001 voiceWave — Sprouts expressive audio'});
 const info=await module.getCompilationInfo();const errors=info.messages.filter(m=>m.type==='error');if(errors.length)throw Error(errors.map(m=>`${m.lineNum}: ${m.message}`).join('\n'));
 const pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module,entryPoint:'vs_main'},fragment:{module,entryPoint:'fs_main',targets:[{format,blend:{color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]},primitive:{topology:'triangle-list'}});
 const values=new Float32Array(148),buffer=device.createBuffer({size:values.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});
 const group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}}]});
 device.lost.then(info=>{if(!disposed){disposed=true;onLost(new Error(info.message||'WebGPU device lost.'));}});
 device.addEventListener('uncapturederror',e=>{e.preventDefault();if(!disposed){disposed=true;device.destroy();onLost(e.error);}});
 return {kind:'WebGPU · original voiceWave',draw(params,bands,phase,expression){if(disposed)return;const dpr=Math.min((devicePixelRatio||1)*((params.previewScale??1)<=.3?1.5:1),3);const width=Math.max(1,Math.round(canvas.clientWidth*dpr)),height=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}writeOrbUniforms(values,canvas.width,canvas.height,phase/Math.max(params.speed,.001),{...params,radius:params.radius*(params.previewScale??1)});if(params.variant===0){values[6]+=.85*bands.mid*expression;values[21]+=.075*bands.low*expression;values[10]+=.16*bands.high*expression;values[14]*=1+.12*bands.all*expression;}values.set([bands.low,bands.mid,bands.high,bands.all].map(v=>v*expression),136);values[140]=params.variant;values[141]=params.thinkingVariation??1;values.set([params.motion?.primary||0,params.motion?.detail||0,params.motion?.thinking||0,params.motion?.mix||0],144);device.queue.writeBuffer(buffer,0,values);const encoder=device.createCommandEncoder();const pass=encoder.beginRenderPass({colorAttachments:[{view:context.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:{r:0,g:0,b:0,a:0}}]});pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end();device.queue.submit([encoder.finish()]);},destroy(){disposed=true;buffer.destroy();context.unconfigure();device.destroy();}};
 }catch(e){device.destroy();throw e;}
}
// Explicit degraded renderer: the same coherent voiceWave centerline on a 2D glass disc.
// This is a fallback approximation, not the original refractive WebGPU shader.
export function createCanvasFallback(canvas,mode){
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas rendering is unavailable.');
 return {kind:'2D fallback · simplified membrane',destroy(){},draw(params,bands,phase,expression){
 mode=params.canvasColor==='#13161C'?'dark':'light';
 const dpr=Math.min(devicePixelRatio||1,2);const w=Math.max(1,Math.round(canvas.clientWidth*dpr)),h=Math.max(1,Math.round(canvas.clientHeight*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const r=Math.min(w,h)*params.radius*.5*(params.previewScale??1),cx=w/2,cy=h/2,b=bands.all*expression;
 ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(cx,cy);
 const halo=ctx.createRadialGradient(0,0,r*.7,0,0,r*1.22);halo.addColorStop(0,'#4e80f000');halo.addColorStop(.6,`rgba(78,128,240,${.05+b*.13})`);halo.addColorStop(1,'#4e80f000');ctx.fillStyle=halo;ctx.fillRect(-r*1.3,-r*1.3,r*2.6,r*2.6);
 ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);const glass=ctx.createRadialGradient(-r*.3,-r*.4,0,0,0,r);glass.addColorStop(0,mode==='light'?'#ebf1fe':'#182e54');glass.addColorStop(.75,mode==='light'?'#9bb9f9':'#071327');glass.addColorStop(1,mode==='light'?'#4e80f0':'#4e80f0');ctx.fillStyle=glass;ctx.fill();ctx.save();ctx.clip();
 // Matching broad traveling light in the explicitly labeled 2D approximation.
 const thinkingMix=params.variant===1?(params.motion?.mix||0):0;
 if(thinkingMix>0){const lightPhase=(params.motion?.thinking||0)*.36;
 const lx=r*.48*Math.cos(lightPhase),ly=-r*.38*Math.sin(lightPhase);
 const glow=ctx.createRadialGradient(lx,ly,0,lx,ly,r*1.1);
 glow.addColorStop(0,`rgba(200,220,255,${thinkingMix*.82})`);
 glow.addColorStop(.45,`rgba(78,128,240,${thinkingMix*.48})`);
 glow.addColorStop(1,'rgba(46,99,231,0)');ctx.fillStyle=glow;ctx.fillRect(-r,-r,r*2,r*2);
 }
 const center=(x,ribbon)=>{
  const q=x/r,env=Math.pow(Math.max(0,1-q*q),.72),v=params.variant===1?expression:0,m=params.motion;
  const drift=m?.primary??phase*.82,detail=m?.detail??phase*.82*.43;
  const main=env*((.2+params.warp*.018+bands.low*.075*v+bands.all*.025*v)*Math.sin(q*1.48+drift)+(.055+.025*params.variant+bands.mid*.07*v)*Math.sin(q*3.2-detail+1.1)+params.variant*(.022+bands.high*.04*v)*Math.sin(q*5.4+detail*1.31));
  const spread=.17+bands.low*.035*v;
  const listening=ribbon===0?main:ribbon===1?main*.52+env*(spread+.09*Math.sin(q*2.7-detail*.72+.8)):main*.66-env*(spread+.075*Math.sin(q*3.6+detail*.61+2.2));
  const cycle=(m?.thinking||0)*.5,variation=params.thinkingVariation??1,fan=.14+.09*variation*Math.sin(cycle-.4),tilt=.10*variation*q*Math.sin(cycle);
  const thinking=env*(ribbon===0?fan+tilt+.12*variation*Math.sin(q*2.8+cycle*2):ribbon===1?-fan+tilt+.13*variation*Math.sin(q*3.2-cycle*2+1.6):.20*variation*Math.sin(q*2.1+cycle+Math.PI)+.045*variation*Math.sin(q*5-cycle*3));
  return -r*(listening*(1-(m?.mix||0))+thinking*(m?.mix||0));
 };
 for(let ribbon=params.variant===1?2:0;ribbon>=0;ribbon--){const blend=params.motion?.mix||0;ctx.globalAlpha=ribbon===0?1:ribbon===1?.5+blend*.35:.45;for(let layer=22;layer>=0;layer--){ctx.beginPath();for(let i=0;i<=160;i++){const x=(-1+i/80)*r,y=center(x,ribbon);i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.lineCap='round';ctx.lineWidth=r*(.012+layer*.012);ctx.strokeStyle=layer===0?`rgba(235,241,254,${.65+bands.high*.2})`:`rgba(46,99,231,${.018+(22-layer)*.002})`;ctx.shadowColor='#6e96f5';ctx.shadowBlur=layer===0?12+b*12:0;ctx.stroke();}}ctx.globalAlpha=1;
 ctx.restore();ctx.shadowBlur=0;ctx.beginPath();ctx.arc(0,0,Math.max(.05,r-1),0,Math.PI*2);ctx.strokeStyle=mode==='light'?'#9bb9f9':'#6e96f5';ctx.lineWidth=1.2*dpr;ctx.stroke();ctx.beginPath();ctx.ellipse(-r*.24,-r*.66,r*.43,r*.13,-.42,Math.PI,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=3*dpr;ctx.stroke();ctx.restore();
 }};
}
