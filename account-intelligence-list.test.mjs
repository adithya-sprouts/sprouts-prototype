import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script, runInNewContext } from 'node:vm';
import test from 'node:test';

// AI-L1–L3 source/behavior regression gates. These do not establish rendered
// parity, keyboard usability, or completion of the pre-existing mock features.
const directory = dirname(fileURLToPath(import.meta.url));
const filename = join(directory, 'discover-prototype-v2.html');
const html = readFileSync(filename, 'utf8');

function functionSources(name) {
  const pattern = new RegExp(`^(?:function ${name}\\s*\\(|${name}\\s*=\\s*function\\s*\\()`, 'gm');
  return [...html.matchAll(pattern)].map(match => {
    const start = match.index + (match[0].startsWith('function ') ? 0 : match[0].indexOf('function'));
    const lines = html.slice(start).split('\n');
    let candidate = '';
    for (const line of lines.slice(0, 400)) {
      candidate += `${candidate ? '\n' : ''}${line}`;
      const expression = candidate.trim().replace(/;$/, '');
      try {
        new Script(`(${expression})`);
        return expression;
      } catch { /* The function may continue on the next line. */ }
    }
    assert.fail(`Cannot isolate ${name} for its regression test`);
  });
}

function source(name) {
  const definitions = functionSources(name);
  assert.ok(definitions.length, `${name} must remain present`);
  return definitions.at(-1);
}

function literal(name) {
  const match = html.match(new RegExp(`^const ${name}\\s*=([^;]+);`, 'm'));
  assert.ok(match, `${name} must remain present`);
  return runInNewContext(`(${match[1]})`, Object.create(null), { timeout: 1000 });
}

const accountColumns = literal('PAI_AI4_ACCOUNT_COLUMNS');
const contactColumns = literal('PAI_AI4_CONTACT_COLUMNS');
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const icon = key => `<svg data-icon="${key}"></svg>`;
const label = runInNewContext(`(${source('paiStatusLabel')})`);
const intelligenceStatuses = literal('PAI_AI4_INTEL_STATES');
const intelligenceHelpers = runInNewContext(
  `(() => { const PAI_AI4_INTEL_STATES = ${JSON.stringify(intelligenceStatuses)}; ${source('paiAI4IntelState')}; ${source('paiAI4IntelBadge')}; return { state: paiAI4IntelState, badge: paiAI4IntelBadge }; })()`,
  { esc, ic: icon },
);

const pipelineHelpers=runInNewContext(`(()=>{${source('paiAI4Pipeline')};${source('paiAI4PipelineMarkup')};return {value:paiAI4Pipeline,markup:paiAI4PipelineMarkup};})()`,{esc,window:{AccountIntelPipelineModel:{summarize:()=>({label:'CRM unavailable',detail:'Connection unknown',explanation:'No connection status available'})}}});
const activityHelpers=runInNewContext(`(()=>{${source('paiAI4LastActivity')};${source('paiAI4ActivityMarkup')};return {value:paiAI4LastActivity,markup:paiAI4ActivityMarkup};})()`,{esc});
const newsHelpers=runInNewContext(`(()=>{${source('paiAI4NewsType')};${source('paiAI4NewsBadge')};return {type:paiAI4NewsType,badge:paiAI4NewsBadge};})()`,{esc});

test('Deep Intelligence uses the six existing semantic chip variants', () => {
  const expected = { Queued: 'lo', Running: 'stage', Ready: 'hi', Failed: 'neg', Paused: 'md', Disabled: 'lo' };
  assert.deepEqual(Object.keys(intelligenceStatuses), Object.keys(expected));
  for (const [state, tone] of Object.entries(expected)) {
    const markup = intelligenceHelpers.badge({ intel: state });
    assert.match(markup, new RegExp(`class="pill ${tone} pai-ai4-intel"`));
    assert.ok(markup.includes(`Deep Intelligence: ${state}.`));
    assert.ok(markup.includes(`> ${state}</span>`));
  }
  assert.match(intelligenceHelpers.badge({ intel: 'Paused' }), /ran out of credits/);
  assert.equal(intelligenceHelpers.state({ intel: 'Review' }), 'Ready');
});

