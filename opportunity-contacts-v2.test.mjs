import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./opportunity-contacts-v2.js', import.meta.url), 'utf8');

function prototype(storage = new Map(), extraPeople = []) {
  const committee={mapped:{},pool:['Marcus Chen','Anita Rao']};
  const data = [
    { name: 'Marcus Chen', title: 'VP AI Strategy', dept: 'AI Programs', sen: 'VP' },
    { name: 'Anita Rao', title: 'VP RevOps', dept: 'Revenue Operations', sen: 'VP' }
  ].concat(extraPeople);
  const context = {
    PAPER_AI: {
      opportunityDetail: { title: 'Health Systems APAC expansion' },
      aiMatrixDepartments: ['Revenue Operations', 'AI Programs'],
      aiMatrixHiddenDepartments: new Set(),
      aiMatrixHiddenLevels: new Set(['Others'])
    },
    PZE_NAV_GROUPS: [{ id: 'ai', items: [] }],
    PZ2: { section: 'profile' },
    PAI_CONTACTS: data,
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    paperAIMatrixPeople: () => data,
    paperAIMatrixColumn: value => value === 'C-Suite' ? 'CxO' : value,
    paiCrmPhoto: () => '',
    paiCrmState:()=>committee,
    paiCrmPerson: () => null,
    esc: value => String(value),
    ic: () => '',
    paiCrmContactsView: () => 'original-crm-committee',
    paperAIPotentialBuyerCommittee: () => 'original-potential-committee',
    paiCrmDetailView: () => '<nav><button onclick="paiCrmTab(\'overview\')">Overview</button><button onclick="paiCrmTab(\'contacts\')">Contacts</button></nav>',
    paperAIContactSetView: () => {},
    openPaperPersonDrawer: () => {},
    paperAIContactCard: () => '',
    paperAICRMOpportunityOverview: () => '',
    renderPzeContent: () => '',
    paiCrmRefresh: () => {},
    paiToast: () => {},
    setTimeout,
    clearTimeout,
    paiOpenDrawer: details => { context.lastDrawer = details; },
    document: { querySelector: () => null, getElementById: () => null }
  };
  context.window = context;
  runInNewContext(source, context);
  return context;
}

test('buyer role uses the shared styled menu with all configured choices and clear selection', () => {
  const app = prototype();
  let markup, width;
  app.popover = (anchor, html, w) => { markup = html; width = w; };
  app.paiCrmRoleMenu({ currentTarget: {} }, 'Marcus Chen');
  assert.equal(width, 248);
  assert.match(markup, /role="menu" aria-label="Buyer role for this opportunity"/);
  assert.equal((markup.match(/role="menuitemradio"/g) || []).length, app.PAPER_AI.crmRoleConfig.length + 1);
  assert.match(markup, /aria-checked="true"[^>]*>Not assigned/);
  for (const role of app.PAPER_AI.crmRoleConfig) assert.ok(markup.includes('>' + role + '<'));
  app.paiCrmSetRole('Marcus Chen', 'Champion');
  app.paiCrmRoleMenu({ currentTarget: {} }, 'Marcus Chen');
  assert.match(markup, /aria-checked="true"[^>]*>Champion/);
  app.paiCrmSetRole('Marcus Chen', '');
  assert.equal(app.PAPER_AI.crmOpportunityRoles['Health Systems APAC expansion']['Marcus Chen'], undefined);
  assert.doesNotMatch(source, /<select id="paiCrmRoleSelect"/);
  assert.match(source, /class="pai-control pai-crm-role-trigger"/);
});

test('CRM Context replaces Contacts without removing its contents or Overview', () => {
  const app = prototype();
  app.PAPER_AI.opportunityDetailTab = 'context';
  const html = app.paiCrmDetailView();
  assert.match(html, />Overview<\/button>/);
  assert.match(html, /paiCrmTab\('context'\).*Context<\/button>/);
  assert.doesNotMatch(html, />Contacts<\/button>/);
  assert.equal(app.PAPER_AI.opportunityDetailTab, 'contacts');
});


const page = readFileSync(new URL('./discover-prototype-v2.html', import.meta.url), 'utf8');
const baseline = readFileSync(new URL('./reference/main-before-merge.html', import.meta.url), 'utf8');
function originalFunction(html, name) {
  const start = html.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' exists');
  return html.slice(start, html.indexOf('\n}', start) + 2);
}

test('CRM and Potential committee renderers are no longer overridden', () => {
  const app = prototype();
  assert.equal(app.paiCrmContactsView(), 'original-crm-committee');
  assert.equal(app.paperAIPotentialBuyerCommittee(), 'original-potential-committee');
  assert.doesNotMatch(source, /paiCrmContactsView\s*=|paperAIPotentialBuyerCommittee\s*=/);
});

test('original CRM map and Potential map/org chart preserve the pre-merge layouts', () => {
  for (const name of ['paiCrmContactsView', 'paperAIPotentialBuyerCommittee', 'paperAIOpportunityCommitteeMap', 'paperAIOpportunityOrgChart']) {
    // Preserve the later truthful missing-URL notice; it does not change the layout.
    const expected = originalFunction(baseline, name).replace('LinkedIn profile opened.', 'A verified LinkedIn profile URL is not attached to this record.');
    assert.equal(originalFunction(page, name), expected, name);
  }
  assert.match(originalFunction(page, 'paiCrmContactsView'), /paiCrmPlace|paiCrmAutoMap|paiCrmReset/);
  assert.match(originalFunction(page, 'paperAIPotentialBuyerCommittee'), /Org chart view|Buyer committee map/);
});

test('existing opportunity links and deal-specific role overrides remain intact', () => {
  const storage = new Map(), first = prototype(storage);
  first.paiCrmAddToOpportunity('Anita Rao', true);
  first.paiCrmAddToOpportunity('Anita Rao', true);
  first.paiCrmSetRole('Anita Rao', 'Champion');
  const reloaded = prototype(storage);
  const key = 'Health Systems APAC expansion';
  assert.equal(reloaded.PAPER_AI.crmOpportunityLinks[key].size, 2);
  assert.equal(reloaded.PAPER_AI.crmOpportunityRoles[key]['Anita Rao'], 'Champion');
  assert.equal(reloaded.paperAIMatrixPeople()[1].role, undefined);
  assert.match(source, /paiCrmFieldSettings/);
});
