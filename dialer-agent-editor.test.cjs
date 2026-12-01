const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const model=require('./dialer-model.js');

function editor(){
  const events={},notices=[],saved=[];
  const root={isConnected:true,dataset:{},innerHTML:'',addEventListener:(name,fn)=>events[name]=fn,querySelector:()=>({removeAttribute(){},toggleAttribute(){},focus(){}})};
  const settings={agents:model.defaultAgents()};
  const host={SproutsDialerModel:model,SproutsCampaigns:{dialerSettings:()=>settings,updateDialerSettings(action,agent){saved.push(structuredClone(agent));settings.agents[0].draft=structuredClone(agent);return {saved:true};}}};
  vm.runInNewContext(fs.readFileSync(__dirname+'/dialer-settings.js','utf8'),{window:host,structuredClone,ic:()=>'',goModule(){},toast:text=>notices.push(text),document:{getElementById:()=>({firstElementChild:root})}});
  const click=dataset=>{const target={dataset,disabled:false,hasAttribute:name=>name==='data-ds-topic'?dataset.dsTopic!==undefined:name==='data-ds-group'?dataset.dsGroup!==undefined:false};events.click({target:{closest:()=>target}});};
  const input=(dataset,value,type='text')=>events.input({target:{dataset,value,type,checked:type==='checkbox'?!!value:undefined,matches:()=>false,hasAttribute:name=>name==='data-ds-instruction'&&dataset.dsInstruction!==undefined}});
  const change=(dataset,value)=>events.change({target:{dataset,value,type:'select-one',matches:()=>false}});
  host.SproutsDialerSettings.openAgent(settings.agents[0].id);
  return {root,settings,saved,notices,click,input,change,host};
}

test('instruction topics and new personalization remain separate from the published agent and survive reopening the draft',()=>{
  const view=editor(),published=structuredClone(view.settings.agents[0]);
  view.input({dsInstruction:'0'},'Keep this identity instruction.');
  view.click({dsTopic:'1'});view.input({dsInstruction:'1'},'Keep this speaking instruction.');
  view.click({dsTopic:'0'});assert.match(view.root.innerHTML,/Keep this identity instruction\./);
  view.input({dsPlaceholderDraft:'name'},'customer_name');
  view.input({dsPlaceholderDraft:'source'},'csv');
  view.input({dsPlaceholderDraft:'defaultValue'},'there');
  view.click({ds:'add-placeholder'});
  view.click({dsGroup:'1'});view.click({dsGroup:'0'});
  view.click({ds:'save-agent'});
  const draft=view.saved[0];
  assert.equal(draft.instructions[0],'Keep this identity instruction.');
  assert.equal(draft.instructions[1],'Keep this speaking instruction.');
  assert.deepEqual(draft.personalization.at(-1),{name:'customer_name',source:'csv',defaultValue:'there'});
  assert.deepEqual(view.settings.agents[0].personalization,published.personalization);
  assert.equal(view.settings.agents[0].version,published.version);
  view.host.SproutsDialerSettings.openAgent(published.id);
  assert.match(view.root.innerHTML,/customer_name/);assert.match(view.root.innerHTML,/value="there"/);
});

test('duplicate and invalid placeholders are rejected and removal is saved with the draft',()=>{
  const view=editor();
  for(const name of ['prospect_name','invalid name']){
    view.input({dsPlaceholderDraft:'name'},name);view.click({ds:'add-placeholder'});
  }
  assert.match(view.notices[0],/already exists/);assert.match(view.notices[1],/letters, numbers and underscores/);
  view.click({ds:'remove-placeholder',index:'1'});view.click({ds:'save-agent'});
  assert.deepEqual(view.saved[0].personalization.map(row=>row.name),['prospect_name']);
  const defaults=model.defaultAgents();defaults[0].personalization[0].name='Edited';
  assert.equal(model.defaultAgents()[0].personalization[0].name,'prospect_name');
  assert.equal(defaults[1].personalization[0].name,'prospect_name');
});

test('ambience volume appears only with ambience enabled and its numeric draft value survives section changes',()=>{
  const view=editor();view.click({dsGroup:'1'});
  assert.match(view.root.innerHTML,/<h2>Voice and engine<\/h2>/);
  assert.doesNotMatch(view.root.innerHTML,/type="range"|Conversations per day/);
  view.change({dsField:'agent:ambience'},'Office');
  assert.match(view.root.innerHTML,/<input type="range" min="0" max="36" step="1"[^>]*value="18"/);
  view.input({dsField:'agent:ambienceVolume'},'0','range');
  view.click({dsGroup:'2'});view.click({dsGroup:'1'});
  assert.match(view.root.innerHTML,/<input type="range"[^>]*value="0"/);
  view.change({dsField:'agent:ambience'},'Off');
  assert.doesNotMatch(view.root.innerHTML,/type="range"/);
  view.change({dsField:'agent:ambience'},'Call centre');
  assert.match(view.root.innerHTML,/<input type="range"[^>]*value="0"/);
  view.input({dsField:'agent:ambienceVolume'},'36','range');view.click({ds:'save-agent'});
  assert.equal(view.saved.at(-1).ambienceVolume,36);
  assert.equal(typeof view.saved.at(-1).ambienceVolume,'number');
  assert.equal(view.settings.agents[0].ambience,'Off');
  view.host.SproutsDialerSettings.openAgent(view.settings.agents[0].id);view.click({dsGroup:'1'});
  assert.match(view.root.innerHTML,/<input type="range"[^>]*value="36"/);
});