test('queued account detail does not display generated intelligence', () => {
  const render = runInNewContext(`(${source('paperAIGenericBody')})`, {
    PAPER_AI: { genericCompanyTab: 'overview' },
    paiAI4ContactRoles:()=>({label:'Unassigned'}),paiAI4ContactSeniority:()=> 'Unavailable',paiAI4Pipeline:pipelineHelpers.value,paiAI4PipelineMarkup:pipelineHelpers.markup,paiAI4LastActivity:activityHelpers.value,paiAI4ActivityMarkup:activityHelpers.markup,paiAI4AccountFit:runInNewContext(`(${source('paiAI4AccountFit')})`),paiAI4NewsType: newsHelpers.type, paiAI4NewsBadge: newsHelpers.badge, paiAI4IntelState: intelligenceHelpers.state,
    PAI_AI4_INTEL_STATES: intelligenceStatuses,
    paiAI4IntelBadge: intelligenceHelpers.badge,
    paiBadge: () => '',
    esc,
  });
  const markup = render({ name: 'New company', intel: 'Queued', news: 'Unverified news', trigger: 'Unverified trigger', pipeline: 'Unverified stage · $100K' });
  assert.match(markup, /Added and waiting to start/);
  assert.match(markup, /Generated intelligence is not available/);
  assert.doesNotMatch(markup, /Unverified news|Unverified trigger|Unverified stage|\$100K/);
});

test('standalone scripts remain syntactically valid after the list-only refresh', () => {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  assert.ok(scripts.length);
  scripts.forEach((match, index) => {
    if (/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(match[1])) return;
    assert.doesNotThrow(() => new Script(match[2], { filename: `${filename}:script-${index}` }));
  });
});

test('Accounts-only root is not attached to Contacts and retains existing toolbar callbacks', () => {
  const renderer = functionSources('renderPaperAccountIntelligence').findLast(value => value.includes('<main class="viewwrap pai-ai4 pai-ai4-results'));
  assert.ok(renderer, 'The live Accounts/Contacts renderer must be identifiable');
  const renderFor = view => {
    const content = { innerHTML: '' };
    const state = { ai4View: view, ai4Mode: 'all', ai4Query: '', ai4FiltersOpen: false, ai4FilterApplied: true, ai4HiddenAccounts: new Set(), ai4HiddenContacts: new Set() };
    const render = runInNewContext(`(${renderer})`, {
      PAPER_AI: state, S: {}, PAI_AI4_ACCOUNTS: [], PAI_AI4_CONTACTS: [],
      PAI_AI4_ACCOUNT_COLUMNS: accountColumns, PAI_AI4_CONTACT_COLUMNS: contactColumns,
      restoreAccountIntelligenceNav() {}, paperAI4RenderTable() {}, applyThemeUI() {}, setCtx() {}, setPinned() {},
      document: { querySelector:()=>null, getElementById: id => id === 'content' ? content : id === 'nav' ? { style: {} } : { innerHTML: '' } },
      esc, ic: icon,
    });
    render();
    return content.innerHTML;
  };
  const accounts = renderFor('accounts');
  assert.match(accounts, /class="viewwrap pai-ai4 pai-ai4-results pai-ai4-accounts"/);
  assert.doesNotMatch(renderFor('contacts'), /class="[^"]*\bpai-ai4-accounts\b/);
  for (const callback of ['paiAI4More(event)', 'paiAI4ToggleFilters()', 'paiAI4Columns(event)', 'paiAI4Search(this.value)', 'paiAI4OpenAddAccount()', 'paiAI4OpenEnableDrawer()', "paiAI4SetView('contacts')"]) {
    assert.ok(accounts.includes(callback), `${callback} must remain reachable`);
  }
});

