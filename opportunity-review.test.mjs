import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('./opportunity-review.js', import.meta.url), 'utf8');

function setup(inspect = false) {
  const app = {
    PAPER_AI: {},
    paperAIPotential: () => '',
    esc: value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
    ic: () => '',
    localStorage: { getItem: () => null, setItem: () => {} },
    window: {},
    URL,
    CSS: { escape: value => value },
    setTimeout: () => {},
    paiContactProfileHeader: () => '<button aria-label="Close" onclick="closePaperAIOverlay()"></button><h2>Contact</h2>',
    document: { baseURI: 'http://localhost/discover-prototype-v2.html', querySelector: () => null, querySelectorAll: () => [], createElement: () => ({innerHTML:'',className:'',classList:{add(){},remove(){}},querySelector:()=>null,addEventListener(){},remove(){},contains:()=>false}), body:{append(){}} },
    closePop: () => {},
    renderPaperAIPage: () => {},
    popover: () => {},
  };
  runInNewContext(inspect ? source.replace('window.OpportunityReview = API;', 'window.__reviewTest = { review, PEOPLE, OPPORTUNITIES, profileBody, personInspector, committeeView, committeePeople, opportunityView, drawerMarkup, embeddedProfile, contactSheetMarkup, fitHierarchyMap, enrichmentLabel, handleKey, handleClick }; window.OpportunityReview = API;') : source, app);
  return app;
}

test('Philips potential opportunities are organized around two account needs', () => {
  const app = setup();
  const markup = app.paperAIPotential();
  assert.equal((markup.match(/class="or-list-row"/g) || []).length, 2);
  assert.match(markup, /Ultrasound sales: coordinate launch-related prospect outreach/);
  assert.match(markup, /Commercial operations: identify high-fit healthcare accounts/);
  assert.doesNotMatch(markup, /Predict Purchase Patterns|Churn prediction engine/);
  assert.match(markup, /2 of 2 opportunities/);
});

test('priority, product, and search filters compose and clear', () => {
  const app = setup();
  app.window.OpportunityReview.tier('Act now');
  assert.equal((app.paperAIPotential().match(/class="or-list-row"/g) || []).length, 1);
  app.window.OpportunityReview.setFilter('product', 'Discover');
  assert.equal((app.paperAIPotential().match(/class="or-list-row"/g) || []).length, 1);
  app.window.OpportunityReview.search('unmatched need');
  assert.match(app.paperAIPotential(), /No opportunities match/);
  app.window.OpportunityReview.clear();
  assert.equal((app.paperAIPotential().match(/class="or-list-row"/g) || []).length, 2);
});

test('source records match the QA opportunities and retain distinct evidence facts', () => {
  assert.match(source, /Engage relevant healthcare prospects with tailored following the recent introductions of the eV14-2v transducer and Alturion ultrasound system/);
  assert.match(source, /Identify high-fit healthcare accounts by segment and market to execute the 2026–2028 growth strategy and scale innovations/);
  assert.match(source, /massdevice\.com\/philips-launches-alturion-ultrasound-ai-workflows/);
  assert.match(source, /auntminnie\.com\/clinical-news\/ultrasound\/news\/15834060/);
  assert.match(source, /gov-shapiro-secures--1-6-million-investment-from-philips/);
  assert.match(source, /PhilipsFullAnnualReport2025-English\.pdf/);
  assert.match(source, /The offering directly coordinates multichannel prospect outreach/);
  assert.match(source, /Map relevant healthcare prospects and coordinate tailored multichannel outreach around both product introductions/);
  assert.match(source, /Assess whether account filters can reflect Philips’s segment and market priorities/);
  assert.match(source, /No strategic priority is linked to this need/);
  assert.match(source, /No tracked signal is linked to this opportunity/);
  assert.match(source, /Public facts behind this account need/);
  assert.match(source, /SOURCES\.alturion, SOURCES\.reedsville, SOURCES\.strategy, SOURCES\.excellence, SOURCES\.ambitions/);
  assert.match(source, /signal: EXPANSION_SIGNAL/);
  assert.match(source, /evidence: \[SOURCES\.alturion, SOURCES\.ev14\], signal: null/);
});

