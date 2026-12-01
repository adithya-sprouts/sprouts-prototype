import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const routeSource=read('./intelligence-lab/ai-02-navigation.js');
function harness(href='https://example.test/intelligence-lab/index.html#briefing',parent){
  const nodes=[],listeners={},documentListeners={},historyCalls=[];let writes=0;
  class Node{
    constructor(){this.id='';this.dataset={};this.hidden=false;this.inert=false;this.html='';this.frames=[];const classes=new Set();this.classList={add:n=>classes.add(n),remove:n=>classes.delete(n),contains:n=>classes.has(n)};}
    set innerHTML(value){
      this.frames.forEach(frame=>frame.isConnected=false);this.frames=[];this.html=value;writes++;
      if(value.includes('<iframe')||value==='SOURCE Philips people'){
        const dataset={runtimeMounted:'true'};
        for(const [attribute,key] of [['data-ai02-workspace','ai02Workspace'],['data-ai02-subview','ai02Subview'],['data-people-subview','peopleSubview']]){const match=value.match(new RegExp(attribute+'="([^"]+)"'));if(match)dataset[key]=match[1];}
        const win={renders:0,paperAISetPeople(sub){this.people=sub;this.renders++;},paperAISetOpportunity(sub){this.opportunity=sub;this.renders++;},paperAISetTab(){},initializeIntelligenceWorkspace(options){this.people=options.people;this.opportunity=options.opportunity;this.renders++;}};
        this.frames.push({id:'native-people',isConnected:true,hidden:false,dataset,contentDocument:{},contentWindow:win,closest(){return this.hidden?{}:null;}});
      }
    }get innerHTML(){return this.html;}
    contains(node){return this.frames.includes(node);}
    querySelectorAll(selector){return selector==='iframe#native-people'?this.frames.filter(frame=>frame.id==='native-people'):selector==='iframe'?this.frames:[];}
    querySelector(selector){return selector==='#native-people'?this.frames.find(frame=>frame.id==='native-people'):null;}
    removeAttribute(name){if(name==='id')this.id='';}
    after(node){nodes.splice(nodes.indexOf(this)+1,0,node);}
    remove(){nodes.splice(nodes.indexOf(this),1);}
  }
  const view=new Node();view.id='view';nodes.push(view);const navigation=new Node();
  const location={href};Object.defineProperty(location,'hash',{get(){return new URL(this.href).hash;}});
  const document={body:{dataset:{}},querySelector:s=>s==='#view'?nodes.find(n=>n.id==='view'):s==='#navigation'?navigation:null,querySelectorAll:()=>[],createElement:()=>new Node(),addEventListener:(name,fn)=>documentListeners[name]=fn};
  const state={view:'briefing',tab:'',query:'',limit:12};
  const ctx={URL,Set,Map,Object,JSON,location,document,state,head:title=>`heading:${title}`,esc:String,completeIntelligenceWorkspace(){},mountNativePeople(){},intelligenceNavigationEnabled:true,
    intelligenceCompanyCatalog:{accounts:[{name:'Philips'},{name:'Stripe'}]},
    render(view,initial){state.view=view;state.tab=initial||'';state.query='';document.querySelector('#view').innerHTML=`SOURCE Philips ${view}`;},
    unifyIntelligenceContent(view){const root=document.querySelector('#view');root.dataset.companyView=view;root.classList.add('company-workspace');},
    syncIntelligenceCompany(name){ctx.chromeCompany=name;},
    history:Object.fromEntries(['pushState','replaceState'].map(method=>[method,(_state,_title,url)=>{location.href=new URL(url,location.href).href;historyCalls.push({method,url:location.href});}])),
    addEventListener:(name,fn)=>listeners[name]=fn,scrollTo(){}};
  ctx.window=ctx;ctx.parent=parent;vm.runInNewContext(routeSource,ctx);
  return {ctx,nodes,location,listeners,documentListeners,historyCalls,state,get root(){return document.querySelector('#view');},get writes(){return writes;}};
}
test('initial route renders once without an intermediate briefing',()=>{
  const h=harness('https://example.test/intelligence-lab/index.html#dna');
  assert.equal(h.root.innerHTML,'SOURCE Philips dna');assert.equal(h.writes,2); // content + navigation
  assert.equal(h.ctx.intelligenceActiveView(),'dna');assert.equal(h.historyCalls.length,0);
});
test('embedded Philips briefing renders directly without creating a runtime iframe',()=>{
  let mounts=0,disposals=0,navigate;
  const parent={SproutsDirectBriefing:{mount(_host,callback){mounts++;navigate=callback;return()=>disposals++;}}};
  const h=harness(undefined,parent);
  assert.equal(mounts,1);assert.equal(h.root.frames.length,0);
  assert.match(h.root.innerHTML,/class="direct-briefing"/);assert.doesNotMatch(h.root.innerHTML,/iframe|Loading/);
  h.listeners.popstate();h.listeners.hashchange();h.ctx.render('briefing');
  assert.equal(mounts,1);assert.equal(disposals,0);
  navigate('signals');assert.equal(disposals,1);assert.equal(h.root.frames.length,1);
  h.ctx.render('briefing');assert.equal(mounts,2);assert.equal(h.root.frames.length,0);
  h.ctx.disposeIntelligenceBriefing();h.ctx.disposeIntelligenceBriefing();assert.equal(disposals,2);
});
test('direct briefing is Philips-only and standalone retains the source fallback',()=>{
  let mounts=0;
  const parent={SproutsDirectBriefing:{mount(){mounts++;return()=>{};}}};
  const h=harness('https://example.test/intelligence-lab/index.html?company=Stripe#briefing',parent);
  assert.equal(mounts,0);assert.match(h.root.innerHTML,/data-account="Stripe"/);
  h.ctx.renderIntelligenceAccount('Philips');assert.equal(mounts,1);
  h.ctx.renderIntelligenceAccount('Stripe');assert.equal(mounts,1);
  const standalone=harness();assert.match(standalone.root.innerHTML,/data-ai02-workspace="briefing"/);
});
test('same route replay preserves the live root and performs no render',()=>{
  const h=harness(),root=h.root,writes=h.writes;
  h.listeners.popstate();h.listeners.hashchange();h.ctx.render('briefing');
  assert.equal(h.root,root);assert.equal(h.writes,writes);assert.equal(h.historyCalls.length,0);
});
test('reviewed Competition mounts only for Philips and disposes across account routes',()=>{
  const h=harness();let mounts=0,disposals=0;
  h.ctx.mountPhilipsCompetition=root=>{mounts++;root.innerHTML='REVIEWED COMPETITION';return()=>disposals++;};
  h.ctx.render('competition');
  assert.equal(mounts,1);assert.equal(h.root.innerHTML,'REVIEWED COMPETITION');assert.equal(h.root.frames.length,0);
  assert.equal(h.root.dataset.routeCompany,'Philips');assert.equal(h.root.dataset.routeView,'competition');
  h.ctx.render('competition');h.listeners.popstate();h.listeners.hashchange();
  assert.equal(mounts,1);assert.equal(disposals,0);
  h.ctx.render('dna');assert.equal(disposals,1);assert.equal(h.root.innerHTML,'SOURCE Philips dna');
  h.ctx.render('competition');assert.equal(mounts,2);
  h.ctx.renderIntelligenceAccount('Stripe',{view:'competition'});
  assert.equal(disposals,2);assert.equal(mounts,2);assert.doesNotMatch(h.root.innerHTML,/REVIEWED COMPETITION/);
  h.ctx.renderIntelligenceAccount('Philips',{view:'competition'});assert.equal(mounts,3);
  h.listeners.pagehide({persisted:false});assert.equal(disposals,3);
});
test('Back/Forward paired events render a native destination only once',()=>{
  const h=harness();h.ctx.render('signals');
  h.location.href='https://example.test/intelligence-lab/index.html#people';
  h.listeners.popstate();const root=h.root,writes=h.writes;
  h.listeners.hashchange();assert.equal(h.root,root);assert.equal(h.writes,writes);
  assert.equal(h.ctx.intelligenceActiveView(),'people');
  assert.equal(h.historyCalls.filter(x=>x.method==='pushState').length,1);
});
test('company switches from briefing create independent history entries',()=>{
  const h=harness();h.ctx.renderIntelligenceAccount('Stripe');h.ctx.renderIntelligenceAccount('Philips');
  assert.equal(h.historyCalls.length,2);assert.ok(h.historyCalls.every(x=>x.method==='pushState'));
  assert.match(h.historyCalls[0].url,/company=Stripe/);assert.doesNotMatch(h.historyCalls[1].url,/company=/);
});
test('cached source roots retain outgoing company ownership and filter state',()=>{
  const h=harness('https://example.test/intelligence-lab/index.html#dna'),profile=h.root;
  h.state.query='saved profile query';h.ctx.renderIntelligenceAccount('Stripe');
  assert.equal(profile.hidden,true);assert.equal(profile.inert,true);assert.match(h.root.innerHTML,/Stripe/);
  h.ctx.renderIntelligenceAccount('Philips');h.ctx.render('dna');
  assert.equal(h.root,profile);assert.equal(h.root.innerHTML,'SOURCE Philips dna');assert.equal(h.state.query,'saved profile query');
  assert.equal(h.root.hidden,false);assert.equal(h.root.inert,false);assert.equal(h.root.dataset.routeCompany,'Philips');
});
test('company history replay goes directly to its target with no intermediate briefing',()=>{
  const h=harness();h.location.href='https://example.test/intelligence-lab/index.html?company=Stripe#signals';
  const before=h.writes;h.listeners.popstate();
  assert.equal(h.writes-before,2);assert.equal(h.ctx.chromeCompany,'Stripe');assert.equal(h.root.dataset.routeView,'signals');
  assert.match(h.root.innerHTML,/data-generic-section="signals"/);assert.equal(h.historyCalls.length,0);
});
test('standalone account-list route and subviews are replayable',()=>{
  const h=harness();h.ctx.renderIntelligenceAccount(null);assert.equal(new URL(h.location.href).hash,'#accounts');assert.match(h.root.innerHTML,/data-account="list"/);assert.doesNotMatch(h.root.innerHTML,/data-generic-section/);
  h.ctx.renderIntelligenceAccount('Philips');h.ctx.render('people','workforce');assert.equal(new URL(h.location.href).searchParams.get('subview'),'workforce');
});
test('embedded runtimes never read, restore or save outer navigation state',()=>{
  const listeners=[];let storageReads=0;
  const ctx={URLSearchParams,location:{search:'?skipAuth=1&intelligenceRuntime=1'},sessionStorage:{getItem(){storageReads++;}},addEventListener:(...args)=>listeners.push(args)};
  vm.runInNewContext(read('./workspace-navigation.js'),ctx);
  assert.equal(storageReads,0);assert.equal(listeners.length,0);
});
test('native mount waits for final document completion, not an early exported function',()=>{
  const source=read('./intelligence-lab/people-native.js');let initialized=0,retry;
  const frame={isConnected:true,dataset:{},classList:{remove(){},contains(){return false;}},contentDocument:{readyState:'loading'},contentWindow:{initializeIntelligenceWorkspace(){initialized++;}}};
  const ctx={console,setTimeout:fn=>{retry=fn;return 1;},clearTimeout(){}};ctx.window=ctx;
  vm.runInNewContext(source,ctx);ctx.mountNativePeople(frame);
  assert.equal(initialized,0);assert.equal(frame.dataset.runtimeMounted,undefined);assert.equal(typeof retry,'function');
});
test('boot owns final outer styles and leaves legacy rollback with its own route',()=>{
  const index=read('./intelligence-lab/index.html'),content=read('./intelligence-lab/account-content.js'),legacy=read('./intelligence-lab/intelligence.js');
  for(const name of ['account-content.css','global-search-components.css','company-components.css','ai-02-navigation.css'])assert.equal(index.split(name).length-1,1);
  assert.ok(index.indexOf('bootstrap.js')<index.indexOf('<body>'));assert.match(index,/if\(!window.intelligenceNavigationEnabled\).*disabled=true/);
  assert.match(legacy,/if\(!window.intelligenceNavigationEnabled\)\{render\(location.hash/);
  assert.doesNotMatch(content,/stylesheet.href='account-content.css/);
});

test('cached frame resumes scheduled layout and record overlays after hide/restore',()=>{
  const source=read('./intelligence-lab/people-native.js');
  const mutations=[],dimensions=[],raf=new Map(),cancelled=[],mirrors=[];
  let nextFrame=0,height=200,measurements=0,overlay=null,focused=0,returned=0;
  const classes=()=>{const set=new Set();set.remove=name=>set.delete(name);set.contains=name=>set.has(name);return set;};
  const content={getBoundingClientRect(){measurements++;return {height};}};
  const clone={outerHTML:'<div id="app"></div>',querySelectorAll:()=>[]};
  const doc={body:{},documentElement:{classList:classes(),dataset:{theme:'light'}},activeElement:{focus(){returned++;}},fonts:{ready:{then(fn){doc.fontReady=fn;}}},
    querySelector(selector){if(selector==='#content')return content;if(selector==='#app')return {cloneNode:()=>clone};if(selector.startsWith('#overlays '))return overlay;return null;},querySelectorAll:()=>[]};
  const header={inert:false,contains:()=>false};
  const document={body:{},documentElement:{style:{overflow:'auto'}},querySelectorAll:()=>[header],createElement:()=>({style:{},setAttribute(){},remove(){this.removed=true;}})};
  const frame={isConnected:true,hidden:false,dataset:{},contentDocument:doc,classList:classes(),style:{height:'',setProperty(name,value){this[name]=value;}},
    closest(){return this.hidden?{}:null;},before(node){mirrors.push(node);},addEventListener(){},removeEventListener(){}};
  const ctx={document,URL,location:{href:'https://example.test/intelligence-lab/index.html'},
    MutationObserver:class{constructor(fn){this.fire=fn;mutations.push(this);}observe(){}disconnect(){}},
    ResizeObserver:class{constructor(fn){this.fire=fn;dimensions.push(this);}observe(){}disconnect(){}},
    requestAnimationFrame(fn){const id=++nextFrame;raf.set(id,fn);return id;},cancelAnimationFrame(id){cancelled.push(id);raf.delete(id);}};
  ctx.window=ctx;vm.runInNewContext(source,ctx);ctx.connectPeopleLayout(frame);
  const change=mutations[0],lifetime=mutations[1];
  const flush=()=>{for(let round=0;raf.size&&round<10;round++){const callbacks=[...raf];raf.clear();callbacks.forEach(([,fn])=>fn());}assert.equal(raf.size,0);};
  assert.equal(frame.style.height,'202px');
  change.fire();const staleId=[...raf.keys()][0];assert.ok(staleId);
  frame.hidden=true;lifetime.fire();assert.ok(cancelled.includes(staleId));assert.equal(raf.size,0);
  const hiddenMeasurements=measurements;height=500;dimensions[0].fire();doc.fontReady();
  assert.equal(raf.size,0,'hidden callbacks do not schedule stale layout');assert.equal(measurements,hiddenMeasurements);
  frame.hidden=false;lifetime.fire();
  assert.equal(raf.size,1,'restore must enqueue a new layout frame after cancellation');assert.notEqual([...raf.keys()][0],staleId);
  flush();assert.equal(frame.style.height,'502px');assert.ok(measurements>hiddenMeasurements);
  overlay={querySelector:()=>({focus(){focused++;}})};change.fire();flush();
  assert.equal(mirrors.length,1);assert.ok(frame.classList.has('viewport-overlay'));assert.equal(document.documentElement.style.overflow,'hidden');assert.equal(header.inert,true);assert.equal(focused,1);
  overlay=null;change.fire();flush();
  assert.equal(mirrors[0].removed,true);assert.equal(frame.classList.has('viewport-overlay'),false);assert.equal(document.documentElement.style.overflow,'auto');assert.equal(header.inert,false);assert.equal(frame.style.height,'502px');assert.equal(returned,1);
});

test('native People subtab clicks sync history without replacing their live frame',()=>{
  const h=harness('https://example.test/intelligence-lab/index.html#people');
  const root=h.root,frame=root.querySelector('#native-people'),win=frame.contentWindow;
  h.ctx.installIntelligenceSubviewSync(frame,'people');const writes=h.writes;
  for(const sub of ['workforce','org','relationship']){
    win.paperAISetPeople(sub);assert.equal(win.people,sub);assert.equal(new URL(h.location.href).searchParams.get('subview'),sub);
    assert.equal(h.root,root);assert.equal(h.root.querySelector('#native-people'),frame);assert.equal(h.writes,writes);
  }
  const workforceURL=h.historyCalls[0].url,pushes=h.historyCalls.length;
  h.location.href=workforceURL;h.listeners.popstate();const renders=win.renders;h.listeners.hashchange();
  assert.equal(win.people,'workforce');assert.equal(win.renders,renders);assert.equal(h.root.querySelector('#native-people'),frame);assert.equal(h.historyCalls.length,pushes);
  h.ctx.render('signals');const detachedURL=h.location.href;win.paperAISetPeople('org');assert.equal(h.location.href,detachedURL,'detached People callbacks cannot rewrite the active route');
  h.location.href=workforceURL;h.listeners.popstate();
  assert.equal(h.ctx.intelligenceActiveView(),'people');assert.equal(h.root.querySelector('#native-people').dataset.peopleSubview,'workforce');
});

test('native Potential opportunity selection survives Activities and browser Back',()=>{
  const h=harness('https://example.test/intelligence-lab/index.html#opportunities');
  let frame=h.root.querySelector('#native-people');h.ctx.mountAI02Workspace(frame);
  const first=frame,win=frame.contentWindow,writes=h.writes;
  assert.equal(win.opportunity,'crm');win.paperAISetOpportunity('potential');
  const potentialURL=h.location.href;assert.equal(new URL(potentialURL).searchParams.get('subview'),'potential');assert.equal(h.root.querySelector('#native-people'),first);assert.equal(h.writes,writes);
  h.location.href='https://example.test/intelligence-lab/index.html#opportunities';h.listeners.popstate();
  assert.equal(win.opportunity,'crm');assert.equal(h.root.querySelector('#native-people'),first);
  h.location.href=potentialURL;h.listeners.popstate();assert.equal(win.opportunity,'potential');
  h.ctx.render('activities');h.location.href=potentialURL;h.listeners.popstate();
  frame=h.root.querySelector('#native-people');assert.notEqual(frame,first);h.ctx.mountAI02Workspace(frame);
  assert.equal(frame.contentWindow.opportunity,'potential');assert.equal(h.ctx.intelligenceActiveView(),'opportunities');
});

test('Back ignores sandboxed backdrop mirrors and guards inaccessible runtime proxies',()=>{
  const h=harness('https://example.test/intelligence-lab/index.html#people');
  let mirrorAccess=0,closed=0;
  const mirror={id:'',isConnected:true,contentWindow:{get closePaperAIOverlay(){mirrorAccess++;throw Object.assign(new Error('Opaque origin'),{name:'SecurityError'});}}};
  h.root.frames.unshift(mirror);h.root.querySelector('#native-people').contentWindow.closePaperAIOverlay=()=>closed++;
  h.location.href='https://example.test/intelligence-lab/index.html#signals';
  assert.doesNotThrow(()=>h.listeners.popstate());assert.equal(mirrorAccess,0);assert.equal(closed,1);assert.equal(h.ctx.intelligenceActiveView(),'signals');
  const runtime=h.root.querySelector('#native-people');runtime.contentWindow={get closePaperAIOverlay(){throw Object.assign(new Error('Frame navigated'),{name:'SecurityError'});}};
  h.location.href='https://example.test/intelligence-lab/index.html#activities';
  assert.doesNotThrow(()=>h.listeners.popstate());assert.equal(h.ctx.intelligenceActiveView(),'activities');
});

test('same-section history replay closes owned records before the native subview setter',()=>{
  const h=harness('https://example.test/intelligence-lab/index.html#people');
  const frame=h.root.querySelector('#native-people'),win=frame.contentWindow,order=[];
  win.paperAISetPeople=sub=>order.push('set:'+sub);
  win.closePaperAIOverlay=()=>order.push('close-record');win.closePop=()=>order.push('close-popover');
  h.ctx.installIntelligenceSubviewSync(frame,'people');win.paperAISetPeople('workforce');order.length=0;
  h.location.href='https://example.test/intelligence-lab/index.html#people';h.listeners.popstate();
  assert.deepEqual(order,['close-record','close-popover','set:contacts']);
  assert.equal(h.root.querySelector('#native-people'),frame);
});

test('repeat clicks on selected outer People and Opportunities tabs preserve subview and frame',()=>{
  for(const [view,sub,setter] of [['people','workforce','paperAISetPeople'],['opportunities','potential','paperAISetOpportunity']]){
    const h=harness('https://example.test/intelligence-lab/index.html#'+view),frame=h.root.querySelector('#native-people');
    h.ctx.installIntelligenceSubviewSync(frame,view);frame.contentWindow[setter](sub);
    const url=h.location.href,writes=h.writes,renders=frame.contentWindow.renders,pushes=h.historyCalls.length;
    h.documentListeners.click({target:{closest:()=>({dataset:{ai02View:view}})}});
    assert.equal(h.location.href,url);assert.equal(h.writes,writes);assert.equal(frame.contentWindow.renders,renders);
    assert.equal(h.historyCalls.length,pushes);assert.equal(h.root.querySelector('#native-people'),frame);
  }
});

test('native shells shrink to their frame and unready content cannot take focus',()=>{
  const source=read('./intelligence-lab/people-native.js'),css=read('./intelligence-lab/people-native.css');
  assert.match(source,/#app \{[^}]*width:100%!important; min-width:0!important;/);
  assert.match(css,/\.native-people iframe \{[^}]*visibility:hidden/);
  assert.match(css,/\.native-people iframe\.ready \{[^}]*visibility:visible/);
  assert.match(css,/\.native-people \.people-backdrop-copy \{[^}]*visibility:visible/);
  assert.doesNotMatch(css,/native-people-loading[^}]*visibility:hidden/);
});
