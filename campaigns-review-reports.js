/* Reports aggregate recorded contact events; never fabricate channel totals. */
(() => {
  'use strict';
  const views=new Map(),tabs=new Map(),filters=new Map();
  const state=c=>filters.get(c.id)||{owner:'all',step:'all',period:'all'};
  function rows(c,people,filter=state(c)){
    const groups=new Map(),known=new Set(people.map(window.SproutsCampaignReview.contactKey));
    people=[...people,...window.SproutsReplyStatuses.entries(c.id).filter(a=>!known.has(window.SproutsCampaignReview.contactKey(a)))];
    const cutoff=filter.period==='all'?-Infinity:Date.now()-Number(filter.period)*86400000;
    const inPeriod=at=>filter.period==='all'||!!at&&+new Date(at)>=cutoff;
    for(const person of people){
      const personKey=window.SproutsCampaignReview.contactKey(person),owner=String(person.ownerName||person.owner||c.owner||'Unassigned');
      if(filter.owner!=='all'&&owner!==filter.owner)continue;
      if(!groups.has(owner))groups.set(owner,{name:owner,Email:{contacted:new Set(),replies:new Set(),interested:new Set(),statuses:{}},LinkedIn:{contacted:new Set(),accepted:new Set(),replies:new Set(),interested:new Set(),statuses:{}}});
      const member=groups.get(owner);
      const reply=(channel,status)=>{channel.replies.add(personKey);channel.contacted.add(personKey);if(window.SproutsReplyStatuses.find(status).group==='Positive')channel.interested.add(personKey);(channel.statuses[status]||=new Set()).add(personKey);};
      for(const step of c.steps.filter(s=>['Email','LinkedIn'].includes(s.channel)&&(filter.step==='all'||s.id===filter.step))){
        const events=(c.peopleActivity?.[person.id]?.[step.id]||[]).filter(event=>inPeriod(event.time||event.at)),channel=member[step.channel];
        for(const event of events){
          if(['sent','delivered','connected','invited'].includes(event.type))channel.contacted.add(personKey);
          if(event.type==='connected')channel.accepted?.add(personKey);
          if(event.type==='replied'||event.direction==='inbound'){window.SproutsReplyStatuses.ensure(person,step.channel,c.id,event.body);reply(channel,window.SproutsReplyStatuses.assignment(person)?.status||'needs-review');}
        }
        const assigned=window.SproutsReplyStatuses.assignment(person),hasContext=assigned&&(assigned.contexts?.some(x=>x.campaignId===c.id&&x.channel===step.channel)||assigned.campaignId===c.id&&assigned.channel===step.channel);
        const recordedReply=c.steps.filter(s=>s.channel===step.channel).some(s=>(c.peopleActivity?.[person.id]?.[s.id]||[]).some(event=>event.type==='replied'||event.direction==='inbound'));
        if(filter.step==='all'&&hasContext&&(filter.period==='all'||!recordedReply)&&inPeriod(assigned.receivedAt||assigned.at))reply(channel,assigned.status);
      }
    }
    return [...groups.values()].map(row=>({name:row.name,...Object.fromEntries(['Email','LinkedIn'].map(channel=>[channel,Object.fromEntries(Object.entries(row[channel]).map(([key,value])=>[key,key==='statuses'?Object.fromEntries(Object.entries(value).map(([id,set])=>[id,set.size])):value.size]))]))}));
  }
  function render(c,{E,icon,people,overview}){
    const view=views.get(c.id)||'overview',active=tabs.get(c.id)||'Email';
    const nav=`<div class="cp-review-report-tabs cp-results-view-tabs" role="tablist" aria-label="Results views">${[['overview','Overview'],['reports','Reports']].map(([id,label])=>`<button type="button" role="tab" data-cp="review-results-view" data-value="${id}" aria-selected="${view===id}">${label}</button>`).join('')}</div>`;
    const shell=content=>`<div class="cp-campaign-results">${nav}${content}</div>`;
    if(view==='overview')return shell(overview());
    const data=rows(c,people),total=channel=>data.reduce((sum,row)=>{for(const key of Object.keys(sum))sum[key]+=row[channel][key]||0;return sum;},{contacted:0,accepted:0,replies:0,interested:0});
    const table=(headers,items)=>`<div class="cp-review-report-table"><table data-column-dnd="off" aria-label="${E(active)} report"><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${items.join('')}</tbody></table></div>`;
    const rate=row=>row.contacted?(100*row.replies/row.contacted).toFixed(1)+'%':'—';
    let content;
    if(active==='Team performance'){
      content=table(['Team member','Email · emailed','Replies','Reply rate','Interested','LinkedIn · contacted','Accepted','Replies','Interested'],data.map(row=>`<tr><td>${E(row.name)}</td><td>${row.Email.contacted}</td><td>${row.Email.replies}</td><td>${rate(row.Email)}</td><td>${row.Email.interested}</td><td>${row.LinkedIn.contacted}</td><td>${row.LinkedIn.accepted}</td><td>${row.LinkedIn.replies}</td><td>${row.LinkedIn.interested}</td></tr>`));
    }else{
      const sum=total(active),counts=[...window.SproutsReplyStatuses.catalog(),{id:'needs-review',name:'Needs review'}].map(status=>({...status,count:data.reduce((n,row)=>n+(row[active].statuses[status.id]||0),0)})),unknown=counts.reduce((n,r)=>n+r.count,0),max=Math.max(1,...counts.map(row=>row.count));
      const metrics=active==='Email'?[['Emailed',sum.contacted,'send','accent'],['Replies',sum.replies,'message','accent'],['Reply rate',rate(sum),'trend','accent'],['Interested',sum.interested,'target','positive']]:[['Contacted',sum.contacted,'users','accent'],['Accepted',sum.accepted,'check','positive'],['Replies',sum.replies,'message','accent'],['Interested',sum.interested,'target','positive']];
      content=`<div class="cpo-metric-summary cp-review-metrics" data-metric-count="4" aria-label="${active} report summary">${metrics.map(([label,value,glyph,tone])=>`<div class="cpo-metric"><span class="cpo-metric-label"><span class="cpo-icon-well is-${tone}">${icon(glyph)}</span>${label}</span><strong>${value}</strong><small>${label==='Reply rate'?'Replies / emailed contacts':'Unique contacts'}</small></div>`).join('')}</div><section class="cp-status-chart"><h3>Reply status breakdown · ${active}</h3>${counts.map(row=>`<div class="cp-status-chart-row"><span>${E(row.name)}</span><i><b style="width:${row.count/max*100}%"></b></i><strong>${row.count}</strong></div>`).join('')}${!unknown?'<p class="cp-sub" style="margin-top:18px">No classified replies yet.</p>':''}</section>`;
    }
    const f=state(c),owners=[...new Set(people.map(p=>String(p.ownerName||p.owner||c.owner||'Unassigned')))];
    const control=(label,key,options)=>`<label class="cp-field">${label}<select class="cp-input" data-review-report-filter="${key}">${options.map(([id,name])=>`<option value="${E(id)}" ${f[key]===id?'selected':''}>${E(name)}</option>`).join('')}</select></label>`;
    const controls=`<div class="cp-review-report-controls">${control('Owner','owner',[['all','All team members'],...owners.map(name=>[name,name])])}${control('Sequence','step',[['all','All steps'],...c.steps.filter(s=>['Email','LinkedIn'].includes(s.channel)).map((step,i)=>[step.id,step.name])])}${control('Time frame','period',[['all','All time'],['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days']])}</div>`;
    const period={'all':'All time','7':'Last 7 days','30':'Last 30 days','90':'Last 90 days'}[f.period];
    return shell(`<section class="cp-review-report" aria-labelledby="cpCampaignReportsTitle"><header class="cpo-overview-heading cp-review-report-head"><div><h2 id="cpCampaignReportsTitle">Reports</h2><p>Recorded contact activity · ${period}</p></div><button type="button" class="btn ghost sm" data-cp="review-report-export">${icon('download')} Export CSV</button></header><div class="seg cp-report-channel-tabs" role="tablist" aria-label="Report channels">${['Email','LinkedIn','Team performance'].map(channel=>`<button type="button" class="${active===channel?'on':''}" role="tab" data-cp="review-report-tab" data-value="${channel}" aria-selected="${active===channel}">${icon(channel==='Email'?'mail':channel==='LinkedIn'?'li':'users')}${channel}</button>`).join('')}</div>${controls}${content}</section>`);
  }
  function click(action,el,c,{render:paint,people}){
    if(action==='review-results-view'){views.set(c.id,el.dataset.value);paint();return true;}
    if(action==='review-report-tab'){tabs.set(c.id,el.dataset.value);paint();return true;}
    if(action==='review-report-export'){
      const data=rows(c,people),csv=[['Team member','Email emailed','Email replies','Email reply rate','Email interested','LinkedIn contacted','LinkedIn accepted','LinkedIn replies','LinkedIn interested'],...data.map(row=>[row.name,row.Email.contacted,row.Email.replies,row.Email.contacted?(100*row.Email.replies/row.Email.contacted).toFixed(1)+'%':'',row.Email.interested,row.LinkedIn.contacted,row.LinkedIn.accepted,row.LinkedIn.replies,row.LinkedIn.interested])].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'})),a=document.createElement('a');a.href=url;a.download='campaign-reports.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return true;
    }
    return false;
  }
  window.SproutsCampaignReports={render,click,rows,change(el,c,paint){if(!el.dataset.reviewReportFilter||!c)return false;filters.set(c.id,{...state(c),[el.dataset.reviewReportFilter]:el.value});paint();return true;}};
})();
