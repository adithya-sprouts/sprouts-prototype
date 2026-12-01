import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script, runInNewContext } from 'node:vm';
import test from 'node:test';

// Static regression gates for the isolated handoff. These do not replace the
// rendered, keyboard, theme, or actual-action checks in the QA handoff.
const directory = dirname(fileURLToPath(import.meta.url));
const filename = join(directory, 'discover-prototype-v2.html');
const html = readFileSync(filename, 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const accountStart = html.indexOf('const PAPER_AI=');
const accountSource = html.slice(accountStart);
// The approved sheet reuses the same scoped styles as the account page.
// Normalize that equivalent scope for the existing declaration assertions.
const scopedHtml = html.replaceAll(':is(#app .pai2-page, #overlays .pai-record-sheet)', '#app .pai2-page').replaceAll(':is(#app, :where(#overlays .pai-record-sheet))', '#app');

test('corporate canvas fills wide containers while preserving its fixed hierarchy lanes', () => {
  const rule = scopedHtml.match(/#app \.pai2-page \.pai-eco-canvas\{([^}]+)\}/)?.[1];
  assert.ok(rule, 'The corporate canvas has a scoped layout contract');
  assert.match(rule, /(?:^|;)width:100%;/);
  assert.match(rule, /(?:^|;)min-width:1280px;/);
  assert.match(scopedHtml, /#app \.pai2-page \.pai-eco-canvas-level\{width:1216px;/);
  assert.match(scopedHtml, /#app \.pai2-page \.pai-eco-canvas-wrap > \.pai-list-pagination\{background:transparent\}/, 'Hierarchy pagination blends into its owning canvas surround');
});

test('View all products opens a side drawer without leaving Account Intelligence', () => {
  const handler = html.split('\n').filter(line => line.startsWith('paiOpenCompanyProducts=function()')).at(-1);
  assert.ok(handler, 'The final View all products handler exists');
  let drawer;
  const state = {S: {module:'account-intelligence'}, PAI_COMPANY_PRODUCTS:literalArray('PAI_COMPANY_PRODUCTS'), esc:String, ic:()=>'', paiOpenDrawer: options=>drawer=options};
  runInNewContext(`${handler};paiOpenCompanyProducts()`, state);
  assert.equal(state.S.module, 'account-intelligence');
  assert.equal(drawer.title, 'Philips products');
  assert.match(drawer.body, /Product directory/);
  assert.equal((drawer.body.match(/onclick="paiOpenCompanyProduct\(/g)||[]).length, state.PAI_COMPANY_PRODUCTS.length);
  assert.doesNotMatch(handler, /personalization|renderNav|setCtx/);
});

test('Similar companies uses a searchable preview and the shared detail sheet for all results', () => {
  const navigation = readFileSync(join(directory, 'intelligence-lab/account-navigation.js'), 'utf8');
  const details = readFileSync(join(directory, 'intelligence-lab/intelligence.js'), 'utf8');
  const styles = readFileSync(join(directory, 'intelligence-lab/ai-02-navigation.css'), 'utf8');
  const centralIcons = readFileSync(join(directory, 'intelligence-lab/central-icons.js'), 'utf8');
  assert.match(navigation, /const similarPreviewLimit=8;/);
  assert.match(navigation, /View all \$\{snapshot\.similar\.length\} companies/);
  assert.match(navigation, /openDetail\('Similar companies',body,\{similarDirectory:true/);
  assert.match(navigation, /similar-directory-search input/);
  assert.match(navigation, /e\.target\.closest\('#detail\.similar-directory-sheet'\)/);
  assert.match(details, /function openSimilarCompanyDetail\(/);
  assert.match(details, /\['Location',r\.location,'location'\]/);
  assert.match(centralIcons, /"location": "<svg class=/);
  assert.match(navigation, /title="Headquarters">\$\{icon\('location'\)\}/);
  assert.doesNotMatch(navigation.slice(navigation.indexOf('function similarRow('), navigation.indexOf('function closeSimilar(')), /company\.location/);
  assert.match(styles, /similar-picker-search input:focus-visible[^\{]*\{border:0!important;outline:0!important;box-shadow:none!important\}/);
  assert.match(styles, /\.similar-directory-results\{[^}]*padding:0 0 16px/);
  assert.match(styles, /\.similar-directory-row strong\{[^}]*font:700 12\.75px/);
  assert.match(styles, /\.similar-picker-row \.similar-avatar,\.similar-directory-row \.similar-avatar\{[^}]*border-radius:10px/);
  assert.match(styles, /\.similar-picker-row \.similar-avatar>img,\.similar-directory-row \.similar-avatar>img,[^\{]*\{[^}]*border-radius:4px/);
  assert.match(details, /<span class="similar-company-logo-frame">\$\{mark\(r\.name,r\.url\)\}<\/span>/);
  assert.match(styles, /\.similar-company-logo-frame\{[^}]*border:1px solid var\(--border\)/);
  assert.doesNotMatch(navigation, /not verified competitors/i);
});

function literalArray(name) {
  const match = accountSource.match(new RegExp(`const ${name}\\s*=\\s*(\\[[\\s\\S]*?\\n\\]);`));
  assert.ok(match, `${name} array must remain available to its existing consumers`);
  return runInNewContext(`(${match[1]})`, Object.create(null), { timeout: 1000 });
}

test('Org chart and Relationship network use one contact context renderer', () => {
  const org = accountSource.slice(accountSource.indexOf('function paperAIOrgContactCard('), accountSource.indexOf('function paperAIOrgPeopleMarkup('));
  const relationship = accountSource.slice(accountSource.indexOf('function paperAIRelCard('), accountSource.indexOf('function paperAIRelResults('));
  assert.match(org, /return paiContextContactCard\(person,/);
  assert.match(relationship, /return paiContextContactCard\(person,/);
  assert.match(org, /selection:checkbox,selected/);
  assert.match(relationship, /pathAction:action/);
  const renderer = accountSource.slice(accountSource.indexOf('function paiContextContactCard('), accountSource.indexOf('function paperAIRelCard('));
  for (const part of ['pai-context-avatar', 'pai-context-identity', 'pai-context-actions', 'pai-context-path']) assert.ok(renderer.includes(part));
});

test('display status labels use readable case without changing acronyms', () => {
  const source = accountSource.slice(accountSource.indexOf('function paiStatusLabel('), accountSource.indexOf('function paiBadge('));
  const label = runInNewContext(`(${source.trim()})`);
  assert.equal(label('CHAMPION'), 'Champion');
  assert.equal(label('AI GENERATED'), 'AI generated');
  assert.equal(label('ECONOMIC BUYER'), 'Economic buyer');
  for (const acronym of ['AI', 'CRM', 'VP', 'ICP 94%', 'SOC 2 II']) assert.equal(label(acronym), acronym);
});

test('relationship and org drawers retain the clicked identity without invented fit scores', () => {
  const source = accountSource.slice(accountSource.indexOf('function paperAIContactPerson('), accountSource.indexOf('function openUnifiedContactDrawer('));
  const network = {name: 'David Gruber', title: 'Director, Channel Sales', location: 'United States', photo: 'assets/avatars/chris-dalton.png', department: 'Sales', seniority: 'Director', champion: true};
  const org = {name: 'Wes Anderson', title: 'President, Public Sector', role: 'Economic Buyer', score: 93, photo: 'assets/avatars/alan-prescott.png'};
  const lookup = runInNewContext(`(${source.trim()})`, {PAPER_AI: {}, PAI_SUGGESTED:[],PAI_CONTACTS: [], PAI_ORG_CONTACTS: [org], PAI_ORG_MORE_CONTACTS: [], PAI_REL_NETWORK_CONTACTS: [network], PAI_REL_NETWORK_MORE: [], PAI_REL_LEADERSHIP: []});
  const result = lookup(network.name);
  for (const key of ['name', 'title', 'location', 'photo']) assert.equal(result[key], network[key]);
  assert.equal(result.role, 'Champion');
  assert.equal(result.sen, 'Director');
  assert.equal(result.dept, 'Sales');
  assert.equal(result.score, null);
  assert.equal(result.email, '—');
  assert.equal(result.limitedProfile, true);
  assert.equal(lookup(org.name).score, 93);
  assert.equal(lookup('Unknown person').score, null);
});

test('missing contact data does not render a verified email or invented insights', () => {
  const source = accountSource.slice(accountSource.indexOf('function paperAIContactOverview('), accountSource.indexOf('function paiContactEmptySection('));
  const render = runInNewContext(`(${source.trim()})`, {esc: String, ic: () => '', paiBadge: text => text, paperAIProfileLogo: () => ''});
  const profile = {about: 'Known contact', history: [], education: [], hooks: []};
  const unknown = render({name: 'Example', email: '—', phone: '—'}, profile);
  assert.doesNotMatch(unknown, /Verified|AI outreach insights/);
  assert.match(render({name: 'Example', email: 'example@company.com', phone: '—'}, profile), /Verified/);
  assert.doesNotMatch(render({name: 'Example', email: 'example@company.com', verified: false, phone: '—'}, profile), /Verified/);
});

const paginationSource = accountSource.slice(accountSource.indexOf('function paiPageWindow('), accountSource.indexOf('function paiContactsPage('));
const pagination = runInNewContext(`${paginationSource}; ({paiPageWindow,paiListPagination})`, {esc: String, ic: () => ''});

test('shared collection pagination clamps pages and handles empty results', () => {
  const records = Array.from({length: 19}, (_, index) => index);
  const last = pagination.paiPageWindow(records, 99, 12);
  assert.equal(last.page, 2);
  assert.equal(last.start, 13);
  assert.equal(last.end, 19);
  assert.equal(last.items.length, 7);
  assert.equal(pagination.paiPageWindow(records, -1, 12).page, 1);
  const empty = pagination.paiPageWindow([], 9, 6);
  assert.equal(empty.page, 1);
  assert.equal(empty.start, 0);
  assert.equal(empty.end, 0);
  const markup = pagination.paiListPagination({label: 'Test records', total: 19, page: 2, pageSize: 12, onPage: 'setPage'});
  assert.match(markup, /13–19 of 19/);
  assert.match(markup, /aria-label="Test records pages"/);
  assert.match(markup, /onclick="setPage\(1\)"/);
  assert.match(markup, /aria-label="Next page" disabled/);
});

test('relationship pagination follows available filtered records and disables empty navigation', () => {
  const source = accountSource.slice(accountSource.indexOf('function paperAIRelResults('), accountSource.indexOf('function paperAIRelLeadership('));
  let people = Array.from({length: 7}, () => ({paths: '2 paths'}));
  const state = {relationshipPage: 5};
  const render = runInNewContext(`(${source.trim()})`, {PAPER_AI: state, paperAIRelFiltered: () => people, paperAIRelCard: () => '<article></article>', paiListPagination: pagination.paiListPagination, ic: () => ''});
  const lastPage = render();
  assert.equal(state.relationshipPage, 2);
  assert.match(lastPage, /7–7 of 7 <small>· 14 paths<\/small>/);
  assert.match(lastPage, /aria-label="Next page" disabled/);
  people = [];
  const empty = render();
  assert.equal(state.relationshipPage, 1);
  assert.match(empty, /0 of 0 <small>· 0 paths<\/small>/);
  assert.match(empty, /aria-label="Previous page" disabled/);
  assert.match(empty, /aria-label="Next page" disabled/);
});

test('all inline JavaScript parses without executing prototype startup', () => {
  assert.ok(scripts.length > 0, 'standalone must retain its script');
  for (const [index, match] of scripts.entries()) {
    if (/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(match[1])) continue;
    assert.doesNotThrow(() => new Script(match[2], { filename: `${filename}:script-${index}` }));
  }
});

test('merged entry point preserves the main navigation and authentication startup', () => {
  assert.ok(accountStart > 0);
  assert.match(html, /<title>Sprouts Discover<\/title>/);
  assert.match(html, /else\{ renderNav\(\); renderLanding\(\); wireComposer\(\); applyThemeUI\(\); setPinned\('blank'\); initAuth\(\); \}/);
  assert.doesNotMatch(html, /Standalone handoff:/);
  for (const route of ['get-started', 'discover', 'prospects', 'visitors', 'opportunities', 'personalization']) assert.ok(html.includes(`goModule('${route}')`) || html.includes(`null,'${route}'`));
  assert.match(html,/m==='intelligence'/); // Full account records keep their route outside the sidebar.
});


test('every core detail tab remains in the configurable tab catalog', () => {
  const tabs = literalArray('PAI_DEFAULT_TABS');
  const ids = Array.from(tabs, tab => tab.id);
  assert.equal(new Set(ids).size, ids.length, 'tab ids must be unique');
  assert.deepEqual(ids, ['whatsnew', 'company', 'people', 'signals', 'opportunities', 'technologies', 'competition', 'activities']);
  assert.ok(tabs.every(tab => tab.label && tab.icon), 'tabs need a readable label and existing icon mapping');
  assert.match(accountSource, /AE Brief/);
  assert.match(accountSource, /function paperAISetAEView\(/);
});

test('detail and subflow destinations remain represented', () => {
  const functions = [
    'paperAICompanyProfile', 'paperAICompanyEcosystem', 'paperAICompanyNews', 'paperAICompanyPatents',
    'paperAIContacts', 'paperAIMatrix', 'paperAIOrgChart', 'paperAIRelationship', 'paperAIWorkforce',
    'paperAISignals', 'paperAICRM', 'paperAIPotential', 'paperAIOpportunityDetail',
    'paperAITechnologies', 'paperAICompetition', 'paperAIActivities', 'paperAICustomView',
    'openPaperPersonDrawer', 'openPaperSignalDrawer', 'openPaperTechnologyDrawer',
    'paiOpenCompanyRecord', 'paiOpenWhatsNewRecord', 'paiOpenFullContactRecord',
    'renderPaperAIGenericPage', 'closePaperAccount',
  ];
  for (const name of functions) {
    assert.match(accountSource, new RegExp(`(?:function ${name}\\s*\\(|${name}\\s*=\\s*function)`), `${name} route was removed`);
  }
  for (const label of ['Profile', 'Ecosystem', 'News & Mentions', 'Patents & IP', 'My Contacts', 'Org chart', 'Relationship network', 'Workforce & Hiring', 'CRM opportunities', 'Potential opportunities', 'Buying group', 'Call plan']) {
    assert.ok(accountSource.includes(label), `${label} navigation must remain discoverable`);
  }
});

test('local Account Intelligence asset literals resolve beside the standalone file', () => {
  const assets = [...new Set([...accountSource.matchAll(/\bassets\/[A-Za-z0-9_.\/-]+\.(?:png|jpe?g|webp|svg|woff2?)/g)].map(match => match[0]))];
  assert.ok(assets.length > 20, 'asset scan must cover the Account Intelligence region');
  const missing = assets.filter(asset => !existsSync(join(directory, asset)));
  assert.deepEqual(missing, [], `missing local assets: ${missing.join(', ')}`);
});

test('Account Intelligence icon literals resolve to the existing icon libraries', () => {
  const nativeBlock = html.slice(html.indexOf('const IC = {'), html.indexOf('const ic ='));
  const nativeKeys = new Set([...nativeBlock.matchAll(/^  (\w+):/gm)].map(match => match[1]));
  for (const match of html.matchAll(/\bIC\.(\w+)\s*=/g)) nativeKeys.add(match[1]);
  assert.ok(nativeKeys.size > 60, 'native icon catalog must be read successfully');
  const centralBlock = html.slice(html.indexOf('const CENTRAL_IC='), html.indexOf('const centralIc='));
  const centralKeys = new Set([...centralBlock.matchAll(/^\s*['"]?([\w-]+)['"]?\s*:/gm)].map(match => match[1]));
  const direct = [...accountSource.matchAll(/\b(?:ic|paiIconButton)\(['"]([^'"]+)['"]/g)]
    .map(match => match[1]).filter(key => !nativeKeys.has(key));
  // Warm-route descriptors intentionally use exact Central Icons variants.
  // Native drawer/view descriptors must resolve in IC, never to a blank glyph.
  const descriptors = [...accountSource.matchAll(/\bicon\s*:\s*['"]([^'"]+)['"]/g)]
    .map(match => match[1]).filter(key => !nativeKeys.has(key) && !centralKeys.has(key));
  assert.deepEqual([...new Set([...direct, ...descriptors])], [], 'unknown icons render as empty SVGs');
});

test('custom detail sheets retain semantic dialog ownership and named dismissal', () => {
  for (const className of ['pai-drawer', 'pai-contact-sheet', 'pai-signal-detail-sheet']) {
    const start = accountSource.indexOf(`class="drawer ${className}`);
    assert.ok(start >= 0, `${className} markup must exist`);
    const openingTag = accountSource.slice(start, accountSource.indexOf('>', start));
    assert.match(openingTag, /role="dialog"/);
    assert.match(openingTag, /aria-modal="true"/);
    assert.match(openingTag, /aria-label(?:ledby)?=/);
  }
  assert.match(accountSource, /function closePaperAIOverlay\(/);
  assert.match(accountSource, /paiIconButton\('x','Close','closePaperAIOverlay\(\)'\)/);
});

test('long engagement copy keeps a serializable and reversible handler', () => {
  assert.match(accountSource, /setAttribute\('onclick','paiToggleEngagementCopy\(this\)'\)/);
  const source = accountSource.match(/^function paiToggleEngagementCopy\(button\)\{.*\}$/m)?.[0];
  assert.ok(source, 'the serialized handler must have a callable implementation');
  const toggle = runInNewContext(`(${source})`, Object.create(null));
  const paragraph = { dataset: { full: 'Account engagement detail. '.repeat(8) }, textContent: '' };
  const attributes = { 'aria-expanded': 'false' };
  const button = {
    previousElementSibling: paragraph,
    textContent: 'Show more',
    getAttribute: name => attributes[name],
    setAttribute: (name, value) => { attributes[name] = value; },
  };
  toggle(button);
  assert.equal(paragraph.textContent, paragraph.dataset.full);
  assert.equal(button.textContent, 'Show less');
  assert.equal(attributes['aria-expanded'], 'true');
  toggle(button);
  assert.equal(paragraph.textContent, `${paragraph.dataset.full.slice(0, 86)}…`);
  assert.equal(button.textContent, 'Show more');
  assert.equal(attributes['aria-expanded'], 'false');
});

test('closing a sheet cannot erase a replacement opened in the same frame', () => {
  const start = accountSource.indexOf('function closePaperAIOverlay(');
  const end = accountSource.indexOf('function paiOpenDrawer(', start);
  assert.ok(start >= 0 && end > start);
  const originalPanel = {};
  const host = { lastElementChild: originalPanel, innerHTML: 'original' };
  let deferred;
  const context = {
    document: { getElementById: id => id === 'overlays' ? host : null },
    window: {},
    requestAnimationFrame: callback => { deferred = callback; },
  };
  const close = runInNewContext(`(${accountSource.slice(start, end).trim()})`, context);
  const event = { preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} };
  close(event);
  assert.equal(host.innerHTML, 'original', 'pointer dismissal is deferred to avoid click-through');
  host.lastElementChild = {};
  host.innerHTML = 'replacement';
  deferred();
  assert.equal(host.innerHTML, 'replacement', 'replacement sheet must survive stale close');
  close(event);
  deferred();
  assert.equal(host.innerHTML, '', 'ordinary dismissal still closes the current sheet');
});

test('overlay lifecycle keeps Escape, focus restoration, and a bounded Tab loop', () => {
  const lifecycle = html.slice(html.lastIndexOf('(function a11y(){'));
  assert.match(lifecycle, /\.pai-ai4-enable/);
  assert.match(lifecycle, /e\.key==='Escape'/);
  assert.match(lifecycle, /e\.stopImmediatePropagation\(\)/);
  assert.match(lifecycle, /document\.addEventListener\('keydown',trap,true\)/);
  assert.match(lifecycle, /document\.removeEventListener\('keydown',trap,true\)/);
  assert.match(lifecycle, /button:not\(\[disabled\]\)/);
  assert.match(lifecycle, /!box\.contains\(document\.activeElement\)/);
  assert.match(lifecycle, /lastFocus\.focus\(\{preventScroll:true\}\)/);
});

test('non-Philips accounts remain scoped to their own available records', () => {
  const genericStart = accountSource.indexOf('function paperAIGenericBody(account)');
  const genericEnd = accountSource.indexOf('function renderPaperAIGenericPage', genericStart);
  const generic = accountSource.slice(genericStart, genericEnd);
  assert.match(generic, /account\.news/);
  assert.match(generic, /account\.owner/);
  assert.match(generic, /additional research has not been populated in this prototype/);
  assert.doesNotMatch(generic, /PAI_CONTACTS|PAI_COMPANY_PRIORITIES|PAI_FINAL_SIGNALS/, 'do not reuse Philips-only records for generic companies');
});

test('contact overflow Add to segment opens the shared people picker', () => {
  const start = accountSource.indexOf('function paiSegmentAccounts()');
  const end = accountSource.indexOf('function paperAIContactActions(', start);
  const source = accountSource.slice(start, end);
  let closed = 0;
  let picker;
  const context = {
    CONTACTS: [],
    PAI_CONTACTS: [{name: 'Marcus Lee', title: 'Director, Demand Gen', sen: 'Director', dept: 'Demand Generation', email: 'm.lee@philips.com', phone: '+44 20-7946-0958', photo: 'marcus.png'}],
    PAPER_AI: {}, PHILIPS_ACCOUNT: {id: 'philips'}, _cid: 24,
    S: {contactSelection: new Set()}, window: {SproutsSegments: {ready: true, picker: options => { picker = options; }}},
    closePop: () => { closed += 1; },
    paiToast: () => {},
    paiProspectContactMembershipRefresh: () => {},
    contactAccountsToSegments: () => {},
  };
  runInNewContext(`${source};paperAIAddContactToSegment('Marcus Lee')`, context);
  assert.equal(closed, 1);
  assert.equal(picker.kind, 'people');
  assert.deepEqual([...picker.ids], [24]);
  assert.equal(typeof picker.onSaved, 'function');
  assert.equal(context.CONTACTS[0].name, 'Marcus Lee');
  assert.ok(context.PAPER_AI.segmentAccountIds.has('philips'));
  assert.equal(context.paiSegmentAccounts()[0].id, 'philips');
  assert.match(html, /onclick="paperAIAddContactToSegment\('/, 'the overflow menu must invoke the shared picker');
  assert.match(html, /accounts:\(\)=>\[\.\.\.ACCTS,\.\.\.paiSegmentAccounts\(\)\]/, 'the picker receives the selected Account Intelligence account');
});

test('horizontal control rails do not expose native vertical scrollbars', () => {
  const rails = '#app :is(.pai-tabs,.pai-subnav,.pai2-page .seg,.pai-tab-scroll,.pai-ai-top-tabs,.pai-ai-stacked-subnav,.dai-account-scroll,.dai-tabs,.pze-workspace .pze-section-bar)';
  assert.ok(html.includes(`${rails}{overflow-y:hidden;scrollbar-width:none}`));
  assert.ok(html.includes(`${rails}::-webkit-scrollbar{display:none}`));
  assert.match(html, /#overlays \.pai-contact-sheet-tabs\{overflow-y:hidden;scrollbar-width:none\}/);
});

test('tracked signal cards use the positive status chip', () => {
  assert.match(html, /pai-signal-rich-track" title="Tracking">\$\{ic\('check','ic xs'\)\} Tracking/);
  assert.match(scopedHtml, /#app \.pai2-page \.pai-signal-rich-track\{display:inline-flex;align-items:center;justify-content:center;grid-column:2;justify-self:start;gap:4px;min-height:24px;margin-top:0;padding:4px 8px;border:1px solid var\(--pos-line\);border-radius:999px;background:var\(--pos-soft\);color:var\(--pos\)/);
});

test('potential opportunity cards use the shared secondary CTA treatment', () => {
  assert.match(html, /<span class="pai-potential-open">View opportunity \$\{ic\('arrowR','ic xs'\)\}<\/span>/);
  assert.match(scopedHtml, /#app \.pai-potential-reference \.pai-potential-open\{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:0 10px;border:1px solid var\(--border\);border-radius:var\(--r-ctl\);background:var\(--surface\);color:var\(--ink\)/);
});

test('Ecosystem header reuses Find Similar with a populated Philips healthcare fallback', () => {
  assert.match(html, /Similar companies<\/button>/);
  assert.match(html, /onclick="openSimilar\('philips'\)"/);
  assert.match(html, /a\.id==='philips'\?'Healthcare':a\.industry/);
});

test('workspace competitors share one store while account claims stay evidence-bound', () => {
  const settings=readFileSync(new URL('./settings-system.js',import.meta.url),'utf8');
  assert.match(settings,/sprouts-global-competitors-v1/);
  assert.match(html,/const PAI_COMPETITOR_STORE='sprouts-global-competitors-v1'/);
  const competition=html.slice(html.indexOf('/* Workspace competitor names are shared'),html.indexOf('/* Direct competitive editing'));
  assert.doesNotMatch(competition,/threat:'Review'|class="eyebrow">REVIEW/);
  assert.match(competition,/No account analysis available/);
  assert.match(competition,/pai-comp-v7-draft-logo/);
  assert.match(competition,/if\(detected\)\{content=paiDetectedComparisonContent\(selected\)\}/);
  assert.match(competition,/paiCompetitionBeforeDynamicNav\(\)/);
  assert.match(competition,/working comparison/);
  assert.match(html,/hasAnalysis=\['ZoomInfo','6sense'\]\.includes\(name\)/);
  assert.match(html,/Add account context/);
});

test('Competition pager removes the redundant range without changing shared pagination', () => {
  const checkpoint=readFileSync(new URL('./intelligence-lab/competition-checkpoint.js',import.meta.url),'utf8');
  const styles=readFileSync(new URL('./intelligence-lab/competition-components.css',import.meta.url),'utf8');
  assert.match(checkpoint,/pager\.querySelector\('\.pai-list-range'\)\?\.remove\(\)/);
  assert.match(styles,/\.comp-rail-pager nav\{display:grid!important;grid-template-columns:32px minmax\(0,1fr\) 32px/);
  assert.match(styles,/\.pai-comp-v7-draft\{padding:24px;border:0;/);
  assert.match(html,/function paiListPagination\(/);
});

test('Philips contact profile uses a working segment action instead of a mock save', () => {
  const profile=html.slice(html.indexOf('function paiContactProfileHeader('),html.indexOf('function paperAIContactSetView('));
  assert.match(profile,/paperAIAddContactToSegment\('/);
  assert.doesNotMatch(profile,/Save contact|saving contacts is not connected/);
});
