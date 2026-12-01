/* Workspace Results: one read-only snapshot for the page and its PDF. */
(function(host){
  'use strict';
  const channelOptions=[['all','All channels','layers'],['Email','Email','mail'],['LinkedIn','LinkedIn','li-neutral'],['Call','Calls','phone']];
  const channelIds=channelOptions.slice(1).map(([id])=>id);
  function selectedChannels(filters={}){
    if(Array.isArray(filters.channels)){
      const ids=channelIds.filter(id=>filters.channels.includes(id));
      return ids.length===channelIds.length?null:ids;
    }
    return channelIds.includes(filters.channel)?[filters.channel]:null;
  }
  function scopeFacts(facts,channels){
    if(channels===null)return facts;
    const scoped=empty();
    for(const [channel,key] of [['Email','email'],['LinkedIn','linkedin'],['Call','calls']])if(channels.includes(channel))add(scoped[key],facts[key]);
    return scoped;
  }
  const count=value=>Math.max(0,Number(value)||0);
  const number=value=>count(value).toLocaleString('en-US');
  const rate=(value,total)=>total?(100*value/total).toFixed(1)+'%':'—';
  const empty=()=>({email:{sent:0,delivered:0,opened:0,replies:0,bounced:0,meetings:0},linkedin:{requests:0,accepted:0,sent:0,replies:0,meetings:0},calls:{attempts:0,connected:0,notAnswered:0,voicemail:0,interested:0,meetings:0,notInterested:0,callbacks:0},other:{sent:0,replies:0,meetings:0}});
  // Channel-specific examples for the three original demo campaigns. These
  // partition their message activity; never attach example history to copies.
  const examples={
    'campaign-1':{email:{sent:131,delivered:127,replies:17,bounced:4,meetings:6},linkedin:{requests:33,accepted:20}},
    'campaign-2':{email:{sent:169,delivered:163,replies:22,bounced:6,meetings:7},linkedin:{requests:41,accepted:26,sent:28,replies:4,meetings:2}},
    'campaign-3':{email:{sent:116,delivered:111,replies:8,bounced:5,meetings:2}}
  };
  function add(target,source){for(const key of Object.keys(target))target[key]+=count(source?.[key]);}
  function campaignFacts(campaign,calls=[]){
    const facts=empty(),example=campaign.demo&&examples[campaign.id];
    if(example){add(facts.email,example.email);add(facts.linkedin,example.linkedin);}
    if(campaign.channelMetrics){
      for(const [channel,key] of [['Email','email'],['LinkedIn','linkedin']]){
        if(campaign.channelMetrics[channel]){facts[key]=empty()[key];add(facts[key],campaign.channelMetrics[channel]);}
      }
    }
    for(const byStep of Object.values(campaign.peopleActivity||{}))for(const [stepId,value] of Object.entries(byStep)){
      const step=campaign.steps?.find(step=>step.id===stepId);
      if(!step||!['Email','LinkedIn'].includes(step.channel)||campaign.channelMetrics?.[step.channel])continue;
      const events=(Array.isArray(value)?value:[value]).filter(event=>!(example&&event.sample));
      if(!events.length)continue;
      const labels=events.map(event=>String(event.type||event.status||'').toLowerCase());
      const has=pattern=>labels.some(label=>pattern.test(label));
      const connection=step.channel==='LinkedIn'&&/connection|invite/i.test(step.name+' '+step.options?.type);
      const replied=events.some(event=>event.direction==='inbound'||/repl|received/i.test(event.type||event.status||''));
      const sent=has(/sent|delivered|opened|message|connected|accepted|invited/)||replied;
      const booked=has(/meeting|booked/);
      if(step.channel==='Email'){
        facts.email.sent+=Number(sent||has(/bounc/));facts.email.delivered+=Number(replied||has(/delivered|opened/));
        facts.email.opened+=Number(has(/opened/));facts.email.replies+=Number(replied);
        facts.email.bounced+=Number(has(/bounc|failed/));facts.email.meetings+=Number(booked);
      }else{
        facts.linkedin[connection?'requests':'sent']+=Number(sent);
        facts.linkedin.accepted+=Number(connection&&has(/connected|accepted/));
        facts.linkedin.replies+=Number(replied);facts.linkedin.meetings+=Number(booked);
      }
    }
    const seen=new Set();
    for(const call of calls){
      const key=String(call.key||[call.person??call.id,call.step,call.time,call.outcome].join(':'));
      if(seen.has(key))continue;seen.add(key);
      const label=String(call.outcome||'').toLowerCase();
      facts.calls.attempts++;
      if(/voicemail/.test(label))facts.calls.voicemail++;
      else if(/not answered|no answer|unanswered|couldn.t reach|wrong number|failed|phone menu/.test(label))facts.calls.notAnswered++;
      else facts.calls.connected++;
      if(/not interested|do not call|asked not/.test(label))facts.calls.notInterested++;
      else if(/meeting|booked/.test(label))facts.calls.meetings++;
      else if(/interested|qualified/.test(label))facts.calls.interested++;
      else if(/callback|call back/.test(label))facts.calls.callbacks++;
    }
    // Older imported totals have no channel attribution. Preserve them only
    // in All channels rather than inventing an Email/LinkedIn split.
    if(!example){
      facts.other.sent=Math.max(0,count(campaign.metrics?.sent)-facts.email.sent-facts.linkedin.requests-facts.linkedin.sent);
      facts.other.replies=Math.max(0,count(campaign.metrics?.replies)-facts.email.replies-facts.linkedin.replies);
      facts.other.meetings=Math.max(0,count(campaign.metrics?.meetings)-facts.email.meetings-facts.linkedin.meetings-facts.calls.meetings);
    }
    return facts;
  }
  function totals(facts,channel){
    const e=facts.email,l=facts.linkedin,c=facts.calls,o=facts.other;
    if(channel==='Email')return {activities:e.sent,engagements:e.replies,positive:e.meetings,meetings:e.meetings};
    if(channel==='LinkedIn')return {activities:l.requests+l.sent,engagements:l.replies,positive:l.meetings,meetings:l.meetings};
    if(channel==='Call')return {activities:c.attempts,engagements:c.connected,positive:c.interested+c.meetings,meetings:c.meetings};
    return {activities:e.sent+l.requests+l.sent+c.attempts+o.sent,engagements:e.replies+l.replies+c.connected+o.replies,positive:e.meetings+l.meetings+c.interested+c.meetings+o.meetings,meetings:e.meetings+l.meetings+c.meetings+o.meetings};
  }
  function snapshot(db,filters={},getCalls=campaign=>Object.entries(campaign.dialerRecords||{}).map(([key,value])=>({...value,key}))){
    const channels=selectedChannels(filters),includes=id=>channels===null||channels.includes(id);
    const channel=channels===null?'all':channels.length===1?channels[0]:'mixed';
    const channelLabel=channels===null?'All channels':channels.length?channels.map(id=>channelOptions.find(([key])=>key===id)[1]).join(' + '):'No channels';
    const chosen=filters.campaignIds===null||filters.campaignIds===undefined?null:new Set(filters.campaignIds.map(String));
    const campaigns=(db.campaigns||[]).filter(c=>!c.archived&&(!chosen||chosen.has(String(c.id))));
    const facts=empty(),rows=campaigns.map(campaign=>{
      const value=scopeFacts(campaignFacts(campaign,getCalls(campaign)),channels);
      for(const key of Object.keys(facts))add(facts[key],value[key]);
      return {id:campaign.id,name:campaign.name,status:campaign.status,facts:value,...totals(value,channel)};
    });
    const e=facts.email,l=facts.linkedin,c=facts.calls,all=totals(facts,channel);
    const kpi=(label,value,glyph,help,tone='accent')=>({label,value,display:typeof value==='number'?number(value):value,glyph,help,tone});
    const kpis=channel==='Email'?[
      kpi('Emails sent',e.sent,'mail','Total emails'),kpi('Delivered',e.delivered,'check',rate(e.delivered,e.sent)+' of sent','positive'),
      kpi('Replies',e.replies,'message',rate(e.replies,e.delivered)+' of delivered'),kpi('Meetings booked',e.meetings,'cal','From email'),
      kpi('Bounce rate',rate(e.bounced,e.sent),'warning',number(e.bounced)+' bounced emails','warning')
    ]:channel==='LinkedIn'?[
      kpi('Requests sent',l.requests,'li-neutral','Connection requests'),kpi('Accepted',l.accepted,'link',rate(l.accepted,l.requests)+' of requests','positive'),
      kpi('Messages sent',l.sent,'send','LinkedIn messages'),kpi('Replies',l.replies,'message',rate(l.replies,l.sent)+' of messages'),kpi('Meetings booked',l.meetings,'cal','From LinkedIn')
    ]:channel==='Call'?[
      kpi('Calls made',c.attempts,'phone','Total call attempts'),kpi('Connected',c.connected,'users','Calls answered','positive'),
      kpi('Interested',c.interested,'handshake','Follow-up interest'),kpi('Meetings booked',c.meetings,'cal','From calls'),kpi('Connect rate',rate(c.connected,c.attempts),'trend',number(c.connected)+' of '+number(c.attempts)+' calls')
    ]:[kpi('Activities',all.activities,'layers',channel==='all'?'Emails, LinkedIn touches and calls':channelLabel),kpi(includes('Call')?'Replies & connects':'Replies',all.engagements,'message',includes('Call')?'Message replies and answered calls':'Email and LinkedIn replies','positive'),kpi('Positive outcomes',all.positive,'handshake','Interested or meeting booked'),kpi('Meetings booked',all.meetings,'cal',channel==='all'?'Across all channels':'Across selected channels')];
    const outcomes=channel==='Email'?[['Sent',e.sent,'accent'],['Delivered',e.delivered,'positive'],['Replies',e.replies,'accent'],['Meetings booked',e.meetings,'positive'],['Bounced',e.bounced,'warning']]
      :channel==='LinkedIn'?[['Requests sent',l.requests,'accent'],['Accepted',l.accepted,'positive'],['Messages sent',l.sent,'accent'],['Replies',l.replies,'accent'],['Meetings booked',l.meetings,'positive']]
      :channel==='Call'?[['Connected',c.connected,'positive'],['Voicemail',c.voicemail,'accent'],['No answer',c.notAnswered,'warning'],['Interested',c.interested,'accent'],['Meetings booked',c.meetings,'positive']]
      :[...(includes('Email')?[['Emails sent',e.sent,'accent']]:[]),...(includes('LinkedIn')?[['LinkedIn touches',l.requests+l.sent,'accent']]:[]),...(includes('Call')?[['Calls made',c.attempts,'accent']]:[]),...(facts.other.sent?[['Other messages',facts.other.sent,'quiet']]:[]),[includes('Call')?'Replies & connects':'Replies',all.engagements,'positive'],['Meetings booked',all.meetings,'positive']];
    const channelRows=[['Email','mail',totals(facts,'Email')],['LinkedIn','li-neutral',totals(facts,'LinkedIn')],['Calls','phone',totals(facts,'Call')]]
      .filter(([name])=>includes(name==='Calls'?'Call':name))
      .map(([name,glyph,value])=>({name,glyph,...value}));
    if(channel==='all'&&Object.values(facts.other).some(Boolean))channelRows.push({name:'Other messages',glyph:'layers',activities:facts.other.sent,engagements:facts.other.replies,positive:facts.other.meetings,meetings:facts.other.meetings});
    const activityLabel=channel==='Email'?'Emails sent':channel==='LinkedIn'?'Touches':channel==='Call'?'Calls made':'Activities';
    const engagementLabel=channel==='Call'?'Connected':includes('Call')?'Replies / connects':'Replies';
    const outcomeTitle=channel==='all'||channel==='mixed'?'Recorded outcomes':(channel==='Call'?'Call':channelLabel)+' outcomes';
    return {title:'Campaign results',channel,channels,channelLabel,outcomeTitle,hasSelection:rows.length>0&&(channels===null||channels.length>0),campaigns:rows,kpis,outcomes,channelRows,activityLabel,engagementLabel,facts,totals:all,allCampaigns:chosen===null};
  }
  function create(deps){
    const {getDb,E,icon,campaignEmoji=()=>'',render:paint,openMenu,closeMenu,getCalls,notify=()=>{}}=deps;
    let identity=null,selected=null,channels=null;
    function database(){const db=getDb();if(db!==identity){identity=db;selected=null;channels=null;}if(selected)selected=new Set([...selected].filter(id=>(db.campaigns||[]).some(c=>String(c.id)===id&&!c.archived)));return db;}
    const state=()=>{database();return {campaignIds:selected===null?null:[...selected],channels:channels===null?null:[...channels]};};
    function setState(value){database();channels=selectedChannels(value);selected=Array.isArray(value?.campaignIds)?new Set(value.campaignIds.map(String)):null;database();}
    const data=()=>snapshot(database(),state(),getCalls);
    function render(){
      const report=data(),all=(database().campaigns||[]).filter(c=>!c.archived),label=selected===null?'All campaigns':selected.size===1?all.find(c=>selected.has(String(c.id)))?.name||'1 campaign':selected.size+' campaigns';
      const summary=`<div class="cpo-metric-summary" data-metric-count="${report.kpis.length}" aria-label="Filtered campaign summary">${report.kpis.map(k=>`<div class="cpo-metric"><span class="cpo-metric-label"><span class="cpo-icon-well is-${k.tone}">${icon(k.glyph)}</span>${E(k.label)}</span><strong>${E(k.display)}</strong><small>${E(k.help)}</small></div>`).join('')}</div>`;
      const largest=Math.max(1,...report.outcomes.map(row=>row[1])),ceiling=Math.ceil(largest/Math.pow(10,Math.floor(Math.log10(largest))))*Math.pow(10,Math.floor(Math.log10(largest)));
      const plot=`<section class="cp-result-card cpo-outcome-chart"><header class="cpo-chart-head"><span class="cpo-icon-well is-accent">${icon(report.channel==='Call'?'phone':'trend')}</span><div><h2>${E(report.outcomeTitle)}</h2><p class="cp-chart-description">Activity across ${report.campaigns.length} ${report.campaigns.length===1?'campaign':'campaigns'}</p></div></header><div class="cpo-plot" role="table" aria-label="Filtered outcome counts"><div class="cpo-plot-axis" aria-hidden="true"><span></span><div>${[0,.25,.5,.75,1].map(v=>`<span>${(ceiling*v).toLocaleString('en-US',{maximumFractionDigits:1})}</span>`).join('')}</div><span>Count</span></div>${report.outcomes.map(([label,value,tone])=>`<div class="cpo-plot-row" role="row"><span role="rowheader">${E(label)}</span><div role="cell"><span class="cpo-plot-track"><i class="is-${tone}" style="width:${value/ceiling*100}%"></i></span></div><strong role="cell">${number(value)}</strong></div>`).join('')}</div></section>`;
      const table=(name,headings,rows)=>`<div class="cp-table tablecard" tabindex="0" role="region" aria-label="${E(name)}"><table class="grid cwr-table" data-column-dnd="off"><thead><tr>${headings.map((h,i)=>`<th scope="col"${i?' class="cp-report-number"':''}>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
      const channelTable=table('Filtered results by channel',['Channel',report.activityLabel,report.engagementLabel,'Positive outcomes','Meetings'],report.channelRows.map(row=>`<tr><th scope="row"><span class="cp-result-channel">${icon(row.glyph)}${E(row.name)}</span></th>${[row.activities,row.engagements,row.positive,row.meetings].map(v=>`<td class="cp-report-number">${number(v)}</td>`).join('')}</tr>`));
      const campaignTable=table('Filtered results by campaign',['Campaign','Status',report.activityLabel,report.engagementLabel,'Meetings'],report.campaigns.map(row=>`<tr><th scope="row"><button type="button" class="cp-report-campaign" data-cp="open-results" data-id="${E(row.id)}">${icon('send')}<span>${E(row.name)}</span></button></th><td>${E(row.status)}</td>${[row.activities,row.engagements,row.meetings].map(v=>`<td class="cp-report-number">${number(v)}</td>`).join('')}</tr>`));
      return `<div class="cp-results cp-dashboard-page cpr-results cwr-results" aria-label="Results across campaigns"><header class="cpo-overview-heading cwr-heading"><div><h1>Campaign results</h1><p>Activity and outcomes across your campaigns</p></div><div class="cwr-controls"><button type="button" id="cpResultsCampaigns" class="tool cp-select-trigger cwr-campaign-trigger" data-cp="results-campaigns" aria-haspopup="dialog" aria-expanded="false">${icon('send')}<span>${E(label)}</span>${icon('chevD')}</button><button type="button" id="cpResultsChannels" class="tool cp-select-trigger cwr-campaign-trigger cwr-channel-trigger" data-cp="results-channels" aria-label="Filter channels" aria-haspopup="dialog" aria-expanded="false">${icon(report.channels?.length===1?channelOptions.find(([id])=>id===report.channels[0])[2]:'layers')}<span>${E(report.channels===null?'All channels':report.channels.length===1?report.channelLabel:report.channels.length+' channels')}</span>${icon('chevD')}</button><button type="button" class="btn ghost sm" data-cp="results-download" ${report.hasSelection?'':'disabled'}>${icon('download')}Download report</button></div></header>${report.hasSelection?`${summary}${plot}<section class="cp-result-card"><header class="cp-result-heading"><h2><span class="cpo-icon-well is-accent">${icon('layers')}</span>Channel performance</h2></header>${channelTable}</section><section class="cp-result-card"><header class="cp-result-heading"><h2><span class="cpo-icon-well is-accent">${icon('send')}</span>Campaign outcomes</h2><span>${report.campaigns.length} campaigns</span></header>${campaignTable}</section>`:`<div class="cp-empty"><h2>No ${report.channels?.length===0?'channels':'campaigns'} selected</h2><p>Choose ${report.channels?.length===0?'channels':'campaigns'} to view their results.</p></div>`}</div>`;
    }
    function selectionPicker(trigger,{title,options,chosen,onApply,search=false}){
      const allLabel='All '+title.toLowerCase(),draft=new Set(chosen===null?options.map(option=>option.id):chosen);
      const box=(id,label,checked)=>`<span class="cbox"><input type="checkbox" ${id==='all'?'data-cwr-all':`data-cwr-id="${E(id)}"`} aria-label="${E(label)}" ${checked?'checked':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>`;
      const menu=openMenu(trigger,`<div class="cp-choice-menu cp-type-menu cwr-campaign-menu ${search?'':'cwr-channel-menu'}" role="dialog" aria-label="Filter ${title.toLowerCase()}"><div class="cp-type-menu-head"><strong>${title}</strong><button class="btn ghost sm" type="button" data-cwr-clear>Clear</button></div>${search?`<label class="cp-search cwr-campaign-search">${icon('search')}<input aria-label="Search campaigns" placeholder="Search campaigns"></label>`:''}<label class="cp-type-option cwr-all-option">${box('all',allLabel,draft.size===options.length)}<span>${allLabel}</span><small>${options.length}</small></label><div class="cwr-campaign-options">${options.map(option=>`<label class="cp-type-option" data-cwr-row="${E(option.id)}">${box(option.id,option.name,draft.has(option.id))}${option.mark||''}<span class="cwr-campaign-name">${E(option.name)}</span></label>`).join('')}</div>${search?'<p class="cwr-no-match" hidden>No matching campaigns.</p>':''}<div class="cp-type-menu-footer"><span data-cwr-count></span><button type="button" class="btn primary sm" data-cwr-apply>Apply</button></div></div>`,search?342:260);
      if(!menu)return;menu.closest('.pop')?.classList.add('pai-component-menu');trigger.setAttribute('aria-expanded','true');
      const refresh=()=>{const all=menu.querySelector('[data-cwr-all]');all.checked=draft.size===options.length;all.indeterminate=draft.size>0&&draft.size<options.length;menu.querySelector('[data-cwr-count]').textContent=draft.size+' selected';menu.querySelectorAll('[data-cwr-id]').forEach(input=>input.checked=draft.has(input.dataset.cwrId));};refresh();
      menu.addEventListener('change',event=>{const input=event.target;if(input.hasAttribute('data-cwr-all')){draft.clear();if(input.checked)options.forEach(option=>draft.add(option.id));}else if(input.dataset.cwrId){input.checked?draft.add(input.dataset.cwrId):draft.delete(input.dataset.cwrId);}refresh();});
      menu.querySelector('[data-cwr-clear]').onclick=()=>{draft.clear();refresh();};
      const searchInput=menu.querySelector('input[aria-label="Search campaigns"]');
      if(searchInput)searchInput.oninput=event=>{const q=event.target.value.trim().toLowerCase();let matches=0;menu.querySelectorAll('[data-cwr-row]').forEach(row=>{row.hidden=!row.querySelector('.cwr-campaign-name').textContent.toLowerCase().includes(q);matches+=Number(!row.hidden);});menu.querySelector('.cwr-no-match').hidden=matches>0;};
      const finish=()=>{closeMenu();trigger.setAttribute('aria-expanded','false');document.getElementById(trigger.id)?.focus({preventScroll:true});};
      menu.querySelector('[data-cwr-apply]').onclick=()=>{onApply(draft.size===options.length?null:options.filter(option=>draft.has(option.id)).map(option=>option.id));finish();paint();document.getElementById(trigger.id)?.focus({preventScroll:true});};
      menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();finish();}else if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)&&event.target.type!=='text'){event.preventDefault();const choices=[...menu.querySelectorAll('input[type="checkbox"]')].filter(input=>!input.closest('[hidden]'));const i=choices.indexOf(document.activeElement);choices[event.key==='Home'?0:event.key==='End'?choices.length-1:(i+(event.key==='ArrowDown'?1:choices.length-1))%choices.length]?.focus();}});
      (searchInput||menu.querySelector('[data-cwr-all]')).focus({preventScroll:true});
    }
    function picker(trigger){
      const campaigns=(database().campaigns||[]).filter(c=>!c.archived);
      selectionPicker(trigger,{title:'Campaigns',search:true,chosen:selected===null?null:[...selected],onApply:ids=>{selected=ids===null?null:new Set(ids);},options:campaigns.map(c=>({id:String(c.id),name:c.name,mark:`<span class="list-switcher-mark" aria-hidden="true">${E(campaignEmoji(c.name))}</span>`}))});
    }
    function channelPicker(trigger){
      selectionPicker(trigger,{title:'Channels',chosen:channels,onApply:ids=>{channels=ids;},options:channelOptions.slice(1).map(([id,name,glyph])=>({id,name,mark:`<span class="cp-type-channel" data-channel="${id}" aria-hidden="true">${icon(glyph)}</span>`}))});
    }
    async function download(button){
      const report=data(),old=button.innerHTML;button.disabled=true;button.setAttribute('aria-busy','true');button.innerHTML=icon('download')+'Preparing report…';
      try{await host.SproutsCampaignReportPDF.download(report);notify('Report downloaded.');}
      catch(error){console.error('Campaign report export:',error);notify('The report could not be downloaded. Please try again.');}
      finally{if(button.isConnected){button.disabled=false;button.removeAttribute('aria-busy');button.innerHTML=old;}}
    }
    return {render,getState:state,setState,snapshot:data,getPeriod:()=>30,setPeriod:()=>{},click:(action,el)=>{if(action==='results-campaigns'){picker(el);return true;}if(action==='results-channels'){channelPicker(el);return true;}if(action==='results-download'){download(el);return true;}return false;}};
  }
  const api={create,snapshot,campaignFacts,channelOptions};host.SproutsCampaignWorkspaceResults=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window==='object'?window:globalThis);
