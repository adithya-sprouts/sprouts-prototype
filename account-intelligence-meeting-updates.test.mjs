import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {runInNewContext, Script} from 'node:vm';
import test from 'node:test';

const directory = dirname(fileURLToPath(import.meta.url));
const updates = readFileSync(join(directory, 'account-intelligence-meeting-updates.js'), 'utf8');
const signalDrawer = readFileSync(join(directory, 'signal-drawer-redesign.js'), 'utf8');
const studio = readFileSync(join(directory, 'enrichment-studio.js'), 'utf8');
const html = readFileSync(join(directory, 'discover-prototype-v2.html'), 'utf8');

function mountedFlow() {
  let mount;
  const overlay = {innerHTML: ''};
  const list = {innerHTML: ''};
  const sectionTitle = {textContent: ''};
  const sectionCount = {textContent: ''};
  const removed = {views: false, coverage: false};
  const moved = {search: false, addAccount: false, toolbarClass: false, filterClass: false};
  const searchControl = {};
  const addAccountButton = {classList: {add(name) {if (name === 'pai-ai4-header-add') moved.addAccount = true;}}};
  const filterButton = {classList: {add(name) {if (name === 'pai-ai4-toolbar-filter') moved.filterClass = true;}}};
  const toolbar = {
    classList: {add(name) {if (name === 'pai-ai4-list-toolbar') moved.toolbarClass = true;}},
    querySelector(selector) {return selector === '.psearch' ? searchControl : selector === 'button[onclick="paiAI4OpenAddAccount()"]' ? addAccountButton : selector === 'button.tool' ? filterButton : null;},
    prepend(node) {moved.search = node === searchControl;}
  };
  const listing = {querySelector(selector) {return selector === '.res-head' ? {append(node) {moved.addAccount = node === addAccountButton;}} : selector === '.res-tools:not(.row3)' ? toolbar : null;}};
  const rows = [
    {name: 'Zomato', domain: 'zomato.com', inProspects: true, industry: 'Food', country: 'India'},
    {name: 'Swiggy', domain: 'swiggy.com', inProspects: true, industry: 'Food', country: 'India'},
    {name: 'Novartis', domain: 'novartis.com', inProspects: false, industry: 'Healthcare', country: 'Switzerland'}
  ];
  const document = {
    activeElement: {isConnected: true, dataset: {}},
    addEventListener(name, callback) {if (name === 'DOMContentLoaded') mount = callback;},
    getElementById(id) {return id === 'overlays' ? overlay : null;},
    querySelector(selector) {
      if (selector === '.pai-ai4-results .res-tools .seg[aria-label="Account Intelligence views"]') return {remove() {removed.views = true;}};
      if (selector === '.pai-ai4-results .pai-ai4-applied') return {remove() {removed.coverage = true;}};
      if (selector === '.pai-ai4-results') return listing;
      return selector === '.pai-ai4-unified-list' ? list : selector === '.pai-ai4-unified-section-head span' ? sectionTitle : selector === '.pai-ai4-unified-section-head b' ? sectionCount : selector === '.pai-ai4-unified-panel button, .pai-ai4-unified-panel select' ? {focus() {}} : null;
    },
    querySelectorAll() {return [];}
  };
  const context = {
    document, window: {}, S: {module: 'prospects'},
    PAPER_AI: {ai4HiddenAccounts: new Set(), ai4View: 'accounts'},
    PAI_AI4_ACCOUNT_COLUMNS: [['owner','Owner'], ['pipeline','Pipeline'], ['intel','Deep intelligence']],
    PAI_AI4_ENABLE: rows.slice(0, 2), PAI_ADD_ACCOUNT_OPTIONS: rows, ACCTS: rows,
    paiAddAccountSelected: new Map(), paiAI4DialogReturnFocus: null, paiAI4CreditReview: null,
    paperAI4RenderTable() {}, renderPaperAccountIntelligence() {}, renderAccountIntelligence() {},
    paiAI4Visible: () => rows, paiAI4ReadDemoCredits: () => ({accounts: []}),
    paiAI4OpenAddAccount() {}, paiAI4OpenEnableDrawer() {},
    paiAI4OpenCreditConfirmation() {}, paiAI4BackFromCreditConfirmation() {},
    paperAISignals() {return '';}, paperAIWhatsNew() {return '';}, paperAICompanyProfile() {return '';}, paperAIRelSavedViews() {}, paperAIRelationship() {return '';},
    paiAI4SameAccount: (a,b) => a.domain === b.domain,
    paiAI4ExistingAccount: () => false,
    paiAI4InProspects: account => !!account.inProspects,
    paiAI4NormalizeDomain: value => String(value).includes('.') ? String(value).toLowerCase() : '',
    paiAI4CheckMarkup: checked => `<span class="cbox ${checked ? 'on' : ''}"></span>`,
    paiAI4Logo: account => `<img alt="${account.name}">`,
    ic: name => `<svg data-icon="${name}"></svg>`, esc: value => String(value),
    setTimeout() {}, requestAnimationFrame() {},
    PAI_FINAL_SIGNALS: [], PAI_SIGNAL_DETAILS: {}
  };
  runInNewContext(updates, context);
  assert.equal(typeof mount, 'function');
  mount();
  return {context, overlay, list, sectionTitle, sectionCount, removed, moved};
}

