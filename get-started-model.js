/* Get Started checklist. Credits describe the local prototype, never billing. */
(function(root){
  'use strict';
  const tasks=Object.freeze([
    {id:'channels',title:'Connect email and Slack',doneTitle:'Email and Slack connected',navLabel:'Email & Slack',icon:'Mail',action:'Connect',manageAction:'Manage channels',panelPrompt:'Connect email and Slack for alerts and approvals.',panelDone:'Both channels are ready for alerts and approvals.',description:'Get alerts, approvals and Savant updates where you already work.',footnote:'Only the channels you pick.',destination:'Connectors'},
    {id:'notifications',title:'Set your notification preferences',doneTitle:'Notifications set',navLabel:'Notifications',icon:'Bell',action:'Set alerts',manageAction:'Edit alerts',panelPrompt:'Choose which alerts reach you.',panelDone:'You’ll receive the alerts you chose.',description:'Choose what reaches you, where, and how often: signals, approvals and agent results.',footnote:'Change it anytime from Notifications.',destination:'Notifications'},
    {id:'visitor-reveal',title:'Turn on visitor reveal',doneTitle:'Visitor setup configured',navLabel:'Visitor reveal',icon:'Globe2',action:'Set up site',manageAction:'View setup',panelPrompt:'Add one snippet to see which companies visit.',panelDone:'Website configuration saved.',description:'See which companies are on your site, what they read and when they come back.',footnote:"One snippet on your site. That's it.",destination:'Website Visitors'},
    {id:'icp',title:'Define your ICP',doneTitle:'Your ICP is ready',navLabel:'Your ICP',icon:'Target',action:'Define ICP',manageAction:'Review ICP',panelPrompt:'Show Sprouts what a good-fit account looks like.',panelDone:'Sprouts can use it to find better-fit accounts.',description:'Find accounts that fit. Search the database in plain language or start from your ICP.',summary:'Define what a good-fit account or contact looks like.',destination:'ICP fit'},
    {id:'voice',title:'Set your voice and tone',doneTitle:'Voice and tone set',navLabel:'Voice & tone',icon:'Mic2',action:'Set style',manageAction:'Edit style',panelPrompt:'Help Savant write in your voice.',panelDone:'Savant can use your style in new drafts.',description:'Savant writes every draft in it, so approvals need fewer edits.',destination:'Writing Style'},
    {id:'team',title:'Invite your team',doneTitle:'Team invitations sent',navLabel:'Your team',icon:'UsersRound',action:'Invite team',manageAction:'Manage team',panelPrompt:'Bring teammates into one workspace.',panelDone:'Invitations are sent; teammates may still need to accept.',description:'Owners, approvers and a shared sender pool.',destination:'Team members'},
    {id:'crm',title:'Import from your CRM',doneTitle:'CRM import complete',navLabel:'CRM import',icon:'Building2',action:'Import CRM',manageAction:'View CRM',panelPrompt:'Bring in accounts, contacts and owners. Nothing writes back.',panelDone:'Accounts, contacts and owners are ready to review.',description:'Salesforce or HubSpot. Accounts, contacts and owners come across; nothing is written back until you say so.',summary:'Bring accounts, contacts and owners from Salesforce or HubSpot.',destination:'Connectors'}
  ]);
  const legacyIds=new Set(['mailbox','domains','linkedin','icp','voice','team','crm']);
  const valid=id=>tasks.some(t=>t.id===id);
  function normalizeItems(items){
    if(!Array.isArray(items))return [];
    const seen=new Set();
    return items.filter(item=>item&&typeof item.name==='string'&&item.name.trim()).map(item=>({id:String(item.id||item.name).slice(0,160),name:item.name.trim().slice(0,160)})).filter(item=>!seen.has(item.id)&&seen.add(item.id));
  }
  function activeAccountIcps({customs=[],catalogue=[],statuses={},recommended,source,previousItems=[]}={}){
    const items=[];
    if(recommended?.active&&(source==='recommended-account'||previousItems.some(item=>item.id==='recommended-account')))items.push({id:'recommended-account',name:recommended.name});
    for(const record of [...catalogue,...customs]){
      const name=record[0],id=`icp:${name}`,status=statuses[`account:${name}`];
      if(status==='Active'||status!=='Inactive'&&(customs.includes(record)||source===id))items.push({id,name});
    }
    return normalizeItems(items);
  }
  function normalize(value={},now=Date.now()){
    const modern=value.version>=2;
    const previous=Array.isArray(value.completed)?value.completed:[];
    // The old first-run state preselected ICP as complete without a saved ICP.
    // Keep its historical reward, then let the ICP owner establish current readiness.
    const completed=[...new Set(previous.filter(id=>valid(id)&&(value.version>=3||id!=='icp'||value.started?.includes('icp'))))];
    const rewarded=[...new Set((Array.isArray(value.rewarded)?value.rewarded:previous).filter(valid))];
    const deferred=[...new Set((Array.isArray(value.deferred)?value.deferred:[]).filter(id=>valid(id)&&!completed.includes(id)))];
    const started=[...new Set((Array.isArray(value.started)?value.started:[]).filter(valid))];
    const notUsing=[...new Set((Array.isArray(value.notUsing)?value.notUsing:[]).filter(id=>valid(id)&&!completed.includes(id)))];
    const attention=[...new Set((Array.isArray(value.attention)?value.attention:[]).filter(id=>valid(id)&&!completed.includes(id)))];
    const legacyDone=new Set(['mailbox','icp',...previous].filter(id=>legacyIds.has(id))).size;
    const balance=modern&&Number.isSafeInteger(value.balance)&&value.balance>=0?value.balance:48818+(legacyDone-2)*25;
    const selected=valid(value.selected)?value.selected:tasks.find(t=>!completed.includes(t.id)&&!deferred.includes(t.id)&&!notUsing.includes(t.id))?.id||tasks[0].id;
    const details=value.details&&typeof value.details==='object'?Object.fromEntries(Object.entries(value.details).filter(([id,detail])=>valid(id)&&typeof detail==='string').map(([id,detail])=>[id,detail.slice(0,160)])):{};
    const items=Object.fromEntries(['icp','visitor-reveal'].map(id=>[id,normalizeItems(value.items?.[id])]));
    const sources=value.sources&&typeof value.sources==='object'?Object.fromEntries(Object.entries(value.sources).filter(([id,source])=>valid(id)&&typeof source==='string').map(([id,source])=>[id,source.slice(0,80)])):{};
    const firstAdminVisitAt=Number.isFinite(value.firstAdminVisitAt)&&value.firstAdminVisitAt>0?value.firstAdminVisitAt:null;
    const navDismissedAt=Number.isFinite(value.navDismissedAt)&&value.navDismissedAt>0?value.navDismissedAt:null;
    return {version:3,completed,rewarded,deferred,started,notUsing,attention,selected,balance,details,items,sources,firstAdminVisitAt,navDismissedAt};
  }
  function begin(value,id){const next=normalize(value);if(valid(id)&&!next.started.includes(id))next.started.push(id);return next;}
  function complete(value,id,evidence){
    const next=normalize(value);
    if(valid(id)&&!next.completed.includes(id))next.completed.push(id);
    if(valid(id)&&!next.rewarded.includes(id)){next.rewarded.push(id);next.balance+=25;}
    const detail=typeof evidence==='string'?evidence:evidence?.detail;
    if(valid(id)&&typeof detail==='string'&&detail.trim())next.details[id]=detail.trim().slice(0,160);
    if(valid(id)&&typeof evidence?.source==='string')next.sources[id]=evidence.source.slice(0,80);
    if(valid(id)&&Array.isArray(evidence?.items))next.items[id]=normalizeItems(evidence.items);
    next.deferred=next.deferred.filter(x=>x!==id);
    next.notUsing=next.notUsing.filter(x=>x!==id);
    next.attention=next.attention.filter(x=>x!==id);
    return next;
  }
  function invalidate(value,id){const next=normalize(value);if(next.completed.includes(id)){next.completed=next.completed.filter(x=>x!==id);next.attention.push(id);}return next;}
  function defer(value,id){
    const next=normalize(value);
    if(valid(id)&&!next.completed.includes(id)&&!next.deferred.includes(id))next.deferred.push(id);
    next.selected=tasks.find(t=>!next.completed.includes(t.id)&&!next.deferred.includes(t.id))?.id||tasks.find(t=>!next.completed.includes(t.id))?.id||id;
    return next;
  }
  function setNotUsing(value,id,on=true){const next=normalize(value);if(!valid(id))return next;next.notUsing=next.notUsing.filter(x=>x!==id);if(on&&!next.completed.includes(id))next.notUsing.push(id);return next;}
  function dismiss(value,now=Date.now()){const next=normalize(value,now);next.navDismissedAt=now;return next;}
  function visitAdmin(value,now=Date.now()){const next=normalize(value,now);if(!next.firstAdminVisitAt)next.firstAdminVisitAt=now;return next;}
  function progress(value){const state=normalize(value),total=tasks.length-state.notUsing.length,done=state.completed.filter(id=>!state.notUsing.includes(id)).length;return {done,total,earned:state.rewarded.length*25,reward:tasks.length*25,credits:state.balance};}
  function showNavItem(value,now=Date.now()){
    const state=normalize(value,now),p=progress(state);
    return !state.navDismissedAt&&p.done<p.total&&(!state.firstAdminVisitAt||now-state.firstAdminVisitAt<30*86400000);
  }
  function showSetupBanner(value,module){
    const p=progress(value);
    return module!=='get-started'&&p.done<p.total;
  }
  function connectedChannels(connections=[]){
    const activated=item=>item?.connected&&item.status==='healthy'&&item.history?.some(event=>event.title==='Connection activated');
    const mail=connections.find(item=>['gmail','outlook'].includes(item.id)&&activated(item));
    const slack=connections.find(item=>item.id==='slack'&&activated(item));
    return mail&&slack?{mail,slack}:null;
  }
  function verifiedVisitorDomains(domains=[]){return domains.filter(domain=>!['d1','d2','d3'].includes(domain.id)&&!domain.archived&&domain.verified&&domain.tracking);}
  function verifiedVisitorDomain(domains=[]){return verifiedVisitorDomains(domains)[0]||null;}
  root.SproutsGetStartedModel={tasks,normalizeItems,activeAccountIcps,normalize,begin,complete,invalidate,defer,setNotUsing,dismiss,visitAdmin,progress,showNavItem,showSetupBanner,connectedChannels,verifiedVisitorDomain,verifiedVisitorDomains};
})(typeof window==='undefined'?globalThis:window);
