const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/get-started.js','utf8');
const fn=name=>{const i=source.indexOf('  function '+name+'('),end=source.indexOf('\n  function ',i+1);return source.slice(i,end);};
function harness(presentation={}){
  const calls=[];
  const context={window:{SproutsConnectors:{logoFor:id=>'assets/connectors/'+id+'.svg',connectInline:(...args)=>calls.push(['inline',...args])}},E:String,I:()=>'',taskIcon:()=>'',optionalTasks:new Set(['crm']),taskValue:{crm:'Bring your accounts and contacts into Sprouts.'},taskPresentation:()=>({done:false,notUsing:false,attention:false,title:'CRM import',action:'Import CRM',...presentation}),completionEvidence:()=>'<p>Imported CRM records</p>',previewState:null,viewState:()=>({notUsing:[],selected:'crm',completed:[]}),state:()=>({}),save:next=>calls.push(['begin',next]),M:{begin:(s,id)=>({selected:id}),tasks:[{id:'crm'}]},refresh(){},goModule:module=>calls.push(['navigate',module]),SproutsConnectors:{crm:()=>calls.push(['catalog'])},requestAnimationFrame:fn=>{},document:{querySelector:()=>null}};
  vm.createContext(context);vm.runInContext(fn('crmChoices')+fn('taskRow')+fn('openCrm')+fn('openTask'),context);
  return {calls,context,row:()=>context.taskRow({id:'crm',title:'Import from your CRM'},{}),open:id=>context.openCrm(id)};
}
test('pending CRM import offers both branded quick connections and View more, with no Import CRM button',()=>{
  const h=harness(),html=h.row();
  assert.match(html,/Connect Salesforce/);assert.match(html,/Connect Microsoft Dynamics 365/);assert.match(html,/View more/);
  assert.match(html,/openCrm\('salesforce'\)/);assert.match(html,/openCrm\('dynamics'\)/);assert.match(html,/openTask\('crm'\)/);
  assert.doesNotMatch(html,/>Import CRM</);
  assert.match(html,/Later/);assert.match(html,/Not using/);
});
test('quick choices begin CRM setup and call the inline connector flow; only View more navigates to the catalog',()=>{
  const h=harness();h.open('salesforce');h.open('dynamics');h.open('unknown');
  assert.deepEqual(h.calls.filter(c=>c[0]==='inline').map(c=>c[1]),['salesforce','dynamics']);
  assert.equal(h.calls.filter(c=>c[0]==='navigate').length,0);
  h.context.openTask('crm');assert.deepEqual(h.calls.slice(-2),[['navigate','sources'],['catalog']]);
});
test('completed and excluded CRM cards preserve their existing management and setup actions',()=>{
  const done=harness({done:true,action:'View CRM'}).row();assert.match(done,/View CRM/);assert.doesNotMatch(done,/openCrm/);
  const excluded=harness({notUsing:true,action:'Add to setup'}).row();assert.match(excluded,/Add to setup/);assert.doesNotMatch(excluded,/openCrm/);
});
