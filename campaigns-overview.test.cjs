const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function boot(search = '') {
  const context = {URLSearchParams, location: {search}};
  vm.createContext(context);
  for (const name of ['campaigns-reporting.js', 'campaigns-overview.js']) {
    vm.runInContext(fs.readFileSync(__dirname + '/' + name, 'utf8'), context);
  }
  const db = {campaigns: [
    {status: 'Running', contacts: ['a', 'b']}, {status: 'Paused', contacts: ['c']},
    {status: 'Draft', contacts: []}, {status: 'Running', contacts: ['d'], archived: true}
  ]};
  let paints = 0;
  const api = context.SproutsCampaignOverview.create({
    getDb: () => db, E: String, icon: () => '', btn: () => '',
    getFunnelScope: () => 'all', leadStages: [], audience: c => c.contacts,
    workspaceMetrics: () => ({sent: 10, delivered: 9, replies: 2, meetings: 1, bounced: 1}),
    rerender: () => paints++, save: () => {throw new Error('Filtering must not save campaign state');}
  });
  return {api, db, get paints() {return paints;}, filter: value => api.click('overview-channel', {dataset: {value}})};
}

const clean = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
function metrics(html) {
  const section = html.match(/<div class="cpo-metric-summary"[\s\S]*?<\/div>\s*<div class="cpo-overview-main">/)[0];
  return [...section.matchAll(/<strong>([^<]+)<\/strong>/g)].map(match => match[1]);
}

test('combined summary reconciles with channel activity, engagement and meeting totals', () => {
  const {api} = boot();
  const html = api.render();
  assert.deepEqual(metrics(html), ['292', '33', '10', '8']);
  assert.equal(292, 57 + 140 + 95);
  assert.equal(33, 11 + 14 + 8);
  assert.equal(8, 1 + 5 + 2);
  for (const row of ['57 calls dialed', '140 emails sent', '95 touches', '11 connected', '14 replies', '8 replies']) {
    assert.ok(clean(html).includes(row), row);
  }
});

test('overview stays on all channels without a selector or channel drill-down', () => {
  const app=boot(),before=JSON.stringify(app.db);
  for(const value of ['calls','email','linkedin','all','invalid'])app.filter(value);
  const html=app.api.render();
  assert.deepEqual(metrics(html),['292','33','10','8']);
  assert.ok(!html.includes('data-cp="overview-channel"'));
  assert.ok(!html.includes('Filter overview by channel'));
  assert.ok(html.includes('id="cpoLeadFunnel"'));
  assert.equal(app.paints,0);assert.equal(JSON.stringify(app.db),before);
});
test('timeframe applies to the consolidated all-channel summary',()=>{
  const app=boot();app.api.setPeriod('30');
  assert.deepEqual(metrics(app.api.render()),['1,082','118','36','26']);
});

test('all time remains explicitly sample data, with no invented recorded channel attribution', () => {
  const {api} = boot();
  api.setPeriod('all');
  const html = api.render();
  assert.ok(html.includes('Sample activity · All time'));
  assert.deepEqual(metrics(html), ['1,082', '118', '36', '26']);
  assert.ok(!html.includes('All recorded activity'));
});

test('unknown period values leave the current timeframe unchanged',()=>{
  const app=boot();app.api.setPeriod('invalid');
  assert.deepEqual(metrics(app.api.render()),['292','33','10','8']);
});

test('classic route retains the email overview and its recorded all-time behavior', () => {
  const {api} = boot('?campaignOverview=classic');
  const html = api.render();
  assert.ok(html.includes('Sample outcomes'));
  assert.ok(html.includes('Total messages'));
  assert.ok(!html.includes('data-overview-filter'));
  api.setPeriod('all');
  assert.ok(api.render().includes('All recorded activity'));
});