test('Account Intelligence uses a single list without New labels or a view switch', () => {
  const app=setup();
  const html=app.paperAIOpportunities();
  assert.match(html,/<h2>Opportunities<\/h2>/);
  assert.doesNotMatch(html,/CRM opportunities|<h2>Potential opportunities|By product|Opportunity view|>New<|or-matrix/);
  assert.equal((html.match(/class="or-list-row"/g)||[]).length,2);
  assert.match(html,/class="or-event-date"/);
  assert.match(html,/Open buying committee/);
});

test('QA evidence, coverage, and product-match filters compose without inventing matches', () => {
  const app=setup(), api=app.window.OpportunityReview;
  const count=()=> (app.paperAIPotential().match(/class="or-list-row"/g)||[]).length;
  api.setFilter('product',['Discover']); api.setMatch('lead'); assert.equal(count(),1);
  api.setFilter('evidence',['Linked to a strategic priority']); assert.equal(count(),1);
  api.setFilter('evidence',['Backed by a What matters signal']); assert.equal(count(),0);
  api.clear(); api.setFilter('confidence',['High confidence']); assert.equal(count(),2);
  api.setFilter('committee',['Has gaps']); assert.equal(count(),0);
  api.clear(); api.tier('Monitor'); assert.equal(count(),0);
  api.clear(); assert.equal(count(),2);
});

test('removing a prototype opportunity can be undone', () => {
  const app=setup(),api=app.window.OpportunityReview;
  api.remove('ultrasound'); assert.match(app.paperAIPotential(),/1 of 1 opportunities/);
  api.undoRemove(); assert.match(app.paperAIPotential(),/2 of 2 opportunities/);
});

test('opportunity list typography matches its named Global Search source roles', () => {
  const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
  const gs=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
  const css=readFileSync(new URL('./opportunity-review.css',import.meta.url),'utf8');
  const declarations=body=>Object.fromEntries(body.split(';').filter(x=>x.includes(':')).map(x=>{const i=x.indexOf(':');return [x.slice(0,i).trim(),x.slice(i+1).trim()]}));
  const sourceStyle=selector=>{
    const result={};
    for(const m of gs.matchAll(/([^{}]+)\{([^{}]*)\}/g))if(m[1].split(',').map(s=>s.trim()).includes(selector))Object.assign(result,declarations(m[2]));
    return result;
  };
  const mappings=[...css.matchAll(/\/\* GS typography: (.*?) \*\/\n([^{}]+)\{([^{}]*)\}/g)];
  assert.equal(mappings.length,19);
  for(const [,reference,target,body] of mappings){
    const expected={...(reference==='.btn.sm'?sourceStyle('.btn'):{}),...sourceStyle(reference)},actual=declarations(body);
    for(const property of ['font-size','font-weight','line-height','letter-spacing']){
      const fallback={'font-size':'13px','font-weight':'500','line-height':'1.45','letter-spacing':'normal'};
      assert.equal(actual[property],expected[property]||fallback[property],`${target}: ${property} must match GS ${reference}`);
    }
  }
});


