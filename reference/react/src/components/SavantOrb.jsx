import React,{useEffect,useRef,useState} from "react";
import * as THREE from "three";
import "./savant-orb.css";

const ORB_STATES=Object.freeze({
  idle:{flowSpeed:.155,flowScale:1.15,deformation:.18,brightness:.88,contrast:1.04,ribbonDensity:1.35,ribbonWidth:.145,spectralShift:.018,fresnelStrength:.54,bloomStrength:.25,breathingAmplitude:.006,breathingSpeed:.26,turbulence:.12,directionality:.24,pulseRate:.08,coherence:1,transition:.72},
  thinking:{flowSpeed:.36,flowScale:1.38,deformation:.32,brightness:1.07,contrast:1.17,ribbonDensity:2.75,ribbonWidth:.12,spectralShift:.024,fresnelStrength:.62,bloomStrength:.30,breathingAmplitude:.008,breathingSpeed:.31,turbulence:.31,directionality:.08,pulseRate:.12,coherence:.94,transition:.56},
  success:{flowSpeed:.23,flowScale:1.03,deformation:.18,brightness:1.24,contrast:1.04,ribbonDensity:1.25,ribbonWidth:.245,spectralShift:.014,fresnelStrength:.78,bloomStrength:.42,breathingAmplitude:.01,breathingSpeed:.34,turbulence:.08,directionality:.92,pulseRate:.74,coherence:1,transition:.32}
});

const ORB_THEMES=Object.freeze({
  dark:{mix:0,palette:{core:"#050b2e",body:"#142983",cobalt:"#2448c9",blue:"#2f68ff",violet:"#315bdc",cyan:"#5ac6ff",magenta:"#4e82ff",warm:"#d8e5ff"}},
  light:{mix:1,palette:{core:"#10205f",body:"#172f91",cobalt:"#2448c9",blue:"#2f68ff",violet:"#315bdc",cyan:"#5ac6ff",magenta:"#4e82ff",warm:"#e4ecff"}}
});

const PARAM_KEYS=Object.keys(ORB_STATES.idle).filter(key=>key!=="transition");

