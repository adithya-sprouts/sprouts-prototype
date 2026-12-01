import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext, Script} from 'node:vm';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const adapter = read('./intelligence-lab/people-checkpoint.js');
const css = read('./intelligence-lab/people-components.css');
const contactsCss = read('./intelligence-lab/people-checkpoint.css');
const source = read('./discover-prototype-v2.html');

// A small DOM contract harness: exercise the adapter's actual reconciliation,
// without claiming computed-style or browser interaction verification.
class Node {
  constructor(text = '') {
    this.textContent = text;
    this.children = [];
    this.single = new Map();
    this.many = new Map();
    this.attributes = new Map();
    const classes = new Set();
    this.classList = {
      add: (...names) => names.forEach(name => classes.add(name)),
      contains: name => classes.has(name),
      toggle: (name, force) => force ? classes.add(name) : classes.delete(name)
    };
  }
  querySelector(selector) {
    return this.single.get(selector) || this.children.find(child => selector === '.' + child.className) || null;
  }
  querySelectorAll(selector) { return this.many.get(selector) || []; }
  append(node) { this.children.push(node); node.parentElement = this; }
  contains(node) { return this.children.includes(node); }
  remove() { this.removed = true; }
  setAttribute(name, value) { this.attributes.set(name, value); }
  getAttributeNames() { return [...this.attributes.keys()]; }
}
function harness({workspace='people', query='', withWorkforce=false, withContacts=false, periodAction=false} = {}) {
  const doc = new Node();
  doc.head = new Node(); doc.body = new Node();
  doc.documentElement = {dataset: {workspace}};
  doc.createElement = () => new Node();
  doc.getElementById = id => doc.head.children.find(node => node.id === id);
  const body = new Node(), stats = new Node(), chart = new Node(), period = new Node('Last 12 months');
  const eyebrow=new Node('Workforce intelligence'), heading=new Node('GTM growth is accelerating'), summary=new Node('Hiring points to expansion roles—not maintenance.'), commentary=new Node('The 3-month IT spike suggests a platform decision is near.');
  body.single.set('.pai2-split-title .eyebrow',eyebrow);
  body.single.set('.pai2-split-title h1',heading);
  body.single.set('.pai2-split-title p',summary);
  chart.single.set('p:not(.people-workforce-source)',commentary);
  const changes = [new Node('+2.1%'),new Node('+12%'),new Node('+18 this Q'),new Node('')];
  if (periodAction) period.setAttribute('on'+'click', 'sourceRangeAction()');
  stats.many.set('.pai-stat-card > strong > small', changes);
  body.single.set('.pai-workforce-chart', chart);
  body.single.set('.pai2-split-title > .pai-control', period);
  if (withWorkforce) {body.append(stats);doc.single.set('.pai-workforce-stats', stats);}
  doc.many.set('.pai-body-inner', [body]);
  const sheet = new Node(), tabs = new Node(), footButton = new Node();
  sheet.single.set('.pai-contact-sheet-tabs', tabs);
  sheet.many.set('.pai-contact-sheet-foot .btn', [footButton]);
  doc.many.set('.pai-contact-sheet', [sheet]);
  const panels = [new Node(),new Node(),new Node()];
  doc.many.set('.pai2-contact-wrap,.pai-rel-network,.pai-org-results', panels);
  const contacts = new Node(), count = new Node('17'), coverageCount = new Node('17'), score = new Node('ICP 94%');
  score.classList.add('good');
  contacts.single.set('.pai-coverage-count', coverageCount);
  contacts.single.set('.pai-section-title > span', count);
  contacts.many.set('.pai-contact-meta .score', [score]);
  if (withContacts) doc.single.set('.pai2-contacts-page', contacts);
  const observers=[];
  class Observer {
    constructor(callback) {this.callback=callback;observers.push(this);}
    observe(target, config) {this.target=target;this.config=config;}
    disconnect() {this.disconnected=true;}
  }
  const parentBody=new Node();
  const window = {}, frame = {contentDocument:doc,isConnected:true};
  runInNewContext(adapter,{window,location:{href:'https://example.test/intelligence-lab/'+query},URL,MutationObserver:Observer,document:{body:parentBody,querySelector:()=>new Node()}});
  window.installPeopleCheckpoint?.(frame);
  return {window,frame,parentBody,doc,body,stats,chart,period,eyebrow,heading,summary,commentary,changes,sheet,tabs,footButton,panels,contacts,count,coverageCount,score,observers};
}

test('People adapter remains workspace-scoped, reversible and idempotent', () => {
  assert.doesNotThrow(() => new Script(adapter));
  assert.equal(harness({workspace:'competition'}).doc.head.children.length,0);
  assert.equal(harness({query:'?peopleCheckpoint=0'}).window.installPeopleCheckpoint,undefined);
  const h=harness();
  h.window.installPeopleCheckpoint(h.frame);
  assert.equal(h.doc.head.children.length,2);
  assert.equal(h.observers.length,2);
  assert.equal(harness({query:'?peopleAtoms=0'}).doc.head.children.length,1);
});

test('contact drawers receive shared anatomy from Org and Relationship views too', () => {
  const h=harness();
  assert.ok(h.sheet.classList.contains('ai-contact-checkpoint'));
  assert.ok(h.tabs.classList.contains('pai-subnav'));
  assert.ok(h.footButton.classList.contains('sm'));
  assert.ok(h.panels.every(panel => panel.classList.contains('people-results-panel')));
});

