import {validConfig} from './agents-test-fixtures.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

// Exercise the actual module's transitions without adding test APIs to production.
const source=readFileSync(new URL('./agents.js',import.meta.url),'utf8');
function setup(){
  const fields={},events={};const store=new Map();
  const root={innerHTML:'',isConnected:true,addEventListener(event,handler){(events[event]??=[]).push(handler);},querySelector:s=>fields[s]||null,querySelectorAll:()=>[]};
  const sandbox={window:{},document:{getElementById:()=>root,addEventListener(){}},localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},URL,AbortController,setTimeout,clearTimeout,console};
  vm.runInNewContext(source.replace('window.SproutsAgents={','window.__qa={get state(){return s},get agents(){return agents},groups,triggers,templates,settingsDraft,action,open,saveText,markdown,seededRuns,sampleRun,publishIssue};window.SproutsAgents={'),sandbox);
  sandbox.window.SproutsAgents.render(root);
  const qa=sandbox.window.__qa;
  return {qa,fields,root,key:event=>events.keydown.at(-1)(event),api:sandbox.window.SproutsAgents,click:(ag,extra={})=>{if(ag==='configured-blank'){qa.action({dataset:{ag:'blank'}});qa.agents[0].triggerPending=false;qa.agents[0].triggerConfigured=true;qa.agents[0].trigger='Manual start';qa.action({dataset:{ag:'manual'}});return;}qa.action({dataset:{ag,...extra}})}};
}
test('home restores six illustrated suggestions and preserves saved drafts',()=>{
  const {root,qa,click}=setup();
  assert.match(root.innerHTML,/class="land-hero"/);
  assert.match(root.innerHTML,/class="land-composer"/);
  assert.match(root.innerHTML,/assets\/savant-orb-paused.png/);
  assert.equal((root.innerHTML.match(/class="ag-card ag-agent-card"/g)||[]).length,6);
  assert.match(root.innerHTML,/aria-label="Voice input"/);
  for(const art of ['pricing-outreach','buyer-committee','visitor-identification','closed-lost'])assert.ok(root.innerHTML.includes(art+'-v1.png'));
  assert.ok(!root.innerHTML.includes('Use template'));
  for(const name of ['Pricing-intent accounts','Buyer committees','De-anonymize','Re-engage'])assert.ok(root.innerHTML.includes(name));
  assert.equal(qa.agents.length,4);
  click('configured-blank');click('home');assert.match(root.innerHTML,/Saved agents/);click('saved-agents');assert.match(root.innerHTML,/Untitled agent/);click('home');assert.equal(qa.agents.length,5,'saved draft is preserved');
  assert.equal((root.innerHTML.match(/class="ag-card ag-agent-card"/g)||[]).length,6);
  assert.match(root.innerHTML,/Suggested agents/);
  click('suggested',{index:'5'});assert.equal(qa.agents[0].name,'CRM data hygiene');assert.equal(qa.state.view,'builder');
});
test('plain-language Create keeps missing details in the conversation',()=>{
  const {qa,fields,click}=setup();fields['#agPrompt']={value:'When a customer revisits pricing, draft a follow-up and hold it for approval'};click('create');assert.equal(qa.state.view,'builder');assert.equal(qa.agents[0].status,'Draft');assert.equal(qa.agents[0].steps.length,0);assert.ok(qa.agents[0].pendingPlan);assert.ok(qa.agents[0].pendingPlan.questions.length);
});
test('template library retains illustrations, category icons and combined search',()=>{
  const {root,qa,click}=setup();click('library');
assert.equal((root.innerHTML.match(/class="ag-card ag-agent-card ag-template-card"/g)||[]).length,15);
  assert.match(root.innerHTML,/Find your next agent/);
  assert.equal((root.innerHTML.match(/class="ag-agent-art"/g)||[]).length,15);
  assert.equal((root.innerHTML.match(/aria-pressed=/g)||[]).length,7);
  qa.state.templateQuery='account';click('template-category',{name:'Outreach'});
  assert.equal(qa.state.templateQuery,'account');assert.equal(qa.state.templateCategory,'Outreach');
  assert.equal((root.innerHTML.match(/class="ag-card ag-agent-card ag-template-card"/g)||[]).length,2);
  assert.match(root.innerHTML,/Multi-thread top accounts/);
  qa.state.templateQuery='nothing matches';click('template-category',{name:'Pipeline'});
  assert.match(root.innerHTML,/No matching templates/);assert.match(root.innerHTML,/Clear filters/);
  click('template-clear');assert.equal(qa.state.templateQuery,'');assert.equal(qa.state.templateCategory,'All');
  assert.equal((root.innerHTML.match(/class="ag-card ag-agent-card ag-template-card"/g)||[]).length,15);
});
test('four distinct reference workflows are available',()=>{
  const {qa}=setup();assert.equal(qa.agents.length,4);
  assert.equal(new Set(qa.agents.map(a=>a.steps.map(s=>s.name).join(','))).size,4);
  assert.deepEqual(Array.from(qa.agents[0].steps,s=>s.name),['Account criteria','Account criteria','Find contacts','Enrich contact','Add to campaign']);
});
test('step families stay consistent across canvas, library and inspector',()=>{
  const {click,root}=setup();click('configured-blank');click('manual');
  for(const [name,family] of [['Discover accounts','discovery'],['Save account','enrichment'],['Wait','logic'],['Approval','approval'],['AI step','ai'],['Add to campaign','outreach']]){
    click('add-step',{name});assert.ok(root.innerHTML.includes('data-family="'+family+'"'));
    assert.ok(root.innerHTML.includes('ag-colored-glyph" data-family="'+family+'"'));
  }
  assert.match(root.innerHTML,/ag-connected|ag-graph-lines/);
});
test('all 27 library steps can be inserted and configured',()=>{
  const {qa,click,fields}=setup();click('configured-blank');
  const names=Object.values(qa.groups).flat();assert.equal(names.length,27);
  for(const name of names){click('add-step',{name});Object.assign(qa.settingsDraft(qa.agents[0]).config,validConfig(name));fields['#agStepName']={value:name,focus(){}};fields['#agStepDescription']={value:`Configured ${name}`};click('save-step');}
  assert.equal(qa.agents[0].steps.length,27);
  assert.ok(qa.agents[0].steps.every(s=>s.description.startsWith('Configured')));
});
test('library exposes live categories and inserts at the requested position',()=>{
  const {qa,root,click}=setup();click('configured-blank');click('manual');
  assert.match(root.innerHTML,/>Logic</);
  assert.ok(root.innerHTML.includes('<details class="ag-catalog-group" open>'));
  click('add-step',{name:'Discover accounts'});
  assert.match(root.innerHTML,/>Communication</);
  click('add-step',{name:'Save account'});
  click('insert',{index:'1'});click('add-step',{name:'Find contacts'});
  assert.deepEqual(Array.from(qa.agents[0].steps,s=>s.name),['Discover accounts','Find contacts','Save account']);
  assert.equal(qa.state.selected,qa.agents[0].steps[1].id);
});
test('all fourteen trigger choices are committed',()=>{
  const {qa,click}=setup();click('configured-blank');assert.equal(qa.triggers.length,14);
  for(const name of qa.triggers){click('select-step',{id:'trigger'});const before=qa.agents[0].trigger;click('set-trigger',{name});assert.equal(qa.agents[0].trigger,before);if(name==='Google Sheet row added'){click('settings-choice',{key:'source',value:'https://docs.google.com/spreadsheets/d/example'});click('settings-choice',{key:'sheetName',value:'Sheet1'});}if(name==='Account added')qa.settingsDraft(qa.agents[0]).config.rules=[{field:'account.country',operator:'Equals',value:'United States'}];if(name==='Account changed')click('settings-choice',{key:'eventType',value:'Any change'});if(name==='Intent surge')click('settings-choice',{key:'topics',value:'Revenue cycle'});if(name==='Campaign reply')click('settings-choice',{key:'source',value:'Win-back'});click('save-step');assert.equal(qa.agents[0].trigger,name);}
});
test('missing trigger configuration is caught before saving or publishing',()=>{
  const {qa,click,root}=setup();click('configured-blank');click('manual');click('select-step',{id:'trigger'});
  click('settings-choice',{key:'trigger',value:'Google Sheet row added'});
  assert.match(root.innerHTML,/Enter a Google Sheets/);assert.match(root.innerHTML,/data-ag="contact-save" disabled/);
  click('save-step');assert.equal(qa.agents[0].trigger,'Manual start');
  click('publish');assert.equal(qa.state.publish,false);assert.match(root.innerHTML,/Add at least one connected step/);
  click('discard-settings');qa.agents[0].trigger='Google Sheet row added';click('select-step',{id:'trigger'});
  assert.match(root.innerHTML,/Needs setup/);
});
test('trigger drafts survive closing and discard restores saved values',()=>{
  const {qa,click,root}=setup();click('configured-blank');click('manual');click('select-step',{id:'trigger'});
  click('settings-choice',{key:'trigger',value:'Schedule · daily 8:00am'});
  click('settings-choice',{key:'frequency',value:'Weekly'});
  click('close-settings');click('select-step',{id:'trigger'});
  assert.match(root.innerHTML,/Weekly/);assert.equal(qa.agents[0].trigger,'Manual start');
  click('discard-settings');click('select-step',{id:'trigger'});assert.match(root.innerHTML,/Run for/);
});
test('Save account leads with configuration and updates its canvas summary',()=>{
  const {qa,click,root,fields}=setup();click('configured-blank');click('add-step',{name:'Save account'});
  assert.match(root.innerHTML,/If the account already exists/);
  assert.match(root.innerHTML,/data-ag="contact-save" disabled/);
  click('settings-choice',{key:'duplicates',value:'Fill missing fields'});
  assert.match(root.innerHTML,/Unsaved changes/);
  fields['#agStepName']={value:'Save account',focus(){}};fields['#agStepDescription']={value:''};
  click('save-step');assert.match(root.innerHTML,/Save to Prospects · Fill missing fields/);
  click('select-step',{id:qa.agents[0].steps[0].id});assert.match(root.innerHTML,/data-ag="contact-save" disabled/);
});
test('approval settings save without losing the stable step type',()=>{
  const {qa,click,fields,root}=setup();click('configured-blank');click('add-step',{name:'Approval'});
  fields['#agStepName']={value:'Review outreach',focus(){}};fields['#agStepDescription']={value:'Review the draft.'};
  click('settings-choice',{key:'approver',value:'Account owner'});click('save-step');
  const step=qa.agents[0].steps[0];assert.equal(step.type,'Approval');assert.equal(step.config.approver,'Account owner');
  click('select-step',{id:step.id});assert.match(root.innerHTML,/Approver/);assert.match(root.innerHTML,/If there is no response/);
});
test('all 15 templates open a workflow',()=>{
  const {qa,click}=setup();const templates=Object.values(qa.templates).flat();assert.equal(templates.length,15);
  for(const [name] of templates){click('template',{name});assert.equal(qa.agents[0].name,name);assert.ok(qa.agents[0].steps.length);}
});
test('duplicate retains content, and cancel/remove preserve adjacent steps',()=>{
  const {qa,click}=setup();qa.open(qa.agents[0]);const a=qa.agents[0],first=a.steps[0];
  click('duplicate',{id:first.id});assert.equal(a.steps.length,6);assert.notEqual(a.steps[1].id,first.id);assert.equal(a.steps[1].description,first.description);
  click('delete',{id:a.steps[1].id});click('cancel-modal');assert.equal(a.steps.length,6);
  click('delete',{id:a.steps[1].id});click('confirm-delete');assert.equal(a.steps.length,5);assert.equal(a.steps[0].id,first.id);
});
test('text changes round-trip into the canvas model',()=>{
  const {qa,fields}=setup();qa.open(qa.agents[0]);const a=qa.agents[0];
  fields['#agText']={value:qa.markdown(a).replace('model: smart','model: fast').replace(a.steps[0].description,'Changed qualification rule')};
  assert.equal(qa.saveText(),true);assert.equal(a.model,'fast');assert.equal(a.steps.length,5);assert.equal(a.steps[0].description,'Changed qualification rule');
});
test('invalid text cannot silently replace the workflow',()=>{
  const {qa,fields}=setup();qa.open(qa.agents[0]);fields['#agText']={value:'broken metadata'};
  assert.equal(qa.saveText(),false);assert.equal(qa.agents[0].steps.length,5);assert.ok(qa.state.textError);
});
test('Text is a plain-language input and applies through Savant without changing steps early',()=>{
  const {qa,click,root,api,fields}=setup();qa.open(qa.agents[0]);click('tab',{tab:'text'});
  assert.match(root.innerHTML,/SKILL.md/);assert.doesNotMatch(root.innerHTML,/id="agInstructions"/);
  click('text-instructions');assert.match(root.innerHTML,/id="agInstructions"/);
  qa.agents[0].status='Draft';const before=qa.agents[0].steps.length;let work,prompt;
  api.onPerform=fn=>{work=fn;};api.onUser=value=>{prompt=value;};
  fields['#agInstructions']={value:'Add an approval before outreach',focus(){}};
  click('apply-instructions');assert.equal(qa.state.tab,'canvas');assert.equal(prompt,'Add an approval before outreach');assert.equal(qa.agents[0].steps.length,before);
  work();assert.equal(qa.agents[0].steps.length,before+1);assert.ok(qa.agents[0].steps.some(st=>st.type==='Approval'));
  click('tab',{tab:'text'});assert.match(root.innerHTML,/<strong>Approval<\/strong>/);
  click('text-instructions');assert.match(root.innerHTML,/Add an approval before outreach/);
});
test('source edits preserve typed settings and identities when steps are renamed and reordered',()=>{
  const {qa,fields}=setup();qa.open(qa.agents[0]);const a=qa.agents[0];a.steps=[{id:'save',type:'Save account',name:'Save account',description:'Save accounts.',config:{destination:'Prospects',duplicates:'Skip existing accounts'}},{id:'approve',type:'Approval',name:'Approval',description:'Hold outreach.',config:{approver:'Account owner',timeout:'Keep waiting'}}];
  let value=qa.markdown(a);value=value.replace(/1\. Save account[\s\S]*?(?=\n## Tools)/,'1. Review outreach <!-- step:approve -->\n   Wait for review.\n2. Save account <!-- step:save -->\n   Save accounts.\n');fields['#agText']={value};assert.equal(qa.saveText(),true);
  assert.equal(a.steps[0].id,'approve');assert.equal(a.steps[0].type,'Approval');assert.equal(a.steps[0].config.approver,'Account owner');assert.equal(a.steps[1].config.duplicates,'Skip existing accounts');
  const before=JSON.stringify(a.steps);fields['#agText'].value=qa.markdown(a).replace('trigger: '+a.trigger,'trigger: Unsupported');assert.equal(qa.saveText(),false);assert.equal(JSON.stringify(a.steps),before);
});
test('Savant prompt is handled once and creates a local draft',()=>{
  const {qa,api}=setup();assert.equal(api.handlePrompt('Find hiring signals'),true);assert.equal(qa.agents[0].status,'Draft');assert.equal(qa.state.view,'builder');api.destroy();
});
test('new drafts have no fabricated run history',()=>{
  const {qa,click}=setup();click('configured-blank');assert.equal(qa.seededRuns(qa.agents[0]).length,0);
});
test('history survives agent renaming and draft reference agents remain empty',()=>{
  const {qa}=setup();const pricing=qa.agents[0],ids=qa.seededRuns(pricing).map(run=>run.id);
  pricing.name='Renamed workflow';assert.deepEqual(qa.seededRuns(pricing).map(run=>run.id),ids);
  assert.equal(qa.seededRuns(qa.agents[2]).length,0);assert.equal(qa.seededRuns(qa.agents[3]).length,0);
  assert.equal(qa.seededRuns(pricing)[0].records,312);
});
test('run history starts collapsed and opens only the selected numbered run',()=>{
  const {qa,click,root}=setup();qa.open(qa.agents[0]);click('tab',{tab:'runs'});
  const runs=qa.seededRuns(qa.agents[0]);
  assert.match(root.innerHTML,/Example #2/);assert.match(root.innerHTML,/Example #1/);
  assert.doesNotMatch(root.innerHTML,/id="agActiveRunDetails"/);
  click('run-detail',{id:runs[0].id});assert.match(root.innerHTML,/Steps in example #2/);
  click('run-detail',{id:runs[1].id});assert.match(root.innerHTML,/Steps in example #1/);
  assert.equal((root.innerHTML.match(/id="agActiveRunDetails"/g)||[]).length,1);
  click('run-detail',{id:runs[1].id});assert.doesNotMatch(root.innerHTML,/id="agActiveRunDetails"/);
});
test('run step links focus the canvas without opening the editor',()=>{
  const {qa,click,root}=setup();qa.open(qa.agents[0]);const run=qa.seededRuns(qa.agents[0])[0];
  assert.equal(run.trace[0][4],null,'ambiguous duplicate names must not produce an incorrect link');
  click('show-node',{id:run.trace[1][4]});assert.equal(qa.state.tab,'canvas');assert.equal(qa.state.selected,null);assert.doesNotMatch(root.innerHTML,/ag-contact-backdrop/);
});
test('publish requires a review decision and can be cancelled',()=>{
  const {qa,click,fields}=setup();fields['.ag-header']={insertAdjacentHTML(){}};click('configured-blank');
  click('add-step',{name:'Discover accounts'});click('contact-close');
  click('publish');assert.equal(qa.agents[0].status,'Draft');assert.equal(qa.state.publish,true);
  click('publish-cancel');assert.equal(qa.agents[0].status,'Draft');
  click('publish');click('publish-once');assert.equal(qa.agents[0].status,'Live');assert.equal(qa.agents[0].allow,'once');
  click('pause');assert.equal(qa.agents[0].status,'Paused');
});
test('opening another agent clears an unconfirmed publish review',()=>{
  const {qa,click,fields}=setup();fields['.ag-header']={insertAdjacentHTML(){}};click('configured-blank');click('publish');qa.open(qa.agents[1]);assert.equal(qa.state.publish,false);
});
test('Text exposes structured preview and source while keeping the instruction composer',()=>{
  const {qa,click,root}=setup();qa.open(qa.agents[0]);click('tab',{tab:'text'});
  assert.match(root.innerHTML,/role="tab" aria-selected="true" class="on" data-ag="text-mode" data-mode="preview"/);
  assert.match(root.innerHTML,/>Purpose</);assert.match(root.innerHTML,/>When not to act</);assert.match(root.innerHTML,/data-ag="copy-skill"/);
  assert.doesNotMatch(root.innerHTML,/data-mode="instructions"/);
  click('text-mode',{mode:'edit'});assert.match(root.innerHTML,/id="agText"/);assert.match(root.innerHTML,/Save to canvas/);
  click('text-instructions');assert.match(root.innerHTML,/Apply with Savant/);
  click('text-instructions');assert.doesNotMatch(root.innerHTML,/id="agInstructions"/);
  click('open-runs');assert.equal(qa.state.tab,'runs');
});
test('publish validation identifies incomplete steps and sample runs preserve per-step identity',()=>{
  const {qa,click,root}=setup();click('configured-blank');assert.match(qa.publishIssue(qa.agents[0]).message,/at least one/);
  click('add-step',{name:'Add to campaign'});const a=qa.agents[0],step=a.steps[0];click('contact-close');
  assert.match(qa.publishIssue(a).message,/campaign|list/);
  let run=qa.sampleRun(a);assert.equal(run.status,'Stopped');assert.equal(run.trace[0][4],step.id);assert.equal(run.trace[0][5],'Failed');
  step.config={campaign:'Outbound',list:'Demo review',verifiedOnly:true};assert.equal(qa.publishIssue(a),null);
  run=qa.sampleRun(a);assert.equal(run.status,'Completed');assert.equal(run.trace[0][4],step.id);
  a.runs.unshift(run);click('tab',{tab:'runs'});click('run-detail',{id:run.id});assert.match(root.innerHTML,/No external action was taken/);assert.match(root.innerHTML,/Show on canvas/);
});
test('sample run holds on approval and skips downstream work',()=>{
  const {qa,click}=setup();click('configured-blank');click('add-step',{name:'Approval'});click('contact-close');click('add-step',{name:'Save account'});click('contact-close');
  const run=qa.sampleRun(qa.agents[0]);assert.equal(run.status,'Awaiting approval');assert.equal(run.trace[0][5],'Awaiting approval');assert.equal(run.trace[1][5],'Skipped');
});
test('reference pricing config, summaries and example use stable matching steps',()=>{
  const {qa,click,root}=setup();const saved=JSON.stringify(qa.agents);
  click('suggested',{index:'0'});const a=qa.agents[0];
  assert.equal(a.referenceVersion,'pricing-v2');assert.equal(a.trigger,'Account changed');
  assert.equal(qa.publishIssue(a),null);
  assert.equal(a.steps[1].config.rules[0].value,'79');
  assert.equal(a.steps[2].config.persona,'Revenue leader');
  assert.equal(a.steps[4].config.holdForApproval,true);
  const sample=qa.sampleRun(a);assert.equal(sample.status,'Awaiting approval');
  assert.match(sample.trace[4][1],/Nothing enrolled or sent/);
  const example=qa.seededRuns(a)[0];assert.equal(example.status,'Example');
  assert.equal(example.trigger,a.trigger);
  assert.deepEqual(example.trace.map(row=>row[4]),a.steps.map(st=>st.id));
  a.steps[2].config.quantity=3;click('tab',{tab:'canvas'});
  assert.match(root.innerHTML,/Up to 3 per account/);
  click('tab',{tab:'text'});assert.match(root.innerHTML,/Up to 3 per account/);
  click('home');click('open',{id:a.id});assert.equal(qa.state.id,a.id);
  assert.equal(JSON.stringify(qa.agents.slice(1)),saved);
});
test('step library stays visible through planning, navigation, and a restored collapsed preference',()=>{
  const {qa,api,click,root}=setup();click('suggested',{index:'0'});
  const before=JSON.stringify(qa.agents[0]);assert.match(root.innerHTML,/aria-label=\"Node library\"/);
  assert.doesNotMatch(root.innerHTML,/ag-steps-collapsed|toggle-library/);
  api.handlePrompt('Only include US accounts');assert.match(root.innerHTML,/aria-label=\"Node library\"/);
  click('ai-undo');click('home');api.restoreViewState({view:'builder',id:qa.agents[0].id,tab:'canvas',library:false});api.render(root);
  assert.equal(qa.state.library,true);assert.match(root.innerHTML,/aria-label=\"Node library\"/);
  assert.equal(JSON.stringify(qa.agents[0]),before);
});
test('Text structured configurations round-trip and invalid JSON is rejected atomically',()=>{
  const {qa,fields}=setup();qa.open(qa.agents[0]);const a=qa.agents[0];
  fields['#agText']={value:qa.markdown(a).replace('"value":"79"','"value":"89"').replace('"visitCount":1','"visitCount":3')};
  assert.equal(qa.saveText(),true);assert.equal(a.steps[1].config.rules[0].value,'89');assert.equal(a.triggerConfig.visitCount,3);
  const before=JSON.stringify(a.steps);fields['#agText'].value=qa.markdown(a).replace('Configuration: {','Configuration: broken{');
  assert.equal(qa.saveText(),false);assert.equal(JSON.stringify(a.steps),before);
});
test('invalid saved configuration cannot retain Live status after text edits',()=>{
  const {qa,fields}=setup();qa.open(qa.agents[0]);const a=qa.agents[0];assert.equal(a.status,'Live');
  fields['#agText']={value:qa.markdown(a).replace('"campaign":"Pricing-intent fast follow"','"campaign":""')};
  assert.equal(qa.saveText(),true);assert.equal(a.status,'Draft');assert.match(qa.publishIssue(a).message,/campaign|list/);
});

test('Text preserves graph connections and rejects a cycle atomically',()=>{
  const {qa,fields}=setup();const a=qa.agents[0];qa.open(a);a.steps=[{id:'a',name:'Wait',type:'Wait',config:{duration:1,unit:'Minutes'}},{id:'b',name:'Wait',type:'Wait',config:{duration:2,unit:'Minutes'}}];a.graph={enabled:true,positions:{trigger:{x:0,y:0},a:{x:80,y:230},b:{x:160,y:460}},edges:[{from:'trigger',port:'Next',to:'a'},{from:'a',port:'Next',to:'b'}]};const graph=JSON.stringify(a.graph);fields['#agText']={value:qa.markdown(a).replace('name: '+a.name,'name: Graph review')};assert.equal(qa.saveText(),true);assert.equal(JSON.stringify(a.graph),graph);const invalid=JSON.parse(graph);invalid.edges.push({from:'b',port:'Next',to:'a'});fields['#agText'].value=qa.markdown(a).replace('graph: '+graph,'graph: '+JSON.stringify(invalid));assert.equal(qa.saveText(),false);assert.equal(JSON.stringify(a.graph),graph);
});

test('all saved defaults open graph controls without rewriting definitions',()=>{const {qa,root}=setup();for(const a of qa.agents){const before=JSON.stringify(a);qa.open(a);assert.match(root.innerHTML,/ag-graph-world/);assert.match(root.innerHTML,/data-ag="graph-source"/);assert.equal(JSON.stringify(a),before);}});
test('a stored hidden graph with custom routing never renders as a linear list',()=>{const {qa,root}=setup(),a=qa.agents[0];a.graph={enabled:false,positions:{},edges:[{from:'trigger',port:'Next',to:a.steps[1].id}]};qa.open(a);assert.match(root.innerHTML,/ag-graph-world/);assert.doesNotMatch(root.innerHTML,/class="ag-connector/);});
test('AI templates expose configured attachment cards on first open',()=>{const {qa,root,click}=setup();click('template',{name:'Account deep research'});assert.match(root.innerHTML,/ag-graph-world/);assert.match(root.innerHTML,/class="ag-ai-subnode"/);assert.match(root.innerHTML,/Sprouts AI Router/);});

test('retired saved List preference opens a draggable graph without changing data',()=>{const {qa,root}=setup(),a=qa.agents[1];a.graph={enabled:false,positions:{},edges:[{from:'trigger',port:'Next',to:a.steps[0].id},...a.steps.slice(0,-1).map((st,i)=>({from:st.id,port:'Next',to:a.steps[i+1].id}))]};const before=JSON.stringify(a);qa.open(a);assert.match(root.innerHTML,/ag-graph-world/);assert.doesNotMatch(root.innerHTML,/class="ag-connector/);assert.equal(JSON.stringify(a),before);});

test('saved cards keep unresolved approvals visible and open the correct run without rewriting the agent',()=>{
  const {qa,click,root}=setup(),a=qa.agents[0];
  const reference=qa.seededRuns(a)[0];
  a.runs=[{...reference,id:'newer-completed',example:false,status:'Completed'},{...reference,id:'pending-review',example:false,sample:true,status:'Awaiting approval'}];
  const before=JSON.stringify(a);
  click('saved-agents');
  assert.match(root.innerHTML,/Sample run awaiting approval/);
  assert.match(root.innerHTML,/data-run="pending-review"/);
  assert.doesNotMatch(root.innerHTML,/Not run yet|labelled examples? available|ag-saved-path/);
  click('saved-run',{id:a.id,run:'pending-review'});
  assert.equal(qa.state.id,a.id);
  assert.equal(qa.state.tab,'runs');
  assert.equal(qa.state.run,'pending-review');
  assert.match(root.innerHTML,/Execution details/);
  assert.equal(JSON.stringify(a),before);
});

test('saved card attention uses actual local runs, clears after success, and never treats reference examples as failures',()=>{
  const {qa,click,root}=setup(),a=qa.agents[0],reference=qa.seededRuns(a)[0];
  a.runs=[{...reference,id:'stopped-sample',example:false,status:'Stopped'}];
  click('saved-agents');
  assert.match(root.innerHTML,/Last sample run: stopped/);
  a.runs.unshift({...reference,id:'completed-sample',example:false,status:'Completed'});
  a.runHistory=[{...reference,status:'Warning'}];
  click('saved-agents');
  assert.doesNotMatch(root.innerHTML,/class="ag-saved-attention"/);
  a.runs=[];
  click('saved-agents');
  assert.doesNotMatch(root.innerHTML,/class="ag-saved-attention"/);
});

test('Enter in the home composer uses the same conversational builder as Create',()=>{
 const {qa,api,fields,key}=setup();let work,prompt;api.onPerform=fn=>work=fn;api.onUser=value=>prompt=value;
 const input={id:'agPrompt',value:'Webhook, enrich contacts',dataset:{},closest:()=>null};fields['#agPrompt']=input;
 key({target:input,key:'Enter',preventDefault(){}});assert.equal(prompt,input.value);assert.equal(qa.agents[0].steps.length,0);work();assert.ok(qa.agents[0].steps.some(st=>st.type==='Enrich contact'));assert.equal(qa.agents[0].pendingPlan,undefined);
});
