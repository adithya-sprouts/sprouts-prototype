/* Workspace campaign reporting. Historical fixtures from the Campaigns source.
 * The source uses period multipliers, not dated events: 7d=.27, 30d=1, 90d=2.6.
 * Rates and the six-week sending-health series are period-independent there.
 * Nothing in this module writes campaign state, records delivery, or sends.
 */
(function (root) {
  'use strict';

  const periods = [7, 30, 90];
  const multipliers = {7: 0.27, 30: 1, 90: 2.6};
  const scaleSampleCount = (value, period) => Math.round(value * multipliers[period]);
  const funnel = [['Enrolled', 1284, 'users'], ['Delivered', 1236, 'mail'], ['Replied', 142, 'message'], ['Positive', 41, 'check'], ['Meetings', 18, 'cal']];
  const channels = [['Email', 2140, '5.1%', '1.6%', 8], ['LinkedIn', 640, '11.2%', '3.0%', 6], ['Call', 212, '18.4%', '4.2%', 3], ['SMS', 96, '9.4%', '2.1%', 1]];
  const campaigns = [
    {key: 'pricing', name: 'Pricing-intent · fast follow', localId: 'campaign-2', aliases: ['Pricing-intent fast follow'], enrolled: 412, reply: '9.8%', positive: 17, meetings: 8, pipeline: 286, best: 'Step 2 · email'},
    {key: 'visitor', name: 'Visitor outreach · same-day', localId: null, aliases: ['Visitor outreach same-day'], enrolled: 318, reply: '7.2%', positive: 11, meetings: 5, pipeline: 164, best: 'Step 1 · LinkedIn'},
    {key: 'closed-lost', name: 'Closed-lost win-back', localId: 'campaign-4', aliases: ['Closed-lost re-engage'], enrolled: 296, reply: '4.1%', positive: 6, meetings: 2, pipeline: 92, best: 'Step 1 · email'},
    {key: 'champion', name: 'Champion job change', localId: 'campaign-1', aliases: ['Champion job-change win-back'], enrolled: 258, reply: '8.9%', positive: 7, meetings: 3, pipeline: 70, best: 'Step 1 · email'}
  ];
  const health = [[33, 1.2, 94], [34, 1.4, 93], [35, 1.1, 95], [36, 2.8, 88], [37, 1.6, 92], [38, 1.3, 93]];
  const normalise = value => String(value || '').toLowerCase().replace(/[·–—-]/g, ' ').replace(/\s+/g, ' ').trim();

  // Shared by workspace, overview and individual campaign results. Rates use
  // delivered messages, never enrolled contacts or invented period scaling.
  function summarise(rows) {
    return rows.reduce((sum, c) => {
      for (const key of Object.keys(sum)) sum[key] += Math.max(0, Number(c.metrics?.[key]) || 0);
      return sum;
    }, {sent:0, delivered:0, replies:0, meetings:0, bounced:0});
  }
  function renderMetrics(metrics, {E, icon}) {
    const m = summarise([{metrics}]);
    const values = [
      ['Sent', m.sent, 'send', 'Total messages', 'accent'],
      ['Delivered', m.delivered, 'mail', m.sent ? (100*m.delivered/m.sent).toFixed(1)+'% of sent' : 'No sends yet', 'positive'],
      ['Replies', m.replies, 'message', m.delivered ? (100*m.replies/m.delivered).toFixed(1)+'% of delivered' : 'No deliveries yet', 'accent'],
      ['Meetings', m.meetings, 'cal', 'Recorded meetings', 'accent'],
      ['Bounce rate', m.sent ? (100*m.bounced/m.sent).toFixed(1)+'%' : '—', 'warning', m.sent ? m.bounced+' of '+m.sent+' sends' : 'Requires sending data', 'warning']
    ];
    return `<div class="cpo-metric-summary" aria-label="Campaign activity summary">${values.map(([label,value,glyph,help,tone])=>`<div class="cpo-metric"><span class="cpo-metric-label"><span class="cpo-icon-well is-${tone}">${icon(glyph)}</span>${E(label)}</span><strong>${E(typeof value==='number'?value.toLocaleString('en-US'):value)}</strong><small>${E(help)}</small></div>`).join('')}</div>`;
  }

  let chartSequence=0;
  // Tooltip dismissal is delegated once; hover/focus still work without scripting.
  if(typeof document!=='undefined'){
    document.addEventListener('keydown',event=>{
      if(event.key!=='Escape')return;
      const trigger=event.target.closest?.('.cpr-chart-trigger');
      if(trigger){trigger.dataset.dismissed='true';event.stopPropagation();}
    });
    document.addEventListener('focusout',event=>{const trigger=event.target.closest?.('.cpr-chart-trigger');if(trigger&&!trigger.matches(':hover'))delete trigger.dataset.dismissed;});
    document.addEventListener('pointerout',event=>{const trigger=event.target.closest?.('.cpr-chart-trigger');if(trigger&&!trigger.contains(event.relatedTarget)&&document.activeElement!==trigger)delete trigger.dataset.dismissed;});
  }
  function renderBar(value,label,detail,{E},tone='accent',marker=null){
    const id='cpr-bar-'+(++chartSequence),width=Math.max(0,Math.min(100,Number(value)||0));
    return `<button type="button" class="cpr-mini-chart cpr-chart-trigger" aria-label="${E(label)}" aria-describedby="${id}"><span class="cpr-mini-track"><i style="width:${width}%;background:var(--${tone})"></i>${marker===null?'':`<b style="left:${Math.max(0,Math.min(100,marker))}%"></b>`}</span><span class="cpr-chart-tooltip" role="tooltip" id="${id}"><strong>${E(label)}</strong><span>${E(detail)}</span></span></button>`;
  }
  // Categorical outcomes use a common scale; cumulative data is not a time series.
  function renderOutcomeChart(metrics, {E, icon}, {scope = 'All recorded activity', title = 'Recorded outcomes', showHeader = true} = {}) {
    const m=summarise([{metrics}]);
    const values=[['Sent',m.sent,'accent'],['Delivered',m.delivered,'positive'],['Replies',m.replies,'accent'],['Meetings',m.meetings,'accent'],['Bounced',m.bounced,'warning']];
    const max=Math.max(...values.map(row=>row[1]),0);
    const magnitude=max?Math.pow(10,Math.floor(Math.log10(max))):1;
    const ceiling=max?Math.ceil(max/magnitude)*magnitude:1;
    const fmt=n=>n.toLocaleString('en-US',{maximumFractionDigits:1});
    const chartId='cpr-outcomes-'+(++chartSequence);
    const explanation=label=>label==='Delivered'?(m.sent?`${fmt(m.delivered)} of ${fmt(m.sent)} sent · ${(100*m.delivered/m.sent).toFixed(1)}%`:'No sends recorded'):label==='Replies'?(m.delivered?`${fmt(m.replies)} replies / ${fmt(m.delivered)} delivered · ${(100*m.replies/m.delivered).toFixed(1)}%`:'No deliveries recorded'):label==='Bounced'?(m.sent?`${fmt(m.bounced)} of ${fmt(m.sent)} sent · ${(100*m.bounced/m.sent).toFixed(1)}%`:'No sends recorded'):label==='Meetings'?'Recorded meetings · Count, not a conversion rate':'Total messages sent · '+scope;
    return `<section class="cp-result-card cpo-outcome-chart" aria-label="${E(title)} chart">${showHeader?`<header class="cpo-chart-head"><span class="cpo-icon-well is-accent">${icon('trend')}</span><div><h2>${E(title)}</h2><p class="cp-chart-description">${E(scope)} · Independent categories</p></div><span class="cpo-chart-unit">Messages / meetings</span></header>`:''}${max?`<div class="cpo-plot" role="table" aria-label="Outcome counts on a shared scale"><div class="cpo-plot-axis" aria-hidden="true"><span></span><div>${[0,.25,.5,.75,1].map(v=>`<span>${fmt(ceiling*v)}</span>`).join('')}</div><span>Count</span></div>${values.map(([label,value,tone],index)=>`<div class="cpo-plot-row" role="row"><span role="rowheader">${E(label)}</span><div role="cell"><button type="button" class="cpo-plot-track cpr-chart-trigger" aria-label="${E(label)}: ${fmt(value)}" aria-describedby="${chartId}-${index}"><i aria-hidden="true" class="is-${tone}" style="width:${value/ceiling*100}%"></i><span class="cpr-chart-tooltip" role="tooltip" id="${chartId}-${index}"><strong>${E(label)} <b>${fmt(value)}</b></strong><span>${E(explanation(label))}</span></span></button></div><strong role="cell">${fmt(value)}</strong></div>`).join('')}</div>`:'<p class="cpo-chart-empty">No recorded activity yet. Outcomes appear when sending data is available.</p>'}</section>`;
  }
  // Capture just before parent replaces its HTML; retain state through navigation.
  function disclosureState(ids) {
    const state=new Map();
    return () => {
      if(typeof document==='undefined')return state;
      for(const id of ids){
        const element=document.getElementById(id);
        if(!element)continue;
        state.set(id,element.open);
        if(document.activeElement===element.querySelector(':scope > summary')) {
          queueMicrotask(()=>document.getElementById(id)?.querySelector(':scope > summary')?.focus({preventScroll:true}));
        }
      }
      return state;
    };
  }

  function create(deps) {
    const {getDb, E, icon, render: paint} = deps;
    let period = 30, dbIdentity = null;
    const remember=disclosureState(['cpHistoricalAnalytics']);

    function database() {
      const db = getDb();
      if (db !== dbIdentity) {dbIdentity = db; period = 30;}
      return db;
    }

    function setPeriod(value) {
      database();
      const next = Number(value);
      if (!periods.includes(next)) return false;
      period = next;
      return true;
    }

    function linkedCampaign(row, db) {
      // Stable seed identity survives rename. A new campaign with the same name
      // must never inherit historical outcomes or accidentally become this link.
      const rows = (db && db.campaigns || []).filter(c => c.demo === true);
      return rows.find(c => row.localId && c.id === row.localId)
        || rows.find(c => c.reportingKey === row.key)
        || rows.find(c => [row.name, ...row.aliases].some(name => normalise(name) === normalise(c.name)));
    }

    const count = value => Number(value).toLocaleString('en-US');
    const bar = (value, tone = 'accent', label='Outcome', detail='') => renderBar(value,label,detail,{E},tone);
    const channel = name => `<span class="cp-result-channel"><span class="cpr-channel-icon" data-channel="${E(name)}">${icon(name === 'Email' ? 'mail' : name === 'LinkedIn' ? 'users' : name === 'Call' ? 'phone' : 'message')}</span>${E(name)}</span>`;
    function table(headers, rows, name, cls) {
      return `<div class="cp-table tablecard" tabindex="0" role="region" aria-label="${E(name)}"><table class="grid ${cls}" data-column-dnd="off"><thead><tr>${headers.map((h, i) => `<th scope="col"${i ? ' class="cp-report-number"' : ''}>${E(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
    }

    function render() {
      const disclosures=remember();
      const db = database(), scaled = value => scaleSampleCount(value, period);
      const stages = funnel.map(([name, value, glyph]) => ({name, value: scaled(value), glyph}));
      const outcomeRows = campaigns.map(row => {
        const linked = linkedCampaign(row, db);
        const name = linked ? `<button type="button" class="cp-report-campaign" data-cp="open-results" data-id="${E(linked.id)}" aria-label="View results for ${E(linked.name)}">${icon('send')}<span>${E(linked.name)}</span></button>` : `<span class="cp-result-channel">${icon('send')}<span>${E(row.name)}</span></span>`;
        return `<tr data-report-campaign="${E(row.key)}"><td>${name}</td><td class="cp-report-number">${count(scaled(row.enrolled))}</td><td class="cp-report-number">${row.reply}</td><td class="cp-report-number">${count(scaled(row.positive))}</td><td class="cp-report-number">${count(scaled(row.meetings))}</td><td class="cp-report-number">$${count(scaled(row.pipeline))}k</td><td class="cp-report-best-step">${E(row.best)}</td></tr>`;
      });
      const channelRows = channels.map(([name, touches, reply, positive, meetings]) => `<tr data-report-channel="${E(name)}"><th scope="row">${channel(name)}</th><td class="cp-report-number">${count(scaled(touches))}</td><td class="cp-report-number"${name === 'Call' ? ' title="Connect rate"' : ''}>${reply}</td><td class="cp-report-number">${positive}</td><td class="cp-report-number">${count(scaled(meetings))}</td></tr>`);
      const healthRows = health.map(([week, bounce, inbox]) => `<tr><th scope="row">Wk ${week}</th><td class="cp-report-health-bar">${bar(Math.round(bounce / 5 * 100), bounce >= 2 ? 'warn' : 'accent', 'Week '+week+' sending health', bounce.toFixed(1)+'% bounce rate · '+inbox+'% inbox placement')}</td><td class="cp-report-number ${bounce >= 2 ? 'cp-report-health-warning' : ''}">${bounce.toFixed(1)}%</td><td class="cp-report-number">${inbox}%</td></tr>`);

      const historical = `<div class="cp-results cp-dashboard-page cp-report-page" data-report-period="${period}" aria-label="Results across campaigns">
        <section class="cp-result-card" aria-labelledby="cpReportFunnelTitle">
          <header class="cp-result-heading"><h2 id="cpReportFunnelTitle"><span class="cpo-icon-well is-accent">${icon('filter')}</span>Conversion funnel</h2><div class="seg" role="group" aria-label="Reporting period">${periods.map(days => `<button type="button" class="${period === days ? 'on' : ''}" aria-pressed="${period === days}" data-cp="reporting-period" data-value="${days}">${days} days</button>`).join('')}</div></header>
          <p class="cp-chart-description">Campaign performance · Last ${period} days</p>
          <div class="cp-result-funnel">${stages.map((stage, i) => {
            const conversion = i ? Math.round(stage.value / Math.max(1, stages[i - 1].value) * 1000) / 10 : null;
            return `<div data-report-stage="${E(stage.name)}"><div class="cp-funnel-label"><span>${icon(stage.glyph)}${E(stage.name)}</span><span><strong>${count(stage.value)}</strong><span class="cp-funnel-percent"${i ? ` title="${conversion}% of ${E(stages[i - 1].name.toLowerCase())}" aria-label="${conversion}% of previous stage"` : ''}>${i ? conversion + '%' : ''}</span></span></div>${bar(stage.value / stages[0].value * 100, 'accent', stage.name+' · '+count(stage.value), i?conversion+'% of '+stages[i-1].name.toLowerCase():'Starting cohort')}</div>`;
          }).join('')}</div>
          <p class="cp-report-pipeline cp-chart-description"><strong>$${count(scaled(612))}k</strong> of pipeline from these meetings · ${count(scaled(18))} meetings from ${count(scaled(41))} positive replies</p>
        </section>
        <div class="cp-result-grid">
          <section class="cp-result-card" aria-labelledby="cpReportChannelsTitle"><h2 id="cpReportChannelsTitle"><span class="cpo-icon-well is-accent">${icon('mail')}</span>By channel</h2><p class="cp-chart-description">Touches and outcomes · Last ${period} days</p>${table(['Channel', 'Touches', 'Reply', 'Positive', 'Meetings'], channelRows, 'Results by channel', 'cp-report-channel-table')}<p class="cp-report-footnote cp-chart-description">Calls show connect rate in the reply column.</p></section>
          <section class="cp-result-card" aria-labelledby="cpReportHealthTitle"><h2 id="cpReportHealthTitle"><span class="cpo-icon-well is-positive">${icon('pulse')}</span>Sending health</h2><p class="cp-chart-description">Bounce rate and inbox placement · 6 weeks</p>${table(['Week', 'Bounce rate', '', 'Inbox'], healthRows, 'Six-week sending health', 'cp-report-health-table')}<p class="cp-report-footnote cp-chart-description">Wk 36: a webinar import pushed hello@getsprouts.ai to 5.4% bounces. It auto-paused and its contacts moved to sales@.</p></section>
        </div>
        <section class="cp-result-card" aria-labelledby="cpReportCampaignsTitle"><header class="cp-result-heading"><h2 id="cpReportCampaignsTitle"><span class="cpo-icon-well is-accent">${icon('send')}</span>By campaign</h2><span>Last ${period} days</span></header>${table(['Campaign', 'Enrolled', 'Reply', 'Positive', 'Meetings', 'Pipeline', 'Best step'], outcomeRows, 'Results by campaign', 'cp-report-outcome-table')}</section>
      </div>`;
      const active = (db.campaigns || []).filter(c => !c.archived);
      const summary = summarise(active);
      const rows = active.map(c => {
        const m = summarise([c]);
        return `<tr><td><button type="button" class="cp-report-campaign" data-cp="open-results" data-id="${E(c.id)}">${icon('send')}<span>${E(c.name)}</span></button></td><td>${E(c.status)}</td>${[m.sent,m.delivered,m.replies,m.meetings].map(v=>`<td class="cp-report-number">${count(v)}</td>`).join('')}<td class="cp-report-number">${m.delivered?(100*m.replies/m.delivered).toFixed(1)+'%':'Unavailable'}</td></tr>`;
      });
      return `<div class="cp-results cp-dashboard-page cpr-results" aria-label="Results across campaigns">
        <p class="cp-chart-description cpr-scope">Current campaigns · All recorded activity</p>
        ${renderMetrics(summary,{E,icon})}
        ${renderOutcomeChart(summary,{E,icon})}
        <section class="cp-result-card"><header class="cp-result-heading"><h2><span class="cpo-icon-well is-accent">${icon('send')}</span>Campaign outcomes</h2><span>${active.length} campaigns</span></header>${rows.length?table(['Campaign','Status','Sent','Delivered','Replies','Meetings','Reply rate'],rows,'Current campaign outcomes','cp-report-outcome-table'):'<p class="cp-chart-description">No campaigns yet. Create a draft to start.</p>'}</section>
        <details id="cpHistoricalAnalytics" class="cpo-report-details" ${disclosures.get('cpHistoricalAnalytics')?'open':''}><summary><span class="cpo-icon-well is-accent">${icon('trend')}</span><b>Historical analytics</b><span>Funnel, channels and sending health</span>${icon('chevD')}</summary><div class="cpr-diagnostic-body"><p class="cp-chart-description cpr-scope">Compare conversion, channels and sending health across recent campaigns.</p>${historical}</div></details>
      </div>`;
    }

    function click(action, el) {
      if (action !== 'reporting-period') return false;
      if (!setPeriod(el && el.dataset && el.dataset.value)) return true;
      paint();
      if (typeof document !== 'undefined') document.querySelector(`#campaigns [data-cp="reporting-period"][data-value="${period}"]`)?.focus({preventScroll: true});
      return true;
    }

    return {render, click, getPeriod: () => {database(); return period;}, setPeriod};
  }

  root.SproutsCampaignReporting = {create, summarise, renderMetrics, renderOutcomeChart, renderBar, disclosureState, periods, scaleSampleCount};
})(typeof window !== 'undefined' ? window : globalThis);
