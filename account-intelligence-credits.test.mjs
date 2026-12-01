import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext, Script } from 'node:vm';
import test from 'node:test';
const uploadContext = { module: { exports: {} }, URL };
runInNewContext(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'discover-upload-model.js'), 'utf8'), uploadContext);
const uploadModel = uploadContext.module.exports;

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'discover-prototype-v2.html'), 'utf8');
function source(name) {
  const pattern = new RegExp(`^function ${name}\\s*\\(`, 'gm');
  const match = [...html.matchAll(pattern)].at(-1);
  assert.ok(match, `${name} must exist`);
  let candidate = '';
  for (const line of html.slice(match.index).split('\n').slice(0, 90)) {
    candidate += `${candidate ? '\n' : ''}${line}`;
    try { new Script(`(${candidate})`); return candidate; } catch { /* function continues */ }
  }
  assert.fail(`Cannot parse ${name}`);
}

test('both entry points require the same credit confirmation', () => {
  assert.match(source('paiAI4CommitEnable'), /paiAI4OpenCreditConfirmation\('enable'\)/);
  assert.match(html, /paiAI4CommitAddAccount=function\(\)\{paiAI4OpenCreditConfirmation\('add'\)\}/);
  assert.match(source('paiAI4OpenCreditConfirmation'), /paiAI4DialogHeading/);
  assert.doesNotMatch(source('paiAI4OpenCreditConfirmation'), /Local prototype credits only|demo credits/);
  assert.match(source('paiAI4OpenCreditConfirmation'), /quote\.remaining<0\?'disabled'/);
  assert.match(source('paiAI4OpenCreditConfirmation'), /S\.modal='ai4-credit'/);
  assert.match(source('paiAI4OpenAddAccount'), /S\.modal='ai4-add'/);
  assert.match(html, /#overlays \.pai-ai4-add-card \.mo-head h3\{margin:0;font-size:15\.5px;line-height:1\.5;font-weight:800/);
  assert.match(html, /#overlays \.pai-ai4-add-card \.mo-foot\{gap:8px;padding:12px 18px 16px\}/);
});

test('quote excludes duplicate selections and already-enabled accounts', () => {
  const context = {
    PAI_AI4_ACCOUNTS: [{ name: 'Zomato', domain: 'zomato.com' }],
    paiAI4CreditSelection: () => [
      { name: 'Zomato', domain: 'zomato.com' },
      { name: 'Swiggy', domain: 'swiggy.com' },
      { name: 'SWIGGY', domain: 'swiggy.com' },
      { name: 'Zoho', domain: 'zoho.com' },
    ],
    PAI_AI4_CREDIT_COST: 50,
  };
  context.paiAI4SameAccount = runInNewContext(`(${source('paiAI4SameAccount')})`, context);
  const quote = runInNewContext(`(${source('paiAI4CreditQuote')})`, context);
  const result = quote('add', { balance: 100, accounts: [] });
  assert.deepEqual(Array.from(result.eligible, account => account.name), ['Swiggy', 'Zoho']);
  assert.equal(result.cost, 100);
  assert.equal(result.remaining, 0);
  assert.equal(quote('add', { balance: 99, accounts: [] }).remaining, -1);
});

test('Enable more lists only accounts that still need enabling', () => {
  const choices = [
    { name: 'Zomato', domain: 'zomato.com', segment: 'Enterprise', owner: 'A' },
    { name: 'Swiggy', domain: 'swiggy.com', segment: 'Enterprise', owner: 'B' },
    { name: 'Zoho', domain: 'zoho.com', segment: 'Enterprise', owner: 'C' },
  ];
  const context = {
    PAPER_AI: { ai4EnableQuery: '', ai4EnableSegment: 'All segments' },
    PAI_AI4_ENABLE: choices, PAI_AI4_ACCOUNTS: [choices[0]],
    paiAI4ReadDemoCredits: () => ({ balance: 12400, accounts: [choices[1]] }),
  };
  context.paiAI4SameAccount = runInNewContext(`(${source('paiAI4SameAccount')})`, context);
  const visible = runInNewContext(`(${source('paiAI4EnableVisible')})`, context);
  assert.deepEqual(Array.from(visible(), item => item.name), ['Zoho']);
});

test('Enable drawer reopens with a mixed shared checkbox and no dead pagination', () => {
  const overlay = { innerHTML: '' };
  const choices = [
    { name: 'Zomato', domain: 'zomato.com', segment: 'Enterprise' },
    { name: 'Swiggy', domain: 'swiggy.com', segment: 'Enterprise' },
  ];
  const context = {
    S: { modal: null },
    PAPER_AI: { ai4Selected: new Set(['Swiggy']), ai4EnableQuery: '', ai4EnableSegment: 'All segments' },
    PAI_AI4_ENABLE: choices, PAI_AI4_ACCOUNTS: [],
    paiAI4ReadDemoCredits: () => ({ accounts: [] }), paiAI4EnableVisible: () => choices,
    paiAI4EnableRowsMarkup: () => '<span>rows</span>', paiAI4SameAccount: () => false,
    document: { getElementById: () => overlay },
    setTimeout: () => {}, ic: () => '<svg></svg>', esc: value => value,
  };
  context.paiAI4CheckMarkup = runInNewContext(`(${source('paiAI4CheckMarkup')})`, context);
  const open = runInNewContext(`(${source('paiAI4OpenEnableDrawer')})`, context);
  open(false);
  assert.equal(context.S.modal, 'ai4-enable');
  assert.match(overlay.innerHTML, /role="checkbox" aria-checked="mixed"/);
  assert.match(overlay.innerHTML, /class="cbox sx-check part"/);
  assert.doesNotMatch(overlay.innerHTML, /Page 1 of|\bNext\b/);
});

test('Enable search filters in place and selection rows use shared checkbox styling', () => {
  const context = {
    PAPER_AI: { ai4EnableQuery: '', ai4Selected: new Set(['Swiggy']) },
    paiAI4RenderEnableList: () => { context.renders += 1; },
    paiAI4CheckMarkup: checked => `<span class="cbox sx-check ${checked?'on':''}"></span>`,
    paiAI4Logo: () => '<img alt="logo">', esc: value => value,
    renders: 0,
  };
  runInNewContext(`(${source('paiAI4SearchEnable')})`, context)('Swi');
  assert.equal(context.PAPER_AI.ai4EnableQuery, 'Swi');
  assert.equal(context.renders, 1);
  const markup = runInNewContext(`(${source('paiAI4EnableRowsMarkup')})`, context)([
    { name: 'Swiggy', domain: 'swiggy.com', owner: 'Aditi', segment: 'Enterprise' },
  ]);
  assert.match(markup, /class="pai-ai4-enable-row sx-picker-row" role="checkbox" aria-checked="true"/);
  assert.match(markup, /class="cbox sx-check on"/);
  assert.match(markup, /class="pai-ai4-segment fchip"/);
});

test('merged Add account panel uses the shared menu and checkbox grammar', () => {
  const updates=readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'account-intelligence-meeting-updates.js'), 'utf8');
  assert.match(updates, /paiAI4OpenEnableDrawer = function \(\) \{ paiAI4OpenAddAccount\(\); \}/);
  assert.match(updates, /paiAI4UnifiedCriteriaMenu/);
  assert.match(updates, /popover\(event\.currentTarget/);
  assert.match(updates, /role="checkbox" aria-checked=/);
  assert.match(source('paiAI4CheckMarkup'), /ic\('check','ic'\)/);
});

test('Add account picker uses shared rows, chips, and safe data attributes', () => {
  const body = source('paiRenderAddAccountChoices');
  assert.match(body, /class="fchip pai-ai4-add-chip"/);
  assert.match(body, /class="sx-picker-row pai-ai4-add-result/);
  assert.match(body, /role="checkbox" aria-checked=/);
  assert.match(body, /data-account-name="\$\{esc\(a\.name\)\}"/);
  assert.match(body, /onclick="paiAI4ToggleAddAccount\(this\.dataset\.accountName\)"/);
  assert.doesNotMatch(body, /onclick="paiAI4ToggleAddAccount\('\$\{a\.name\}'\)/);
});

test('Add account suggestions omit already-enabled companies and explain exact matches', () => {
  const context = {
    PAI_AI4_ACCOUNTS: [{ name: 'Zomato', domain: 'zomato.com' }],
    PAI_ADD_ACCOUNT_OPTIONS: [
      { name: 'Zomato', domain: 'zomato.com' },
      { name: 'Swiggy', domain: 'swiggy.com' },
    ],
    paiAddAccountQuery: '', paiAI4ReadDemoCredits: () => ({ accounts: [] }), esc: value => value,
    window: { DiscoverUploadModel: uploadModel },
  };
  context.paiAI4SameAccount = runInNewContext(`(${source('paiAI4SameAccount')})`, context);
  context.paiAI4ExistingAccount = runInNewContext(`(${source('paiAI4ExistingAccount')})`, context);
  context.paiAI4NormalizeDomain = runInNewContext(`(${source('paiAI4NormalizeDomain')})`, context);
  context.paiAddAccountCandidates = runInNewContext(`(${source('paiAddAccountCandidates')})`, context);
  const emptyMessage = runInNewContext(`(${source('paiAI4AddEmptyMessage')})`, context);
  assert.deepEqual(Array.from(context.paiAddAccountCandidates(), item => item.name), ['Swiggy']);
  context.paiAddAccountQuery = 'Zomato';
  assert.equal(context.paiAddAccountCandidates().length, 0);
  assert.equal(emptyMessage(), 'Zomato is already in Deep Intelligence.');
});

test('domain search uses the shared normalizer and only catalog records can be selected', () => {
  const choices = [{ name: 'Ramp', domain: 'ramp.com' }, { name: 'Rampart', domain: 'rampart.com' }, { name: 'Q2', domain: 'q2.com' }];
  const selected = [];
  const input = { value: '' };
  const context = {
    window: { DiscoverUploadModel: uploadModel }, PAI_ADD_ACCOUNT_OPTIONS: choices,
    paiAddAccountQuery: 'https://WWW.RAMP.com/team', PAI_AI4_ACCOUNTS: [],
    paiAI4ReadDemoCredits: () => ({ accounts: [] }),
    document: { getElementById: () => input }, paiRenderAddAccountChoices: () => {},
    paiAI4ToggleAddAccount: name => selected.push(name),
  };
  for (const name of ['paiAI4SameAccount','paiAI4ExistingAccount','paiAI4NormalizeDomain','paiAddAccountCandidates'])
    context[name] = runInNewContext(`(${source(name)})`, context);
  const addTyped = runInNewContext(`(${source('paiAI4AddTypedAccount')})`, context);
  assert.deepEqual(Array.from(context.paiAddAccountCandidates(), item => item.name), ['Ramp']);
  addTyped();
  assert.deepEqual(selected, ['Ramp']);
  assert.equal(context.paiAddAccountQuery, '');
  context.paiAddAccountQuery = 'not-a-real-company.example';
  addTyped();
  assert.deepEqual(selected, ['Ramp']);
  assert.equal(context.paiAddAccountQuery, 'not-a-real-company.example');
  context.paiAddAccountQuery = 'ramp.com.evil.example';
  addTyped();
  assert.deepEqual(selected, ['Ramp']);
  context.paiAddAccountQuery = 'ram';
  addTyped();
  assert.deepEqual(selected, ['Ramp'], 'an ambiguous name query must not pick the first company');
  assert.doesNotMatch(source('paiAI4AddTypedAccount'), /name:query|New company/);
});

test('In Prospects follows live company membership, never the enable fixture', () => {
  const records = [{ name: 'Ramp', domain: 'ramp.com', inProspects: true }, { name: 'Q2', domain: 'q2.com', inProspects: false }];
  const context = { ACCTS: records, window: { DiscoverUploadModel: uploadModel } };
  context.paiAI4NormalizeDomain = runInNewContext(`(${source('paiAI4NormalizeDomain')})`, context);
  const inProspects = runInNewContext(`(${source('paiAI4InProspects')})`, context);
  assert.equal(inProspects({ name: 'Ramp', domain: 'https://www.RAMP.com' }), true);
  assert.equal(inProspects({ name: 'Q2', domain: 'q2.com' }), false);
  records[1].inProspects = true;
  assert.equal(inProspects({ name: 'Q2', domain: 'q2.com' }), true);
  assert.match(source('paiRenderAddAccountChoices'), /<span class="pill lo">In Prospects<\/span>/);
});

test('insufficient funds review shows the calculation and disables Confirm', () => {
  const overlay = { innerHTML: '' };
  const context = {
    S: { modal: null }, paiAI4CreditReview: null, paiAI4AnchorCreditDialog:()=>{},
    paiAI4ReadDemoCredits: () => ({ balance: 40, accounts: [] }), paiAI4SyncDemoAccounts: () => {},
    paiAI4CreditQuote: () => ({ eligible: [{ name: 'Alpha' }], balance: 40, cost: 50, remaining: -10 }),
    paiAI4CreditQuoteKey: () => 'quote',
    document: { getElementById: () => overlay, querySelector: () => null },
    ic: () => '<svg></svg>', esc: value => value,paiAI4Logo:a=>`<img alt="${a.name} logo">`,
    setTimeout: () => {},
  };
  runInNewContext(`${['paiAI4CoinIcon','paiAI4DialogHeading','paiAI4Identity','paiAI4InlineAlert','paiAI4Credits','paiAI4ReviewList','paiAI4OpenCreditConfirmation'].map(source).join('\n')}\npaiAI4OpenCreditConfirmation('enable');`, context);
  assert.equal(context.S.modal, 'ai4-credit');
  assert.match(overlay.innerHTML, /1 × 50 credits/);
  assert.match(overlay.innerHTML, /You need 10 more credits/);
  assert.match(overlay.innerHTML, /role="alert"/);
  assert.match(overlay.innerHTML, /<button type="button" class="btn primary sm" disabled onclick="paiAI4ConfirmCreditAdd/);
});

test('confirmation persists account and balance in one write before inserting queued rows', () => {
  const body = source('paiAI4ConfirmCreditAdd');
  assert.match(body, /paiAI4ReadDemoCredits\(\)/);
  assert.match(body, /paiAI4CreditQuoteKey\(quote\)!==paiAI4CreditReview\.key/);
  assert.match(body, /if\(!quote\.eligible\.length\|\|quote\.remaining<0\)/);
  assert.match(body, /localStorage\.setItem\([^\n]+balance:quote\.remaining,accounts:\[\.\.\.state\.accounts,\.\.\.accounts\]/);
  assert.ok(body.indexOf('localStorage.setItem') < body.indexOf('PAI_AI4_ACCOUNTS.unshift'));
  assert.match(body, /if\(paiAI4CreditBusy\|\|!paiAI4CreditReview\)return/);
  assert.match(source('paiAI4BackFromCreditConfirmation'), /paiAI4OpenAddAccount\(true\)/);
});

test('confirmed add writes once, queues once, and cannot charge again', () => {
  const writes = [], records = [], notices = [];
  const state = { balance: 12450, accounts: [] };
  const quote = { eligible: [{ name: 'Alpha', domain: 'alpha.com' }], cost: 50, remaining: 12400, balance: 12450 };
  const context = {
    paiAI4CreditBusy: false, paiAI4CreditReview: { source: 'add', key: 'same' },
    paiAI4ReadDemoCredits: () => state, paiAI4SyncDemoAccounts: () => {},
    paiAI4CreditQuote: () => quote, paiAI4CreditQuoteKey: () => 'same',
    localStorage: { setItem: (key, value) => writes.push([key, JSON.parse(value)]) },
    PAI_AI4_DEMO_CREDIT_KEY: 'demo', PAI_AI4_ACCOUNTS: records,
    paiAI4QueuedAccount: account => ({ ...account, intel: 'Queued' }),
    paiAddAccountSelected: new Map([['Alpha', quote.eligible[0]]]),
    PAPER_AI: { ai4Selected: new Set(), ai4Query: 'Alpha', ai4Mode: 'all', ai4View: 'accounts' },
    closeModal: () => {}, renderPaperAccountIntelligence: () => {}, paiToast: text => notices.push(text),
  };
  runInNewContext(`${source('paiAI4ConfirmCreditAdd')}\npaiAI4ConfirmCreditAdd();paiAI4ConfirmCreditAdd();`, context);
  assert.equal(writes.length, 1);
  assert.deepEqual(writes[0][1], { balance: 12400, accounts: [{ name: 'Alpha', domain: 'alpha.com', owner: 'Unassigned' }] });
  assert.equal(records.length, 1);
  assert.equal(records[0].intel, 'Queued');
  assert.equal(context.paiAddAccountSelected.size, 0);
  assert.match(notices[0], /Alpha added\. Intelligence is queued\./);
});

test('failed local storage write does not add rows or clear selection', () => {
  const records = [];
  const choice = { name: 'Alpha', domain: 'alpha.com' };
  const selected = new Map([['Alpha', choice]]);
  const errors = [];
  const context = {
    paiAI4CreditBusy: false, paiAI4CreditReview: { source: 'add', key: 'same' },
    paiAI4ReadDemoCredits: () => ({ balance: 12450, accounts: [] }), paiAI4SyncDemoAccounts: () => {},
    paiAI4CreditQuote: () => ({ eligible: [choice], remaining: 12400, cost: 50 }), paiAI4CreditQuoteKey: () => 'same',
    localStorage: { setItem: () => { throw Error('quota'); } }, PAI_AI4_DEMO_CREDIT_KEY: 'demo',
    PAI_AI4_ACCOUNTS: records, paiAddAccountSelected: selected, PAPER_AI: { ai4Selected: new Set() },
    paiAI4OpenCreditConfirmation: (_source, error) => errors.push(error),
  };
  runInNewContext(`${source('paiAI4ConfirmCreditAdd')}\npaiAI4ConfirmCreditAdd();`, context);
  assert.equal(records.length, 0);
  assert.equal(selected.size, 1);
  assert.match(errors[0], /could not be saved/);
});
