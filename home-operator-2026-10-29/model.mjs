export const KEY='sprouts-operator-home-v2-layout';
export const STATES=[['returning','Returning home'],['day-one','Day one'],['savant-working','Savant working'],['savant-open','Savant answer'],['review','Review draft'],['brief-writing','Brief writing'],['brief-listening','Brief listening'],['approved','Just approved'],['caught-up','All caught up'],['signals-empty','Signals: empty filter']];
export const CATALOG=[
 {id:'waiting',title:'Waiting on you',description:'Review the messages your agents prepared.',icon:'mail',category:'Attention',size:8,sizes:[8,12],tone:'blue'},
 {id:'agents',title:'Your agents',description:'See what agents are doing and what needs your review.',icon:'agent',category:'Activity',size:4,sizes:[4,8],tone:'violet'},
 {id:'signals',title:'Buying signals',description:'Track website visits, intent, hiring and funding.',icon:'pulse',category:'Accounts',size:8,sizes:[8,12],tone:'blue'},
 {id:'completed',title:'Completed for you',description:'Review the accounts your research agent found.',icon:'check',category:'Activity',size:4,sizes:[4,8],tone:'green'},
 {id:'performance',title:'This week',description:'Accounts, engagement, meetings and replies.',icon:'trend',category:'Performance',size:4,sizes:[4,8],tone:'blue'},
 {id:'opportunity',title:'Opportunity spotted',description:'See why an account is worth a follow-up—and review the draft.',icon:'target',category:'Attention',size:4,sizes:[4,8],tone:'amber'},
 {id:'saved',title:'Continue working',description:'Pick up a search, list or Savant session.',icon:'list',category:'Activity',size:4,sizes:[4,8],tone:'violet'},
 {id:'credits',title:'Credits',description:'Check your balance and next reset date.',icon:'coins',category:'Performance',size:12,sizes:[4,12],tone:'blue'},
 {id:'campaign',title:'Campaign pulse',description:'Track campaign replies and drafts to review.',icon:'send',category:'Performance',size:4,sizes:[4,8],tone:'blue'},
 {id:'watchlist',title:'Account watch',description:'Follow new leaders and activity at closed-lost accounts.',icon:'search',category:'Accounts',size:4,sizes:[4,8],tone:'violet'},
 {id:'connections',title:'Connections',description:'Check your CRM, mailbox and website tracking.',icon:'link',category:'Activity',size:4,sizes:[4,8],tone:'cyan'},
 {id:'setup',title:'Set up your workspace',description:'Define your ICP and connect your tools.',icon:'settings',category:'Getting started',size:8,sizes:[8,12],tone:'blue'},
 {id:'templates',title:'Start an agent',description:'Choose a ready-to-use GTM workflow.',icon:'agent',category:'Getting started',size:4,sizes:[4,8],tone:'violet'},
 {id:'team',title:'Bring your team',description:'Share your lists, agents and ideal customer profile.',icon:'people',category:'Getting started',size:4,sizes:[4,8],tone:'blue'},
 {id:'firstbrief',title:'Your first brief',description:'Set the time for your daily summary.',icon:'clock',category:'Getting started',size:4,sizes:[4,8],tone:'blue'},
];
export const defaultLayout=(day=false)=>(day?['setup','templates','firstbrief','team','connections','credits']:['waiting','agents','signals','completed','performance','opportunity','saved','credits']).map(id=>({id,size:CATALOG.find(w=>w.id===id).size,scope:'all'}));
export function cleanLayout(value,day=false){if(!Array.isArray(value))return defaultLayout(day);const seen=new Set();return value.filter(w=>w&&CATALOG.some(c=>c.id===w.id)&&!seen.has(w.id)&&seen.add(w.id)).map(w=>{const c=CATALOG.find(c=>c.id===w.id);return {id:w.id,size:c.sizes.includes(w.size)?w.size:c.size,scope:['all','fintech','leaders','closed-lost','visitors'].includes(w.scope)?w.scope:'all'}})}
export function moveWidget(list,id,to){const from=list.findIndex(w=>w.id===id);if(from<0)return list;const next=[...list];const [item]=next.splice(from,1);next.splice(Math.max(0,Math.min(to,next.length)),0,item);return next;}
export const DRAFTS=[
 {id:'priya',name:'Priya Raman',company:'Stripe',photo:'priya-sharma',role:'VP Revenue',channel:'Email',agent:'visitor',time:'8:12 AM',subject:'Keeping Stripe’s CRM data current',body:'Hi Priya,\n\nSaw Stripe is hiring three RevOps roles. As the team grows, stale contacts and duplicate accounts can slow down lead routing.\n\nSprouts helps keep account and contact data current, so reps spend less time cleaning the CRM.\n\nWorth a 20-minute look next week?\n\nDharam',schedule:'Tomorrow, 9:00 AM · recipient’s time'},
 {id:'daniel',name:'Daniel Okafor',company:'Ramp',photo:'daniel-cohen',role:'Head of Sales',channel:'LinkedIn',agent:'outbound',time:'7:54 AM',subject:'Connection note',body:'Hi Daniel, congrats on Ramp’s funding. How are you keeping account data current as the sales team grows? Happy to compare notes.',schedule:'Tomorrow, 10:00 AM · recipient’s time'},
 {id:'mei',name:'Mei Lin',company:'Plaid',photo:'hana-sato',role:'Director of RevOps',channel:'Email',agent:'outbound',time:'7:40 AM',subject:'Re: Thursday at 11',body:'Thanks Mei. Thursday at 11 works for us. I’ll send an invite with a short agenda.\n\nLooking forward to the conversation,\nDharam',schedule:'2 minutes after approval'},
];
export const AGENTS=[{id:'outbound',name:'Q4 FinTech outbound',art:'pricing-outreach-v1',tone:'blue'},{id:'visitor',name:'Website visitor follow-up',art:'visitor-identification-v1',tone:'cyan'},{id:'icp',name:'ICP refresh',art:'account-research-v1',tone:'violet'}];
export const SIGNALS=[
 {id:'stripe',name:'Stripe',kind:'visit',fit:94,detail:'6 visits to your pricing page this week',when:'2h ago',fresh:true},
 {id:'ramp',name:'Ramp',kind:'funding',fit:88,detail:'New funding announced',when:'Yesterday',fresh:true},
 {id:'plaid',name:'Plaid',kind:'intent',fit:86,detail:'Researching revenue operations tools',when:'Yesterday',fresh:true},
 {id:'rippling',name:'Rippling',kind:'hiring',fit:79,detail:'Hiring 4 SDRs and a RevOps lead',when:'2d ago'},
 {id:'navan',name:'Navan',kind:'visit',fit:74,detail:'3 sales leaders viewed your case studies',when:'2d ago'},
 {id:'carta',name:'Carta',kind:'intent',fit:71,detail:'Comparing data enrichment vendors',when:'3d ago'},
];
export const KINDS={visit:['globe','Website visit','blue'],intent:['pulse','Intent surge','violet'],hiring:['work','Hiring','amber'],funding:['coins','Funding','green']};
export function remaining(drafts,approved,agent){return drafts.filter(d=>!approved.includes(d.id)&&(!agent||d.agent===agent))}
export const initialApproved=state=>state==='caught-up'?DRAFTS.map(d=>d.id):state==='approved'?['priya']:[];
// Finite local prototype run: two prepared messages, three checks each. No sends.
export const OUTREACH_STAGES=[
 {short:'Context',label:'Checking account context',detail:'Account signal checked',icon:'search'},
 {short:'Message',label:'Checking the message',detail:'Message wording checked',icon:'edit'},
 {short:'Review',label:'Saving for your review',detail:'Draft ready to review',icon:'check'},
];
export function advanceOutreach(step,paused){return paused?step:Math.min(step+1,6)}
