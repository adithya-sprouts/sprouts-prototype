const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../contact-sourcing-flow.js','utf8');
function setup(contact={id:7,acct:'gusto',name:'Divya Menon',verified:false},storage=new Map(),module='prospects'){
  const jobs=[],renders=[];
  const ctx={CONTACTS:[contact],window:{},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},S:{module,pView:'contacts',entity:'contacts'},esc:String,E:String,phoneOf:()=>'+1 (249) 555-0191',toast(){},closeModal(){},setTimeout:fn=>fn(),renderPTable:()=>renders.push('prospects'),renderTable:()=>renders.push('discover'),renderStrip(){},enrich(){},status:c=>c.emailStatus,prospectContactFieldMarkup:(c,f)=>c.verified?'existing '+f:'Enrich',enqueueTask:(name,run,duration,accounts,meta)=>jobs.push({run,meta})};
  vm.createContext(ctx);
  vm.runInContext('const running=new Map();\n'+source.slice(source.indexOf('  const outcomeKey='),source.indexOf('  const button='))+source.slice(source.indexOf('  enrichContact=(id'),source.indexOf('\n  const oldBulk=',source.indexOf('  enrichContact=(id'))),ctx);
  vm.runInContext('let pending=null;'+source.slice(source.indexOf('  function finish('),source.indexOf('  function editAccounts(')),ctx);
  return {ctx,contact,jobs,renders,storage};
}
test('phone completion replaces Enrich, preserves email verification and persists through reload',()=>{
 const s=setup(),btn={};let callback=0;
 s.ctx.enrichContact(7,btn,'phone',()=>callback++);
 assert.match(btn.outerHTML,/Enriching/);
 assert.match(s.ctx.prospectContactFieldMarkup(s.contact,'phone'),/Enriching/);
 s.ctx.enrichContact(7,{},'phone');assert.equal(s.jobs.length,1);
 assert.equal(s.jobs[0].run().completed,1);
 assert.equal(s.contact.verified,false);assert.equal(callback,1);
 assert.match(s.ctx.prospectContactFieldMarkup(s.contact,'phone'),/249/);
 assert.equal(s.ctx.prospectContactFieldMarkup(s.contact,'email'),'Enrich');
 assert.deepEqual(s.renders,['prospects']);
 const reload=setup(undefined,s.storage);
 assert.equal(reload.contact.phoneStatus,'available');assert.equal(reload.contact.verified,false);
 assert.match(reload.ctx.prospectContactFieldMarkup(reload.contact,'phone'),/249/);
});
test('completion refreshes the visible Discover contacts table',()=>{
 const s=setup(undefined,undefined,'discover');s.ctx.enrichContact(7,{},'phone');s.jobs[0].run();assert.deepEqual(s.renders,['discover']);
});
test('explicit missing phone reports not found without charging or marking email verified',()=>{
 const s=setup({id:7,acct:'gusto',name:'Divya',verified:false,phone:null});s.ctx.enrichContact(7,{},'phone');const outcome=s.jobs[0].run();
 assert.equal(outcome.completed,0);assert.equal(outcome.credits,0);assert.equal(outcome.failed.length,1);
 assert.match(s.ctx.prospectContactFieldMarkup(s.contact,'phone'),/Not found/);assert.equal(s.contact.verified,false);
});

for(const outcome of ['verified','catch-all'])test('email '+outcome+' updates its result, preserves phone visibility and reloads',async()=>{
 const s=setup({id:7,acct:'gusto',name:'Divya Menon',email:'***@gusto.com',verified:false});let callback=0;
 s.ctx.review={request:{contactIds:[7],email:true,phone:false,onDone:()=>callback++},found:[{c:s.contact,outcome}]};
 vm.runInContext('pending=review;finish(true)',s.ctx);
 assert.match(s.ctx.prospectContactFieldMarkup(s.contact,'email'),/Enriching/);
 await s.jobs[0].run({report(){},retryIds:[]});
 assert.equal(callback,1);assert.equal(s.contact.email,'divya@gusto.com');assert.equal(s.contact.emailStatus,outcome);
 assert.equal(s.ctx.prospectContactFieldMarkup(s.contact,'phone'),'Enrich');
 assert.doesNotMatch(s.ctx.prospectContactFieldMarkup(s.contact,'email'),/Enrich/);
 const restored=setup({id:7,acct:'gusto',name:'Divya Menon',email:'***@gusto.com',verified:false},s.storage);
 assert.equal(restored.contact.email,'divya@gusto.com');assert.equal(restored.contact.emailStatus,outcome);
 assert.equal(restored.ctx.prospectContactFieldMarkup(restored.contact,'phone'),'Enrich');
});
test('combined email and phone job returns both fields',async()=>{
 const s=setup({id:7,acct:'gusto',name:'Divya Menon',email:'***@gusto.com',verified:false});
 s.ctx.review={request:{contactIds:[7],email:true,phone:true},found:[{c:s.contact,outcome:'verified'}]};vm.runInContext('pending=review;finish(false)',s.ctx);
 assert.match(s.ctx.prospectContactFieldMarkup(s.contact,'phone'),/Enriching/);
 const result=await s.jobs[0].run({report(){},retryIds:[]});assert.equal(result.completed,1);assert.equal(result.credits,3);
 assert.equal(s.contact.email,'divya@gusto.com');assert.match(s.ctx.prospectContactFieldMarkup(s.contact,'phone'),/249/);
});