test('opportunity sort reuses GS checkbox menu with a single selected order', () => {
  const app=setup(); let model;
  app.window.PersistentFilters={open:(_event,read)=>{model=read;}};
  app.window.OpportunityReview.menu({},'sort');
  assert.equal(model().multiple,true);
  assert.equal(model().options.filter(o=>o.on).length,1);
  model().options.find(o=>o.label==='Best fit').select();
  assert.equal(model().options.filter(o=>o.on).length,1);
  assert.equal(model().options.find(o=>o.on).label,'Best fit');
});
test('GS rail preserves filters through collapse and combines checkbox groups', () => {
  const app=setup(); let model; app.requestAnimationFrame=()=>{};
  app.window.PersistentFilters={open:(_event,read)=>{model=read;}};
  const api=app.window.OpportunityReview;
  api.filters();
  assert.match(app.paperAIPotential(),/class="filrail or-filter-rail"/);
  api.fieldMenu({},'product');
  model().options.find(o=>o.label==='Outreach').select();
  assert.match(app.paperAIPotential(),/1 of 2 opportunities/);
  model().options.find(o=>o.label==='Discover').select();
  assert.match(app.paperAIPotential(),/2 of 2 opportunities/);
  api.fieldMenu({},'fit');model().options.find(o=>o.label==='High fit').select();
  assert.match(app.paperAIPotential(),/1 of 2 opportunities/);
  api.filters();assert.doesNotMatch(app.paperAIPotential(),/class="filrail or-filter-rail"/);
  api.filters();assert.match(app.paperAIPotential(),/1 of 2 opportunities/);
  api.clear();assert.match(app.paperAIPotential(),/2 of 2 opportunities/);
});


test('walkthrough keeps committee reasoning separate from the complete contact profile', () => {
  const app = setup(true), t = app.window.__reviewTest;
  t.review.person = 'Pedro Andrade';
  const o = t.OPPORTUNITIES.find(item => item.first.includes('Pedro Andrade'));
  const inspector = t.personInspector(o);
  assert.match(inspector, /About the Champion role/);
  assert.match(inspector, /Why this person matters/);
  assert.ok(inspector.indexOf('Open LinkedIn') < inspector.indexOf('View full profile'));
  assert.match(inspector,/Role not confirmed/);
  const profile = t.profileBody(o);
  assert.match(profile, /Work experience/);
  assert.match(profile, /Universidade Federal Fluminense/);
  assert.doesNotMatch(profile, /Why they’re on this committee|Stance records/);
  assert.doesNotMatch(t.committeeView(o), /Who to contact first/);
});

test('enrichment results stay field-specific and never downgrade persona fit', () => {
  const app = setup(true), t = app.window.__reviewTest;
  const before = t.PEOPLE['Pedro Andrade'].fit;
  t.review.enrichment['Pedro Andrade:phone'] = 'not-found';
  assert.equal(t.enrichmentLabel('Pedro Andrade', 'phone'), 'No verified result found');
  assert.equal(t.enrichmentLabel('Pedro Andrade', 'email'), 'Not enriched yet');
  assert.equal(t.enrichmentLabel('José Gomes', 'phone'), 'Not enriched yet');
  assert.equal(t.PEOPLE['Pedro Andrade'].fit, before);
});

test('profile history, linked opportunities, and missing data use the correct contact', () => {
  const app = setup(true), t = app.window.__reviewTest;
  const o = t.OPPORTUNITIES.find(item => item.first.includes('Pedro Andrade'));
  t.review.person = 'Pedro Andrade'; t.review.profileTab = 'history';
  assert.match(t.profileBody(o), /Sprouts added this contact/);
  t.review.profileTab = 'opportunities';
  assert.match(t.profileBody(o), /Commercial operations: identify high-fit healthcare accounts/);
  assert.doesNotMatch(t.profileBody(o), /Ultrasound sales:/);
  t.review.person = 'José Gomes'; t.review.profileTab = 'overview';
  assert.match(t.profileBody(o), /Employment dates and earlier roles are not available/);
  assert.match(t.profileBody(o), /Education is not available/);
  assert.doesNotMatch(t.profileBody(o), /Universidade Federal Fluminense/);
});


