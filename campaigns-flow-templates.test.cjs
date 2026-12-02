const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('./campaigns-model.js');
const T=require('./campaigns-flow-templates.js');
const copy=value=>JSON.parse(JSON.stringify(value));
function sequence(){
  const steps=[M.step('Email','Introduction'),M.step('Email','Follow-up'),M.step('LinkedIn','Connect on LinkedIn'),M.step('Call','Qualify interest')];
  steps[1].waitHours=48;steps[1].body='A useful note for {first|there}.';steps[2].options.type='Connection request';
  return steps;
}
test('a saved flow preserves ordered steps, timing and default messages without altering its campaign',()=>{
  const c=M.create('Running campaign');c.steps=sequence();c.status='Running';c.contactIds=[1,2];c.metrics.sent=140;c.messages={1:{private:'Personalized message'}};
  const before=JSON.stringify(c),result=T.upsert([],{name:'Four-step outreach',steps:c.steps},M);
  assert.equal(JSON.stringify(c),before);
  assert.deepEqual(result.record.steps.map(s=>s.channel),['Email','Email','LinkedIn','Call']);
  assert.equal(result.record.steps[1].waitHours,48);assert.equal(result.record.steps[1].body,c.steps[1].body);
  assert.equal(result.record.contactIds,undefined);assert.equal(result.record.messages,undefined);assert.equal(result.record.metrics,undefined);
  assert.equal(result.record.steps[0]===c.steps[0],false);
});
test('templates omit campaign-specific call assignments, caller numbers and completed readiness checks',()=>{
  const call=M.step('Call');call.sourceStep='another-campaign';call.options.callFrom='+1 415 555 0100';
  call.options.callPanel={mode:'Autopilot',agent:'Ridge',agentId:'ridge',brief:'Qualify the buyer',assignments:{person:'ananya'},assigneeIds:['ananya'],from:'+1 415 555 0100',calendar:'Calendar',checkedAt:'today',sampleFlags:{person:'dnc'},decisions:{person:'skip'},ready:true,liveSetupVersion:2};
  const before=copy(call),saved=T.capture([call])[0];
  assert.deepEqual(call,before);assert.equal(saved.sourceStep,undefined);assert.equal(saved.options.callFrom,undefined);
  assert.equal(saved.options.callPanel.agentId,'ridge');assert.equal(saved.options.callPanel.brief,'Qualify the buyer');
  assert.deepEqual(saved.options.callPanel.assignments,{});assert.deepEqual(saved.options.callPanel.assigneeIds,[]);
  assert.equal(saved.options.callPanel.ready,false);assert.equal(saved.options.callPanel.calendar,undefined);assert.equal(saved.options.callPanel.checkedAt,undefined);
});
test('each import has fresh ids and remaps branch destinations and current-step condition references',()=>{
  const steps=M.create('Branched','signal').steps,condition=steps.find(s=>s.channel==='Condition');
  condition.conditionRules=[{property:'currentStep',operator:'is',value:steps[0].id}];condition.monitorHours=24;
  const branch=M.step('Task','Notify the owner');Object.assign(branch,{branchOf:condition.id,branchPath:'yes'});steps.push(branch);
  const before=JSON.stringify(steps),first=T.instantiate(steps,M),second=T.instantiate(steps,M),newCondition=first.find(s=>s.channel==='Condition');
  assert.equal(newCondition.yes,first[3].id);assert.equal(newCondition.no,first[4].id);
  assert.equal(newCondition.conditionRules[0].value,first[0].id);assert.equal(first.at(-1).branchOf,newCondition.id);
  assert.ok(first.every(s=>!steps.some(old=>old.id===s.id)&&!second.some(other=>other.id===s.id)));
  assert.equal(JSON.stringify(steps),before);
});
test('updating a template preserves its identity and leaves previously imported campaigns independent',()=>{
  const first=T.upsert([],{name:'Outreach',steps:sequence()},M),campaign=M.create('Using template');campaign.steps=T.instantiate(first.record.steps,M);
  const before=JSON.stringify(campaign),oldLibrary=JSON.stringify(first.library);
  const result=T.upsert(first.library,{id:first.record.id,steps:sequence().slice(0,2)},M);
  assert.equal(result.record.id,first.record.id);assert.equal(result.record.createdAt,first.record.createdAt);assert.equal(result.record.version,2);assert.equal(result.record.steps.length,2);
  assert.equal(JSON.stringify(campaign),before);assert.equal(JSON.stringify(first.library),oldLibrary);
});
test('invalid and duplicate template names never overwrite saved templates',()=>{
  const first=T.upsert([],{name:'Outreach',steps:sequence()},M),before=JSON.stringify(first.library);
  for(const name of ['','   ','outreach'])assert.throws(()=>T.upsert(first.library,{name,steps:sequence()},M));
  assert.throws(()=>T.upsert(first.library,{id:'missing',steps:sequence()},M));
  assert.throws(()=>T.capture([]));assert.throws(()=>T.capture([{id:'x',channel:'Unsupported'}]));
  assert.throws(()=>T.instantiate([{...M.step('Task'),branchOf:'missing'}],M));
  assert.equal(JSON.stringify(first.library),before);
});
function controller({status='Draft',saveResult=true,steps=[]}={}){
  const campaign=M.create('Current');Object.assign(campaign,{status,steps});
  const template=T.upsert([],{name:'Reusable outreach',steps:sequence()},M).record;
  const db={flowTemplates:[template],flowTemplateExamplesVersion:1},nodes=new Map(),events=[],writes=[];
  const node=selector=>{if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',focus(){},addEventListener(name,fn){this[name]=fn;}});return nodes.get(selector);};
  const api=T.create({M,E:String,icon:()=>'',btn:(label,action)=>`<button data-cp="${action}">${label}</button>`,dialog(){},closeDialog:()=>events.push('closed'),notify:message=>events.push(message),getDb:()=>db,getCampaign:()=>campaign,save:()=>{writes.push(true);return saveResult;},editable:c=>['Draft','Paused','Failed'].includes(c.status),blocked:()=>false,query:node,stepIcon:()=>'',waitLabel:()=>'',onApplied:()=>events.push('applied')});
  return {api,db,campaign,node,events,writes};
}
test('applying a template appends fresh steps and preserves existing messages, activity and step identities',()=>{
  const existing=M.step('Email','Existing message'),h=controller({steps:[existing]});h.campaign.messages={1:{[existing.id]:'Custom copy'}};h.campaign.metrics.sent=20;
  const messages=h.campaign.messages,metrics=copy(h.campaign.metrics);
  h.api.click('flow-templates',{});h.api.click('flow-template-apply',{});
  assert.equal(h.campaign.steps.length,5);assert.equal(h.campaign.steps[0],existing);
  assert.equal(h.campaign.messages,messages);assert.deepEqual(h.campaign.metrics,metrics);assert.deepEqual(h.events.slice(0,2),['closed','applied']);
});
test('running campaigns can save reusable flows but cannot import steps until they are editable',()=>{
  const h=controller({status:'Running',steps:sequence()}),before=JSON.stringify(h.campaign);
  h.api.click('flow-templates',{});h.api.click('flow-template-apply',{});assert.equal(h.writes.length,0);assert.equal(JSON.stringify(h.campaign),before);
  h.api.click('flow-template-save',{});h.node('#cpFlowTemplateName').value='Saved running flow';h.node('#cpFlowTemplateDescription').value='A reusable flow';h.node('#cpFlowTemplateGoal').value='Start a conversation';
  h.node('#cpFlowTemplateSaveForm').submit({preventDefault(){}});
  assert.equal(h.db.flowTemplates.length,2);assert.equal(h.db.flowTemplates[0].name,'Saved running flow');assert.equal(JSON.stringify(h.campaign),before);
});
test('failed persistence leaves both campaign flows and template libraries unchanged',()=>{
  const h=controller({saveResult:false,steps:[M.step('Email')]}),before=JSON.stringify(h.campaign),oldLibrary=h.db.flowTemplates;
  h.api.click('flow-templates',{});h.api.click('flow-template-apply',{});
  assert.equal(JSON.stringify(h.campaign),before);assert.match(h.node('#cpFlowTemplateError').textContent,/could not be saved/);
  h.api.click('flow-template-save',{});h.node('#cpFlowTemplateName').value='Unsaved outreach flow';h.node('#cpFlowTemplateDescription').value='A reusable flow';h.node('#cpFlowTemplateGoal').value='Start a conversation';h.node('#cpFlowTemplateSaveForm').submit({preventDefault(){}});
  assert.equal(h.db.flowTemplates,oldLibrary);assert.match(h.node('#cpFlowTemplateSaveError').textContent,/could not be saved/);
});

test('saved examples are added once and preserve custom templates, order, and campaign data',()=>{
  const custom=T.upsert([],{name:'Email, LinkedIn & call',steps:sequence().slice(0,1)},M).record;
  custom.version=4;const campaign=M.create('Unchanged campaign'),before=JSON.stringify(campaign);
  const db={campaigns:[campaign],flowTemplates:[custom]};
  assert.equal(T.seedExamples(db,M),true);assert.equal(db.flowTemplates[0],custom);assert.equal(db.flowTemplates[0].version,4);
  assert.equal(db.flowTemplates.length,5);assert.equal(db.flowTemplates.filter(t=>t.name===custom.name).length,1);
  const saved=JSON.stringify(db.flowTemplates);assert.equal(T.seedExamples(db,M),false);assert.equal(JSON.stringify(db.flowTemplates),saved);
  assert.equal(JSON.stringify(campaign),before);
  const sms=db.flowTemplates.find(t=>t.name==='Email, SMS & call');
  assert.deepEqual(sms.steps.map(s=>s.channel),['Email','SMS','Call']);
  assert.equal(sms.steps[2].options.callPanel.ready,false);
});
test('template previews reuse native canvas nodes and connectors without adding editing actions',()=>{
  const h=controller();h.api.click('flow-templates',{});
  const html=h.node('#cpFlowTemplatePreview').innerHTML;
  assert.match(html,/cp-start-node/);assert.match(html,/cp-step cp-canvas-node/);assert.match(html,/cp-layout-port/);assert.match(html,/cp-node-connector/);
  assert.match(html,/data-channel="LinkedIn"/);assert.match(html,/data-channel="Call"/);
  assert.doesNotMatch(html,/cp-preview-step|data-cp="(?:edit-step|add-step|remove-step|start-config)"/);
});
test('failed example persistence restores the template library and retries safely later',()=>{
  const h=controller({saveResult:false}),before=h.db.flowTemplates;delete h.db.flowTemplateExamplesVersion;
  h.api.click('flow-templates',{});
  assert.equal(h.db.flowTemplates,before);assert.equal(h.db.flowTemplateExamplesVersion,undefined);
});
