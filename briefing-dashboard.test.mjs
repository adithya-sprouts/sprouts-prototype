import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const css=readFileSync(new URL('./intelligence-lab/briefing-dashboard.css',import.meta.url),'utf8');
const between=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const renderer=between('paperAIWhatsNew=function(){','paperAICompanyProfile=function(company)');
test('parked account brief is absent without replacing the established feed',()=>{assert.doesNotMatch(renderer,/sd-brief|sd-aurora|savantOrbMarkup|paiOpenAccountBrief|Security is the next gate/);assert.match(renderer,/pai-whats-v5-feed/);});
test('both illustrated empty states are local assets with honest coverage copy',()=>{
  const context={ic:()=>''};
  runInNewContext(between('function paiBriefEmptyState(','function paiOpenAccountBrief('),context);
  for(const kind of ['patents','awards']){
    const markup=context.paiBriefEmptyState(kind);
    assert.ok(existsSync(new URL(`./assets/whats-new/${kind}-quiet.png`,import.meta.url)));
    assert.match(markup,/saved account snapshot/);assert.match(markup,/paiSetWhatsChangeFilter\('all'\)/);
    assert.match(markup,new RegExp(`${kind}-quiet.png`));
  }
  assert.doesNotMatch(context.paiBriefEmptyState('<bad>'),/<bad>/);
});
test('parked entry cannot open, generate or advance a brief',()=>{let notice;const context={paiToast:text=>notice=text};runInNewContext(between('function paiOpenAccountBrief(){','paperAIWhatsNew=function(){'),context);assert.equal(context.paiOpenAccountBrief(),false);assert.match(notice,/on hold/);assert.match(between('function paiOpenWhatsNewRecord(view){','function paiOpenWhatsNewChange('),/if\(view.kind==='Account brief'\)return paiOpenAccountBrief\(\)/);assert.match(html,/const PAI_WHATS_NEW_MEETING_VIEW=/);});
test('ranked feed restores the previous change and engagement entries without v2 meeting or next-move widgets',()=>{
  const context={URL,ic:()=>'',esc:String,paperAIWhatsNew:null,PAPER_AI:{},PAI_CONTACTS:[{name:'Anita Rao',photo:'existing-anita.png'}],savantOrbMarkup:()=>'',paiBadge:()=>'',paiWhatsChangeIcon:()=>'',paperAINewsLogo:()=>'',paiEngagementEvent:()=>({person:'Anita Rao',time:'4m ago'})};
  runInNewContext(between('const PAI_WHATS_NEW_CHANGE_VIEWS=','const PAI_WHATS_NEW_MEETING_VIEW=')+renderer,context);
  const markup=context.paperAIWhatsNew();
  for(let i=0;i<4;i++)assert.ok(markup.includes(`paiOpenWhatsNewChange(${i})`));
  for(let i=1;i<3;i++)assert.ok(markup.includes(`paiOpenWhatsNewEngagement(${i})`));
  assert.equal((markup.match(/class="pai-whats-v5-update"/g)||[]).length,7);
  assert.doesNotMatch(markup,/paiOpenAccountBrief|Savant account brief/);
  assert.doesNotMatch(markup,/sd-prep|sd-meeting|sd-next|Latest engagement/);
  assert.match(markup,/Anita needs EU data-residency confirmation/);
  assert.match(markup,/paiOpenWhatsNewReply\(\)/);

  assert.doesNotMatch(markup,/Prototype data|Prototype event|Forwarded internally after/);
  assert.doesNotMatch(markup,/9 verified sources|Forwarded internally after/);
});

test('change details preserve the grounded feed headings and exact-source action',()=>{
  const block=between('const PAI_WHATS_NEW_CHANGE_VIEWS=','const PAI_WHATS_NEW_ENGAGEMENT_VIEWS=');
  const context={};runInNewContext(block+';globalThis.records=PAI_WHATS_NEW_CHANGE_VIEWS;',context);
  assert.equal(context.records.length,4);
  assert.match(renderer,/PAI_WHATS_NEW_CHANGE_VIEWS.map/);
  assert.doesNotMatch(context.records[0].title,/buying threshold/);
  assert.match(between('function paiOpenWhatsNewRecord(view){','function paiOpenWhatsNewChange('),/Open exact source/);
});