test('Account Intelligence listing removes the view switcher and coverage strip without removing the toolbar action', () => {
  const {context, removed, moved} = mountedFlow();
  context.renderPaperAccountIntelligence();
  assert.deepEqual(removed, {views: true, coverage: true});
  assert.deepEqual(moved, {search: true, addAccount: true, toolbarClass: true, filterClass: true});
  assert.match(html, /<button class="btn primary sm" onclick="paiAI4OpenAddAccount\(\)">/);
});

test('merged account entry opens a side panel with eligible Prospects and no Pipeline column', () => {
  const {context, overlay} = mountedFlow();
  assert.deepEqual(Array.from(context.PAI_AI4_ACCOUNT_COLUMNS, column => column[0]), ['owner', 'intel']);
  context.paiAI4OpenEnableDrawer();
  assert.equal(context.S.modal, 'ai4-add');
  assert.match(overlay.innerHTML, /pai-ai4-unified-panel drawer/);
  assert.match(overlay.innerHTML, /Prospect accounts not enabled yet/);
  assert.match(overlay.innerHTML, /Zomato/);
  assert.match(overlay.innerHTML, /Swiggy/);
  assert.doesNotMatch(overlay.innerHTML, /Novartis/);
  assert.match(overlay.innerHTML, /Find more/);
});

test('exact Discover match, no-match state and criteria → results → summary stay in the same panel', () => {
  const {context, overlay, list} = mountedFlow();
  context.paiAI4OpenAddAccount();
  context.window.paiAI4UnifiedSearch('Novartis');
  assert.match(list.innerHTML, /Not in your Prospect list · add and enable/);
  context.window.paiAI4UnifiedSearch('No Such Company');
  assert.match(list.innerHTML, /No company found/);
  context.window.paiAI4UnifiedStep('criteria');
  assert.match(overlay.innerHTML, /1 Criteria/);
  assert.match(overlay.innerHTML, /Industry/);
  context.window.paiAI4UnifiedStep('results');
  assert.match(overlay.innerHTML, /2 Results/);
  context.window.paiAI4UnifiedToggle('Novartis');
  context.window.paiAI4UnifiedStep('summary');
  assert.match(overlay.innerHTML, /3 Summary/);
  assert.match(overlay.innerHTML, /Review credits/);
  assert.match(overlay.innerHTML, /Novartis/);
});