test('Escape closes only the nested contact profile and preserves committee selection', () => {
  const app = setup(true), t = app.window.__reviewTest;
  t.review.person = 'Pedro Andrade'; t.review.contactSheet = true;
  t.review.tab = 'committee'; t.review.contactOrigin = 'committee';
  let prevented = false;
  t.handleKey({key:'Escape',target:{matches:()=>false},preventDefault(){prevented=true;},stopPropagation(){}});
  assert.equal(prevented,true);
  assert.equal(t.review.contactSheet,false);
  assert.equal(t.review.person,'');
  assert.equal(t.review.tab,'committee');
});


test('committee hierarchy preserves every mapped person without asserting verified reporting', () => {
  const t = setup(true).window.__reviewTest;
  const o = t.OPPORTUNITIES.find(item => item.first.includes('Pedro Andrade'));
  t.review.opportunity = o; t.review.person = 'Pedro Andrade'; t.review.view = 'map';
  const markup = t.committeeView(o);
  assert.match(markup, /4 of 4 roles mapped/);
  assert.match(markup, /Confirmation not recorded/);
  assert.equal((markup.match(/class="or-qa-map-level"/g)||[]).length, 2);
  for (const name of t.committeePeople(o)) {
    assert.equal((markup.match(new RegExp('aria-label="Open profile for '+name+'"','g'))||[]).length,1);
  }
  assert.match(markup,/Vice presidents/);assert.match(markup,/Directors/);assert.match(markup,/Reporting lines are inferred/);assert.doesNotMatch(markup,/Who to contact first|or-contact-layer|aria-modal="true"/);
  t.review.stance[o.id+':Pedro Andrade']='Supporter';
  assert.match(t.committeeView(o), /Confirmation not recorded/);
  assert.match(t.personInspector(o), /Recorded by your team/);
});

test('committee search filters by role and name without changing coverage or losing members', () => {
  const t = setup(true).window.__reviewTest;
  const o = t.OPPORTUNITIES.find(item => item.first.includes('Pedro Andrade'));
  t.review.opportunity=o; t.review.view='map'; t.review.person='Pedro Andrade';
  const total=t.committeePeople(o).length;
  t.review.committeeSearch='economic buyer';
  assert.equal(t.committeePeople(o).length,2);
  assert.match(t.committeeView(o), /4 of 4 roles mapped/);
  t.review.committeeSearch='Pedro';
  assert.deepEqual(Array.from(t.committeePeople(o)),['Pedro Andrade']);
  t.review.committeeSearch='no matching person';
  assert.match(t.committeeView(o), /No people match this search/);
  assert.match(t.committeeView(o), /data-action="clear-committee-search"/);
  t.review.committeeSearch='';
  assert.equal(t.committeePeople(o).length,total);
});

test('committee outreach exposes only real LinkedIn destinations and preserves missing-data states', () => {
  const t=setup(true).window.__reviewTest;
  const o=t.OPPORTUNITIES[0];
  for(const [name,p] of Object.entries(t.PEOPLE)) {
    t.review.person=name;
    const markup=t.personInspector(o);
    if(p.linkedin) assert.ok(markup.includes('href="'+p.linkedin+'"'));
    else { assert.doesNotMatch(markup,/Open LinkedIn/);assert.match(markup,/LinkedIn URL is not available/); }
    assert.match(markup,/data-action="enrich"/);
    assert.match(markup,/View full profile/);
  }
});


test('adding a discovered person updates coverage, clears roster search, and logs once', () => {
  const app=setup(true),t=app.window.__reviewTest;
  app.CSS={escape:value=>value};
  const o=t.OPPORTUNITIES.find(item=>item.first.includes('Pedro Andrade'));
  t.review.opportunity=o;t.review.tab='committee';t.review.view='discover';t.review.committeeSearch='Pedro';
  t.review.overlay={contains:()=>true,querySelector:()=>null,innerHTML:''};
  const target={dataset:{action:'add-person',name:'Lucy Whiting'}};
  const event={target:{closest:()=>target}};
  t.handleClick(event);
  assert.equal(t.review.view,'map');assert.equal(t.review.person,'');
  assert.equal(t.review.committeeSearch,'');
  assert.ok(t.committeePeople(o).includes('Lucy Whiting'));
  assert.equal(t.review.history[o.id].length,1);
  t.handleClick(event);
  assert.equal(t.review.history[o.id].length,1);
  assert.equal(t.committeePeople(o).filter(name=>name==='Lucy Whiting').length,1);
});


