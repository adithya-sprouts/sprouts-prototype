import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const app=readFileSync(new URL('./intelligence-lab/intelligence.js',import.meta.url),'utf8');
const between=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
function chips(records,days,filter='all'){
 const cards=records.map(([kind,age])=>({dataset:{changeKind:kind,ageDays:age},hidden:false}));
 const nav={innerHTML:''},empty={},count={setAttribute(){}};
 const feed={querySelectorAll:()=>cards,querySelector:()=>empty};
 const root={querySelector:s=>s.includes('change-filters')?nav:s.includes('-feed')?feed:count};
 const context={PAPER_AI:{whatsWindowDays:days,whatsChangeFilter:filter},document:root,paiBriefEmptyState:()=>'<p>No changes</p>'};
 vm.runInNewContext(between(html,'function paiApplyWhatsFilters','function paiSetWhatsChangeFilter'),context);context.paiApplyWhatsFilters(root);
 return {cards,nav,empty,count,state:context.PAPER_AI};
}
test('conditional chips count available records and omit absent awards/patents',()=>{const h=chips([['news',2],['signals',0],['engagement',7]],7);assert.doesNotMatch(h.nav.innerHTML,/Engagement/);assert.doesNotMatch(h.nav.innerHTML,/Awards|Patents/);assert.equal(h.count.textContent,3);});
test('window change removes now-empty chip and resets stale selection',()=>{const h=chips([['signals',0],['engagement',7]],1,'engagement');assert.equal(h.state.whatsChangeFilter,'all');assert.doesNotMatch(h.nav.innerHTML,/Engagement/);assert.equal(h.count.textContent,1);});
test('empty and unknown-date records never fabricate in-window counts',()=>{const h=chips([['news',''],['signals',100]],90);assert.equal(h.count.textContent,0);assert.equal(h.empty.hidden,false);assert.doesNotMatch(h.nav.innerHTML,/News & mentions|Signals/);});
test('all supported windows filter records independently',()=>{for(const days of [1,7,30,90]){const h=chips([['news',1],['news',7],['news',30],['news',90]],days);assert.equal(h.count.textContent,[1,7,30,90].indexOf(days)+1);}});
test('conditional award chip only exists for available records',()=>{assert.match(chips([['awards',2]],7).nav.innerHTML,/Awards/);assert.doesNotMatch(chips([['awards',2]],1).nav.innerHTML,/Awards/);});
test('financial totals preserve missing values and unit scales',()=>{const c={};vm.runInNewContext(between(app,'function financialAmount','function financials'),c);assert.equal(c.financialAmount('—'),null);assert.equal(c.financialAmount('$1.2B'),1200000000);assert.equal(c.financialTotal([{Amount:'$15.4M'},{Amount:'$26.3M'},{Amount:'$44.6M'},{Amount:'—'}]),'$86,300,000');});
test('product pages bound a 30000-record test fixture to twelve rendered cards',()=>{let rendered=0;const el={innerHTML:''};const state={view:'innovation',tab:'Products',query:'',limit:12,productPage:1,productCategory:'All'};const c={state,snapshot:{products:Array.from({length:30000},(_,i)=>({name:'Test fixture '+i}))},$:()=>el,productCatalogue:r=>{rendered=r.length;return 'cards';},note:()=>'',icon:()=>'',esc:String,matches:()=>true,empty:()=>'',refineList(){}};vm.runInNewContext(between(app,'function accountRecordPagination(',"const defaults="),c);c.renderList();assert.equal(rendered,12);assert.match(el.innerHTML.replace(/<[^>]*>/g,''),/1–12 of 30000/);state.productPage=2500;c.renderList();assert.equal(rendered,12);assert.match(el.innerHTML.replace(/<[^>]*>/g,''),/29989–30000/);});
test('map zoom is bounded and resets rather than losing map access',()=>{const c={PAPER_AI:{},document:{querySelector:()=>null}};vm.runInNewContext(between(html,'function paiSetOfficeZoom','function paiOfficeMapMarkup'),c);c.paiSetOfficeZoom(99);assert.equal(c.PAPER_AI.officeZoom,8);c.paiSetOfficeZoom(0);assert.equal(c.PAPER_AI.officeZoom,1);});
test('activity kind and search combine, including accurate empty count',()=>{
 const rows=[{dataset:{search:'updated analysis',activityKind:'audit'}},{dataset:{search:'email reply',activityKind:'email'}}];const count={},empty={};const host={querySelectorAll:()=>rows,querySelector:s=>s.includes('header')?count:empty};const c={PAPER_AI:{activityKind:'audit'},document:{querySelector:()=>host}};vm.runInNewContext(between(html,'function paiFilterActivityRows','function paiSetActivityKind'),c);c.paiFilterActivityRows('');assert.equal(rows[0].hidden,false);assert.equal(rows[1].hidden,true);assert.equal(count.textContent,'1 of 2');c.paiFilterActivityRows('absent');assert.equal(empty.hidden,false);assert.equal(count.textContent,'0 of 2');
 const handler=html.match(/onchange="(paiSetActivityKind[^\"]+)"/)[1];assert.doesNotThrow(()=>new Function(handler));
});
test('competition export creates a local file with selected analysis and no transmission',async()=>{let blob,link={click(){this.clicked=true}};const c={PAPER_AI:{selectedCompetitor:'ZoomInfo'},paiCompetitionText:()=> 'Sample analysis',closePop(){},Blob,URL:{createObjectURL:b=>{blob=b;return 'blob:local';},revokeObjectURL(){}},document:{createElement:()=>link},setTimeout:()=>{}};vm.runInNewContext(between(html,'function paiExportCompetition(format)','const paiCompetitionBeforeActions'),c);c.paiExportCompetition('json');assert.equal(link.download,'competitive-analysis.json');assert.equal(link.clicked,true);assert.deepEqual(JSON.parse(await blob.text()),{company:'Philips',competitor:'ZoomInfo',sample:true,analysis:'Sample analysis'});});