const vertexShader=`
  precision highp float;
  uniform float uSlowPhase;
  uniform float uBreathPhase;
  uniform float uDeformation;
  uniform float uBreathingAmplitude;
  uniform float uReducedMotion;
  varying vec3 vObjectPosition;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  void main(){
    float motion=mix(1.0,.16,uReducedMotion);
    float t=uSlowPhase;
    float field=sin(position.y*2.35+t*.31)*sin(position.x*1.83-t*.21)*sin(position.z*2.07+t*.17);
    float breath=sin(uBreathPhase)*uBreathingAmplitude;
    float displacement=field*uDeformation*.011*motion+breath;
    vec3 transformed=position+normal*displacement;
    vec4 world=modelMatrix*vec4(transformed,1.0);
    vObjectPosition=transformed;
    vWorldPosition=world.xyz;
    vWorldNormal=normalize(mat3(modelMatrix)*normal);
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

const fragmentShader=`
  precision highp float;
  #define MAX_STEPS 36
  uniform float uSlowPhase;
  uniform float uCausticPhase;
  uniform float uFlowScale;
  uniform float uBrightness;
  uniform float uContrast;
  uniform float uRibbonDensity;
  uniform float uRibbonWidth;
  uniform float uSpectralShift;
  uniform float uFresnelStrength;
  uniform float uBloomStrength;
  uniform float uTurbulence;
  uniform float uDirectionality;
  uniform float uPulseRate;
  uniform float uCoherence;
  uniform float uIntensity;
  uniform float uSStrength;
  uniform float uThemeMix;
  uniform int uSteps;
  uniform vec3 uDarkCore;
  uniform vec3 uDarkBody;
  uniform vec3 uDarkCobalt;
  uniform vec3 uDarkBlue;
  uniform vec3 uDarkViolet;
  uniform vec3 uDarkCyan;
  uniform vec3 uDarkMagenta;
  uniform vec3 uDarkWarm;
  uniform vec3 uLightCore;
  uniform vec3 uLightBody;
  uniform vec3 uLightCobalt;
  uniform vec3 uLightBlue;
  uniform vec3 uLightViolet;
  uniform vec3 uLightCyan;
  uniform vec3 uLightMagenta;
  uniform vec3 uLightWarm;
  varying vec3 vObjectPosition;
  varying vec3 vWorldPosition;
  varying vec3 vWorldNormal;

  float hash31(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float valueNoise(vec3 p){
    vec3 i=floor(p);vec3 f=fract(p);f=f*f*(3.0-2.0*f);
    return mix(
      mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
  }
  float fbm(vec3 p){
    float sum=0.0;float amplitude=.56;
    mat3 turn=mat3(0.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
    for(int i=0;i<4;i++){sum+=valueNoise(p)*amplitude;p=turn*p*1.93+1.17;amplitude*=.49;}
    return sum;
  }
  float softBand(float field,float width){float d=field/max(width,.025);return exp(-d*d*1.55);}
  vec3 paletteMix(vec3 darkColor,vec3 lightColor){return mix(darkColor,lightColor,uThemeMix);}
  float nudge(float value){return value*.085;}

  void main(){
    vec3 rayDir=normalize(vWorldPosition-cameraPosition);
    vec3 entry=normalize(vObjectPosition)*.997;
    float facing=max(0.0,-dot(entry,rayDir));
    float pathLength=max(.02,2.0*facing);
    float stepLength=pathLength/float(uSteps);
    float t=uSlowPhase;float causticT=uCausticPhase;
    vec3 core=paletteMix(uDarkCore,uLightCore);
    vec3 body=paletteMix(uDarkBody,uLightBody);
    vec3 cobalt=paletteMix(uDarkCobalt,uLightCobalt);
    vec3 blue=paletteMix(uDarkBlue,uLightBlue);
    vec3 violet=paletteMix(uDarkViolet,uLightViolet);
    vec3 cyan=paletteMix(uDarkCyan,uLightCyan);
    vec3 magenta=paletteMix(uDarkMagenta,uLightMagenta);
    vec3 warm=paletteMix(uDarkWarm,uLightWarm);
    vec3 accumulated=vec3(0.0);float transmittance=1.0;float width=uRibbonWidth;

    for(int i=0;i<MAX_STEPS;i++){
      if(i>=uSteps)break;
      float fi=float(i)+.5;
      vec3 p=entry+rayDir*(fi*stepLength);
      float radius=length(p);
      float interior=1.0-smoothstep(.76,1.0,radius);
      vec3 flowPoint=p*uFlowScale;
      float n1=fbm(flowPoint+vec3(t*.52,-t*.31,t*.19));
      float n2=fbm(flowPoint.yzx*1.07+vec3(-t*.23,t*.44,t*.14)+4.7);
      float n3=fbm(flowPoint.zxy*1.19+vec3(t*.17,t*.22,-t*.39)+9.2);
      vec3 q=p+(vec3(n1,n2,n3)-.51)*(.14+uTurbulence*.28);
      float directed=mix(q.x-q.y*.18,q.x*.24+q.y*.88,uDirectionality);
      float fold1=q.y+.26*sin(q.x*2.15+n1*2.05+causticT*.84)+.15*q.z;
      float fold2=q.x*.72-q.y*.26+.23*sin(q.z*2.72-n2*2.3-causticT*.67)+.06;
      float fold3=dot(q,normalize(vec3(-.46,.61,.65)))+.19*sin((q.x-q.y)*3.05+n3*1.8+causticT*1.06);
      float packets=sin(directed*4.4-causticT*(1.15+uPulseRate*2.25));
      fold2+=packets*.055*uPulseRate;
      float r1=softBand(fold1,width);
      float r2=softBand(fold2,width*.84)*smoothstep(1.18,1.82,uRibbonDensity);
      float r3=softBand(fold3,width*.70)*smoothstep(2.05,2.82,uRibbonDensity);
      float convergence=pow(max(0.0,sin(causticT*1.14+n2*3.0)),8.0)*smoothstep(2.2,2.8,uRibbonDensity);

      float sT=clamp((.67-p.y)/1.34,0.0,1.0);
      float sBreath=1.0+.035*sin(t*.68);
      float sCurvePhase=sT*6.2831853+.026*sin(t*.63);
      float sCenter=-.42*sBreath*sin(sCurvePhase);
      float sSlope=1.969*sBreath*cos(sCurvePhase);
      float sSigned=(p.x-sCenter)/sqrt(1.0+sSlope*sSlope);
      sSigned+=.024*sin(t*.82+p.y*2.35)+.018*sin(p.z*2.15+causticT*.42)+(n1-.5)*.020;
      float sGate=smoothstep(-.72,-.61,p.y)*(1.0-smoothstep(.61,.72,p.y));
      float sDepth=mix(.38,1.0,smoothstep(-.58,.58,p.z));
      float sWidthMotion=1.0+.075*sin(t*.95-sT*5.4);
      float sCore=softBand(sSigned,width*.62*sWidthMotion);
      float sGlow=softBand(sSigned,width*1.42*sWidthMotion);
      float sTravelWave=.5+.5*sin(sT*9.2-causticT*.92);
      float sTravel=.86+.14*sTravelWave;
      float sGlint=pow(sTravelWave,5.0);
      float sBand=(sCore*.78+sGlow*.34)*sGate*sDepth*sTravel;
      float ambientRibbons=r1+r2*.78+r3*.58+convergence*r1*r2*1.2;
      float ribbons=ambientRibbons*(1.0-uSStrength*.18)+sBand*uSStrength*1.62;
      float shift=uSpectralShift;
      float cyanSep=softBand(fold1+shift,width*.74)+softBand(fold3+shift*1.5,width*.56)*.42;
      float blueSep=softBand(fold1-shift,width*.70)+softBand(fold2-shift*1.7,width*.58)*.34;
      float sCyan=softBand(sSigned+shift*1.45,width*.54)*sGate*sDepth;
      float sAccent=softBand(sSigned-shift*1.28,width*.58)*sGate*sDepth;
      float broadPlane=dot(q,normalize(vec3(.62,.48,.62)))+.37+.12*sin(causticT*.72+n1*2.0);
      float spectralHighlight=softBand(broadPlane,.115+width*.22)*smoothstep(-.55,.5,q.z);
      float darkCore=smoothstep(.04,.64,radius);
      float density=mix(2.55,1.32,interior)*mix(.72,1.0,darkCore);
      density*=mix(.86,1.0,uCoherence+(n3-.5)*.18);
      vec3 baseEmission=mix(core,body,interior*.72+n1*.12)*(.30+darkCore*.44);
      vec3 ribbonColor=mix(cobalt,violet,clamp(n2*1.02+q.y*.16,0.0,1.0));
      ribbonColor=mix(ribbonColor,blue,max(r1*.55,sBand*uSStrength*.86));
      vec3 spectral=cyan*(cyanSep*.34+sCyan*uSStrength*.38)+magenta*(blueSep*.22+sAccent*uSStrength*.32);
      vec3 highlightColor=mix(blue,warm,.20)*spectralHighlight;
      vec3 emission=baseEmission*density;
      emission+=mix(cobalt,blue,.72)*(.10+n1*.08)*interior*density;
      emission+=ribbonColor*ribbons*1.52;
      emission+=blue*sCore*sGate*sDepth*sTravel*uSStrength*1.28;
      emission+=mix(blue,cyan,.36)*sCore*sGate*sDepth*sGlint*uSStrength*.30;
      emission+=spectral+highlightColor*(1.35+uBloomStrength*1.2);
      accumulated+=transmittance*emission*stepLength;
      transmittance*=exp(-density*stepLength*1.12);
      if(transmittance<.015)break;
    }

    vec3 viewDirection=normalize(cameraPosition-vWorldPosition);
    float fresnel=pow(1.0-max(0.0,dot(normalize(vWorldNormal),viewDirection)),3.25);
    float angle=atan(vObjectPosition.y,vObjectPosition.x);
    float brokenRim=.27+.73*smoothstep(.18,.94,fbm(normalize(vObjectPosition)*2.2+vec3(t*.26)));
    brokenRim*=.64+.36*sin(angle*2.0+causticT*.42)*sin(angle*3.0-causticT*.31);
    brokenRim=max(.08,brokenRim);
    vec3 rimColor=mix(cyan,magenta,smoothstep(-.8,.8,sin(angle+nudge(t))));
    accumulated+=rimColor*fresnel*brokenRim*uFresnelStrength*(1.0+mix(0.0,.38,uThemeMix));
    accumulated+=cobalt*pow(fresnel,1.55)*mix(.11,.23,uThemeMix);
    accumulated*=uBrightness*uIntensity;
    accumulated=pow(max(accumulated,vec3(0.0)),vec3(1.0/max(.65,uContrast)));
    accumulated=1.0-exp(-accumulated*(1.12+uBloomStrength*.22));
    float luminance=dot(accumulated,vec3(.2126,.7152,.0722));
    accumulated=mix(vec3(luminance),accumulated,1.38);
    accumulated.b*=1.06;
    float alpha=clamp(1.0-transmittance+fresnel*.18,0.0,1.0);
    gl_FragColor=vec4(accumulated,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const colorUniform=hex=>({value:new THREE.Color(hex)});
const paletteUniforms=(prefix,palette)=>Object.fromEntries(Object.entries(palette).map(([key,value])=>[`u${prefix}${key[0].toUpperCase()}${key.slice(1)}`,colorUniform(value)]));

class OrbRenderer{
  constructor(element,{state="idle",theme="light",size=34,intensity=.8}={}){
    this.element=element;
    this.state=ORB_STATES[state]?state:"idle";
    this.theme=ORB_THEMES[theme]?theme:"light";
    this.size=Math.max(20,Number(size)||34);
    this.intensity=Math.max(.2,Math.min(1.5,intensity));
    this.destroyed=false;this.intersecting=true;this.documentVisible=!document.hidden;this.raf=0;this.successTimer=0;
    this.slowPhase=0;this.causticPhase=0;this.breathPhase=0;this.lastFrame=performance.now();
    this.reducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.current={};this.target={};this.velocity={};
    PARAM_KEYS.forEach(key=>{this.current[key]=ORB_STATES[this.state][key];this.target[key]=ORB_STATES[this.state][key];this.velocity[key]=0});
    this.themeMix=ORB_THEMES[this.theme].mix;this.themeTarget=this.themeMix;this.themeVelocity=0;
    this.initialize();
  }

  initialize(){
    this.renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:"high-performance",premultipliedAlpha:true,failIfMajorPerformanceCaveat:true});
    this.renderer.setClearColor(0x000000,0);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.NoToneMapping;
    this.renderer.domElement.setAttribute("aria-hidden","true");
    this.element.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(32,1,.1,20);
    this.camera.position.set(0,0,3.35);
    this.geometry=new THREE.SphereGeometry(1,64,48);
    this.uniforms={
      uSlowPhase:{value:0},uCausticPhase:{value:0},uBreathPhase:{value:0},uFlowSpeed:{value:this.current.flowSpeed},uFlowScale:{value:this.current.flowScale},
      uDeformation:{value:this.current.deformation},uBrightness:{value:this.current.brightness},uContrast:{value:this.current.contrast},uRibbonDensity:{value:this.current.ribbonDensity},
      uRibbonWidth:{value:this.current.ribbonWidth},uSpectralShift:{value:this.current.spectralShift},uFresnelStrength:{value:this.current.fresnelStrength},uBloomStrength:{value:this.current.bloomStrength},
      uBreathingAmplitude:{value:this.current.breathingAmplitude},uBreathingSpeed:{value:this.current.breathingSpeed},uTurbulence:{value:this.current.turbulence},
      uDirectionality:{value:this.current.directionality},uPulseRate:{value:this.current.pulseRate},uCoherence:{value:this.current.coherence},uIntensity:{value:this.intensity},
      uSStrength:{value:1.02},uThemeMix:{value:this.themeMix},uReducedMotion:{value:this.reducedMotion?1:0},uSteps:{value:20},
      ...paletteUniforms("Dark",ORB_THEMES.dark.palette),...paletteUniforms("Light",ORB_THEMES.light.palette)
    };
    this.material=new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.uniforms,transparent:true,depthWrite:false,side:THREE.FrontSide});
    this.mesh=new THREE.Mesh(this.geometry,this.material);this.scene.add(this.mesh);
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.element);
    this.intersectionObserver=new IntersectionObserver(entries=>{this.intersecting=entries[0]?.isIntersecting??true;this.syncLoop()},{rootMargin:"48px"});
    this.intersectionObserver.observe(this.element);
    this.motionQuery=matchMedia("(prefers-reduced-motion: reduce)");
    this.onMotionChange=event=>{this.reducedMotion=event.matches;this.uniforms.uReducedMotion.value=event.matches?1:0;if(event.matches)this.renderOnce();this.syncLoop()};
    this.motionQuery.addEventListener?.("change",this.onMotionChange);
    this.onVisibilityChange=()=>{this.documentVisible=!document.hidden;this.syncLoop()};
    document.addEventListener("visibilitychange",this.onVisibilityChange);
    this.resize();this.syncLoop();
  }

  criticalStep(current,target,velocity,duration,dt){
    const omega=4.6/Math.max(.12,duration),change=current-target,decay=Math.exp(-omega*dt),temp=(velocity+omega*change)*dt;
    return{value:target+(change+temp)*decay,velocity:(velocity-omega*temp)*decay};
  }

  update(dt){
    const duration=ORB_STATES[this.state].transition;
    PARAM_KEYS.forEach(key=>{const next=this.criticalStep(this.current[key],this.target[key],this.velocity[key],duration,dt);this.current[key]=next.value;this.velocity[key]=next.velocity;const uniform=this.uniforms[`u${key[0].toUpperCase()}${key.slice(1)}`];if(uniform)uniform.value=next.value});
    const themeNext=this.criticalStep(this.themeMix,this.themeTarget,this.themeVelocity,.58,dt);this.themeMix=themeNext.value;this.themeVelocity=themeNext.velocity;
    const motionFactor=this.reducedMotion?.08:1;
    this.slowPhase+=dt*this.current.flowSpeed*4.2*motionFactor;
    this.causticPhase+=dt*this.current.flowSpeed*8.8*motionFactor;
    this.breathPhase+=dt*this.current.breathingSpeed*6.2831853*(this.reducedMotion?0:1);
    this.uniforms.uSlowPhase.value=this.slowPhase;this.uniforms.uCausticPhase.value=this.causticPhase;this.uniforms.uBreathPhase.value=this.breathPhase;this.uniforms.uThemeMix.value=this.themeMix;
  }

  render=now=>{this.raf=0;if(!this.shouldRun())return;const dt=Math.min(.05,Math.max(.001,(now-this.lastFrame)/1000));this.lastFrame=now;this.update(dt);this.renderer.render(this.scene,this.camera);this.raf=requestAnimationFrame(this.render)};
  shouldRun(){return !this.destroyed&&this.intersecting&&this.documentVisible&&!this.reducedMotion}
  syncLoop(){if(this.shouldRun()){if(!this.raf){this.lastFrame=performance.now();this.raf=requestAnimationFrame(this.render)}}else{if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;if(this.renderer)this.renderOnce()}}
  renderOnce(){if(!this.renderer)return;this.update(1/60);this.renderer.render(this.scene,this.camera)}
  resize(){if(!this.renderer)return;const rect=this.element.getBoundingClientRect();const pixels=Math.max(20,Math.round(Math.min(rect.width||this.size,rect.height||this.size)));const dprCap=pixels<64?1:pixels<160?1.5:2;this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,dprCap));this.renderer.setSize(pixels,pixels,false);this.uniforms.uSteps.value=pixels<40?14:pixels<72?18:pixels<128?24:30;this.renderOnce()}
  setState(next){if(!ORB_STATES[next])return;window.clearTimeout(this.successTimer);this.state=next;PARAM_KEYS.forEach(key=>{this.target[key]=ORB_STATES[next][key]});this.syncLoop();if(next==="success")this.successTimer=window.setTimeout(()=>this.setState("idle"),1450)}
  setTheme(next){if(!ORB_THEMES[next])return;this.theme=next;this.themeTarget=ORB_THEMES[next].mix;this.syncLoop()}
  destroy(){this.destroyed=true;if(this.raf)cancelAnimationFrame(this.raf);window.clearTimeout(this.successTimer);this.resizeObserver?.disconnect();this.intersectionObserver?.disconnect();this.motionQuery?.removeEventListener?.("change",this.onMotionChange);document.removeEventListener("visibilitychange",this.onVisibilityChange);this.geometry?.dispose();this.material?.dispose();this.renderer?.dispose();this.renderer?.domElement.remove()}
}

