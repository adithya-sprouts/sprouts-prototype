export const silence=()=>({low:0,mid:0,high:0,all:0});
export const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0));
export function syntheticVoice(t){
 const cycle=t%12;
 if(cycle>9.2 || cycle<0.6)return {rms:0,...silence()};
 const phrase=cycle<4.5?0.65:1;
 const syllable=Math.pow(Math.max(0,Math.sin((cycle-.6)*Math.PI*2.8)),1.7);
 const body=(0.12+syllable*.88)*phrase;
 return {rms:body*.14,low:body*(.48+.25*Math.sin(cycle*2.1)**2),mid:body*(.35+.6*Math.sin(cycle*3.9)**2),high:body*(.08+.75*Math.max(0,Math.sin(cycle*8.2))**6),all:body};
}
export class VoiceEnvelope {
 constructor(){this.value=silence();this.peak=.1;this.gain=1.2;this.floor=.008;this.attack=.045;this.release=.32;this.level=0;this.raw=0;}
 update(raw,dt){
  dt=clamp(dt,0,.1); const rms=clamp(raw.rms);this.raw=rms;
  this.peak=Math.max(.06,rms,this.peak*Math.exp(-dt/2.8));
  const gated=Math.max(0,rms-this.floor);
  const target=clamp(Math.pow(gated/Math.max(.045,this.peak-this.floor),.72)*this.gain);
  const values={all:target};
  for(const k of ['low','mid','high'])values[k]=clamp(raw[k])*target;
  for(const k of Object.keys(this.value)){
   const tau=values[k]>this.value[k]?this.attack:this.release;
   this.value[k]+=(values[k]-this.value[k])*(1-Math.exp(-dt/Math.max(.005,tau)));
   if(this.value[k]<.0001)this.value[k]=0;
  }
  this.level=this.value.all;return {...this.value};
 }
 reset(){this.value=silence();this.peak=.1;this.level=this.raw=0;}
}
export class Microphone {
 constructor(env=globalThis){this.env=env;this.generation=0;this.stream=this.context=this.source=this.analyser=null;}
 async start(onEnded=()=>{}){
  this.stop();const generation=this.generation;
  const media=this.env.navigator?.mediaDevices;
  const Context=this.env.AudioContext||this.env.webkitAudioContext;
  if(!media?.getUserMedia||!Context)throw Error('Microphone is unavailable here. Try the simulated voice or open this page in Chrome or Safari on localhost.');
  let stream,context;
  try {
   stream=await media.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false},video:false});
   if(generation!==this.generation){stream.getTracks().forEach(t=>t.stop());return false;}
   this.stream=stream;context=new Context();this.context=context;await context.resume();
   if(generation!==this.generation){stream.getTracks().forEach(t=>t.stop());if(context.state!=='closed')await context.close();return false;}
   this.analyser=context.createAnalyser();this.analyser.fftSize=2048;this.analyser.smoothingTimeConstant=.15;this.analyser.minDecibels=-80;this.analyser.maxDecibels=-15;
   this.wave=new Float32Array(2048);this.spectrum=new Uint8Array(1024);
   this.source=context.createMediaStreamSource(stream);this.source.connect(this.analyser);
   for(const track of stream.getTracks())track.onended=()=>{if(this.stream===stream){this.stop();onEnded();}};
   return true;
  }catch(e){stream?.getTracks().forEach(t=>t.stop());if(generation===this.generation)this.stop();throw e;}
 }
 read(){
  if(!this.analyser||this.context?.state!=='running')return {rms:0,...silence()};
  this.analyser.getFloatTimeDomainData(this.wave);this.analyser.getByteFrequencyData(this.spectrum);
  const rms=Math.sqrt(this.wave.reduce((s,v)=>s+v*v,0)/this.wave.length);
  const band=(a,b)=>{const hz=this.context.sampleRate/this.analyser.fftSize;const start=Math.max(1,Math.floor(a/hz)),end=Math.min(1023,Math.ceil(b/hz));let sum=0;for(let i=start;i<=end;i++)sum+=(this.spectrum[i]/255)**2;return clamp(Math.sqrt(sum/(end-start+1))*1.65);};
  return {rms,low:band(70,300),mid:band(300,2400),high:band(2400,9000)};
 }
 stop(){
  this.generation++;for(const t of this.stream?.getTracks()||[]){t.onended=null;t.stop();}
  try{this.source?.disconnect();this.analyser?.disconnect();}catch{}
  const ctx=this.context;if(ctx&&ctx.state!=='closed')void ctx.close().catch(()=>{});
  this.stream=this.context=this.source=this.analyser=null;
 }
}

// Shape follows syllables without copying sharp amplitude edges. Highlights can
// remain quicker; speed/phase is integrated separately and never reset on input.
export class MembraneMotion {
 constructor(){this.value=silence();}
 update(bands,dt){
  for(const k of Object.keys(this.value)){
   const tau=k==='high'?.13:(bands[k]>this.value[k]?.115:.42);
   const target=clamp(bands[k]);
   const eased=(target-this.value[k])*(1-Math.exp(-clamp(dt,0,.1)/tau));
   const maxStep=dt*2.4;
   this.value[k]+=Math.max(-maxStep,Math.min(maxStep,eased));
  }
  return {...this.value};
 }
}

export function demoInput(t,pattern='speech'){
 if(pattern==='bursts'){const on=t%1.5<.14;return {rms:on?.16:0,low:on?.8:0,mid:on?.9:0,high:on?.5:0};}
 const voice=syntheticVoice(t);
 if(pattern==='quiet')voice.rms*=.18;
 return voice;
}
