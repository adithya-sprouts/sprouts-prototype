const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/connectors.js','utf8');
const start=source.indexOf('  function success(x,inline)');
const end=source.indexOf('  const salesforceSproutsUsers',start);
function harness(originModule,label='Get Started'){
  const events=[];
  const scope={context:{originModule,label},toast:message=>events.push(['toast',message]),returnContext(){events.push(['close']);scope.context=null;},goModule:module=>events.push(['navigate',module]),manage:id=>events.push(['overview',id]),U:{modal:config=>events.push(['modal',config])},dismissFlow(){},logo:()=>'',chip:()=>'',advanced:()=>true,button:label=>label};
  vm.createContext(scope);vm.runInContext(source.slice(start,end),scope);
  return {events,scope,success:(name,id)=>scope.success({id,name,level:'Organization'},true)};
}
test('successful Get Started CRM setup opens that connector overview before showing its success toast',()=>{
  for(const [id,name] of [['salesforce','Salesforce'],['dynamics','Microsoft Dynamics 365']]){
    const h=harness('get-started');h.success(name,id);
    assert.deepEqual(h.events,[['close'],['navigate','sources'],['overview',id],['toast',name+' is connected']]);
    assert.equal(h.scope.context,null);
  }
});
test('other connector entry points retain their existing success feedback',()=>{
  const inline=harness('savant','Savant');inline.success('Salesforce');
  assert.equal(inline.events.length,1);assert.equal(inline.events[0][0],'modal');
  assert.match(inline.events[0][1].footer,/Return to Savant/);
  const catalog=harness('sources');catalog.scope.success({name:'Salesforce',level:'Organization'},false);
  assert.equal(catalog.events.length,1);assert.equal(catalog.events[0][0],'modal');
  assert.match(catalog.events[0][1].footer,/View sync log/);
});
