const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const model=require('./model-loader.cjs');
const source=readFileSync(require.resolve('../../website-setup.js'),'utf8');
function fixture(saved={}){
  const storage=new Map(Object.entries(saved)),tasks=[],nodes={content:{innerHTML:''}},messages=[];
  const ctx={esc:String,ic:()=>'',S04UI:{modal(){},close(){},field(){return '';},select(){return '';},menu(){}},S04Model:model,
    PZ_PROFILE_WIDGETS:[{title:'Seed company',body:'Seed fact',tags:[]}],PZ_PERSONAS:[{name:'Seed persona'}],PZ_PRODUCTS:[{name:'Seed product',personas:[]}],PZ_TESTIMONIALS:[['Seed quote','Buyer','Example','Needs review','']],PZ_TALKING:[{name:'Pain points',items:[['Seed pain','Website','']]}],PZ2:{area:'website',section:'profile',icpKind:'account',icpCustoms:{account:[],persona:[]}},PZ_ICP_DATA:{account:{custom:[]},persona:{custom:[]}},S:{module:'personalization'},
    structuredClone,URL,setTimeout:fn=>{fn();return 1;},clearTimeout(){},requestAnimationFrame:fn=>fn(),setCtx(){},setPinned(){},setSavantOrbState(){},pzePruneRedundantPanels(){},pzeSectionHead:()=>'',renderPzeAreaTabs:()=>'',renderPzeNav:()=>'',pzeRefreshWorkspace(){},renderPzeIcpCreate:()=>'',pzeEditManagedIcp(){},toast:x=>messages.push(x),
    document:{getElementById:id=>nodes[id]||(nodes[id]={innerHTML:'',textContent:'',value:'',setAttribute(){},focus(){}}),querySelector:()=>null,querySelectorAll:()=>[]},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},enqueueTask:(name,fn)=>tasks.push({name,fn}),goModule:m=>{ctx.S.module=m;},renderPzeContent:()=>ctx.WebsiteSetup.content(ctx.PZ2.section)||''};
  ctx.window=ctx;runInNewContext(source,ctx);
  return {api:ctx.WebsiteSetup,ctx,tasks,nodes,storage,messages};
}
test('fresh manual setup contains no automatically seeded website records',()=>{
  const f=fixture();f.api.manual();
  assert.equal(f.api.get().mode,'manual');for(const key of ['PZ_PROFILE_WIDGETS','PZ_PERSONAS','PZ_PRODUCTS','PZ_TESTIMONIALS'])assert.equal(f.ctx[key].length,0,key);
  assert.equal(f.ctx.PZ_TALKING[0].items.length,0);assert.match(f.api.content('profile'),/Add your first company module/);
});
test('manual content and custom ICPs survive a reload',()=>{
  const f=fixture();f.api.manual();f.ctx.PZ_PROFILE_WIDGETS.push({title:'Our positioning',body:'Our facts',tags:[]});f.ctx.PZ2.icpCustoms.account.push(['Enterprise buyers',1,'Just now']);f.api.persist();
  const r=fixture(Object.fromEntries(f.storage));assert.equal(r.api.get().mode,'manual');assert.equal(r.ctx.PZ_PROFILE_WIDGETS[0].body,'Our facts');assert.equal(r.ctx.PZ2.icpCustoms.account[0][0],'Enterprise buyers');
});
test('invalid website does not enqueue enrichment or erase manual information',()=>{
  const f=fixture();f.api.manual();f.ctx.PZ_PROFILE_WIDGETS.push({title:'Manual',body:'Retained',tags:[]});f.api.start('not a website');assert.equal(f.tasks.length,0);assert.equal(f.ctx.PZ_PROFILE_WIDGETS.length,1);assert.match(f.nodes['ws-domain-error'].textContent,/valid website/);
});
test('successful enrichment merges website records and retains same-named manual edits',async()=>{
  const f=fixture();f.api.manual();f.ctx.PZ_PRODUCTS.push({name:'Seed product',pitch:'My reviewed description',personas:[]});f.ctx.PZ_PROFILE_WIDGETS.push({title:'Manual',body:'Retained',tags:[]});f.api.start('razorpay.com');await f.tasks[0].fn({report(){}});
  assert.equal(f.api.get().mode,'enriched');assert.equal(f.ctx.PZ_PRODUCTS.length,1);assert.equal(f.ctx.PZ_PRODUCTS[0].pitch,'My reviewed description');assert.ok(f.ctx.PZ_PROFILE_WIDGETS.some(x=>x.title==='Manual'));assert.ok(f.ctx.PZ_PROFILE_WIDGETS.some(x=>x.title==='Seed company'));
});
test('website task completion does not take over a different module',async()=>{
  const f=fixture();f.api.start('razorpay.com');f.ctx.S.module='discover';f.nodes.content.innerHTML='Search workspace';await f.tasks[0].fn({report(){}});assert.equal(f.ctx.S.module,'discover');assert.equal(f.nodes.content.innerHTML,'Search workspace');
});
test('interrupted website enrichment restores a recoverable error instead of permanent loading',()=>{
  const f=fixture();f.api.manual();f.api.start('razorpay.com');f.api.persist();const r=fixture(Object.fromEntries(f.storage));assert.equal(r.api.get().status,'error');assert.match(r.api.get().error,/interrupted/);assert.notEqual(r.api.get().status,'running');
});
test('website failure preserves manual data and can be restarted',async()=>{
  const f=fixture();f.api.manual();f.ctx.PZ_PROFILE_WIDGETS.push({title:'Manual',body:'Retained',tags:[]});f.api.start('unavailable.example');await assert.rejects(f.tasks[0].fn({report(){}}));assert.equal(f.api.get().status,'error');assert.equal(f.ctx.PZ_PROFILE_WIDGETS[0].body,'Retained');f.api.retry();assert.equal(f.tasks.length,2);assert.equal(f.api.get().status,'running');
});