function resolvedTheme(theme){
  if(theme==="light"||theme==="dark")return theme;
  return document.documentElement.dataset.theme==="dark"?"dark":"light";
}

export function SavantOrb({state="idle",theme="auto",size=34,className="",label="Savant",onFallback}={}){
  const mountRef=useRef(null),rendererRef=useRef(null);
  const [fallback,setFallback]=useState(false);
  const safeState=ORB_STATES[state]?state:"idle";
  const [presentedState,setPresentedState]=useState(safeState);
  const activeTheme=resolvedTheme(theme);
  useEffect(()=>{
    const mount=mountRef.current;if(!mount)return;
    try{rendererRef.current=new OrbRenderer(mount,{state:safeState,theme:activeTheme,size});mount.dataset.ready="true"}
    catch(error){setFallback(true);mount.dataset.fallback="true";onFallback?.(error)}
    return()=>{rendererRef.current?.destroy();rendererRef.current=null}
  },[]);
  useEffect(()=>{
    setPresentedState(safeState);
    rendererRef.current?.setState(safeState);
    if(safeState!=="success")return;
    const settleTimer=window.setTimeout(()=>setPresentedState("idle"),1450);
    return()=>window.clearTimeout(settleTimer);
  },[safeState]);
  useEffect(()=>rendererRef.current?.setTheme(activeTheme),[activeTheme]);
  useEffect(()=>{
    if(theme!=="auto")return;
    const root=document.documentElement;
    const observer=new MutationObserver(()=>rendererRef.current?.setTheme(resolvedTheme("auto")));
    observer.observe(root,{attributes:true,attributeFilter:["data-theme"]});
    return()=>observer.disconnect();
  },[theme]);
  return <span className={`savant-orb ${className}`.trim()} style={{"--savant-orb-size":`${Math.max(20,Number(size)||34)}px`}} data-state={presentedState} data-theme={activeTheme} role="img" aria-label={`${label} ${presentedState}`}>
    <span className="savant-orb-fallback" aria-hidden="true"><svg viewBox="0 0 100 100"><defs><radialGradient id="orbCore" cx="38%" cy="30%"><stop offset="0" stopColor="#294fd4"/><stop offset=".62" stopColor="#11256f"/><stop offset="1" stopColor="#050b2e"/></radialGradient><linearGradient id="orbS" x1=".15" y1=".1" x2=".8" y2=".9"><stop stopColor="#91dcff"/><stop offset=".42" stopColor="#2f68ff"/><stop offset="1" stopColor="#1f45bd"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="url(#orbCore)"/><path d="M72 26C61 17 38 20 31 33c-7 13 8 17 19 18 12 1 21 6 17 14-5 11-26 13-39 3" fill="none" stroke="url(#orbS)" strokeWidth="13" strokeLinecap="round"/><path d="M67 25c-10-4-24-2-30 6" fill="none" stroke="#dcecff" strokeOpacity=".76" strokeWidth="3" strokeLinecap="round"/></svg></span>
    <span ref={mountRef} className="savant-orb-webgl" aria-hidden="true"/>
  </span>;
}

export default SavantOrb;
