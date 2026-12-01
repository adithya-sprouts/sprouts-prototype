const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const knowledge=require('./dialer-knowledge.js');
const model=require('./dialer-model.js');

test('knowledge defaults keep legacy file access and isolate every agent’s draft state',()=>{
  const a=model.defaultAgents()[0],b=model.defaultAgents()[1];
  assert.equal(knowledge.available(a).length,8);assert.equal(knowledge.config(a).fileIds.length,6);
  knowledge.selectFile(a,'product');knowledge.config(a).sources.drive.scope='Only approved cases';
  assert.equal(knowledge.config(b).fileIds.length,6);
  assert.equal(knowledge.config(b).sources.drive.scope,'Sales enablement · Customer proof');
  assert.deepEqual(knowledge.config({knowledge:false}).fileIds,[]);
});
test('document picker stages selections and uploads until they are connected',()=>{
  const agent=model.defaultAgents()[0],before=structuredClone(knowledge.config(agent)),picker=knowledge.createPicker(agent);
  assert.equal(picker.toggle('product'),false);
  assert.equal(picker.toggle('security'),true);
  picker.upload([{name:'New FAQ.md',size:1024,lastModified:123}]);
  assert.deepEqual(knowledge.config(agent),before);
  assert.equal(picker.selected.size,2);
  assert.equal(picker.commit(),2);
  assert.ok(knowledge.config(agent).fileIds.includes('security'));
  assert.equal(knowledge.config(agent).uploads.length,1);
  assert.equal(picker.commit(),0);
});
test('cancelled selections do not alter the agent and disconnected documents remain available to reconnect',()=>{
  const agent=model.defaultAgents()[0],before=structuredClone(knowledge.config(agent));
  const cancelled=knowledge.createPicker(agent);cancelled.toggle('demo');cancelled.upload([{name:'Cancelled.pdf',size:2000}]);
  assert.deepEqual(knowledge.config(agent),before);
  assert.equal(knowledge.removeFile(agent,'product'),true);
  assert.equal(knowledge.removeFile(agent,'product'),false);
  assert.ok(knowledge.available(agent).some(file=>file.id==='product'));
  const picker=knowledge.createPicker(agent);picker.toggle('product');picker.commit();
  assert.ok(knowledge.config(agent).fileIds.includes('product'));
});
test('file uploads store metadata only, reject unsupported or large files and avoid duplicates',()=>{
  const agent=model.defaultAgents()[0],file={name:'Sales FAQ.md',size:1024,lastModified:123};
  assert.equal(knowledge.addUploads(agent,[file,{name:'run.exe',size:20},{name:'large.pdf',size:21*1024*1024}]).length,1);
  assert.equal(knowledge.addUploads(agent,[file]).length,0);
  const uploaded=knowledge.available(agent).at(-1);assert.equal(uploaded.name,'Sales FAQ.md');
  assert.equal(uploaded.size,'1 KB');assert.ok(knowledge.config(agent).fileIds.includes(uploaded.id));
  assert.equal(Object.hasOwn(uploaded,'content'),false);
});
test('knowledge selections and connections save in the draft while the published agent stays unchanged',()=>{
  const events={},saved=[],notices=[],settings={agents:model.defaultAgents()},published=structuredClone(settings.agents[0]);
  const root={isConnected:true,dataset:{},innerHTML:'',addEventListener:(type,fn)=>events[type]=fn,querySelector:()=>({removeAttribute(){},focus(){}})};
  const host={SproutsDialerModel:model,SproutsCheckbox:{render:(label,on,partial,attrs)=>`<button aria-label="${label}" aria-checked="${on}" ${attrs}></button>`},SproutsCampaigns:{dialerSettings:()=>settings,updateDialerSettings(action,agent){saved.push(structuredClone(agent));settings.agents[0].draft=structuredClone(agent);return {saved:true};}}};
  const context={window:host,structuredClone,ic:()=>'',CSS:{escape:v=>v},goModule(){},toast:text=>notices.push(text),document:{getElementById:()=>({firstElementChild:root})}};
  vm.createContext(context);vm.runInContext(fs.readFileSync(__dirname+'/dialer-knowledge.js','utf8'),context);vm.runInContext(fs.readFileSync(__dirname+'/dialer-settings.js','utf8'),context);
  const click=dataset=>{const target={dataset,disabled:false,hasAttribute:name=>({'data-ds-group':'dsGroup','data-kb-file':'kbFile'})[name] in dataset};events.click({target:{closest:()=>target}});};
  host.SproutsDialerSettings.openAgent(published.id);click({dsGroup:'2'});
  assert.match(root.innerHTML,/Connected sources/);assert.doesNotMatch(root.innerHTML,/pze-kb-source-grid|>Content library</);
  click({kb:'remove',file:'product'});click({ds:'save-agent'});
  assert.equal(saved[0].knowledgeConfig.fileIds.includes('product'),false);
  assert.deepEqual(settings.agents[0].knowledgeConfig,published.knowledgeConfig);
  assert.equal(settings.agents[0].version,published.version);
  host.SproutsDialerSettings.openAgent(published.id);click({dsGroup:'2'});
  assert.match(root.innerHTML,/5 documents/);
  const before=saved.length;
  events.input({target:{dataset:{},value:'does not exist',matches:()=>false,hasAttribute:name=>name==='data-kb-search'}});
  assert.match(root.innerHTML,/No documents match your search/);assert.equal(saved.length,before);
});