test('workforce reconciliation preserves source values without repeating provenance copy', () => {
  const h=harness({withWorkforce:true});
  assert.ok(h.body.classList.contains('people-workforce-checkpoint'));
  assert.deepEqual(h.changes.map(node=>node.textContent),['+2.1%','+12%','+18 this Q','']);
  assert.ok(h.changes.slice(0,3).every(node=>node.classList.contains('pai-badge') && node.classList.contains('green')));
  assert.equal(h.changes[3].classList.contains('pai-badge'),false);
  h.observers[0].callback();
  assert.equal(h.chart.children.length,0);
  assert.equal(h.period.disabled,true);
  assert.equal(harness({withWorkforce:true,periodAction:true}).period.disabled,undefined);
});


test('workforce copy identifies sample growth without predicting a buying decision', () => {
  const h=harness({withWorkforce:true});
  assert.equal(h.heading.textContent,'Workforce analytics');
  assert.equal(h.eyebrow.textContent,'Workforce intelligence');
  assert.equal(h.summary.textContent,'Where teams are growing and your relationships need coverage.');
  assert.match(h.commentary.textContent,/RevOps leads department growth/);
  assert.doesNotMatch(h.commentary.textContent,/3-month IT spike|platform decision is near|expansion roles/);
  assert.match(adapter,/if \(node && node.textContent !== text\) node.textContent = text/);
  assert.equal(harness().heading.textContent,'GTM growth is accelerating','Other views are untouched');
});

test('workforce class is removed when navigating back and observers detach on unmount', () => {
  const h=harness({withWorkforce:true});
  h.doc.single.delete('.pai-workforce-stats');
  h.observers[0].callback();
  assert.equal(h.body.classList.contains('people-workforce-checkpoint'),false);
  assert.equal(h.observers[1].target,h.parentBody,'Lifetime observer must survive removal of the view root itself');
  h.frame.isConnected=false;h.observers[1].callback();
  assert.ok(h.observers.every(observer=>observer.disconnected));
});

test('contact card decoration retains the source nodes and single reported count', () => {
  const h=harness({withContacts:true});
  assert.equal(h.contacts.querySelector('.pai-section-title > span'),h.count);
  assert.equal(h.score.textContent,'ICP 94%');
  assert.ok(h.score.classList.contains('pai-badge'));
  assert.ok(h.contacts.classList.contains('ai-contacts-checkpoint'));
  assert.equal(h.coverageCount.removed,true);
  assert.equal(h.count.removed,undefined);
  assert.doesNotMatch(adapter,/innerHTML|outerHTML|PAPER_AI|PAI_CONTACTS|localStorage|fetch\(/);
});

test('results use single padding ownership and a gap before pagination', () => {
  assert.match(css,/\.people-results-panel \{\s*padding:0/);
  assert.match(css,/\.people-results-panel :is\(\.pai-rel-network-head,\.pai-org-results-head\) \{padding:0!important\}/);
  assert.match(css,/:is\(#paiOrgPeople,\.pai-rel-results\) \{display:grid;min-width:0;gap:var\(--people-section-gap\)\}/);
  assert.match(css,/:is\(\.pai-org-people-grid,\.pai-rel-cards\) \{[^}]*margin:0/);
  assert.match(contactsCss,/#paiContactsView \{ display:grid; min-width:0; gap:16px/);
  assert.match(contactsCss,/\.pai2-contact-main \{[^}]*padding:16px/);
  assert.match(contactsCss,/\.pai-contact-line:first-child \{ grid-column:1\/-1/);
});

test('toolbar heights and saved-view trigger reuse the compact Global Search contract', () => {
  assert.match(css,/--people-control-height:32px/);
  assert.match(css,/:is\(\.pai-org-tools,\.pai-rel-toolbar,\.pai2-contact-toolbar,\.pai-ai-matrix-actions\) :is\(\.pai-search,\.pai-control\)/);
  assert.match(css,/min-height:var\(--people-control-height\)!important;height:var\(--people-control-height\)!important/);
  assert.match(css,/\.pai-rel-toolbar \.pai-control\.saved \{min-width:0;justify-content:center\}/);
  assert.match(css,/\.pai-rel-menu \.pop-item \.rt \{font:500 11px\/16px var\(--gs-font\);margin-left:auto/);
  assert.doesNotMatch(css,/#[0-9a-fA-F]{3,8}\b|linear-gradient/);
});

test('workforce preserves original four metrics and chart values without invented series', () => {
  const renderer=source.split('\n').filter(line=>line.startsWith('paperAIWorkforce=function')&&line.includes('const stats=')).at(-1);
  const render=runInNewContext(`(${renderer.replace(/^paperAIWorkforce=/,'')})`,{ic:()=>''});
  const markup=render();
  for(const value of ['68K','4,200','47','23','+34%','+18%','+12%','+8%']) assert.ok(markup.includes(value));
  assert.match(css,/\.pai-workforce-stats \{grid-template-columns:repeat\(auto-fit,minmax\(min\(100%,180px\),1fr\)\)/);
  assert.match(css,/@media\(max-width:560px\)/);
  assert.doesNotMatch(adapter,/\b68K\b|4,200|\+34%|series|trendData/);
});

test('opportunity adapter teardown observes the stable document ancestor',()=>{
  const opportunityAdapter=read('./intelligence-lab/opportunities-checkpoint.js');
  assert.match(opportunityAdapter,/lifetime\.observe\(document\.body,/);
});
