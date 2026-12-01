const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const model=require('./dialer-model.js');

function setup({mode='Autopilot',saved={},people=[]}={}){
  const listeners={},host={SproutsDialerModel:model,SproutsProfile:{get:()=>({email:'manager@example.test'})},addEventListener(){}};
  const document={addEventListener(type,listener){(listeners[type]||=[]).push(listener);},querySelector:()=>null,getElementById:()=>null};
  vm.runInNewContext(fs.readFileSync(__dirname+'/campaigns-call-panel.js','utf8'),{window:host,document,queueMicrotask(){}});
  const records=model.defaultAgents(),rules={numbers:[{number:'+1 415 555 0100',status:'Connected',location:'San Francisco'}],calling:{countries:['United States']},publishedAgentRecords:records,publishedAgents:records.map(agent=>agent.name+' · v'+agent.version)};
  const step={id:'call',options:{callMode:mode,callPanel:{mode,agent:rules.publishedAgents[0],agentId:records[0].id,...saved}},body:''};
  let html='',writes=0,synced=null;
  const context={campaign:{id:'picker',steps:[step],status:'Draft',settings:{days:['Mon','Tue'],start:'09:00',end:'17:00',timezone:'Recipient timezone'}},step,people,rules,editable:true,E:value=>String(value??''),icon:name=>`<svg data-icon="${name}"></svg>`,identity:'',label:'Step 1 · Day 1',checks:()=>[],persist(value){step.options.callPanel=structuredClone(value);writes++;return true;},syncStudio(value){synced=structuredClone(value);return true;},refresh(){html=host.SproutsCallPanel.render(context);}};
  context.refresh();
  function click(action,dataset={}){
    const target={dataset:{callAction:action,...dataset},disabled:false,closest(selector){
      if(selector==='[data-call-action]')return this;
      if(selector==='.cp-call-panel,.cp-call-team-menu')return {};
      if(selector==='.cp-call-agent-picker,.cp-call-agent-menu'&&action.startsWith('agent-'))return {};
      return null;
    }};
    for(const listener of listeners.click||[])listener({target});
  }
  click('setup');
  return {step,records,rules,click,get html(){return html;},get writes(){return writes;},get synced(){return synced;}};
}

test('the custom agent picker saves one agent and its matching identity when switching choices',()=>{
  const view=setup();
  assert.match(view.html,/role="combobox"[^>]*aria-labelledby="cpCallAgentLabel"/);
  assert.doesNotMatch(view.html,/data-call-field="agent"|aria-multiselectable/);
  view.click('agent-picker');
  assert.match(view.html,/role="combobox"[^>]*aria-expanded="true"/);
  view.click('agent-choice',{value:view.rules.publishedAgents[2]});
  assert.equal(view.step.options.callPanel.agentId,view.records[2].id);
  assert.equal(view.step.options.callPanel.agent,view.rules.publishedAgents[2]);
  assert.equal(view.step.options.callPanel.ready,false);
  assert.equal((view.html.match(/role="option" aria-selected="true"/g)||[]).length,1);
  assert.match(view.html,/role="combobox"[^>]*aria-expanded="false"/);
  const before=view.writes;view.click('agent-choice',{value:'Unavailable agent'});assert.equal(view.writes,before);
  view.click('agent-choice',{value:view.rules.publishedAgents[1]});
  assert.equal(view.step.options.callPanel.agentId,view.records[1].id);
  assert.equal((view.html.match(/role="option" aria-selected="true"/g)||[]).length,1);
});

