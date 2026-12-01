import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./account-details-drawer.js',import.meta.url),'utf8');
function harness(){
  const events={},app={inert:false},calls=[],origin={isConnected:true,focus(){calls.push('focus');}};
  const iframe={contentWindow:{},parentElement:{setAttribute(){}},addEventListener(){},focus(){}};
  const host={innerHTML:'',querySelector(){return this.innerHTML.includes('<iframe')?iframe:null;},classList:{add(){},remove(){},contains(){return false;}}};
  const philips={id:1,name:'Philips',domain:'philips.com'},other={id:2,name:'BrowserStack',domain:'browserstack.com',fit:97,empCount:2069,_p:{owner:['You'],stage:'New'}};
  const ctx={URL,esc:s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'),ic:()=>'<svg/>',renderAccountDetailsDrawer(){},PHILIPS_ACCOUNT:philips,_id:10,PAI_CONTACTS:[],ACCTS:[philips,other],DIMS:{},QUERIES:[],renderNav(){},PAI_AI4_ACCOUNTS:[{name:'Philips',domain:'philips.com',owner:'Kartikay D.',fit:'94%'}],S:{pDrawer:1,selection:new Set()},location:{href:'http://localhost:8797/discover-prototype-v2.html',origin:'http://localhost:8797'},document:{addEventListener(){},activeElement:origin,getElementById:id=>id==='overlays'?host:id==='app'?app:{},querySelector:()=>null},MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},addEventListener:(type,fn)=>{events[type]=fn;},closePDrawer(){calls.push('prospect-close');host.innerHTML='';},closeDrawer(){calls.push('search-close');host.innerHTML='';},openSegments(){calls.push('segment');},openPhilipsAccountIntelligence(){calls.push('full');},openPaperCompanyAccount(name){calls.push(name);}};
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);return {ctx,host,app,calls,events,iframe,philips,other};
}
test('drawers load the final detail entry with its renderer, without copied tab content',()=>{
 const h=harness();h.ctx.renderAccountDetailsDrawer(h.philips,[h.philips,h.other],0);
 const url=new URL(h.host.innerHTML.match(/src="([^"]+)"/)[1].replaceAll('&amp;','&'));
 assert.equal(url.pathname,'/intelligence-lab/index.html');assert.equal(url.searchParams.get('surface'),'prospect');assert.equal(url.hash,'#dna');
 assert.equal((h.host.innerHTML.match(/<iframe/g)||[]).length,1);
 assert.doesNotMatch(h.host.innerHTML,/ai-drawer-tabs|Capital Moves|Not assessed/);
 assert.equal(h.app.inert,true);
});
test('Global Search explicitly uses the minimized surface',()=>{
 const h=harness();h.ctx.S.pDrawer=null;h.ctx.renderAccountDetailsDrawer(h.philips,[h.philips],0);
 assert.match(h.host.innerHTML,/surface=search#dna/);h.ctx.accountIntelDrawerClose();assert.equal(h.calls[0],'search-close');
});
test('View full record upgrades scope and follows the company selected in the drawer',()=>{
 const h=harness();h.ctx.renderAccountDetailsDrawer(h.philips,[h.philips,h.other],0);
 h.ctx.SproutsAccountDrawerContext.changed('BrowserStack');h.ctx.accountIntelDrawerFull();
 assert.deepEqual(h.calls,['prospect-close','focus','BrowserStack']);assert.equal(h.app.inert,false);
});
test('non-Philips entry retains its identity and account-specific facts',()=>{
 const h=harness();h.ctx.renderAccountDetailsDrawer(h.other,[h.philips,h.other],1);
 assert.match(h.host.innerHTML,/company=BrowserStack/);
 const data=h.ctx.SproutsAccountDrawerContext.get('BrowserStack');
 assert.equal(data.fit,'97%');assert.equal(data.owner,'You');assert.equal(data.headcount,2069);
 assert.equal(h.ctx.SproutsAccountDrawerContext.get('Philips').fit,'94%');
});
test('closing preserves Prospects ownership and restores origin focus',()=>{
 const h=harness();h.ctx.renderAccountDetailsDrawer(h.philips,[h.philips],0);h.ctx.accountIntelDrawerClose();
 assert.deepEqual(h.calls,['prospect-close','focus']);assert.equal(h.app.inert,false);
});
test('only the mounted same-origin frame may dismiss the drawer',()=>{
 const h=harness();h.ctx.renderAccountDetailsDrawer(h.philips,[h.philips],0);
 const data={type:'sprouts:intelligence:close'};
 h.events.message({origin:'https://other.example',source:h.iframe.contentWindow,data});
 h.events.message({origin:h.ctx.location.origin,source:{},data});assert.deepEqual(h.calls,[]);
 h.events.message({origin:h.ctx.location.origin,source:h.iframe.contentWindow,data});assert.equal(h.calls[0],'prospect-close');
});
test('segment action follows the switched account, and releases the drawer',()=>{
 const h=harness();h.ctx.renderAccountDetailsDrawer(h.philips,[h.philips,h.other],0);
 h.ctx.SproutsAccountDrawerContext.changed('BrowserStack');h.ctx.accountIntelDrawerSegment();
 assert.equal(h.ctx.S.selection.has(h.other.id),true);assert.equal(h.app.inert,false);assert.equal(h.calls.at(-1),'segment');
});
test('full-record context survives without an open drawer',()=>{
 const h=harness();
 assert.equal(h.ctx.SproutsAccountDrawerContext.get('BrowserStack').domain,'browserstack.com');
 assert.equal(h.ctx.SproutsAccountDrawerContext.get('Unknown account'),null);
});
test('a full-record handoff registers a real account outside the demo catalogue',()=>{
 const code=readFileSync(new URL('./intelligence-lab/drawer-context.js',import.meta.url),'utf8');
 const catalog={accounts:[{name:'Philips',domain:'philips.com'}],logos:{}};
 const context={URL,location:{href:'http://localhost/intelligence-lab/index.html?company=Vanta'},intelligenceCompanyCatalog:catalog,parent:{SproutsAccountDrawerContext:{get:name=>name==='Vanta'?{name,domain:'vanta.com'}:null}}};
 context.window=context;vm.runInNewContext(code,context);
 assert.equal(catalog.accounts.at(-1).name,'Vanta');assert.equal(catalog.accounts.at(-1).domain,'vanta.com');
 vm.runInNewContext(code,context);assert.equal(catalog.accounts.length,2);
});
