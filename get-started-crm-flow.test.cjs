const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const model=require('./qa/s04/model-loader.cjs');
const source=readFileSync(require.resolve('./connectors.js'),'utf8');
function fixture(saved={}){
  const storage=new Map(Object.entries(saved)),tasks=[],nodes={},modals=[];
  const document={getElementById:id=>nodes[id]||(nodes[id]={innerHTML:'',textContent:''}),querySelector:()=>null,addEventListener(){},querySelectorAll:()=>[]};
  let menu;
  const context={window:{},S04Model:model,esc:String,ic:()=>'',structuredClone,document,S:{module:'sources'},requestAnimationFrame:fn=>fn(),setCtx(){},openPane(){},toast(){},goModule(m){context.S.module=m;},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},enqueueTask:(name,fn)=>tasks.push({name,fn}),S04UI:{modal:x=>modals.push(x),close(){},select:(id,label,value)=>`<button id="${id}">${label}: ${value}</button>`,check:(name,on)=>`${name}:${on}`,field:()=>'',menu:(e,options,selected,callback)=>{menu={options,selected,callback};}}};
  runInNewContext(readFileSync(require.resolve('./connector-capabilities.js'),'utf8'),context);
  context.window.SproutsConnectorCapabilities=context.SproutsConnectorCapabilities;
  context.window.ConnectorExecution=require('./connector-execution-model.js');
  context.window.SproutsSyncScenario=require('./connector-sync-scenario.js');
  runInNewContext(readFileSync(require.resolve('./connectors-shared-field-mapping.js'),'utf8'),context);
  runInNewContext(source,context);
  const api=context.window.SproutsConnectors;
  return {api,tasks,storage,nodes,modals,context,choose:value=>menu.callback(value),menuOptions:()=>menu.options,row:id=>api.get().find(x=>x.id===id)};
}

test('CRM quick connections open the existing wizard over Get Started without changing the page or activating access',()=>{
  for(const [id,name] of [['salesforce','Salesforce'],['dynamics','Microsoft Dynamics 365']]){
    const f=fixture({'sprouts-connectors-v1':JSON.stringify({[id]:{connected:false,status:'healthy',history:[]}})});
    f.context.S.module='get-started';f.nodes.content={innerHTML:'Get Started CRM choices'};
    assert.equal(f.api.connectInline(id,{label:'Get Started'}),true);
    assert.equal(f.context.S.module,'get-started');assert.equal(f.nodes.content.innerHTML,'Get Started CRM choices');
    const modal=f.modals.at(-1);
    assert.equal(modal.title,'Connect '+name);assert.match(modal.body,/Authorize/);
    assert.match(modal.footer,/Continue with/);
    assert.equal(f.row(id).connected,false);
    f.api.finish();assert.equal(f.row(id).connected,false);
    modal.dismiss();assert.equal(f.context.S.module,'get-started');assert.equal(f.row(id).connected,false);
  }
});
test('an existing CRM opens its reconnect wizard in place while unknown quick connections do nothing',()=>{
  const f=fixture();f.context.S.module='get-started';
  const before=f.modals.length;
  assert.equal(f.api.connectInline('unknown',{label:'Get Started'}),false);assert.equal(f.modals.length,before);
  assert.equal(f.api.connectInline('salesforce',{label:'Get Started'}),true);
  assert.match(f.modals.at(-1).title,/Reconnect Salesforce/);assert.equal(f.context.S.module,'get-started');
  f.modals.at(-1).dismiss();assert.equal(f.context.S.module,'get-started');
});
