import {validConfig} from './agents-test-fixtures.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
const styles=readFileSync(new URL('./agents.css',import.meta.url),'utf8');
function setup(saved){
  const store=new Map(saved?[['sprouts-agents-v1',saved]]:[]),fields={};
  const root={innerHTML:'',isConnected:true,querySelector:s=>fields[s]||null,querySelectorAll:()=>[],addEventListener(){}};
  const sandbox={window:{},document:{getElementById:()=>root,addEventListener(){}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},URL,AbortController,setTimeout,clearTimeout,console};
  vm.runInNewContext(source.replace('window.SproutsAgents={','window.__qa={get agents(){return agents},get state(){return s},nestedFields,stepFields,editorInput,settingsDraft,settingsErrors,contactTest,contactConfig,open,action,contactOutputs};window.SproutsAgents={'),sandbox);
  sandbox.window.SproutsAgents.render(root);
  const qa=sandbox.window.__qa,click=(ag,data={})=>qa.action({dataset:{ag,...data}});
  qa.open(qa.agents[0]);
  const st=qa.agents[0].steps.find(s=>s.type==='Find contacts');
  click('select-step',{id:st.id});
  return {qa,root,fields,store,click,st,d:qa.settingsDraft(qa.agents[0])};
}
test('Find contacts and Trigger use the shared editor; AG-01 remains unchanged',()=>{
  const {root,qa,click}=setup();
  assert.match(root.innerHTML,/ag-contact-editor/);assert.match(root.innerHTML,/aria-modal="true"/);
  for(const text of ['Input','Output','Parameters','Settings','Contacts per account','Available fields'])assert.ok(root.innerHTML.includes(text));
  click('contact-close');click('select-step',{id:'trigger'});assert.match(root.innerHTML,/ag-shared-editor/);
  click('home');assert.match(root.innerHTML,/Suggested agents/);assert.match(root.innerHTML,/class="ag-agent-art"/);
});
test('paired step controls share one compact height across rule and primary layouts',()=>{
  assert.match(styles,/\.ag-shared-editor input\.ag-input,\.ag-shared-editor button\.ag-input\{height:40px;max-height:40px\}/);
  assert.match(styles,/\.ag-editor-pair\{[^}]*align-items:start/);
  assert.match(styles,/\.ag-editor-rule \.ag-editor-pair \.ag-select,\.ag-editor-rule \.ag-editor-pair input\.ag-input\{height:40px;min-height:40px;max-height:40px\}/);
  assert.match(styles,/\.ag-editor-pair \.ag-field,\.ag-editor-pair \.ag-contact-field\{margin-bottom:0\}/);
  const {qa,root,click}=setup();
  for(const type of ['Account criteria','Contact criteria','If / else','Filter']){
    const step=qa.agents[0].steps.find(item=>item.type===type)||{id:'audit-'+type,type,name:type,description:'',config:{rules:[{field:'account.country',operator:'Equals',value:''}]}};
    if(!qa.agents[0].steps.includes(step))qa.agents[0].steps.push(step);
    click('select-step',{id:step.id});if(['Account criteria','Contact criteria'].includes(type))click('criteria-mode',{value:'advanced'});
    assert.match(root.innerHTML,/class="ag-editor-pair"/);
    assert.match(root.innerHTML,/>Operator</);
    assert.match(root.innerHTML,/>Value</);
  }
});
test('contact criteria drive deterministic results without network or credits',()=>{
  const {qa,d}=setup();d.config.persona='Any';
  assert.equal(qa.contactTest(d).records.length,2);
  d.config.quantity=5;d.config.sourceOrder='Database only';
  assert.equal(qa.contactTest(d).records.length,3);
  d.config.seniority=['VP'];assert.equal(qa.contactTest(d).records[0].name,'Taylor Reed');
  d.config.departments=['Finance'];assert.equal(qa.contactTest(d).status,'empty');
  d.config.seniority=[];d.config.departments=[];d.config.sourceOrder='Saved contacts first';d.config.persona='CFO / finance';
  assert.equal(qa.contactTest(d).records.length,0);
  d.config.skipCampaign=false;assert.equal(qa.contactTest(d).records.length,1);
});
test('mapped country resolves and missing field is an explicit recoverable error',()=>{
  const {qa,d}=setup();d.config.persona='Any';d.config.quantity=5;d.config.location='{{ account.country }}';
  assert.equal(qa.contactTest(d).records.length,3);
  d.config.location='{{ account.missing }}';assert.equal(qa.contactTest(d).status,'error');
  d.config.location='';assert.equal(qa.contactTest(d).status,'success');
});
test('invalid quantities and blank names prevent save',()=>{
  const {qa,d,root,click,st}=setup();
  for(const value of [0,101,1.5,'',-1]){d.config.quantity=value;assert.ok(qa.settingsErrors(d).quantity);}
  d.config.quantity=3;d.name='';assert.ok(qa.settingsErrors(d).name);click('contact-save');assert.equal(st.name,'Find contacts');assert.equal(qa.state.selected,st.id);assert.match(root.innerHTML,/ag-contact-backdrop/);
});
test('successful configuration save closes the modal, restores focus, and retains the saved values',()=>{
  const {qa,d,root,fields,st,click,store}=setup();let focused=0;
  fields['[data-ag="select-step"][data-id="'+st.id+'"]']={focus(options){assert.equal(options.preventScroll,true);focused++;}};
  d.config.quantity=3;click('contact-save');
  assert.equal(qa.state.selected,null);assert.doesNotMatch(root.innerHTML,/ag-contact-backdrop/);assert.equal(focused,1);
  assert.equal(JSON.parse(store.get('sprouts-agents-v1'))[0].steps.find(step=>step.id===st.id).config.quantity,3);
  click('select-step',{id:st.id});assert.equal(qa.settingsDraft(qa.agents[0]).config.quantity,3);
});
test('closing cancels draft, discard restores saved configuration, save persists after reload',()=>{
  const {qa,d,click,st,store}=setup();d.config.quantity=4;
  click('contact-close');click('select-step',{id:st.id});assert.equal(qa.settingsDraft(qa.agents[0]).config.quantity,2);
  click('contact-discard');click('select-step',{id:st.id});assert.equal(qa.contactConfig(qa.settingsDraft(qa.agents[0])).quantity,2);
  const next=qa.settingsDraft(qa.agents[0]);next.config.quantity=3;next.config.seniority=['VP'];next.config.onError='Retry, then skip';click('contact-save');
  const reloaded=setup(store.get('sprouts-agents-v1'));
  assert.equal(reloaded.d.config.quantity,3);assert.equal(reloaded.d.config.seniority[0],'VP');assert.equal(reloaded.d.config.onError,'Retry, then skip');
});
test('sample output retained across views and marked stale after criteria change',async()=>{
  const {qa,d,root,click}=setup();click('contact-test');assert.match(root.innerHTML,/Preparing local sample results/);await new Promise(r=>setTimeout(r,1250));assert.match(root.innerHTML,/ag-test-loading/);await new Promise(r=>setTimeout(r,650));assert.match(root.innerHTML,/Record 2 of 2/);assert.match(root.innerHTML,/ag-result-table/);
  d.config.quantity=1;click('contact-input',{value:'json'});assert.match(root.innerHTML,/Settings changed/);
  click('contact-test');await new Promise(r=>setTimeout(r,1900));assert.match(root.innerHTML,/ag-result-table/);
  click('contact-output',{value:'json'});assert.match(root.innerHTML,/Alex Morgan/);
});
test('every library node shares the editor and saves configuration without changing type',()=>{
  const {qa,root,click}=setup();
  const names=['Discover accounts','Find contacts','Look up','Enrich contact','Save account','Save contact','Add to list','Assign owner','Account criteria','Contact criteria','If / else','Switch','Filter','For each','Merge','Wait','Approval','Add to campaign','Generate personalized message','Post to Slack','Update Google Sheet','HTTP request','AI step','OpenAI · your key','Anthropic · your key','Note'];
  for(const name of names){
    click('add-step',{name});assert.match(root.innerHTML,/ag-shared-editor/);
    const d=qa.settingsDraft(qa.agents[0]);Object.assign(d.config,validConfig(name));d.config.auditValue=name;assert.equal(Object.keys(qa.settingsErrors(d)).length,0,name+': '+JSON.stringify(qa.settingsErrors(d)));const savedId=qa.state.selected;click('contact-save');
    assert.equal(qa.state.selected,null,name);assert.doesNotMatch(root.innerHTML,/ag-contact-backdrop/);
    const st=qa.agents[0].steps.find(x=>x.id===savedId);
    assert.equal(st.config.auditValue,name);assert.equal(st.type,name);
    if(name==='Note'){click('select-step',{id:st.id});assert.doesNotMatch(root.innerHTML,/data-ag="contact-test"/);click('contact-close');}
  }
});
test('rules support adding and removing, and mappings persist into step configuration',()=>{
  const {qa,root,click}=setup();click('add-step',{name:'Account criteria'});
  click('editor-add-rule');assert.equal(qa.settingsDraft(qa.agents[0]).config.rules.length,2);
  click('editor-remove-rule',{index:'0'});assert.equal(qa.settingsDraft(qa.agents[0]).config.rules.length,1);
  click('add-step',{name:'Look up'});click('editor-map-field',{key:'lookup',path:'account.domain'});
  assert.equal(qa.settingsDraft(qa.agents[0]).config.lookup,'{{ account.domain }}');assert.match(root.innerHTML,/account.domain/);
});
test('schema inspection, JSON formatting, saved ICP catalog and segmented error handling',()=>{
  const {qa,root,click}=setup();click('add-step',{name:'Discover accounts'});
  assert.match(root.innerHTML,/Saved ICP/);click('resource-toggle',{key:'icp'});assert.match(root.innerHTML,/Ambulatory networks/);click('resource-toggle',{key:'icp'});
  assert.match(root.innerHTML,/data-ag="editor-copy-field"/);
  assert.match(root.innerHTML,/Copy \{\{ account.domain \}\}/);
  click('contact-input',{value:'json'});assert.match(root.innerHTML,/ag-json-number/);assert.match(root.innerHTML,/ag-json-key/);
  click('editor-error-choice',{value:'Retry, then skip'});assert.equal(qa.settingsDraft(qa.agents[0]).config.onError,'Retry, then skip');
  assert.match(root.innerHTML,/Unsaved changes/);
  assert.match(root.innerHTML,/aria-label="Back to canvas"/);
});
test('nested JSON preserves typed values and upstream schema ordering',()=>{
  const {qa,click}=setup();
  const data=qa.nestedFields(qa.stepFields('Discover accounts'));
  assert.equal(data.account.name,'Coupa');assert.equal(data.account.noOfEmployee,3757);
  assert.equal(Object.keys(data.account).length,16);
  assert.equal(qa.nestedFields(qa.stepFields('Enrich contact')).contact.emailVerified,true);
  click('add-step',{name:'Add to campaign'});
  const groups=qa.editorInput(qa.agents[0]);
  assert.match(groups[0].name,/^\d+ · /);assert.match(groups.at(-1).name,/Trigger/);
});
test('running preview survives dismissal and never reopens the editor',async()=>{
  const {qa,click,root}=setup();const key=qa.agents[0].id+':'+qa.state.selected;
  click('contact-test');assert.equal(qa.contactOutputs.get(key).status,'running');
  click('contact-close');await new Promise(r=>setTimeout(r,1900));
  assert.equal(qa.state.selected,null);assert.equal(qa.contactOutputs.get(key).status,'success');
  assert.doesNotMatch(root.innerHTML,/role="dialog"/);
});

test('discard isolates nested rule edits from the saved agent',()=>{
  const {qa,click}=setup();const a=qa.agents[0],step=a.steps.find(s=>s.type==='Account criteria'),before=JSON.stringify(step.config);
  click('select-step',{id:step.id});const draft=qa.settingsDraft(a);draft.config.rules[0].value='/unsaved';draft.config.rules.push({field:'account.country',operator:'Equals',value:'US'});
  assert.equal(JSON.stringify(step.config),before);click('contact-discard');assert.equal(JSON.stringify(step.config),before);
  click('select-step',{id:step.id});assert.equal(JSON.stringify(qa.settingsDraft(a).config.rules),JSON.stringify(step.config.rules));
});
