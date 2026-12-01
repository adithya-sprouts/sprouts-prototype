import React,{useId} from 'react';

export const AGENT_IDENTITIES={
 outbound:{label:'Outreach agent',top:'#B0CEFF',base:'#6F9FFF',rim:'#C7DBFF',ink:'#14264A'},
 visitor:{label:'Visitor agent',top:'#B4EDEA',base:'#73C8D3',rim:'#BFE7E9',ink:'#143643'},
 icp:{label:'Research agent',top:'#DAD2FF',base:'#AB9AE4',rim:'#DDD4F6',ink:'#2D2748'},
};
export const ROLE_BY_ART={'pricing-outreach-v1':'outbound','visitor-identification-v1':'visitor','account-research-v1':'icp'};

// Original character artwork for agent identity; controls use Sprouts Central icons.
export default function AgentAvatar({agent='outbound',className=''}){
 const role=AGENT_IDENTITIES[agent]?agent:'outbound',p=AGENT_IDENTITIES[role],uid=useId().replace(/:/g,'');
 const shell='M17 2h14c5 0 8 2 10 6l6 11c2 3 2 7 0 10l-6 11c-2 4-5 6-10 6H17c-5 0-8-2-10-6L1 29c-2-3-2-7 0-10L7 8c2-4 5-6 10-6Z';
 return <span className={'op-art op-agent-avatar '+role+' '+className} role="img" aria-label={p.label} title={p.label}>
 <svg viewBox="-2 0 52 48" fill="none" aria-hidden="true">
  <defs><linearGradient id={uid+'face'} x1="13" y1="10" x2="36" y2="39" gradientUnits="userSpaceOnUse"><stop stopColor={p.top}/><stop offset="1" stopColor={p.base}/></linearGradient></defs>
  <path d={shell} fill={p.rim}/>
  <path d={shell} transform="translate(4.3 4.3) scale(.82)" fill={p.ink}/>
  {role==='outbound'?<g className="op-outreach-character">
   <path d="M16 11h15a8 8 0 0 1 8 8v9a8 8 0 0 1-8 8h-3l-6 4v-4h-6a8 8 0 0 1-8-8v-9a8 8 0 0 1 8-8Z" fill={'url(#'+uid+'face)'}/>
   <g className="op-avatar-eyes" fill={p.ink}><rect x="16" y="19" width="4" height="7" rx="2"/><rect x="28" y="19" width="4" height="7" rx="2"/></g><path d="M19 30c3 3 7 3 10 0" stroke={p.ink} strokeWidth="1.8" strokeLinecap="round"/>
  </g>:role==='visitor'?<>
   <circle cx="24" cy="24" r="16" fill={'url(#'+uid+'face)'}/>
   <g stroke={p.ink} strokeOpacity=".4" strokeWidth="1.25"><g className="op-globe-meridians"><ellipse cx="24" cy="24" rx="8" ry="16"/><path d="M24 8v32"/></g><path d="M10 16h28M8 24h32M10 32h28"/></g>
   <rect x="13" y="18" width="22" height="13" rx="6.5" fill={p.top}/>
   <g className="op-avatar-eyes" fill={p.ink}><rect x="17" y="21" width="4" height="7" rx="2"/><rect x="27" y="21" width="4" height="7" rx="2"/></g>
  </>:<>
   <path d="M13 12c4-3 18-3 22 0 4 4 5 19 0 23-5 4-17 4-22 0-5-4-4-19 0-23Z" fill={'url(#'+uid+'face)'}/>
   <path className="op-research-brows" d="m14 16 7-1m7 0 6 1" stroke={p.ink} strokeWidth="1.5" strokeLinecap="round"/>
   <g stroke={p.ink} strokeWidth="1.8"><rect x="11" y="20" width="12" height="10" rx="4"/><rect x="25" y="20" width="12" height="10" rx="4"/><path d="M23 23h2M9 21h2m26 0h2"/></g>
   <g className="op-research-gaze"><g className="op-avatar-eyes" fill={p.ink}><rect x="16" y="22" width="3" height="5" rx="1.5"/><rect x="29" y="22" width="3" height="5" rx="1.5"/></g></g><path className="op-lens-glint" d="m13 24 3-3m12 3 3-3" stroke="white" strokeWidth="1.3" strokeLinecap="round"/>
  </>}
 </svg></span>
}