test('calendar connection and disconnection retain the selected agent and move Disconnect into the heading',()=>{
  const view=setup();
  assert.match(view.html,/assets\/settings\/providers\/google.png/);
  assert.match(view.html,/assets\/connectors\/outlook.svg/);
  view.click('calendar',{provider:'Outlook'});
  assert.equal(view.step.options.callPanel.calendar,'manager@example.test');
  assert.equal(view.step.options.callPanel.provider,'Outlook');
  assert.match(view.html,/Calendar connected<\/h4><button[^>]*data-call-action="disconnect"/);
  assert.doesNotMatch(view.html,/cp-call-tag[^>]*>Connected/);
  view.click('disconnect');
  assert.equal(view.step.options.callPanel.calendar,'');
  assert.equal(view.step.options.callPanel.agentId,view.records[0].id);
  assert.match(view.html,/Connect Google Calendar/);
});

const fallbackPeople=[
  {id:'ai',name:'Eligible contact',phone:'+1 415 555 0111',country:'United States',restriction:''},
  {id:'live-1',name:'Moved contact one',phone:'+91 98450 22190',country:'India',restriction:'region'},
  {id:'live-2',name:'Moved contact two',phone:'+49 30 5550 0105',country:'Germany',restriction:'region'},
  {id:'blocked',name:'Blocked contact',phone:'+1 415 555 0112',country:'United States',restriction:'dnc'}
];
const fallbackSaved={calendar:'owner@example.test',countryAction:'live',dncReviewed:true,queue:'',liveFrom:'',opener:'',ask:'',close:''};
const setupBody=html=>html.match(/<div class="cp-editor-body cp-call-scroll"[^>]*>([\s\S]*?)<p class="cp-call-error"/)[1];

test('Autopilot step four reuses the exact Live Assist BDR setup and requires a selected BDR',()=>{
  const live=setup({mode:'Live Assist'}),auto=setup({saved:fallbackSaved,people:fallbackPeople});
  auto.click('navigate',{stage:'numbers'});auto.click('apply');
  assert.match(auto.html,/aria-current="step"><span>4<\/span>Live Assist/);
  assert.equal(setupBody(auto.html),setupBody(live.html));
  assert.doesNotMatch(setupBody(auto.html),/Call script|BDR queue|Calling from|Preview in Whisper|data-call-field/);
  assert.match(auto.html,/data-call-action="save-fallback" disabled/);
  auto.click('save-fallback');assert.equal(auto.synced,null);
  auto.click('team-picker');assert.match(auto.html,/aria-multiselectable="true"/);
  auto.click('assignee',{id:'ananya'});
  assert.doesNotMatch(auto.html,/data-call-action="save-fallback" disabled/);
  auto.click('assignee',{id:'ananya'});
  assert.match(auto.html,/data-call-action="save-fallback" disabled/);
});

test('saving fallback setup assigns only moved contacts, retains the number check and reaches launch',()=>{
  const view=setup({saved:fallbackSaved,people:fallbackPeople});
  view.click('navigate',{stage:'numbers'});view.click('apply');
  const checked=view.step.options.callPanel.checkedAgainst;
  view.click('assignee',{id:'ananya'});view.click('assignee',{id:'marcus'});
  view.click('save-fallback');
  const saved=view.step.options.callPanel;
  assert.deepEqual(Object.keys(saved.assignments).sort(),['live-1','live-2']);
  assert.deepEqual(Object.values(saved.assignments).sort(),['ananya','marcus']);
  assert.equal(saved.checkedAgainst,checked);
  assert.equal(saved.decisions['live-1'].action,'live');assert.equal(saved.decisions.blocked.action,'skip');
  assert.equal(saved.ready,true);assert.equal(saved.liveSetupVersion,2);
  assert.deepEqual(view.synced.assignments,saved.assignments);
  assert.match(view.html,/aria-current="step"><span>5<\/span>Launch/);
  assert.match(view.html,/Ananya R\., Marcus L\.<small>2 contacts assigned/);
  view.click('back',{stage:'fallback'});
  assert.match(view.html,/Ananya R\./);assert.match(view.html,/Marcus L\./);
  view.click('save-fallback');assert.deepEqual(view.step.options.callPanel.assignments,saved.assignments);
});
