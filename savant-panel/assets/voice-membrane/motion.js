import {clamp,silence} from './audio.js';
// Separate integrated clocks: speech changes listening, never the thinking loop.
export class StateMotion {
 constructor(){this.primary=0;this.detail=0;this.thinking=0;this.mix=0;this.rate=1.2;this.detailRate=.9;this.thinkRate=1.5;this.previousLevel=0;this.pulse=0;}
 update(state,bands,dt,pace=1,thinkingSpeed=1.5){
  dt=clamp(dt,0,.1);
  const listening=state==='listening'||state==='speaking', voice=listening?bands:silence();
  const a=1-Math.exp(-dt/.16);
  const target=(1.2+voice.all*4.8+voice.low*1.2)*pace;
  this.rate+=(target-this.rate)*a;
  this.detailRate+=((.9+voice.mid*5.5+voice.high*2)*pace-this.detailRate)*a;
  this.primary+=dt*this.rate;this.detail+=dt*this.detailRate;
  this.thinkRate+=(clamp(thinkingSpeed,.3,3)-this.thinkRate)*(1-Math.exp(-dt/.22));
  this.thinking+=dt*Math.PI*2/2.8*this.thinkRate;
  this.mix+=((state==='thinking'?1:0)-this.mix)*(1-Math.exp(-dt/.22));
  if(this.mix>.999)this.mix=1;if(this.mix<.001)this.mix=0;
  const onset=listening?Math.max(0,voice.all-this.previousLevel)/Math.max(dt,.001):0;
  this.previousLevel=voice.all;
  const pulseTarget=listening?clamp(voice.all*.72+Math.min(onset*.055,.28)):0;
  this.pulse+=(pulseTarget-this.pulse)*(1-Math.exp(-dt/(pulseTarget>this.pulse?.05:.24)));
  return {primary:this.primary,detail:this.detail,thinking:this.thinking,mix:this.mix,voice:{...voice},pulse:this.pulse};
 }
}