test('QA detail retains section order and four summary cards for both opportunities', () => {
  const t=setup(true).window.__reviewTest;
  for(const o of t.OPPORTUNITIES){
    const html=t.opportunityView(o);
    const headings=['How we found this','Evidence','Your fit','Strategic priorities','Signals on this opportunity','History'];
    let last=-1;
    for(const title of headings){const at=html.indexOf('>'+title+'</h3>');assert.ok(at>last,title);last=at;}
    assert.equal((html.split('or-qa-summary-grid')[1].split('or-qa-reason')[0].match(/<article\b/g)||[]).length,4);
    for(const source of o.evidence)assert.ok(html.includes(source.url));
    assert.doesNotMatch(html,/or-next-contacts|Who to contact first/);
  }
});

test('map contact selection opens a side sheet without a nested opportunity drawer',()=>{
  const app=setup(true),t=app.window.__reviewTest;
  t.review.opportunity=t.OPPORTUNITIES[0];t.review.tab='committee';
  t.review.overlay={contains:()=>true,querySelector:()=>null,innerHTML:''};
  t.handleClick({target:{closest:()=>({dataset:{action:'person',name:'Gabor Bodo'}})}});
  assert.equal(t.review.person,'Gabor Bodo');assert.equal(t.review.contactSheet,true);
  assert.match(t.review.sheetLayer.innerHTML,/or-contact-sheet pai-contact-sheet/);
  assert.doesNotMatch(t.review.overlay.innerHTML,/or-qa-map-layout has-profile|or-scrim|role="dialog"/);
  assert.match(t.drawerMarkup(t.review.opportunity),/Back to opportunities/);
  t.handleKey({key:'Escape',target:{matches:()=>false},preventDefault(){},stopPropagation(){}});
  assert.equal(t.review.person,'');assert.ok(t.review.overlay);assert.equal(t.review.tab,'committee');
});

test('committee selection and reset affect only view state, not membership or stance',()=>{
  const app=setup(true),t=app.window.__reviewTest;app.CSS={escape:value=>value};
  const o=t.OPPORTUNITIES[0];t.review.opportunity=o;t.review.tab='committee';
  t.review.overlay={contains:()=>true,querySelector:()=>null,innerHTML:''};
  const click=(action,name)=>t.handleClick({target:{closest:()=>({dataset:{action,name}})}});
  click('select-person','Gabor Bodo');assert.deepEqual(Array.from(t.review.checked),['Gabor Bodo']);
  click('select-all');assert.equal(t.review.checked.length,5);
  click('reset-map');assert.equal(t.review.checked.length,0);assert.equal(t.committeePeople(o).length,5);
});


test('opportunity detail and committee typography matches its named Global Search source roles', () => {
  const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
  const gs=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
  const css=readFileSync(new URL('./opportunity-qa-detail.css',import.meta.url),'utf8');
  const declarations=body=>Object.fromEntries(body.split(';').filter(x=>x.includes(':')).map(x=>{const i=x.indexOf(':');return [x.slice(0,i).trim(),x.slice(i+1).trim()]}));
  const sourceStyle=selector=>{
    const result={};
    for(const m of gs.matchAll(/([^{}]+)\{([^{}]*)\}/g))if(m[1].split(',').map(s=>s.trim()).includes(selector))Object.assign(result,declarations(m[2]));
    return result;
  };
  const mappings=[...css.matchAll(/\/\* GS typography: (.*?) \*\/\n([^{}]+)\{([^{}]*)\}/g)];
  assert.equal(mappings.length,8);
  for(const [,reference,target,body] of mappings){
    const expected={...(reference==='.btn.sm'?sourceStyle('.btn'):{}),...sourceStyle(reference)},actual=declarations(body);
    for(const property of ['font-size','font-weight','line-height','letter-spacing']){
      const fallback={'font-size':'13px','font-weight':'500','line-height':'1.45','letter-spacing':'normal'};
      assert.equal(actual[property],expected[property]||fallback[property],`${target}: ${property} must match GS ${reference}`);
    }
  }
});