function editorFixture(){
  const f=fixture();let fields={},menuCallback;
  // Exercise the real field renderer as well as the editor's state transitions.
  const uiContext={window:{},esc:value=>String(value).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),ic:()=>'',document:{addEventListener(){}}};
  runInNewContext(readFileSync(require.resolve('../../s04-ui.js'),'utf8'),uiContext);
  const renderField=uiContext.window.S04UI.field;
  Object.assign(f.ctx.S04UI,{
    field(key,label,value,options){fields[key]={value,placeholder:options?.placeholder||'',focus(){}};return renderField(key,label,value,options);},
    select(key){return `<button id="${key}"></button>`;},
    modal(config){f.dialog=config;f.nodes['ws-editor']={elements:fields,reportValidity:()=>true};fields={};},
    menu(event,options,selected,callback){menuCallback=callback;}
  });
  f.ctx.FormData=class{constructor(form){return Object.entries(form.elements).map(([key,field])=>[key,field.value]);}};
  f.choose=title=>{f.api.templates({});menuCallback(title);};
  return f;
}
test('company module templates add guidance without inserting sample content or saving an empty body',()=>{
  const f=editorFixture();f.api.manual();f.api.edit('profile',-1,0,0);
  const form=f.nodes['ws-editor'];
  assert.equal(form.elements.title.value,'Value proposition');assert.equal(form.elements.body.value,'');
  assert.match(f.dialog.body,/placeholder="We help \[customer\] solve \[problem\]/);
  assert.match(f.dialog.body,/<textarea name="body"[^>]*><\/textarea>/);
  f.choose('Company facts');assert.equal(form.elements.title.value,'Company facts');assert.equal(form.elements.body.value,'');
  assert.match(form.elements.body.placeholder,/headquarters/);assert.equal(f.ctx.PZ_PROFILE_WIDGETS.length,0);
  f.api.save();assert.equal(f.ctx.PZ_PROFILE_WIDGETS.length,0);assert.match(f.nodes['ws-editor-error'].textContent,/content/);
});
test('changing company templates preserves typed title and body and saves only entered content',()=>{
  const f=editorFixture();f.api.manual();f.api.edit('profile',-1,0,0);
  const form=f.nodes['ws-editor'];form.elements.title.value='Our expansion strategy';form.elements.body.value='We serve independent clinics in western India.';
  for(const title of ['Company facts','Target market','Custom module']){f.choose(title);assert.equal(form.elements.title.value,'Our expansion strategy');assert.equal(form.elements.body.value,'We serve independent clinics in western India.');}
  f.api.save();assert.equal(f.ctx.PZ_PROFILE_WIDGETS.length,1);assert.equal(f.ctx.PZ_PROFILE_WIDGETS[0].title,'Our expansion strategy');assert.equal(f.ctx.PZ_PROFILE_WIDGETS[0].body,'We serve independent clinics in western India.');
  const reloaded=fixture(Object.fromEntries(f.storage));assert.equal(reloaded.ctx.PZ_PROFILE_WIDGETS[0].body,'We serve independent clinics in western India.');
});
test('editing an existing company module keeps its title and content through open and save',()=>{
  const f=editorFixture();f.api.manual();f.ctx.PZ_PROFILE_WIDGETS.push({title:'Company facts',body:'Founded in 2020.\nHeadquarters: Pune.',source:'Manual',tags:[]});
  f.api.edit('profile',0);const form=f.nodes['ws-editor'];
  assert.equal(form.elements.title.value,'Company facts');assert.equal(form.elements.body.value,'Founded in 2020.\nHeadquarters: Pune.');
  assert.doesNotMatch(f.dialog.body,/id="ws-module-template"/);assert.match(f.dialog.body,/>Founded in 2020\.\nHeadquarters: Pune\.<\/textarea>/);
  f.api.save();assert.equal(f.ctx.PZ_PROFILE_WIDGETS.length,1);assert.equal(f.ctx.PZ_PROFILE_WIDGETS[0].title,'Company facts');assert.equal(f.ctx.PZ_PROFILE_WIDGETS[0].body,'Founded in 2020.\nHeadquarters: Pune.');
});
