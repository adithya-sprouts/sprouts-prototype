import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./account-intelligence-integration.js',import.meta.url),'utf8');
const restorationSource="(()=>{let frame,returnFocus,previousOverflow,contactReturn;const releaseSavant=()=>{};"+source.slice(source.indexOf("  const host = document.getElementById('content');"));
function harness(store=new Map(),options={}){
  const events={},documentEvents={};let focused=null,listRenders=0;
  class Node{
    constructor(){this.children=[];this.parentElement=null;this.style={overflow:'auto'};this.inert=false;this.scrollTop=0;this.scrollLeft=0;this.handlers={};this.id='';this.contentWindow={location:{href:'about:blank'}};}
    get isConnected(){return this.root||!!this.parentElement?.isConnected;}
    append(node){node.parentElement=this;this.children.push(node);}
    remove(){const i=this.parentElement?.children.indexOf(this);if(i>=0)this.parentElement.children.splice(i,1);this.parentElement=null;}
    addEventListener(name,fn){this.handlers[name]=fn;}
    fire(name,event){this.handlers[name]?.(event);}
    focus(){focused=this;}
    querySelector(selector){return selector==='.pai-ai4'&&options.module!=='discover'?this.children[0]:null;}
    querySelectorAll(selector){if(selector==='button[onclick]')return [];return this.children.flatMap(child=>[child,...child.querySelectorAll('*')]);}
  }
  const host=new Node();host.root=true;const nav=new Node();
  const rebuild=()=>{host.children.forEach(child=>child.parentElement=null);host.children=[];const list=new Node(),scroll=new Node(),row=new Node();host.append(list);list.append(scroll);scroll.append(row);return {list,scroll,row};};
  let underlying=rebuild();
  const location=new URL(options.url||'https://example.test/candidate/discover-prototype-v2.html?skipAuth=1');
  const PAPER_AI={ai4View:'accounts',ai4Mode:'all',ai4Query:'',ai4FiltersOpen:false,ai4FilterApplied:true,ai4HiddenAccounts:new Set(),ai4HiddenContacts:new Set()};
  const S={module:options.module||'intelligence',chips:['saved global filter'],selection:new Set(['account-1'])};
  const document={readyState:'loading',activeElement:underlying.row,getElementById:id=>id==='content'?host:id==='nav'?nav:id==='authGate'?{hidden:!options.signedOut}:null,
    createElement:()=>new Node(),addEventListener:(name,fn)=>documentEvents[name]=fn};
  const ctx={endTabConversation(){},URL,Set,Map,Number,Object,JSON,location,document,PAPER_AI,S,PAI_AI4_ACCOUNTS:[{name:'Philips'},{name:'Stripe'}],
    localStorage:{getItem:key=>options.local?.[key]||null},
    sessionStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value),removeItem:key=>store.delete(key)},
    addEventListener:(name,fn)=>events[name]=fn,
    renderPaperAccountIntelligence(){listRenders++;underlying=rebuild();}};
  ctx.window=ctx;vm.runInNewContext(restorationSource,ctx);
  return {ctx,host,nav,store,events,get underlying(){return underlying;},get focused(){return focused;},get listRenders(){return listRenders;},
    get frame(){return host.children.find(node=>node.id==='account-intelligence-surface');},
    start(){documentEvents.DOMContentLoaded();},
    load(){const frame=this.frame;frame.contentWindow.location.href=frame.src;frame.fire('load');},
    close(){const frame=this.frame;events.message({source:frame.contentWindow,origin:location.origin,data:{type:'sprouts:intelligence:close'}});},
    marker(){const pair=[...store].find(([key])=>key.startsWith('sprouts-intelligence-surface-v1:'));return pair?JSON.parse(pair[1]):null;}};
}

test('integrated refresh restores company, section, subview and underlying list state',()=>{
  const first=harness();first.start();
  Object.assign(first.ctx.PAPER_AI,{ai4Query:'Philips',ai4Mode:'review',ai4FiltersOpen:true,ai4HiddenAccounts:new Set(['owner'])});
  first.host.scrollTop=35;first.underlying.scroll.scrollTop=120;first.underlying.scroll.scrollLeft=48;
  first.ctx.openPaperAccount();first.load();
  first.frame.contentWindow.location.href='https://example.test/candidate/intelligence-lab/index.html?embedded=1&company=Stripe&subview=potential#opportunities';
  first.frame.contentWindow.intelligenceRouteChanged();first.events.beforeunload();
  const next=harness(first.store);next.start();
  assert.ok(next.frame);const restored=new URL(next.frame.src);
  assert.equal(restored.searchParams.get('company'),'Stripe');assert.equal(restored.hash,'#opportunities');assert.equal(restored.searchParams.get('subview'),'potential');
  assert.equal(next.ctx.PAPER_AI.ai4Query,'Philips');assert.equal(next.ctx.PAPER_AI.ai4Mode,'review');assert.equal(next.ctx.PAPER_AI.ai4FiltersOpen,true);assert.ok(next.ctx.PAPER_AI.ai4HiddenAccounts.has('owner'));
  assert.equal(next.listRenders,1);assert.equal(next.host.scrollTop,35);assert.equal(next.underlying.scroll.scrollTop,120);assert.equal(next.underlying.scroll.scrollLeft,48);
  next.close();assert.equal(next.frame,undefined);assert.equal(next.underlying.list.inert,false);assert.equal(next.focused,next.underlying.row);assert.equal(next.marker(),null);
  next.events.beforeunload();const closedReload=harness(next.store);closedReload.start();assert.equal(closedReload.frame,undefined);
});