test('behavior toggles belong below Instructions and their draft values survive topic and section changes',()=>{
  const view=editor(),published=structuredClone(view.settings.agents[0]);
  const basics=view.root.innerHTML.match(/<section[^>]*aria-labelledby="ds-basics-title"[^>]*>([^]*?)<\/section>/)[1];
  const instructions=view.root.innerHTML.match(/<section[^>]*aria-labelledby="ds-instructions-title"[^>]*>([^]*?)<\/section>/)[1];
  assert.doesNotMatch(basics,/agent:onTopic|agent:greeting/);
  assert.match(instructions,/<\/textarea>[^]*ds-instruction-settings[^]*agent:onTopic[^]*agent:greeting/);
  assert.match(instructions,/Wait for the person to say hello/);
  assert.doesNotMatch(view.root.innerHTML,/Finish the greeting before interruptions/);
  view.input({dsField:'agent:onTopic'},false,'checkbox');
  view.input({dsField:'agent:greeting'},false,'checkbox');
  view.click({dsTopic:'3'});view.input({dsInstruction:'3'},'Keep this custom call flow.');
  view.click({dsGroup:'3'});view.click({dsGroup:'0'});view.click({ds:'save-agent'});
  assert.equal(view.saved.at(-1).onTopic,false);assert.equal(view.saved.at(-1).greeting,false);
  assert.equal(view.saved.at(-1).instructions[3],'Keep this custom call flow.');
  assert.equal(view.settings.agents[0].greeting,published.greeting);
  assert.equal(view.settings.agents[0].onTopic,published.onTopic);
});

test('hang-up chips toggle their own sentences, preserve custom paragraphs and survive draft reopening',()=>{
  const view=editor(),published=structuredClone(view.settings.agents[0]);
  const custom='Confirm the next step.\n\nKeep the goodbye short.';
  view.click({dsGroup:'3'});view.input({dsField:'agent:ending'},custom);
  const snippets=[
    ['caller-stop','End the call if the caller asks to stop or wants to hang up.'],
    ['goal-reached','End the call once the goal is reached and the next step is confirmed.'],
    ['wrong-person','End the call if you reach the wrong person and they cannot direct you to the right contact.'],
    ['no-response','End the call if the person does not respond after a brief check-in.'],
    ['voicemail','End the call when voicemail is detected.'],
    ['caller-key','End the call when the caller presses a key.']
  ];
  for(const [id,text] of snippets){
    view.click({ds:'toggle-ending-rule',dsEndingRule:id});
    assert.ok(view.root.innerHTML.includes(custom+' '+text));
    assert.match(view.root.innerHTML,new RegExp('data-ds-ending-rule="'+id+'" aria-pressed="true"'));
    view.click({ds:'toggle-ending-rule',dsEndingRule:id});
    assert.ok(view.root.innerHTML.includes('>'+custom+'</textarea>'));
    assert.match(view.root.innerHTML,new RegExp('data-ds-ending-rule="'+id+'" aria-pressed="false"'));
  }
  view.click({ds:'toggle-ending-rule',dsEndingRule:'caller-stop'});
  view.click({ds:'toggle-ending-rule',dsEndingRule:'no-response'});
  view.click({ds:'save-agent'});
  assert.equal(view.saved.at(-1).ending,custom+' '+snippets[0][1]+' '+snippets[3][1]);
  assert.equal(view.settings.agents[0].ending,published.ending);
  view.host.SproutsDialerSettings.openAgent(published.id);view.click({dsGroup:'3'});
  assert.match(view.root.innerHTML,/data-ds-ending-rule="caller-stop" aria-pressed="true"/);
  assert.match(view.root.innerHTML,/data-ds-ending-rule="no-response" aria-pressed="true"/);
  view.input({dsField:'agent:ending'},'Only end after confirming the meeting time.');
  view.click({dsGroup:'0'});view.click({dsGroup:'3'});
  assert.doesNotMatch(view.root.innerHTML,/data-ds-ending-rule="[^"]+" aria-pressed="true"/);
  view.click({ds:'toggle-ending-rule',dsEndingRule:'caller-stop'});
  view.click({ds:'save-agent'});
  assert.equal(view.saved.at(-1).ending,'Only end after confirming the meeting time. '+snippets[0][1]);
});


test('stop, voicemail and keypress use Quick add pills without duplicate switches',()=>{
  const view=editor();view.click({dsGroup:'3'});
  assert.doesNotMatch(view.root.innerHTML,/data-ds-field="agent:(?:voicemail|stop|keyStop)"/);
  assert.match(view.root.innerHTML,/data-ds-field="agent:silence"/);
  assert.match(view.root.innerHTML,/data-ds-field="agent:maxLength"/);
  view.click({ds:'toggle-ending-rule',dsEndingRule:'voicemail'});
  view.click({ds:'toggle-ending-rule',dsEndingRule:'caller-key'});view.click({ds:'save-agent'});
  assert.match(view.saved.at(-1).ending,/End the call when voicemail is detected\./);
  assert.match(view.saved.at(-1).ending,/End the call when the caller presses a key\./);
  view.host.SproutsDialerSettings.openAgent(view.settings.agents[0].id);view.click({dsGroup:'3'});
  assert.match(view.root.innerHTML,/data-ds-ending-rule="voicemail" aria-pressed="true"/);
  assert.match(view.root.innerHTML,/data-ds-ending-rule="caller-key" aria-pressed="true"/);
});