test('list parity stays Accounts-scoped except the explicitly shared dark-aware coverage banner', () => {
  const start = html.indexOf('/* AI-L1–L3: approved Accounts-list parity.');
  const end = html.indexOf('/* Company repair:', start);
  assert.ok(start > 0 && end > start, 'The landing-list style boundary must remain explicit');
  const css = html.slice(start, end);
  for (const selector of [...css.matchAll(/([^{}]+)\{/g)].map(match => match[1].replace(/\/\*[\s\S]*?\*\//g, '').trim())) {
    if (selector.startsWith('@media')) continue;
    assert.ok(selector.startsWith(':is(#app, :where(#overlays .pai-record-sheet)) .pai-ai4-accounts')||/^:is\(#app, :where\(#overlays \.pai-record-sheet\)\) \.pai-ai4-results \.pai-ai4-(?:coverage|mini-progress|enable-cta|applied)/.test(selector), `Unscoped list selector: ${selector}`);
  }
  assert.match(css, /\.pai-ai4-type,\.pai-portfolio-intel,\.pai-ai4-trend/);
  assert.match(css, /font-size:10\.5px/);
  assert.match(css, /text-transform:none/);
  for (const token of ['--pos-soft', '--pos-line', '--neg-soft', '--neg-line', '--warn-soft', '--warn-line', '--accent-soft']) assert.ok(css.includes(token));
  assert.match(html, /\.pai-ai4:not\(\.pai-ai4-accounts\)/, 'Detail/Contacts overrides must not restyle this Accounts contract');
});

test('account field catalog, overview entry, and local row actions are preserved', () => {
  assert.deepEqual(Array.from(accountColumns, entry => entry[0]), ['owner', 'news', 'activity', 'signals', 'trigger', 'headcount', 'fit', 'pipeline', 'intel']);
  const state = { ai4HiddenAccounts: new Set() };
  const render = runInNewContext(`(${source('paiAI4AccountRows')})`, { PAPER_AI: state, esc, ic: icon, paiAI4Logo: () => '<img alt="Company logo">', paiAI4OwnerChip: () => '<button>Owner</button>', paiStatusLabel: label, paiAI4IntelBadge: intelligenceHelpers.badge, paiAI4ContactRoles:()=>({label:'Unassigned'}),paiAI4ContactSeniority:()=> 'Unavailable',paiAI4Pipeline:pipelineHelpers.value,paiAI4PipelineMarkup:pipelineHelpers.markup,paiAI4LastActivity:activityHelpers.value,paiAI4ActivityMarkup:activityHelpers.markup,paiAI4AccountFit:runInNewContext(`(${source('paiAI4AccountFit')})`),paiAI4NewsType: newsHelpers.type, paiAI4NewsBadge: newsHelpers.badge, paiAI4IntelState: intelligenceHelpers.state });
  const account = { name: 'Example', domain: 'example.com', owner: 'You', type: 'CHAMPION', typeClass: 'champion', news: 'New sponsor', age: 'Today', activity: 'Today · Call', silent: 'active today', signals: 3, hot: 1, trigger: 'Renewal', headcount: '1,000', trend: '+4%', trendClass: 'up', fit: '94%', pipeline: 'Discovery · $40K', intel: 'Ready' };
  const markup = render([account]);
  assert.match(markup, /paperAIOpenPortfolioAccount\('Example'\)/);
  assert.match(markup, /paiAI4OpenContacts\('Example'\)/);
  assert.match(markup, /paiToast\('Example on LinkedIn'\)/);
  assert.match(markup, />Others<\/em>/);
  assert.doesNotMatch(markup, />CHAMPION</);
  assert.match(render([{ ...account, typeClass: '' }]), /Event type not recorded/, 'Commercial categories do not fabricate an event type');
  for (const value of ['example.com', 'New sponsor', 'Renewal', '1,000', '+4%', '94%', 'CRM unavailable', 'Connection unknown', 'Ready']) assert.ok(markup.includes(value), `${value} must remain visible`);
  state.ai4HiddenAccounts.add('news');
  assert.doesNotMatch(render([account]), /New sponsor/);
  assert.match(render([account]), /paperAIOpenPortfolioAccount/);
});

test('column visibility, accessible switch state, and toolbar count update together', () => {
  for (const view of ['accounts', 'contacts']) {
    const state = { ai4View: view, ai4HiddenAccounts: new Set(), ai4HiddenContacts: new Set() };
    const badge = { textContent: '' };
    const attributes = {};
    let renders = 0;
    let switchOn;
    const currentTarget = { querySelector: () => ({ classList: { toggle: (_, on) => { switchOn = on; } } }), setAttribute: (name, value) => { attributes[name] = value; } };
    const toggle = runInNewContext(`(${source('paiAI4ToggleColumn')})`, {
      window: {}, PAPER_AI: state, PAI_AI4_ACCOUNT_COLUMNS: accountColumns, PAI_AI4_CONTACT_COLUMNS: contactColumns,
      paperAI4RenderTable: () => { renders += 1; }, document: { querySelector: selector => selector === '#paiAI4Columns .badge' ? badge : null },
    });
    const defs = view === 'accounts' ? accountColumns : contactColumns;
    const hidden = view === 'accounts' ? state.ai4HiddenAccounts : state.ai4HiddenContacts;
    const other = view === 'accounts' ? state.ai4HiddenContacts : state.ai4HiddenAccounts;
    toggle('owner', { currentTarget, stopPropagation() {} });
    assert.equal(hidden.has('owner'), true);
    assert.equal(other.size, 0, 'Visibility must stay local to the current entity');
    assert.equal(Number(badge.textContent), defs.length + 1);
    assert.equal(attributes['aria-checked'], 'false');
    assert.equal(switchOn, false);
    toggle('owner', { currentTarget, stopPropagation() {} });
    assert.equal(hidden.has('owner'), false);
    assert.equal(Number(badge.textContent), defs.length + 2);
    assert.equal(attributes['aria-checked'], 'true');
    assert.equal(switchOn, true);
    assert.equal(renders, 2);
  }
  assert.match(source('paiAI4Columns'), /role="switch" aria-checked=/);
});

test('owner affordances are named buttons without changing the assignment callback', () => {
  const render = runInNewContext(`(${source('paiAI4OwnerChip')})`, { PAI_AI4_OWNER_META: { You: ['D', '#E36AA0'], Unassigned: ['', ''] }, esc, ic: icon });
  const assigned = render({ name: 'Example', owner: 'You' });
  assert.match(assigned, /<button type="button"/);
  assert.match(assigned, /aria-label="Change owner for Example\. Current owner You"/);
  assert.match(assigned, /paiAI4OwnerMenu\(event,'Example'\)/);
  assert.match(render({ name: 'Example', owner: 'Unassigned' }), /aria-label="Assign owner for Example"/);
});

test('local search remains immediate and retired segment modes cannot filter the list', () => {
  const state = { ai4View: 'accounts', ai4Mode: 'all', ai4Query: '', ai4FilterApplied: true };
  const records = [{ name: 'Example', owner: 'You', silent: 'active today', intel: 'Ready' }, { name: 'Other', owner: 'Ananya', silent: '2d silent', intel: 'Review' }];
  const visible = runInNewContext(`(${source('paiAI4Visible')})`, { PAPER_AI: state, PAI_AI4_ACCOUNTS: records, PAI_AI4_CONTACTS: [], paiAI4Account: name => records.find(account => account.name === name), paiAI4ContactRoles:()=>({label:'Unassigned'}),paiAI4ContactSeniority:()=> 'Unavailable',paiAI4Pipeline:pipelineHelpers.value,paiAI4PipelineMarkup:pipelineHelpers.markup,paiAI4LastActivity:activityHelpers.value,paiAI4ActivityMarkup:activityHelpers.markup,paiAI4AccountFit:runInNewContext(`(${source('paiAI4AccountFit')})`),paiAI4NewsType: newsHelpers.type, paiAI4NewsBadge: newsHelpers.badge, paiAI4IntelState: intelligenceHelpers.state });
  assert.equal(visible().length, 2);
  state.ai4Query = 'ananya';
  assert.equal(visible()[0].name, 'Other');
  state.ai4Query = '';
  state.ai4Mode = 'active';
  assert.equal(visible().length, 2, 'retired active mode must not silently filter the list');
  state.ai4Mode = 'review';
  assert.equal(visible().length, 2, 'retired review mode must not silently filter the list');
});

test('Contacts search uses the visible account-level intelligence status', () => {
  const state = { ai4View: 'contacts', ai4Query: 'paused' };
  const account = { name: 'Example', intel: 'Paused' };
  const contact = { name: 'Amy', account: 'Example', intel: 'Ready' };
  const visible = runInNewContext(`(${source('paiAI4Visible')})`, {
    PAPER_AI: state, PAI_AI4_ACCOUNTS: [account], PAI_AI4_CONTACTS: [contact],
    paiAI4Account: () => account, paiAI4ContactRoles:()=>({label:'Unassigned'}),paiAI4ContactSeniority:()=> 'Unavailable',paiAI4Pipeline:pipelineHelpers.value,paiAI4PipelineMarkup:pipelineHelpers.markup,paiAI4LastActivity:activityHelpers.value,paiAI4ActivityMarkup:activityHelpers.markup,paiAI4AccountFit:runInNewContext(`(${source('paiAI4AccountFit')})`),paiAI4NewsType: newsHelpers.type, paiAI4NewsBadge: newsHelpers.badge, paiAI4IntelState: intelligenceHelpers.state,
  });
  assert.equal(visible()[0].name, 'Amy');
  state.ai4Query = 'ready';
  assert.equal(visible().length, 0);
  assert.match(source('paiAI4ApplySemanticStyles'), /pill\.lo:not\(\.pai-ai4-intel\)/);
});

test('unimplemented table actions remain mock while account entry uses credit review', () => {
  // Known limitations are intentionally recorded here, not advertised as working:
  // filter options, sorting, row selection, next-page navigation, export/refresh,
  // and external export/refresh remain outside the approved visual scope.
  assert.match(source('paiAI4FilterPanel'), /paiToast\('\$\{label\} filter options opened\.'/);
  assert.doesNotMatch(source('paiAI4Visible'), /ai4FilterApplied/);
  const table = functionSources('paperAI4RenderTable').find(value => value.includes('paiAI4Foot'));
  assert.match(table, /The next page is not included in this prototype\./);
  assert.match(source('paiAI4More'), /paiToast\('Account Intelligence export prepared\.'/);
  assert.match(source('paiAI4CommitEnable'), /paiAI4OpenCreditConfirmation\('enable'\)/);
  assert.doesNotMatch(source('paiAI4CommitEnable'), /PAI_AI4_ACCOUNTS\.(?:push|unshift)|fetch\(/);
  assert.match(source('paiAI4CommitAddAccount'), /paiAI4OpenCreditConfirmation\('add'\)/);
  assert.match(source('paiAI4ConfirmCreditAdd'), /localStorage\.setItem/);
  assert.match(source('paiAI4QueuedAccount'), /intel:'Queued'/);
});

test('added21st account stays within20-row pages and remains reachable',()=>{
  const records=Array.from({length:21},(_,i)=>({name:`Account ${i+1}`,intel:'Ready'}));
  const state={ai4View:'accounts',ai4Query:'',ai4Page:1};
  const context={PAPER_AI:state,PAI_AI4_ACCOUNTS:records,PAI_AI4_CONTACTS:[],paiAI4IntelState:()=> 'Ready',paiAI4ContactRoles:()=>({label:'Unassigned'}),paiAI4ContactSeniority:()=> 'Unavailable',paiAI4Pipeline:pipelineHelpers.value,paiAI4PipelineMarkup:pipelineHelpers.markup,paiAI4LastActivity:activityHelpers.value,paiAI4AccountFit:runInNewContext(`(${source('paiAI4AccountFit')})`),paiAI4NewsType:newsHelpers.type,ic:icon};
  const visible=runInNewContext(`(${source('paiAI4Visible')})`,context);context.paiAI4Visible=visible;
  const footer=runInNewContext(`(${source('paiAI4RenderAccountPagination')})`,context),foot={innerHTML:''};
  assert.equal(visible().length,20);footer(foot);assert.match(foot.innerHTML,/1 to 20 of 21 loaded accounts/);
  state.ai4Page=2;assert.equal(visible().length,1);assert.equal(visible()[0].name,'Account 21');footer(foot);assert.match(foot.innerHTML,/21 to 21 of 21 loaded accounts/);
  assert.match(foot.innerHTML,/disabled onclick="paiAI4ChangePage\(1\)"/);
  state.ai4Query='Account 21';assert.equal(visible().length,1);assert.equal(state.ai4Page,1);
  state.ai4Query='missing';assert.equal(visible().length,0);footer(foot);assert.match(foot.innerHTML,/0 to 0 of 0 loaded accounts/);
  assert.match(source('paiAI4ConfirmCreditAdd'),/PAPER_AI\.ai4Page=1/);
});