test('ordinary close keeps originating nodes and prevents a stale child from restoring its marker',()=>{
  const h=harness();h.start();const row=h.underlying.row;h.ctx.openPaperAccount();h.load();const child=h.frame.contentWindow;
  h.close();assert.equal(h.underlying.row,row);assert.equal(h.focused,row);child.intelligenceRouteChanged();assert.equal(h.marker(),null);
});

test('restoration is per entry, respects existing workspace ownership, and never restores over sign-in',()=>{
  const first=harness();first.start();first.ctx.openPaperAccount();
  const other=harness(first.store,{url:'https://example.test/another/discover-prototype-v2.html?skipAuth=1'});other.start();assert.equal(other.frame,undefined);
  const mismatch=harness(new Map(first.store),{module:'discover'});mismatch.start();assert.equal(mismatch.frame,undefined);assert.equal(mismatch.marker(),null);
  const signedOut=harness(new Map(first.store),{signedOut:true});signedOut.start();assert.equal(signedOut.frame,undefined);assert.equal(signedOut.marker(),null);
});

test('Global Search return state stays with existing workspace restoration',()=>{
  const first=harness(undefined,{module:'discover'});first.start();first.ctx.openPaperAccount();first.events.beforeunload();
  const next=harness(first.store,{module:'discover'});next.start();
  assert.ok(next.frame);assert.equal(next.listRenders,0);assert.deepEqual(next.ctx.S.chips,['saved global filter']);assert.ok(next.ctx.S.selection.has('account-1'));
  next.nav.fire('click',{target:{closest:()=>({})}});assert.equal(next.frame,undefined);assert.equal(next.marker(),null);
});

test('native account runtimes never install outer surface persistence',()=>{
  const listeners=[];
  const window={top:{},self:{},addEventListener:name=>listeners.push(name)};
  const ctx={window,localStorage:{getItem:()=>null},sessionStorage:{getItem(){assert.fail('native frame read outer marker');},setItem(){assert.fail('native frame saved outer marker');}},PAI_AI4_ACCOUNTS:[],PAI_AI4_OWNER_META:{}};
  vm.runInNewContext(source,ctx);
  assert.deepEqual(listeners,['storage']);assert.equal(typeof window.initializeIntelligenceWorkspace,'function');
});

test('invalid or corrupted marker routes are ignored without navigating',()=>{
  for(const value of ['{broken',JSON.stringify({version:1,route:{company:'Unknown',view:'people'},underlay:{module:'intelligence'}})]){
    const store=new Map([['sprouts-intelligence-surface-v1:/candidate/discover-prototype-v2.html?skipAuth=1',value]]);
    const h=harness(store);assert.doesNotThrow(()=>h.start());assert.equal(h.frame,undefined);assert.equal(h.marker(),null);
  }
});

 test('custom tab refresh restores only a tab saved for the same account',()=>{
 const local={'sprouts.accountTabs.v1':JSON.stringify({Philips:{custom:[{id:'custom-review',name:'Review'}]}})};
 const first=harness(undefined,{local});first.start();first.ctx.openPaperAccount();first.load();
 first.frame.contentWindow.location.href='https://example.test/candidate/intelligence-lab/index.html?embedded=1#custom-review';
 first.frame.contentWindow.intelligenceRouteChanged();
 const next=harness(first.store,{local});next.start();assert.equal(new URL(next.frame.src).hash,'#custom-review');
 const removed=harness(new Map(first.store),{local:{}});removed.start();assert.equal(removed.frame,undefined);
 });

test('Vercel clean URL redirects preserve the live custom route on refresh',()=>{
 const local={'sprouts.accountTabs.v1':JSON.stringify({Philips:{custom:[{id:'custom-review',name:'Review'}]}})};
 const first=harness(undefined,{local});first.start();first.ctx.openPaperAccount();first.load();
 first.frame.contentWindow.location.href='https://example.test/candidate/intelligence-lab?embedded=1#custom-review';
 first.frame.contentWindow.intelligenceRouteChanged();first.events.beforeunload();
 assert.equal(first.marker().route.view,'custom-review');
 const next=harness(first.store,{local});next.start();assert.equal(new URL(next.frame.src).hash,'#custom-review');
});