test('recommended people open the shared right-side profile and preserve the opportunity on close',()=>{
  const app=setup(true),t=app.window.__reviewTest;app.CSS={escape:value=>value};
  for(const o of t.OPPORTUNITIES){
    t.review.opportunity=o;t.review.tab='opportunity';
    const sheet={querySelector:()=>({scrollTop:0,focus(){}})};
    t.review.overlay={contains:()=>true,querySelector:selector=>selector==='.or-contact-sheet'?sheet:null,innerHTML:''};
    const html=t.opportunityView(o);
    for(const name of o.first.slice(0,2)){
      assert.ok(html.includes('aria-label="View '+name+' and outreach guidance"'));
      t.handleClick({target:{closest:()=>({dataset:{action:'reach-contact',name}})}});
      assert.equal(t.review.person,name);assert.equal(t.review.contactSheet,true);
      assert.equal(t.review.embeddedTab,'context');assert.equal(t.review.tab,'opportunity');
      const modal=t.contactSheetMarkup(o);
      assert.match(modal,/or-contact-layer/);assert.match(modal,/pai-prospect-contact-sheet/);
      assert.doesNotMatch(modal,/or-qa-contact-modal/);
      assert.ok(modal.indexOf('data-action="committee-context"')>modal.indexOf('<footer'));
      t.handleKey({key:'Escape',target:{matches:()=>false},preventDefault(){},stopPropagation(){}});
      assert.equal(t.review.contactSheet,false);assert.equal(t.review.tab,'opportunity');
    }
  }
});


test('map fit uses available width and height and supports larger committees below 50 percent',()=>{
  const t=setup(true).window.__reviewTest;
  const map={style:{},scrollWidth:1490,scrollHeight:600};
  const viewport={clientWidth:590,clientHeight:660,scrollLeft:300,scrollTop:80};
  const label={textContent:''};
  t.review.mapAutoFit=true;
  t.review.overlay={querySelector:s=>({'.or-qa-map':map,'.or-qa-map-viewport':viewport,'[data-map-zoom]':label})[s]};
  t.fitHierarchyMap();
  assert.equal(t.review.mapZoom,.39);assert.equal(label.textContent,'39%');
  assert.equal(viewport.scrollLeft,0);assert.equal(viewport.scrollTop,0);
  viewport.clientHeight=200;t.fitHierarchyMap();assert.equal(t.review.mapZoom,.32);
  t.review.mapAutoFit=false;viewport.clientWidth=900;t.fitHierarchyMap();assert.equal(t.review.mapZoom,.32);
});

test('opening a map profile preserves map zoom while the side sheet is open',()=>{
  const app=setup(true),t=app.window.__reviewTest;
  t.review.opportunity=t.OPPORTUNITIES[0];t.review.tab='committee';t.review.mapZoom=.9;
  t.review.overlay={contains:()=>true,querySelector:()=>null,innerHTML:''};
  t.handleClick({target:{closest:()=>({dataset:{action:'person',name:'Jeff Cohen'}})}});
  assert.equal(t.review.contactSheet,true);assert.equal(t.review.mapZoom,.9);
  t.handleKey({key:'Escape',target:{matches:()=>false},preventDefault(){},stopPropagation(){}});
  assert.equal(t.review.mapZoom,.9);assert.equal(t.review.contactSheet,false);
});
