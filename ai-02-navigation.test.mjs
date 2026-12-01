import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('./intelligence-lab/ai-02-navigation.js',import.meta.url),'utf8');
test('rollback exits before touching the old renderer or DOM',()=>{
 const render=()=>{},window={render,intelligenceNavigationEnabled:false};
 runInNewContext(source,{window,URL,location:{href:'http://localhost/intelligence-lab/index.html?ai02=0'}});
 assert.equal(window.render,render);
 assert.deepEqual(Object.keys(window),['render','intelligenceNavigationEnabled']);
});
test('navigation-only adapter never writes account or source data',()=>{
 assert.doesNotMatch(source,/localStorage\.setItem|snapshot\.[\w]+\s*=|PAI_AI4_ACCOUNTS/);
 assert.match(source,/mountNativePeople\(frame\)/);
 assert.match(source,/originalRender\(activeView,activeInitial\|\|undefined\)/);
});
test('hidden and queued intelligence use the same telescope artwork',()=>{
 const illustrations=[...source.matchAll(/<img src="(media\/deep-intelligence-[^"]+)" alt="" aria-hidden="true">/g)].map(match=>match[1]);
 assert.deepEqual(illustrations,['media/deep-intelligence-hidden.png','media/deep-intelligence-hidden.png']);
});
test('outer workspace forwards the rollback flag to intelligence',()=>{
 const integration=readFileSync(new URL('./account-intelligence-integration.js',import.meta.url),'utf8');
 assert.match(integration,/url\.searchParams\.set\('ai02', navigationFlag\)/);
});

function navigationHarness(company='Philips',hash='dna',surfaceName){
 const nodes={'#navigation':{innerHTML:'',hidden:false,addEventListener(){}},'#view':{innerHTML:'',dataset:{},classList:{remove(){},add(){}},querySelector:()=>({dataset:{}}),querySelectorAll:()=>[]}};
 const calls=[],urls=[],pushed=[],listeners={};
 const context={URL,intelligenceNavigationEnabled:true,intelligenceCompanyCatalog:{accounts:[{name:'Philips'},{name:'Stripe'}]},location:{href:`http://localhost/intelligence-lab/index.html?ai02=1${company==='Philips'?'':'&company='+company}#${hash}`},
  intelligenceInitialHash:hash,state:{view:'dna',tab:'',query:''},esc:String,icon:()=>'',head:title=>`<h2>${title}</h2>`,
  history:{replaceState(_a,_b,url){urls.push(String(url));context.location.href=String(url);},pushState(_a,_b,url){urls.push(String(url));pushed.push(String(url));context.location.href=String(url);}},
  addEventListener(type,handler){listeners[type]=handler;},
  document:{createElement:()=>({}),body:{dataset:{}},querySelector:key=>nodes[key],querySelectorAll:()=>[],addEventListener(){}},
  render(view,initial){calls.push([view,initial]);context.state.view=view;context.state.tab=initial||'';},scrollTo(){}};
 // These navigation tests do not mount/cache composition roots; the lifecycle
 // suite separately exercises real outgoing ownership with live-node stubs.
 Object.defineProperty(nodes['#view'].dataset,'routeCompany',{set(){},get(){return undefined;}});
 context.window=context;
 if(surfaceName){context.document.documentElement={dataset:{}};context.location.href=context.location.href.replace('#',`&drawer=1&surface=${surfaceName}#`);runInNewContext(readFileSync(new URL('./intelligence-lab/account-surface-policy.js',import.meta.url),'utf8'),context);}
 runInNewContext(source,context);
 return {context,nodes,calls,urls,pushed,listeners};
}
test('restricted route replay cannot reveal excluded sections or the accounts list',()=>{
 for(const surface of ['search','prospect']){
  const {context,nodes,listeners}=navigationHarness('Philips','accounts',surface);
  assert.equal(context.intelligenceActiveView(),'dna');
  assert.equal(nodes['#navigation'].hidden,false);
  for(const route of ['competition','opportunities','news','patents','hierarchy','ecosystem']){
   context.location.href=`http://localhost/intelligence-lab/index.html?drawer=1&surface=${surface}#${route}`;
   listeners.hashchange();assert.equal(context.intelligenceActiveView(),'dna');
  }
  assert.doesNotMatch(nodes['#navigation'].innerHTML,/What’s new|Opportunities|Competition|Manage tabs/);
 }
});
test('search and prospect routes differ without changing full-record destinations',()=>{
 const search=navigationHarness('Philips','signals','search');
 assert.equal(search.context.intelligenceActiveView(),'dna');
 const prospect=navigationHarness('Philips','signals','prospect');
 assert.equal(prospect.context.intelligenceActiveView(),'signals');
 assert.match(prospect.nodes['#navigation'].innerHTML,/>Contacts<|>Contacts<\/button>/);
 assert.doesNotMatch(search.nodes['#navigation'].innerHTML,/>Contacts<|>Signals</);
});
test('tab navigation pushes history while replay never adds entries',()=>{
 const {context,pushed,listeners}=navigationHarness();
 context.render('capital');context.render('topics');
 assert.equal(pushed.length,2);
 context.location.href=pushed[0];listeners.popstate();
 assert.equal(context.intelligenceActiveView(),'capital');
 assert.equal(pushed.length,2);
});
test('original eight account destinations and eight Company tabs stay visible',()=>{
 const {nodes}=navigationHarness();
 const html=nodes['#navigation'].innerHTML;
 for(const label of ['What’s new','Company','People & Hiring','Signals','Opportunities','Technologies','Competition','Activities','Profile','Financials','Ecosystem','Corporate hierarchy','News & Mentions','Patents & IP','Products','Trends'])assert.ok(html.includes('>'+label+'</button>'),label);
 assert.equal((html.match(/data-ai02-view=/g)||[]).length,16);
});
test('catalogue routes reuse source renderers and preserve deep links',()=>{
 const {context,calls,urls,nodes}=navigationHarness();
 for(const [route,tab] of [['products','Products'],['patents','Patents'],['topics','Company topics']]){
  context.render(route);assert.deepEqual(calls.at(-1),['innovation',tab]);
  assert.ok(urls.at(-1).endsWith('#'+route));
  assert.ok(nodes['#navigation'].innerHTML.includes(`data-ai02-view="${route}" aria-current="page"`));
 }
});
test('Company remembers the last selected source lane',()=>{
 const {context,calls}=navigationHarness();context.render('capital');context.render('people');context.render('research');
 assert.equal(calls.at(-1)[0],'capital');
});
test('missing company dataset shows an empty state without rendering Philips records',()=>{
 const {context,nodes,calls}=navigationHarness('Stripe','patents');
 assert.equal(calls.length,0);assert.ok(nodes['#view'].innerHTML.includes('No patents &amp;')||nodes['#view'].innerHTML.includes('No patents & ip'));
 assert.ok(nodes['#view'].innerHTML.includes('Stripe'));
 context.render('research');assert.equal(calls.length,0);
 assert.ok(nodes['#navigation'].innerHTML.includes('Financials'));
 context.render('signals');assert.ok(nodes['#view'].innerHTML.includes('data-generic-section="signals"'));
});
test('Company content rollback leaves all original functions untouched',()=>{
 const content=readFileSync(new URL('./intelligence-lab/account-content.js',import.meta.url),'utf8');
 const window={sentinel:1};runInNewContext(content,{window,URL,location:{href:'http://localhost/?ai02=0'}});
 assert.deepEqual(window,{sentinel:1});
 assert.doesNotMatch(content,/snapshot\.[\w]+\s*=/);
 assert.match(content,/storageKey='sprouts.companyContacts.Philips'/);
});
