const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const classificationContext=vm.createContext({});
vm.runInContext(fs.readFileSync('savant-panel.js','utf8'),classificationContext);
const sqClassify=classificationContext.sqClassify;
test('capability questions are conversational in either phrasing',()=>{
  for(const q of ['What can you do here?','What can I do here?','Help me understand this screen'])assert.equal(sqClassify(q),'help');
});
test('unknown and explanatory requests never become account searches',()=>{
  for(const q of ['What is Stripe?','Explain this view','Why did this fail?','Write a poem','What do these companies do?'])assert.equal(sqClassify(q),'question');
});
test('explicit entity searches remain available',()=>{
  for(const q of ['Find fintech companies','Show contacts at Stripe','Search for accounts in India','FinTech companies in the US hiring RevOps'])assert.equal(sqClassify(q),'search');
});
test('help answers preserve workspace and filters',()=>{
  const calls=[],S={module:'discover',view:'landing',chips:[{dim:'stage',v:'Series B'}]};
  const c=vm.createContext({S,pushUser:q=>calls.push(q),pushSavant:q=>calls.push(q),esc:x=>x});
  vm.runInContext(fs.readFileSync('savant-panel.js','utf8'),c);
  assert.equal(vm.runInContext("sqConversation('What can you do here?')",c),true);
  assert.equal(S.module,'discover');assert.equal(S.view,'landing');assert.equal(S.chips.length,1);assert.match(calls[1],/Global Search/);
});
test('cancelled deferred work cannot execute its callback',()=>{
  const html=fs.readFileSync('index.html','utf8');
  const fn=html.slice(html.indexOf('function thinkThen('),html.indexOf('/* savant actions'));
  const timers=[],c=vm.createContext({sqGeneration:0,sqWorking:false,sqComposerState(){},$msgs:()=>({insertAdjacentHTML(){}}),savantThinkingMarkup(){},setSavantOrbState(){},startSavantElapsed(){},scrollSv(){},SAVANT_DEMO:{thinkStep:10,thinkSettle:10},setInterval(){},clearInterval(){},setTimeout:f=>timers.push(f),settleSavantThinking(){},Date,orbState:'idle',ran:false});
  vm.runInContext(fn+";thinkThen(()=>{ran=true},['Prepare']);sqGeneration++;",c);timers.forEach(f=>f());assert.equal(c.ran,false);
});
test('HTML entry points remain identical',()=>assert.equal(fs.readFileSync('index.html','utf8'),fs.readFileSync('discover-prototype-v2.html','utf8')));
test('saving a chat retains sessions created in another tab',()=>{
  const key='sprouts-savant-review-sessions-v1';
  const older={id:'11111111-1111-4111-8111-111111111111',title:'Earlier chat',html:'<p>Earlier</p>',updatedAt:1};
  const current={id:'22222222-2222-4222-8222-222222222222',title:'Current chat',html:'<p>Current</p>',updatedAt:2};
  const stored={[key]:JSON.stringify([older])};
  const S={sessions:[current],activeSessionId:current.id};
  const c=vm.createContext({S,localStorage:{getItem:k=>stored[k],setItem:(k,v)=>stored[k]=v},sessionStorage:{setItem:(k,v)=>stored[k]=v}});
  vm.runInContext(fs.readFileSync('savant-panel.js','utf8'),c);c.sqPersist();
  assert.equal(JSON.parse(stored[key]).length,2);assert.equal(stored[key+'-active'],current.id);
});
