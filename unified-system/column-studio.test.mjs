import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const js=readFileSync(new URL('../column-studio.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const css=readFileSync(new URL('../column-studio.css',import.meta.url),'utf8');
test('Start over sits in the footer and Options has no nested disclosures',()=>{
 const c=boot();c.api.mode('ai');
 assert.doesNotMatch(c.markup.split('</header>')[0],/Start over/);
 assert.match(c.markup,/<footer><div class="cs-actions"><button class="cs-start-over"/);
 assert.equal((c.markup.match(/<details/g)||[]).length,1);
 assert.match(c.markup,/class="cs-settings-group" data-cs-research/);
 assert.doesNotMatch(c.markup,/No background runs or charges/);
});
test('attention stroke cannot default to a filled SVG or intercept clicks',()=>{
 assert.match(js,/rect.setAttribute\('fill','none'\)/);
 assert.match(js,/svg.style.cssText='[^']*pointer-events:none/);
 assert.match(js,/svg.setAttribute\('focusable','false'\)/);
 assert.match(html,/column-studio.css\?v=20261009-/);
 assert.match(html,/column-studio.js\?v=20261102-signal-ten-formats/);
});
test('single-line fields and collapsed accordion boxes share a 40px height',()=>{
 assert.match(css,/\.cs-field input,\.cs-field select\{height:40px\}/);
 assert.match(css,/\.cs-select\{width:100%;height:40px;min-height:40px;box-sizing:border-box/);
 assert.match(css,/\.column-studio details\{[^}]*padding:0 12px/);
 assert.match(css,/\.column-studio summary\{height:38px;box-sizing:border-box/);
 assert.match(css,/\.cs-field textarea\{resize:vertical;min-height:72px/);
});
test('content sizing shrinks empty space and caps expansion at the viewport',()=>{
 const source=js.slice(js.indexOf('  function fitPanel('),js.indexOf('  function show('));
 const context={innerHeight:900,anchor:{getBoundingClientRect:()=>({bottom:194})}};vm.createContext(context);vm.runInContext(source,context);
 for(const [natural,expected] of [[320,320],[500,500],[1000,684]]){const body={style:{}};const pop={style:{top:'200px'},offsetHeight:natural,querySelector:()=>body,getBoundingClientRect:()=>({height:620})};context.fitPanel(pop,620,false);assert.equal(pop.style.height,expected+'px');assert.equal(pop.style.top,'200px');assert.equal(body.style.flex,'');}
});
test('Savant prompt uses a quiet solid surface with purple focus, not a gradient',()=>{assert.match(css,/\.column-studio #cs-prompt\{--cs-ai-surface:#FCFAFF/);assert.match(css,/background:var\(--cs-ai-surface\)/);assert.doesNotMatch(css,/linear-gradient/);assert.match(css,/#cs-prompt:focus\{outline-color:var\(--cs-ai-ink\)/);assert.match(css,/:root\[data-theme="dark"\] \.column-studio #cs-prompt/);assert.doesNotMatch(css,/\.cs-streaming\{[^}]*background/);});
function revealFixture(box,{open=true,reduced=false,connected=true,scrollTop=0}={}){
 const calls=[];const body={clientHeight:300,scrollHeight:900,scrollTop,getBoundingClientRect:()=>({top:100,bottom:400}),scrollTo:args=>calls.push(args)};
 const section={open,isConnected:connected,closest:()=>body,getBoundingClientRect:()=>box};
 const source=js.slice(js.indexOf('  function revealSection('),js.indexOf('  function show('));
 const ctx={matchMedia:()=>({matches:reduced})};vm.createContext(ctx);vm.runInContext(source,ctx);ctx.revealSection(section);return calls;
}
test('opening an overflowing accordion scrolls only the panel by the required amount',()=>{const calls=revealFixture({top:300,bottom:530,height:230});assert.equal(calls.length,1);assert.equal(calls[0].top,138);assert.equal(calls[0].behavior,'smooth');});
test('fully visible, collapsed and detached sections do not scroll',()=>{assert.equal(revealFixture({top:150,bottom:300,height:150}).length,0);assert.equal(revealFixture({top:300,bottom:530,height:230},{open:false}).length,0);assert.equal(revealFixture({top:300,bottom:530,height:230},{connected:false}).length,0);});
test('oversized sections reveal their heading and respect reduced motion',()=>{const calls=revealFixture({top:250,bottom:750,height:500},{reduced:true});assert.equal(calls[0].top,142);assert.equal(calls[0].behavior,'instant');});
test('auto scroll remains within the panel scroll range',()=>{const calls=revealFixture({top:300,bottom:530,height:230},{scrollTop:550});assert.equal(calls[0].top,600);});
test('time window uses schedule-style chips and invalidates stale preview',()=>{const c=boot();c.api.mode('ai');assert.match(c.markup,/role="group" aria-label="Time window"/);for(const months of [3,6,12])assert.match(c.markup,new RegExp(`>${months} months</button>`));assert.doesNotMatch(c.markup,/<select onchange="ColumnStudio.set\('window'/);c.api.preset('Tech stack');c.api.preview();c.api.timeWindow('Past 3 months');c.api.save(true);assert.equal(c.api.columns.length,0);c.api.preview();c.api.save(true);assert.equal(c.api.columns[0].window,'Past 3 months');});
test('selects use shared menus with icon mapping and keyboard support',()=>{
 assert.match(js,/Text:'edit',Number:'hash',Date:'cal','Yes\/No':'check',Select:'list'/);
 assert.match(js,/select.hidden=true;select.tabIndex=-1/);
 assert.match(js,/className='pop cs-select-menu'/);
 assert.match(js,/setAttribute\('role','listbox'\)/);
 assert.match(js,/\['ArrowDown','ArrowUp','Home','End'\]/);
 assert.match(html,/if\(e.target.closest\('\.cs-select-menu'\)\)return/);
 assert.match(html,/function closePop\(immediate=false\)\{ window.ColumnStudio\?\.closeSelect\(\)/);
});
test('add-column action floats outside the table without a reserved lane',()=>{
 assert.match(css,/\.tablecard>\.table-add-overlay\{position:absolute;top:3px;right:8px/);
 assert.match(js,/row\.top-box\.top-card\.clientTop\+\(row\.height-button\.offsetHeight\)\/2/);
 assert.match(css,/\.tablecard>\.table-add-overlay\{[^}]*color:var\(--text3\);background:var\(--softer\);border:0;box-shadow:none/);
 assert.match(js,/card.append\(button\)/);
 assert.match(js,/head.remove\(\);table.querySelectorAll\('\.add-column-cell'\).forEach\(cell=>cell.remove\(\)\)/);
 assert.doesNotMatch(css,/\.grid td.add-column-cell|box-shadow:-1px 0 0/);
});
function boot(storage=new Map(),legacyForms=true){
 const elements={};const el=()=>({textContent:'',value:'',style:{},classList:{add(){}},setAttribute(){},toggleAttribute(){},addEventListener(){},querySelector(){return null},querySelectorAll(){return []},focus(){},offsetWidth:440,offsetHeight:500});
 const ctx={window:{addEventListener(){}},S:{selection:new Set([1])},PZ_ICP_DATA:{account:{name:'Saved ICP',custom:[]}},document:{addEventListener(){},querySelector:()=>el(),getElementById:id=>elements[id]??=(el())},innerWidth:1400,innerHeight:900,requestAnimationFrame(){},popover(a,h){ctx.markup=h},closePop(){},ic:()=>'',savantOrbMarkup:()=>'',esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),scopedResults:()=>[{id:1,name:'One',fit:92,tech:['AWS']},{id:2,name:'Two',fit:74,tech:[]}],renderTable(){},renderToolbar(){},toast(m){ctx.lastToast=m}};
 ctx.localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)};
 ctx.acctAva=a=>`<span class="co-ava"><img src="${a.name}.png" alt=""></span>`;
 ctx.COLS={revenue:['Revenue','dollar']};ctx.CCOLS={email:['Email','mail']};ctx.P_ACCOUNT_COLS=[['owner','Owner']];ctx.P_CONTACT_COLS=[['email','Email']];ctx.S.cols=['revenue'];ctx.S.hidden=new Set();
 vm.createContext(ctx);vm.runInContext(js,ctx);ctx.api=ctx.window.ColumnStudio;ctx.trigger={isConnected:true,focus(){},getBoundingClientRect:()=>({left:1200,bottom:200})};
 // The existing form-regression suite enters forms through the new catalogue.
 if(legacyForms){const open=ctx.api.open,mode=ctx.api.mode;ctx.api.open=(trigger,column)=>{open(trigger,column);if(!column)ctx.api.choose('custom');};ctx.api.mode=value=>{mode(value);if(value==='ai'&&ctx.markup.includes('What would you like to learn?'))ctx.api.choose('question');};}
 ctx.api.open(ctx.trigger);return ctx;
}
test('Settings reuses the compact form and preserves entity and existing table context',()=>{
 const c=boot();c.contactOverviewList=()=>[];c.pContactList=()=>[];let saved=0;
 c.api.openSettings(c.trigger,{entity:'contacts',onSaved(){saved++;}});
 assert.doesNotMatch(c.markup,/Column creation method|All columns/);
 c.api.set('name','Settings contact field');c.api.save(false);
 assert.equal(saved,1);assert.equal(c.api.columns[0].entity,'contacts');
 assert.equal(c.api.columns[0].module,'discover');
 const column={...c.api.columns[0],module:'prospects'};
 c.api.openSettings(c.trigger,{entity:'contacts',column,onSaved(){saved++;}});
 c.api.set('name','Renamed contact field');c.api.save(false);
 assert.equal(c.api.columns[0].module,'prospects');assert.equal(saved,2);
});
test('Settings validation, seed commit and cancellation do not leak into Global Search',()=>{
 const c=boot();let committed;
 c.api.openSettings(c.trigger,{entity:'accounts',validate:()=> 'Duplicate field'});
 c.api.set('name','Blocked');c.api.save(false);assert.equal(c.api.columns.length,0);
 c.api.openSettings(c.trigger,{entity:'accounts',column:{key:'account_tier',name:'Tier',type:'Text',values:{}},commit:draft=>{committed=draft;}});
 c.api.set('name','Account tier');c.api.save(false);assert.equal(committed.name,'Account tier');assert.equal(c.api.columns.length,0);
 c.api.open(c.trigger);c.api.set('name','Normal table column');c.api.save(false);assert.equal(c.api.columns.length,1);
});
test('catalogue separates existing fields and custom creation from enrichment recipes',()=>{
 const c=boot(new Map(),false);assert.match(c.markup,/Available fields/);assert.match(c.markup,/Custom column/);assert.match(c.markup,/Calculated column/);c.api.mode('ai');for(const title of ['Signals','Tech Stack','Revenue Details','Funding Details','Company Headcount','Department Headcount','Trend Score','Smart Column'])assert.ok(c.markup.includes(title));assert.doesNotMatch(c.markup,/id="cs-prompt"/);c.api.choose('question');assert.match(c.markup,/id="cs-prompt"/);
});
test('Global Search chooses an intent before handing Signals to Savant',()=>{
 const c=boot(new Map(),false);let handoff;c.window.SavantSignals={start:(ctx,anchor)=>handoff={ctx,anchor}};c.window.startSavantColumnFlow=()=>assert.fail('Do not open the generic question');c.api.mode('ai');assert.match(c.markup,/What would you like to learn\?/);c.api.choose('signals');assert.equal(handoff.ctx.module,'discover');assert.equal(handoff.ctx.entity,'accounts');assert.equal(handoff.anchor,c.trigger);
});
function prospectAdd(){
 const c=boot(new Map(),false);c.S.module='prospects';c.S.pView='accounts';c.S.pSel=new Set([1]);c.S.pHidden=new Set();c.prospectFiltered=()=>[{a:{id:1,name:'One',empCount:20}},{a:{id:2,name:'Two',empCount:50}}];c.renderPTable=()=>{};c.trigger.matches=selector=>selector==='.add-column-trigger';c.api.open(c.trigger);return c;
}
test('Prospects Accounts plus offers direct creation and keeps visibility controls in Columns',()=>{
 const c=prospectAdd();for(const title of ['Custom column','Company headcount','Department growth','Signals','Add with Savant'])assert.ok(c.markup.includes(title));
 assert.doesNotMatch(c.markup,/Column creation method|With Savant|Calculated column|Available fields|Search available fields|Custom Columns|Make this table yours/);
 c.api.choose('headcount');assert.doesNotMatch(c.markup,/Column creation method|All enrichments/);assert.match(c.markup,/All columns/);c.api.home();assert.match(c.markup,/Add with Savant/);
});
test('direct custom field and headcount paths preserve their original save behavior',()=>{
 const c=prospectAdd();c.api.choose('custom');assert.doesNotMatch(c.markup,/Column creation method/);c.api.set('name','Account notes');c.api.save(false);assert.equal(c.api.columns[0].mode,'manual');assert.deepEqual(Object.keys(c.api.columns[0].values),[]);
 c.api.open(c.trigger);c.api.choose('headcount');c.api.reviewRecipe();assert.match(c.markup,/Review columns/);assert.equal(c.api.columns.length,1);c.api.saveRecipe();assert.equal(c.api.columns[1].mode,'ai');assert.equal(c.api.columns[1].values[1],20);assert.equal(c.api.columns[1].values[2],50);
});
test('Savant nudge hands off the original table context without adding or hiding a column',()=>{
 const c=prospectAdd();let handoff;c.window.startSavantColumnFlow=(ctx,trigger)=>handoff={ctx,trigger};c.api.withSavant();assert.equal(handoff.ctx.module,'prospects');assert.equal(handoff.ctx.entity,'accounts');assert.equal(handoff.trigger,c.trigger);assert.equal(c.api.columns.length,0);assert.equal(c.S.pHidden.size,0);assert.deepEqual([...c.S.pSel],[1]);
});
test('Signals keeps its existing editor and the redesigned menu leaves other entries unchanged',()=>{
 const c=prospectAdd();let handoff;c.window.EnrichmentStudio={open:(trigger,ctx)=>handoff={trigger,ctx}};c.api.choose('signals');assert.equal(handoff.ctx.module,'prospects');assert.equal(handoff.trigger,c.trigger);
 c.trigger.matches=()=>false;c.api.open(c.trigger);assert.match(c.markup,/Column creation method/);assert.match(c.markup,/Available fields/);
 c.trigger.matches=()=>true;c.S.pView='contacts';c.api.open(c.trigger);assert.match(c.markup,/Available fields/);
 c.S.pView='accounts';c.api.open(c.trigger,{key:'custom7',name:'Existing',type:'Text',mode:'ai',values:{}});assert.match(c.markup,/Column creation method/);assert.doesNotMatch(c.markup,/cs-savant-entry/);
});
test('Savant-created columns preserve context, scope, refresh and prototype values',()=>{
 const c=boot(new Map(),false);const made=c.api.createFromSavant({module:'discover',entity:'accounts',name:'Revenue (USD M)',type:'Number',output:'revenue',scope:'Selected rows',refresh:'Every 7 days',prompt:'Show revenue'});assert.equal(made.ok,true);assert.equal(made.rows,1);assert.equal(made.column.refresh,'Every 7 days');assert.deepEqual(Object.keys(made.column.values),['1']);assert.equal(made.column.values[1],''); // the test fixture has no revenue; availability remains honest
 const repeated=c.api.createFromSavant({module:'discover',entity:'accounts',name:'Revenue (USD M)',type:'Number',scope:'Current results'});assert.equal(repeated.ok,true);assert.equal(repeated.column.name,'Revenue (USD M)');
});
test('sales-team-growth columns use sales-specific prototype evidence',()=>{
 const c=boot(new Map(),false);const made=c.api.createFromSavant({module:'discover',entity:'accounts',name:'Sales team growth',type:'Text',kind:'salesGrowth',scope:'Current results',prompt:'Find companies expanding their sales teams'});const values=Object.values(made.column.values);assert.equal(made.ok,true);assert.ok(values.length);assert.ok(values.every(value=>/AE|SDR|sales leadership|sales hiring|account executive|regional sales|sales development/i.test(value)));assert.ok(values.every(value=>!/RevOps|CRM/i.test(value)));
});
test('Savant handoff edits an existing AI column without exposing a second builder',()=>{
 const c=boot(new Map(),false);const made=c.api.createFromSavant({module:'discover',entity:'accounts',name:'Buying signals',type:'Text',scope:'Current results'});let handoff;c.window.startSavantColumnFlow=(ctx,anchor,existing)=>handoff={ctx,anchor,existing};c.api.editWithSavant(made.column.key);assert.equal(handoff.ctx.entity,'accounts');assert.equal(handoff.existing.key,made.column.key);assert.equal(handoff.existing.name,'Buying signals');
});
test('technology selection creates separate columns and respects selected row scope',()=>{
 const c=boot(new Map(),false);c.api.mode('ai');c.api.choose('tech');c.api.reviewRecipe();assert.equal(c.api.columns.length,0);c.api.pick('AWS');c.api.pick('Salesforce');c.api.configureRecipe('scope','Selected accounts');c.api.reviewRecipe();assert.match(c.markup,/Review columns/);c.api.saveRecipe();assert.equal(c.api.columns.length,2);assert.equal(c.api.columns[0].values[1],'Yes');assert.equal(c.api.columns[1].values[1],'No');assert.deepEqual(Object.keys(c.api.columns[0].values),['1']);
});
test('batch duplicates are rejected atomically and renamed preview survives storage',()=>{
 const storage=new Map(),c=boot(storage,false);c.api.mode('ai');c.api.choose('funding');c.api.reviewRecipe();c.api.saveRecipe();assert.equal(c.api.columns.length,4);c.api.open(c.trigger);c.api.mode('ai');c.api.choose('funding');c.api.reviewRecipe();c.api.saveRecipe();assert.equal(c.api.columns.length,4);for(let i=0;i<4;i++)c.api.outputName(i,'New '+i);c.api.saveRecipe();assert.equal(c.api.columns.length,8);assert.equal(boot(storage,false).api.columns.length,8);
});
test('headcount periods and department limits are enforced; missing history stays empty',()=>{
 const c=boot(new Map(),false);c.api.mode('ai');c.api.choose('department');for(const d of ['Engineering','Sales','Marketing','Finance','Operations','Human Resources'])c.api.pick(d);c.api.period('3');c.api.reviewRecipe();c.api.saveRecipe();assert.equal(c.api.columns.length,15);assert.ok(c.api.columns.every(x=>Object.values(x.values).every(v=>v==='')));
});
test('first-row scope requires rows and constrains batch fills',()=>{
 const c=boot(new Map(),false);c.api.mode('ai');c.api.choose('revenue');c.api.configureRecipe('scope','First rows');c.api.configureRecipe('limit',0);c.api.reviewRecipe();assert.doesNotMatch(c.markup,/Review columns/);c.api.configureRecipe('limit',1);c.api.reviewRecipe();c.api.saveRecipe();assert.deepEqual(Object.keys(c.api.columns[0].values),['1']);
});
test('changing row scope keeps the expanded section open and previews the edited row count',()=>{
 const c=prospectAdd();c.prospectFiltered=()=>Array.from({length:25},(_,i)=>({a:{id:i+1,name:'Account '+(i+1),empCount:10+i}}));c.api.choose('headcount');
 let scope={open:true,setAttribute(name){if(name==='open')this.open=true;}};
 const pop={style:{},classList:{contains:name=>name==='column-studio',add(){}},setAttribute(){},toggleAttribute(){},getBoundingClientRect:()=>({height:500}),querySelector:selector=>selector==='.cs-scope'?scope:null,querySelectorAll:()=>[],offsetWidth:440};
 Object.defineProperty(pop,'innerHTML',{set(value){c.markup=value;scope={open:false,setAttribute(name){if(name==='open')this.open=true;}};}});
 const count={textContent:'10'};c.document.querySelector=selector=>selector==='#popRoot .pop'?pop:selector==='.cs-scope summary>span'?count:null;
 c.api.configureRecipe('scope','Selected accounts',true);assert.equal(scope.open,true);assert.match(c.markup,/Rows to enrich <span>1<\/span>/);
 c.api.configureRecipe('scope','First rows',true);assert.equal(scope.open,true);assert.match(c.markup,/Number of rows/);
 c.api.configureRecipe('limit',20);assert.equal(count.textContent,'20');c.api.reviewRecipe();assert.match(c.markup,/20 accounts in scope/);
 scope.open=false;c.api.configureRecipe('scope','Current results',true);assert.equal(scope.open,false);
});
test('calculated columns count matching prototype contacts by company',()=>{
 const c=boot(new Map(),false);c.CONTACTS=[{acct:1,dept:'Marketing'},{acct:1,dept:'Sales'},{acct:2,dept:'Marketing'}];c.api.choose('calculated');c.api.set('name','Marketing contacts');c.api.configureRecipe('match','Marketing');c.api.reviewRecipe();c.api.saveRecipe();assert.equal(c.api.columns[0].values[1],1);assert.equal(c.api.columns[0].values[2],1);
});
test('recipe values and manual corrections survive renaming',()=>{
 const c=boot(new Map(),false);c.api.mode('ai');c.api.choose('revenue');c.api.reviewRecipe();c.api.saveRecipe();c.api.columns[0].values[1]=123;c.api.open(c.trigger,c.api.columns[0]);c.api.set('name','Annual revenue');c.api.save(false);assert.equal(c.api.columns[0].values[1],123);assert.equal(c.api.columns[0].name,'Annual revenue');
});
test('new column reveals horizontally then highlights its header and cells',()=>{
 const calls=[],highlighted=[],timers=[],listeners={};
 const cell={classList:{add:x=>highlighted.push(x),remove(){}}};
 const scroller={scrollLeft:0,scrollWidth:1800,clientWidth:800,getBoundingClientRect:()=>({right:800}),scrollTo:args=>calls.push(args),addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener(){}};
 const head={isConnected:true,cellIndex:1,classList:cell.classList,getBoundingClientRect:()=>({right:1600}),closest:s=>s==='.tscroll'?scroller:{tBodies:[{rows:[{cells:[{},cell]}]}]},querySelector:()=>({focus:args=>calls.push(args)})};
 const ctx={tableId:()=> 'grid',document:{querySelector:()=>head},matchMedia:()=>({matches:false}),setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout(){}};
 vm.createContext(ctx);vm.runInContext(js.slice(js.indexOf('  function revealColumn('),js.indexOf('  function header(')),ctx);
 ctx.revealColumn('custom1');assert.equal(calls[0].left,840);assert.equal(calls[0].behavior,'smooth');assert.equal(calls[0].top,undefined);assert.equal(highlighted.length,0);
 listeners.scrollend();assert.equal(highlighted.length,2);assert.equal(calls[1].preventScroll,true);timers[0]();assert.equal(highlighted.length,2);
});
test('row enrichment requires confirmation and only changes the reviewed cell',()=>{
 const c=boot();const jobs=[];c.enqueueTask=(name,done,duration,ids)=>{const job={name,done,duration,ids};jobs.push(job);return job;};const column={key:'custom99',name:'Buying signals',mode:'ai',type:'Text',prompt:'Recent signals',values:{1:'Original',2:'Keep'}};c.api.columns.push(column);
 c.api.enrich(column.key,1,c.trigger);assert.equal(column.values[1],'Original');assert.match(c.markup,/Enrich · 3 credits/);assert.doesNotMatch(c.markup,/Prototype|simulation|Simulate|Demo|No live research|This account only|Estimated cost/);assert.match(c.markup,/<p class="cs-replace-note">Existing value will be replaced\.<\/p>/);assert.match(c.markup,/<span>Buying signals<\/span>/);assert.match(css,/\.pop:has\(>\.cs-enrich-review\)\{width:280px;min-width:0!important/);
 c.api.cancelEnrichment();c.api.confirmEnrichment();assert.equal(column.values[1],'Original');
 c.api.enrich(column.key,1,c.trigger);c.api.confirmEnrichment();assert.equal(column.values[1],'Original');assert.equal(jobs.length,1);assert.equal(jobs[0].name,'Enrich Buying signals · One');assert.equal(jobs[0].ids[0],1);assert.equal(typeof jobs[0].onView,'function');assert.match(c.api.cell(column,{id:1,name:'One'}),/enr-run.*dotpulse.*Enriching/);assert.doesNotMatch(c.api.cell(column,{id:1,name:'One'}),/ColumnStudio.edit/);
 c.api.enrich(column.key,1,c.trigger);c.api.confirmEnrichment();assert.equal(jobs.length,1);
 jobs[0].done();assert.equal(column.values[1],'Hiring a RevOps leader');assert.equal(column.values[2],'Keep');assert.doesNotMatch(c.api.cell(column,{id:1,name:'One'}),/Enriching/);
 column.values[1]='Later edit';c.api.confirmEnrichment();assert.equal(column.values[1],'Later edit');
});
test('enrichment is AI only and removed columns cannot be enriched',()=>{
 const c=boot(),a={id:1,name:'One'},manual={key:'custom98',name:'Notes',mode:'manual',values:{}};
 assert.doesNotMatch(c.api.cell(manual,a),/cs-enrich/);
 const ai={...manual,key:'custom99',mode:'ai',type:'Text',prompt:'Signals'};c.api.columns.push(ai);assert.match(c.api.cell(ai,a),/ColumnStudio.enrich/);
 c.api.enrich(ai.key,1,c.trigger);c.api.remove(ai.key);c.api.confirmEnrichment();assert.equal(ai.values[1],undefined);
 assert.match(css,/\.grid thead th\[data-column-key\^="custom"\]>\.hwrap\{display:inline-flex/);
 assert.match(css,/:focus-within \.cs-enrich/);
});
test('enrichment updates one cell without rebuilding or resetting table scroll',()=>{
 const c=boot(),column={key:'custom99',name:'Signals',mode:'ai',type:'Text',prompt:'Signals',values:{1:'Old'}};
 c.api.columns.push(column);c.S.module='discover';c.S.entity='accounts';
 const scroller={scrollLeft:1200,scrollTop:88},target={style:{},innerHTML:'',getBoundingClientRect:()=>({width:280}),closest:()=>scroller,setAttribute(){}};
 c.document.querySelector=()=>target;c.renderTable=()=>assert.fail('Enrichment must not rebuild the table');
 let done;c.enqueueTask=(name,callback)=>{done=callback;return {};};
 c.api.enrich(column.key,1,c.trigger);c.api.confirmEnrichment();assert.match(target.innerHTML,/Enriching/);assert.equal(scroller.scrollLeft,1200);assert.equal(target.style.minWidth,'280px');
 scroller.scrollLeft=900;done();assert.match(target.innerHTML,/Hiring a RevOps leader/);assert.equal(scroller.scrollLeft,900);assert.equal(scroller.scrollTop,88);
});
test('columns and edited values survive a fresh page session',()=>{const store=new Map(),c=boot(store);c.api.set('name','Notes');c.api.save(false);const input=c.document.getElementById('cs-value');input.value='Keep this';input.reportValidity=()=>true;c.api.saveValue(c.api.columns[0].key,1);const next=boot(store);assert.equal(next.api.columns[0].values[1],'Keep this');next.api.set('name','Other');next.api.save(false);assert.notEqual(next.api.columns[0].key,next.api.columns[1].key);});
test('editing AI settings preserves existing cell values',()=>{const c=boot();c.api.mode('ai');c.api.preset('Tech stack');c.api.preview();c.api.save(true);const col=c.api.columns[0];col.values[1]='Manually corrected';c.api.open(c.trigger,col);c.api.set('name','Renamed');c.api.save(true);assert.equal(c.api.columns[0].values[1],'Manually corrected');});
test('changing populated column type is rejected without data loss',()=>{const c=boot();c.api.set('name','Notes');c.api.save(false);const col=c.api.columns[0];col.values[1]='Important';c.api.open(c.trigger,col);c.api.set('type','Number');c.api.save(false);assert.equal(c.api.columns[0].type,'Text');assert.equal(c.api.columns[0].values[1],'Important');});
test('research settings invalidate a previous sample',()=>{const c=boot();c.api.mode('ai');c.api.preset('Tech stack');c.api.preview();c.api.set('region','APAC');c.api.save(true);assert.equal(c.api.columns.length,0);});
test('duplicate choices are normalized',()=>{const c=boot();c.api.set('name','Region');c.api.set('type','Select');c.api.set('options',' US\nUS\n UK\n');c.api.save(false);assert.equal(c.api.columns[0].options,'US\nUK');});
test('storage failures retain session data and report the limitation',()=>{const c=boot();c.localStorage.setItem=()=>{throw Error('Unavailable')};c.api.set('name','Notes');c.api.save(false);assert.equal(c.api.columns.length,1);assert.match(c.lastToast,/session/);});
test('preview shows company logos and varied semantic fit badges',()=>{const c=boot();c.scopedResults=()=>[{id:1,name:'Ramp',fit:99},{id:2,name:'Brex',fit:99},{id:3,name:'Gusto',fit:99}];c.api.mode('ai');c.api.preset('ICP fit');c.api.set('icp','Saved ICP');c.api.preview();assert.match(c.markup,/Ramp.png/);for(const [tone,label] of [['hi','Strong fit'],['md','Medium fit'],['lo','Low fit']])assert.ok(c.markup.includes(`class="pill ${tone}">${label}`));assert.doesNotMatch(c.markup,/<table>/);});
test('signals use concrete demo examples while retaining prototype label',()=>{const c=boot();c.api.mode('ai');c.api.preset('Recent signals');c.api.preview();assert.match(c.markup,/Hiring a RevOps leader/);assert.match(c.markup,/Expanding the sales team/);assert.match(c.markup,/Prototype data/);assert.doesNotMatch(c.markup,/Sample only · evidence not connected/);});
test('manual and Savant drafts stay separate when switching',()=>{const c=boot();c.api.set('name','My notes');c.api.mode('ai');c.api.preset('Recent signals');c.api.preview();c.api.mode('manual');assert.match(c.markup,/value="My notes"/);assert.doesNotMatch(c.markup,/value="Buying signals"/);});
test('panel measures content height and reuses its shell',()=>{assert.match(css,/width:440px;height:auto/);assert.match(js,/const naturalHeight=pop.offsetHeight/);assert.match(js,/fitPanel\(pop,previousHeight,!reuse\)/);});
test('preset text streams progressively and finishes at the complete suggestion',()=>{const c=boot();c.api.mode('ai');const frames=[];c.requestAnimationFrame=fn=>{frames.push(fn);return frames.length;};c.matchMedia=()=>({matches:false});const input=c.document.getElementById('cs-prompt');input.isConnected=true;c.api.preset('Tech stack');frames.shift()(0);frames.shift()(0);assert.equal(input.value,'');frames.shift()(360);assert.ok(input.value.length>0&&input.value.length<'Which technologies does each account use?'.length);frames.shift()(720);assert.equal(input.value,'Which technologies does each account use?');});
test('refresh choices use chips and future accounts uses shared checkbox',()=>{const c=boot();c.api.mode('ai');assert.match(c.markup,/class="cs-schedule"/);assert.match(c.markup,/ColumnStudio.schedule\('Every 90 days'/);assert.match(c.markup,/class="us-checkbox"/);assert.doesNotMatch(c.markup,/<select onchange="ColumnStudio.set\('refresh'/);});
test('manual height is compact and menu type follows existing Columns weight',()=>{assert.doesNotMatch(css,/height:min\((300|412|620)px/);assert.match(css,/\.cs-select-menu \.pop-item\{min-height:36px;font-size:12px;font-weight:600/);assert.match(js,/'North America enterprise':'globe'/);assert.match(js,/'Payments expansion':'dollar'/);});
test('manual creates a genuinely empty field and preserves selected type',()=>{const c=boot();c.api.set('name','Renewal');c.api.set('type','Date');c.api.save(false);assert.equal(c.api.columns[0].type,'Date');assert.deepEqual(Object.keys(c.api.columns[0].values),[]);assert.doesNotMatch(c.lastToast,/research|filling/);});
test('required name, choices and duplicate names are validated',()=>{const c=boot();c.api.save(false);assert.equal(c.api.columns.length,0);c.api.set('name','Region');c.api.set('type','Select');c.api.save(false);assert.equal(c.api.columns.length,0);c.api.set('options','US\nUK');c.api.save(false);c.api.open(c.trigger);c.api.set('name','region');c.api.save(false);assert.equal(c.api.columns.length,1);});
test('AI ICP preview requires saved ICP and labels samples honestly',()=>{const c=boot();c.api.mode('ai');c.api.preset('ICP fit');c.api.preview();assert.doesNotMatch(c.markup,/Sample results/);c.api.set('icp','Saved ICP');c.api.preview();assert.match(c.markup,/Sample results/);assert.match(c.markup,/Prototype data/);assert.match(c.markup,/Auto-refresh off/);});
test('Savant preview keeps settings optional and uses clear forward and back actions',()=>{
 const c=boot();c.api.mode('ai');assert.match(c.markup,/<details data-cs-settings>/);assert.match(c.markup,/Preview results/);
 c.api.preset('Tech stack');c.api.preview();assert.match(c.markup,/Back to edit/);assert.match(c.markup,/>Add column</);assert.doesNotMatch(c.markup,/Create empty|Add sample column|id="cs-prompt"/);
 assert.ok(c.markup.indexOf('Sample results')<c.markup.indexOf('Column settings'));
 c.api.backToEdit();assert.match(c.markup,/Which technologies does each account use/);assert.doesNotMatch(c.markup,/Sample results/);
});
test('Start over clears only the active draft and keeps existing columns and the other tab',()=>{
 const c=boot();c.api.set('name','Existing');c.api.save(false);c.api.open(c.trigger);c.api.set('name','Manual draft');c.api.mode('ai');c.api.preset('ICP fit');c.api.set('icp','Saved ICP');c.api.preview();c.api.startOver();
 assert.match(c.markup,/id="cs-prompt"/);assert.doesNotMatch(c.markup,/Sample results|ICP classification/);assert.equal(c.api.columns[0].name,'Existing');
 c.api.mode('manual');assert.match(c.markup,/Manual draft/);
});
test('sample fill only affects chosen accounts',()=>{const c=boot();c.api.mode('ai');c.api.preset('Tech stack');c.api.preview();c.api.set('scope','Selected accounts');c.api.save(true);assert.deepEqual(Object.keys(c.api.columns[0].values),['1']);assert.match(c.lastToast,/No live research/);});
test('changed AI prompt cannot use stale preview',()=>{const c=boot();c.api.mode('ai');c.api.preset('Tech stack');c.api.preview();c.api.set('prompt','New question');c.api.save(true);assert.equal(c.api.columns.length,0);});
test('column removal is undoable',()=>{const c=boot();c.api.set('name','Notes');c.api.save(false);c.api.remove(c.api.columns[0].key);assert.equal(c.api.columns.length,0);c.api.undoRemove();assert.equal(c.api.columns.length,1);});
test('all four table renderers use scoped custom columns and the shared popover',()=>{
 for(const name of ['renderAcctTable','renderContactTable','renderPTable','renderPContacts']){
  const start=html.indexOf('function '+name+'('),end=html.indexOf('\nfunction ',start+1),body=html.slice(start,end);
  assert.match(body,/ColumnStudio.cell/);assert.match(body,/ColumnStudio.header/);assert.match(body,/ColumnStudio\?\.visible\(\)/);
 }
 const head=html.slice(html.indexOf('function addColumnHead('),html.indexOf('function renderTable('));
 assert.match(head,/ColumnStudio.open\(this\)/);assert.doesNotMatch(head,/askSavantColumn/);
});
test('all Next best action recommendation copy and list mounts are removed',()=>{assert.doesNotMatch(html,/next best action|id="pNba"|renderPNba\(/i);assert.match(html,/function pShowActNow/);assert.match(html,/function openSource/);});
test('all inline application scripts still parse',()=>{for(const [,attrs,body] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)){if(/src=|application\/json/.test(attrs)||!body.trim())continue;new vm.Script(body);}});

test('module and entity isolate columns, names, selected fills and persistence',()=>{
 const storage=new Map(),c=boot(storage);
 c.contactOverviewList=()=>[{id:101,acct:1,name:'Contact One'},{id:102,acct:2,name:'Contact Two'}];
 c.pContactList=()=>[{id:201,acct:1,name:'Prospect Contact'}];
 c.prospectFiltered=()=>[{a:{id:3,name:'Prospect Company',tech:['CRM']}}];
 c.contactAva=()=>'<span>Contact</span>';c.acctById=()=>({tech:['AWS']});c.renderPTable=()=>{};
 const views=[['discover','accounts',1],['discover','contacts',101],['prospects','accounts',3],['prospects','contacts',201]];
 for(const [module,entity,id] of views){
  Object.assign(c.S,{module,entity,pView:entity,selection:new Set([id]),contactSelection:new Set([id]),pSel:new Set([id]),pContactSel:new Set([id])});
  c.api.open(c.trigger);c.api.mode('ai');c.api.preset('Tech stack');c.api.set('scope','Selected '+entity);c.api.set('name','Same name');c.api.preview();c.api.save(true);
  assert.equal(c.api.visible().length,1);
  assert.deepEqual(Object.keys(c.api.visible()[0].values),[String(id)]);
  assert.equal(c.api.visible()[0].entity,entity);assert.equal(c.api.visible()[0].module,module);
  assert.doesNotMatch(c.markup,/Ask Savant/);
 }
 assert.equal(c.api.columns.length,4);
 const restored=boot(storage);assert.equal(restored.api.columns.length,4);assert.equal(restored.api.visible().length,1);
});
