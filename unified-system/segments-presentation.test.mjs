import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import { segmentEmoji, segmentSwitchOptions, sourcePeopleEmptyState, memberResultsEmptyState } from './segments-presentation.mjs';
import { JOURNEY_STATES } from './segments-journey.mjs';

test('Segments uses saved journey states without a preview mode or preview-only action locks',()=>{
  const source=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
  assert.doesNotMatch(source,/journeyPreview|setJourneyPreview|previewState|Journey states preview|Exit preview|Preview states/);
  assert.match(source,/memberJourney\(s,c,campaign\)/);
  assert.match(source,/memberJourney\(segment,contact,campaign\)/);
  assert.match(source,/journeyFor\(s,contact,campaign\)/);
  assert.match(source,/icon="export" disabled=\{!rows.length\}/);
  assert.match(source,/<Check label=\{`Select all/);
});

test('member export is secondary and preserves selected and filtered CSV scope',()=>{
  const source=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
  assert.doesNotMatch(source,/<Btn quiet icon="export"/);
  assert.doesNotMatch(source,/<button className="bulk-act icon-only" aria-label="Export selected members"/);
  assert.match(source,/<Menu label="More member actions"><MenuAction icon="export" disabled=\{!rows.length\}/);
  assert.match(source,/<BulkMemberActions onExport=\{\(\)=>setModal\("export"\)\}\/>/);
  assert.match(source,/aria-label="More selected-member actions"/);
  assert.match(source,/Selected member actions/);
  const bulkStart=source.indexOf('<div className="bulkbar sx-bulk">');
  const removeAction=source.indexOf('aria-label="Remove from segment"',bulkStart);
  const moreActions=source.indexOf('<BulkMemberActions',bulkStart);
  const clearSelection=source.indexOf('aria-label="Clear selection"',bulkStart);
  assert.ok(removeAction<moreActions && moreActions<clearSelection);
  assert.match(source,/chosen.length \? "Export selected members" : `Export \$\{kind\}`/);
  assert.match(source,/rows=\{chosen.length \? rows.filter\(\(r\) => chosen.includes\(r.id\)\) : rows\}/);
  assert.match(source,/<Popover.Close className="pop-item" onClick=\{onClick\} disabled=\{disabled\}/);
});

test('approval empty states use the contextual outreach illustration family',()=>{
  const source=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
  assert.match(source,/function ApprovalReviewEmpty\(\{ filtered = false \}\)/);
  assert.match(source,/approval-filter-empty-v3\.png/);
  assert.match(source,/approval-review-empty-v3\.png/);
  assert.match(source,/<ApprovalReviewEmpty filtered \/>/);
  assert.match(source,/<ApprovalReviewEmpty \/>/);
  assert.ok(existsSync(new URL('../assets/segment-empty-states/approval-filter-empty-v3.png',import.meta.url)));
  assert.ok(existsSync(new URL('../assets/segment-empty-states/approval-review-empty-v3.png',import.meta.url)));
});

test('campaign workspace has distinct attached and unattached campaign states',()=>{
  const source=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
  assert.match(source,/function CampaignEmptyState\(\{ archived, campaigns, onAttach, onCreate \}\)/);
  assert.match(source,/function AttachedCampaignState\(\{ campaign, archived, onReview, onOpen \}\)/);
  assert.match(source,/campaign-unattached-v2\.png/);
  assert.match(source,/campaign-attached-v2\.png/);
  assert.match(source,/Attach campaign/);
  assert.match(source,/Create new campaign/);
  assert.match(source,/Review approvals/);
  assert.match(source,/bridge\.openCampaign\(campaign,s,m\.people\.length\)/);
  assert.ok(existsSync(new URL('../assets/segment-empty-states/campaign-unattached-v2.png',import.meta.url)));
  assert.ok(existsSync(new URL('../assets/segment-empty-states/campaign-attached-v2.png',import.meta.url)));
});

test('draft generation confirms scope before opening the Savant review workspace',()=>{
  const source=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
  assert.match(source,/function GenerationCreditConfirmation\(\{campaign,people,onClose,onConfirm\}\)/);
  assert.match(source,/function DraftGenerationFlow\(\{segment,campaign,ids,onClose,onSaved\}\)/);
  assert.match(source,/Generate campaign drafts/);
  assert.match(source,/estimated credits/);
  assert.match(source,/No credits are charged and no outreach is sent/);
  assert.match(source,/<DraftGenerationFlow segment=\{s\} campaign=\{campaign\} ids=\{modal\.generate\}/);
  assert.match(source,/Smart generate/);
  assert.match(source,/Write your own/);
  assert.match(source,/Custom generation prompt/);
  assert.match(source,/Why this message/);
  assert.match(source,/Save for approval/);
  assert.match(source,/<Modal wide fullscreen className="sx-studio-dialog"/);
  assert.match(source,/function DraftContactContext/);
  assert.match(source,/Contact context/);
  assert.match(source,/Campaign sequence/);
  assert.match(source,/Sequence preview/);
  const styles=readFileSync(new URL('./segments.css',import.meta.url),'utf8');
  assert.match(styles,/\.sx-modal\.fullscreen\{[^}]*width:100vw/);
  assert.match(styles,/\.sx-studio-dialog\.fullscreen \.sx-draft-studio\{grid-template-columns:264px minmax\(0,1fr\) 330px/);
});

test('approval-list company logos grow without changing selection controls',()=>{
  const styles=readFileSync(new URL('./segments.css',import.meta.url),'utf8');
  assert.match(styles,/\.sx-person-account>span:first-child,\.sx-person-account \.co-ava\{[^}]*width:16px!important/);
  assert.match(styles,/\.sx-review-list \.sx-person-account>span:first-child,\.sx-review-list \.sx-person-account \.co-ava\{width:18px!important;height:18px!important/);
});

test('every campaign-status filter has contextual recoverable empty copy',()=>{
  const statuses=[...JOURNEY_STATES,'No drafts','Ready to enroll','Approved · held','Queued (demo)','Paused (demo)'];
  for(const status of statuses){
    const state=memberResultsEmptyState({status});
    assert.ok(state.title.length>0);
    assert.equal(state.canClear,true,status);
    assert.match(state.description,/current view/);
    const searched=memberResultsEmptyState({status,query:'Missing person'});
    assert.equal(searched.title,'No people match these filters');
    assert.ok(searched.description.includes(status));
  }
  assert.equal(new Set(statuses.map(status=>memberResultsEmptyState({status}).title)).size,statuses.length);
});
test('All statuses distinguishes search recovery from an empty audience',()=>{
  assert.equal(memberResultsEmptyState({query:'No match'}).canClear,true);
  assert.equal(memberResultsEmptyState({query:'   '}).canClear,false);
  assert.equal(memberResultsEmptyState().title,'Bring the right people into this segment');
  assert.equal(memberResultsEmptyState({status:'Future status'}).title,'No people with this status');
});

test('segment switcher excludes current/archived destinations and sorts without mutating records', () => {
  const rows=[{id:'z',name:'Zulu',mode:'static'},{id:'c',name:'Current'},{id:'a',name:'Alpha'},{id:'x',name:'Archived',archived:true}];
  const before=JSON.stringify(rows);
  assert.deepEqual(segmentSwitchOptions(rows,'c').map(s=>s.id),['a','z']);
  assert.deepEqual(segmentSwitchOptions(rows,'c','  ALP ').map(s=>s.id),['a']);
  assert.deepEqual(segmentSwitchOptions(rows,'c','missing'),[]);
  assert.equal(JSON.stringify(rows),before);
});

test('each current segment title has a distinct contextual identity', () => {
  const pairs = [
    ['QA · segments end-to-end', '🧪'],
    ['Pricing intent', '🏷️'],
    ['Enterprise FinTech', '🏦'],
    ['Website visitors', '🌐'],
    ['RevOps leaders · high-fit fintech', '⚙️'],
    ['Finance leaders · verified email', '💰'],
    ['High-fit accounts · high engagement', '🎯'],
    ['Salesforce accounts', '☁️'],
    ['Singapore expansion', '🇸🇬'],
    ['Growth-stage fintech', '🌱'],
    ['Recent intent spikes', '⚡'],
    ['ABM Tier 1', '🏆'],
  ];
  for (const [title, emoji] of pairs) assert.equal(segmentEmoji(title), emoji);
  assert.equal(new Set(pairs.map(([title]) => segmentEmoji(title))).size, pairs.length);
});

test('identity stays title-based across casing, punctuation and duplicate suffixes', () => {
  assert.equal(segmentEmoji('HIGH‑FIT accounts'), '🎯');
  assert.equal(segmentEmoji('Pricing intent (copy 2)'), '🏷️');
  assert.equal(segmentEmoji('Finance team'), '💰');
});

test('Add to segments uses the same emoji identity as the segment table', () => {
  const source=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
  const picker=source.slice(source.indexOf('function AddToSegment('),source.indexOf('function mount('));
  assert.match(picker,/className="sx-symbol sx-segment-emoji" aria-hidden="true">\{segmentEmoji\(s\.name\)\}/);
});

test('unknown or missing titles get a neutral segment identity', () => {
  assert.equal(segmentEmoji('Custom audience'), '🗂️');
  assert.equal(segmentEmoji(null), '🗂️');
});

test('source people distinguishes filtered candidates from a fully included audience', () => {
  const filtered = sourcePeopleEmptyState({ availableCount: 12, knownCount: 60, accountCount: 65 });
  assert.equal(filtered.title, 'No people match these filters');
  assert.equal(filtered.canClear, true);
  const included = sourcePeopleEmptyState({ availableCount: 0, knownCount: 60, accountCount: 65 });
  assert.equal(included.title, 'Everyone available is already here');
  assert.match(included.description, /All 60 known contacts across these 65 accounts are already included/);
  assert.equal(included.canClear, false);
});

test('source people does not claim zero-contact or zero-account audiences are complete', () => {
  assert.equal(sourcePeopleEmptyState({ availableCount: 0, knownCount: 0, accountCount: 6 }).title, 'No known contacts yet');
  assert.equal(sourcePeopleEmptyState({ availableCount: 0, knownCount: 0, accountCount: 0 }).title, 'Start with accounts');
});

test('source people copy handles a single account and contact', () => {
  assert.equal(sourcePeopleEmptyState({ availableCount: 0, knownCount: 1, accountCount: 1 }).description, 'The known contact across this account is already included in this segment.');
  assert.match(sourcePeopleEmptyState({ availableCount: 0, knownCount: 0, accountCount: 1 }).description, /^This account does not/);
});