test('Signals reuses the scoped Prospects composer and shows prompt before result with signal-led opportunities', () => {
  assert.doesNotThrow(() => new Script(studio));
  assert.match(studio, /context\?\.module\|\|'prospects'/);
  assert.match(studio, /context\?\.rowIds/);
  assert.match(updates, /EnrichmentStudio\.open\(trigger, \{module: 'intelligence', entity: 'accounts', rowIds: \[row\.id\]/);
  assert.match(signalDrawer, /Signal prompt/);
  assert.ok(signalDrawer.indexOf('Signal prompt') < signalDrawer.indexOf('Current finding'));
  assert.match(signalDrawer, /\['opportunities', 'Opportunities'\]/);
  assert.match(signalDrawer, /Signal-led opportunities/);
  assert.match(signalDrawer, /AI-assisted plays/);
  assert.match(signalDrawer, /View signal insights/);
  assert.match(signalDrawer, /Linked CRM deals/);
  assert.doesNotMatch(signalDrawer, /No opportunity associated/);
});

test('all five Philips signals have illustrative opportunity cards that inherit their own sentiment', () => {
  const ideasSource = signalDrawer.slice(signalDrawer.indexOf('const opportunityIdeas ='), signalDrawer.indexOf('\n  const el ='));
  const signalsSource = html.slice(html.indexOf('const PAI_FINAL_SIGNALS=['), html.indexOf('const PAI_SIGNAL_DETAILS='));
  const ideasContext = {};
  const signalsContext = {};
  runInNewContext(`${ideasSource}\nthis.ideas = opportunityIdeas`, ideasContext);
  runInNewContext(`${signalsSource}\nthis.signals = PAI_FINAL_SIGNALS`, signalsContext);
  assert.equal(signalsContext.signals.length, 5);
  for (const signal of signalsContext.signals) {
    assert.ok(['Positive', 'Negative', 'Neutral'].includes(signal.impact));
    assert.equal(ideasContext.ideas[signal.title]?.length, 3, `${signal.title} should show three opportunity cards`);
    for (const idea of ideasContext.ideas[signal.title]) assert.ok(idea.every(value => typeof value === 'string' && value.trim()));
  }
  assert.match(signalDrawer, /const impact = signal\.impact/);
  assert.match(signalDrawer, /paiBadge\(impact, tone\)/);
  assert.match(signalDrawer, /SignalDrawer\.select\('evidence', true\)/);
  assert.match(signalDrawer, /`signal-v2-panel signal-v2-view-\$\{name\}`/);
  assert.doesNotMatch(signalDrawer, /`signal-v2-panel signal-v2-\$\{name\}`/);
});

test('previous What’s new entries are restored without duplicate sample cards', () => {
  assert.match(html, /const updates=PAI_WHATS_NEW_CHANGE_VIEWS\.map/);
  assert.match(html, /PAI_WHATS_NEW_ENGAGEMENT_VIEWS\.slice\(1\)\.forEach/);
  assert.doesNotMatch(html, /\.filter\(hasExactSource\)/);
  assert.doesNotMatch(updates, /Saved example · exact source not linked/);
  assert.match(html, /AI-agent research is accelerating/);
  assert.match(html, /A reported CRO change may reshape the buying group/);
  assert.match(html, /FY26 outlook rose as enterprise AI bookings accelerated/);
  assert.match(html, /Salesloft may be leaving an APAC team/);
  assert.match(html, /14 GTM roles point to commercial-systems work|Philips careers added 14 GTM roles/);
  assert.match(html, /Commercial AI programme post|Philips shared a LinkedIn post on its commercial AI programme/);
});

test('awards and relationship path action are explicit', () => {
  assert.match(updates, /Awards & recognitions/);
  assert.match(updates, /Explore paths/);
  assert.match(updates, /create\.setAttribute\('onclick', 'paperAIRelSavedViews\(event\)'\)/);
  assert.match(updates, /create\.setAttribute\('aria-haspopup', 'menu'\)/);
  assert.match(updates, /paiAskSavantForPaths\(\)/);
  assert.doesNotMatch(updates.match(/paperAIRelSavedViews = function[\s\S]*?const relationship = paperAIRelationship/)?.[0] || '', /Ask Savant for a path view/);
  assert.match(html, /account-intelligence-meeting-updates\.js/);
});

test('Explore paths menu offers existing views and a separate Savant creation action', () => {
  const {context} = mountedFlow();
  context.PAPER_AI.relationshipView = 'Strong paths only';
  context.PAPER_AI.relationshipSavedQueries = [{id: 'saved-former', label: 'Former Philips teammates'}];
  let menu = '';
  context.popover = (_anchor, markup) => {menu = markup;};
  context.paperAIRelSavedViews({stopPropagation() {}, currentTarget: {}});
  for (const label of ['All paths', 'Strong paths only', 'Former colleagues', 'Former Philips teammates', 'Create path view with Savant']) assert.match(menu, new RegExp(label));
  assert.match(menu, /role="menuitemradio" aria-checked="true" onclick="paiExplorePathsSelect\('Strong paths only'\)"/);
  assert.match(menu, /role="menuitem" onclick="paiAskSavantForPaths\(\)"/);
  let selected;
  context.paperAIRelSetView = view => {selected = view;};
  context.window.paiExplorePathsSelect('Former colleagues');
  assert.equal(selected, 'Former colleagues');
});