test('search editing keeps its caret and stays transient',()=>{
  const flags=[],selections=[],input={focus(){},setSelectionRange:(...range)=>selections.push(range)};
  const host={};const context={window:host};vm.runInNewContext(fs.readFileSync(__dirname+'/dialer-knowledge.js','utf8'),context);
  const view=host.SproutsAgentKnowledge.create({getAgent:()=>({}),getRoot:()=>({querySelector:()=>input}),onChange:flag=>flags.push(flag),notify(){}});
  view.search({value:'product guide',selectionStart:7,selectionEnd:12,hasAttribute:()=>true});
  assert.deepEqual(flags,[false]);assert.deepEqual(selections,[[7,12]]);
});

test('leaving the editor closes a source dialog and rejects stale upload events',()=>{
  const host={SproutsCheckbox:{render:()=>''}},events={},agent=model.defaultAgents()[0],root={isConnected:true,querySelector:()=>null};
  let observerCallback,disconnected=false,closed=0;
  const dialog={isConnected:true,innerHTML:'',setAttribute(){},querySelector:()=>null,addEventListener:(type,fn)=>events[type]=fn,showModal(){},close(){closed++;events.close?.();},remove(){this.isConnected=false;}};
  host.MutationObserver=class{constructor(fn){observerCallback=fn;}observe(){}disconnect(){disconnected=true;}};
  const context={window:host,document:{createElement:()=>dialog,body:{append(){}},getElementById:()=>({})},ic:()=>''};
  vm.runInNewContext(fs.readFileSync(__dirname+'/dialer-knowledge.js','utf8'),context);
  const view=host.SproutsAgentKnowledge.create({getAgent:()=>agent,getRoot:()=>root,onChange(){throw Error('Detached editor must not change');},notify(){}});
  view.click({hasAttribute:()=>false,dataset:{kb:'sources'}});
  root.isConnected=false;
  events.change({target:{matches:()=>true,files:[{name:'Should not save.pdf',size:1024}]}});
  assert.equal(host.SproutsAgentKnowledge.config(agent).uploads.length,0);assert.equal(closed,1);
  assert.equal(disconnected,true);assert.equal(dialog.isConnected,false);
  root.isConnected=true;dialog.isConnected=true;view.click({hasAttribute:()=>false,dataset:{kb:'sources'}});
  root.isConnected=false;observerCallback();assert.equal(closed,2);assert.equal(dialog.isConnected,false);
});
