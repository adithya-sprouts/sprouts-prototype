import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {blankSegment, rule, membership, draftMessages, removeMembers} from './segments-model.mjs';
import {REQUIRED_PEOPLE_COLUMNS, nextSort, sortRecords, contactFieldState, creationModeDraft, enrollmentRegistry, activeEnrollmentFor, sequenceGate, editableContact, bulkPlan, approveSelected, queueSelected, composeDrafts} from './segments-workflow.mjs';
const ui=readFileSync(new URL('./segments.jsx',import.meta.url),'utf8');
const host=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
const styles=readFileSync(new URL('./segments.css',import.meta.url),'utf8');

test('Segments reuses the Contacts renderer and enrichment action without a second visual pattern',()=>{
  assert.match(host,/prospectContactFieldMarkup\(cn,'email'\)/);
  assert.match(host,/prospectContactFieldMarkup\(cn,'phone'\)/);
  assert.match(host,/contactField:\(contact,field\)=>prospectContactFieldMarkup\(contact,field,true\),enrichContact/);
  const field=ui.slice(ui.indexOf('function ContactField('),ui.indexOf('function Btn('));
  assert.match(field,/bridge\.contactField\(contact,field\)/);
  assert.match(field,/bridge\.enrichContact\(contact.id,button,field,publish\)/);
  assert.doesNotMatch(field,/sx-contact-state|Enriched|Not enriched/);
});

test('Create segment reuses the Prospects owner-picker anatomy',()=>{
  assert.match(host,/owners:\(\)=>OWNERS\.map\(\(\[name,initial,color\]\)=>\(\{name,initial,color\}\)\)/);
  const picker=ui.slice(ui.indexOf('function OwnerPicker('),ui.indexOf('function Disclosure('));
  assert.match(picker,/sx-owner-trigger/);
  assert.match(picker,/className="pop sx-owner-menu"/);
  assert.match(picker,/className={'pop-item sx-owner-option'/);
  assert.match(picker,/role="menuitemradio"/);
  assert.match(picker,/aria-checked=/);
});

test('Create segment restores the original explicit Dynamic and Static setup paths',()=>{
  const editor=ui.slice(ui.indexOf('function Editor('),ui.indexOf('function Detail('));
  assert.doesNotMatch(editor,/if\(!id\)return/);
  assert.match(editor,/\['dynamic','static'\]\.map/);
  assert.match(editor,/Dynamic · guided by Savant/);
  assert.match(editor,/Static · build manually/);
  assert.match(editor,/Step 1 · Segment details/);
  assert.match(editor,/Create segment/);
});

test('legacy Segment list preserves fixed lanes instead of compressing columns',()=>{
  const table=host.slice(host.indexOf('#pgrid.segments-grid'),host.indexOf('.segment-empty'));
  assert.match(table,/min-width:1150px/);
  for(const lane of ['340px','120px','96px','100px','190px','42px']) assert.ok(table.includes(lane));
  assert.match(table,/overflow:hidden;text-overflow:ellipsis/);
});

test('generic Segment empty states do not fall back to decorative utility icons',()=>{
  const empty=ui.slice(ui.indexOf('function Empty('),ui.indexOf('function MemberResultsEmpty('));
  assert.doesNotMatch(empty,/<Icon name="layers"/);
});

test('list sorting toggles both ways, uses numeric recency and never mutates records',()=>{
  const records=[{name:'Zulu',owner:'You',updatedAt:10},{name:'Alpha',owner:'Priya S.',updatedAt:30},{name:'Beta',owner:'Ananya R.',updatedAt:20}];
  let sort=nextSort({key:'updatedAt',direction:'desc'},'name');
  assert.deepEqual(sortRecords(records,sort).map(x=>x.name),['Alpha','Beta','Zulu']);
  sort=nextSort(sort,'name');
  assert.deepEqual(sortRecords(records,sort).map(x=>x.name),['Zulu','Beta','Alpha']);
  assert.deepEqual(sortRecords(records,{key:'updatedAt',direction:'desc'}).map(x=>x.updatedAt),[30,20,10]);
  assert.deepEqual(sortRecords(records,{key:'updatedAt',direction:'asc'}).map(x=>x.updatedAt),[10,20,30]);
  assert.deepEqual(sortRecords(records,{key:'owner',direction:'asc'}).map(x=>x.owner),['Ananya R.','Priya S.','You']);
  assert.deepEqual(sortRecords(records,{key:'owner',direction:'desc'}).map(x=>x.owner),['You','Priya S.','Ananya R.']);
  assert.equal(records[0].name,'Zulu');
});
test('list loses Export and standalone sort but retains categories and header controls',()=>{
  const index=ui.slice(ui.indexOf('function Index('),ui.indexOf('function choices('));
  assert.doesNotMatch(index,/ExportModal|>Export<|Sort segments/);
  for(const label of ['Dynamic','Static','Archived'])assert.ok(index.includes(`label: "${label}"`));
  assert.match(index,/<DataColumnHead/);
  for(const field of ['name','updatedAt','owner'])assert.ok(index.includes(`['${field}',`));
  assert.match(index,/onSort=\{setSort\}/);assert.match(index,/onMove=/);assert.match(index,/onResize=\{indexColumns.resize\}/);
  assert.ok(index.includes('<OwnerPicker compact value={s.owner} owners={bridge.owners()}'));
});
test('static creation starts empty even after configuring a dynamic audience',()=>{
  const draft={...blankSegment(['CRM']),name:'New audience',accountRules:[rule('fit',80,'gte')],peopleRules:[rule('title','VP','contains')],accountIds:[1],contactIds:[2]};
  const next=creationModeDraft(draft,'static',['CRM']);
  assert.equal(next.name,'New audience');assert.equal(next.autoPeople,false);
  for(const field of ['sources','accountRules','peopleRules','accountIds','contactIds','manualAccountIds'])assert.deepEqual(next[field],[]);
  assert.deepEqual(membership(next,[{id:1,fit:90}],[{id:2,acct:1}]),{accounts:[],people:[]});
  const dynamic=creationModeDraft(next,'dynamic',['CRM','CRM','Website Visitors']);
  assert.deepEqual(dynamic.sources,['CRM','Website Visitors']);assert.equal(dynamic.autoPeople,true);
});
test('required people fields cannot be hidden and every member header supports sorting',()=>{
  assert.deepEqual(REQUIRED_PEOPLE_COLUMNS,['name','title','email','phone','status']);
  assert.match(ui,/required\(key\)\|\|visibleCols\[kind\]/);
  assert.match(ui,/if\(required\(key\)\)return/);
  assert.match(ui,/function MemberColumnHead/);
  assert.match(ui,/onSort\(\{key:null,direction:null\}\)/);
  assert.match(ui,/aria-label=\{`Resize \$\{label\} column`\}/);
  assert.match(ui,/data-column-field=\{field\}/);
  assert.match(ui,/aria-label=\{`Reorder \$\{label\} column`\}.*onPointerDown=\{beginColumnMove\}/);
  assert.match(ui,/event\.altKey/);
});
test('column drag uses a travelling preview, captured pointer and explicit insertion edge',()=>{
  assert.match(ui,/grip\.setPointerCapture\(pointerId\)/);
  assert.match(ui,/ghost\.className='sx-column-drag-preview'/);
  assert.match(ui,/translate3d\(\$\{Math\.round\(moveEvent\.clientX\+14\)\}px,\$\{Math\.round\(moveEvent\.clientY\+12\)\}px,0\)/);
  assert.match(ui,/sx-column-drop-before/);
  assert.match(ui,/onMove\(field,\{target,before\}\)/);
  assert.match(styles,/\.sx-column-drag-preview\{position:fixed;z-index:10000/);
  assert.match(styles,/th\.sx-column-dragging/);
});
test('a completed column drop settles visually and announces its new position',()=>{
  assert.match(ui,/const settleColumn=key=>requestAnimationFrame/);
  assert.match(ui,/classList\.add\('sx-column-dropped'\)/);
  assert.match(ui,/setColumnAnnouncement\(`\$\{label\} moved to column \$\{position\}\.\`\)/);
  assert.match(ui,/role="status" aria-live="polite">\{columnAnnouncement\}/);
  assert.match(styles,/@keyframes sxColumnDropped/);
  assert.match(styles,/thead th\.sx-column-dropped\{animation:sxColumnDropped/);
});
test('member columns stop at readable field-specific widths and contain overflowing cell content',()=>{
  assert.match(ui,/const MEMBER_COLUMN_MIN_WIDTHS=/);
  assert.match(ui,/function validColumnWidths/);
  assert.match(ui,/validColumnWidths\(stored\(sessionStorage,MEMBER_STORAGE\.widths/);
  assert.match(ui,/Math\.max\(columnMinWidth\(key\),Math\.min\(420,Math\.round\(width\)\)\)/);
  assert.match(styles,/\.sx-member-table tbody td\{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\}/);
  assert.match(styles,/\.sx-contact-field\{display:block;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap\}/);
});
test('member table fills its viewport and clamps stale horizontal scroll after column changes',()=>{
  assert.match(ui,/style=\{\{width:'100%',minWidth:tableWidth\}\}/);
  assert.match(ui,/scroll\.scrollLeft=Math\.min\(scroll\.scrollLeft,Math\.max\(0,scroll\.scrollWidth-scroll\.clientWidth\)\)/);
  assert.match(ui,/\[kind,visibleCols,columnWidths,columnOrder\]/);
});
test('enrichment states distinguish missing, pending, failed and enriched values per field',()=>{
  for(const field of ['email','phone']) {
    for(const value of ['',null,'—','Not enriched','Not available'])assert.equal(contactFieldState({[field]:value},field).label,'Not enriched');
    assert.equal(contactFieldState({[field]:'known',enrichment:{[field]:'pending'}},field).label,'Enrichment pending');
    assert.equal(contactFieldState({[field]:'',enrichment:{[field]:'failed'}},field).label,'Enrichment failed');
  }
  assert.equal(contactFieldState({email:'qa@example.test'},'email').label,'Enriched');
  assert.equal(contactFieldState({phone:'+1 202-555-0100'},'phone').label,'Enriched');
  assert.equal(contactFieldState({email:'q***@example.test',verified:false},'email').label,'Not enriched');
  assert.equal(contactFieldState({email:'q***@example.test',verified:true},'email').label,'Enriched');
  assert.equal(contactFieldState({email:'qa@example.test',enrichment:{phone:'pending'}},'email').label,'Enriched');
});
test('People remains default and contact sourcing is scoped unless manually choosing Static members',()=>{
  assert.match(ui,/\[kind, setKind\] = useState\("people"\)/);
  assert.match(ui,/function MemberPicker\(\{segment:s,kind,onClose,onAdded,allPeople=false,accountScopeIds=null\}\)/);
  assert.match(ui,/allPeople\?accounts\(\).some\(a=>a.id===c.acct&&allowed\(a\)\):accountIds.has\(c.acct\)/);
  assert.match(ui,/'Source Contacts'/);
  assert.match(ui,/Source contacts for \$\{chosen.length\} selected accounts/);
  assert.match(ui,/Add \$\{chosen.length\} selected contacts to a segment/);
  const detail=ui.slice(ui.indexOf('function Detail('),ui.indexOf('function RulesPanel('));
  assert.doesNotMatch(detail,/>\{kind === "people" \? "Source Contacts" : "Add accounts"\}<\/Btn>/);
  assert.match(detail,/headerActions=\{<><Btn icon="plus"/);
  assert.doesNotMatch(detail,/Open in Prospects/);
});
test('People summary reports actual contact membership rather than implying every account contact belongs',()=>{
  assert.match(ui,/<Icon name="users"\/>People <span className="n">\{m\.people\.length\}<\/span>/);
  assert.doesNotMatch(ui,/Across member accounts/);
});

function lifecycle(){
  const campaign={id:'c1',name:'Test campaign',steps:[{name:'Intro',channel:'Email'}]};
  const people=[1,2,3,4,5].map(id=>({id,name:'QA '+id,acct:1,email:`qa${id}@example.test`,verified:true}));
  const segment={...blankSegment(),id:'s1',campaignId:campaign.id};
  for(const person of people.slice(1))segment.drafts[person.id]=draftMessages(campaign,person,{name:'QA account'});
  segment.drafts[3].forEach(d=>d.approved=true);
  segment.drafts[4][0].body='';
  const store={segments:[segment],campaigns:[campaign],sequenceEnrollments:{5:{campaignId:'other',status:'In sequence'}}};
  return {store,segment,people,campaign};
}
test('mixed selections partition missing, existing, pending, ready and already-sequenced contacts',()=>{
  const {store,segment,people,campaign}=lifecycle(),plan=bulkPlan(store,segment,people,campaign);
  assert.deepEqual(plan.missing.map(c=>c.id),[1]);assert.deepEqual(plan.existing.map(c=>c.id),[2,3,4]);
  assert.deepEqual(plan.pending.map(c=>c.id),[2]);assert.deepEqual(plan.ready.map(c=>c.id),[3]);assert.deepEqual(plan.sequenced.map(c=>c.id),[5]);
  assert.equal(editableContact(store,segment,people[4]),false);
});
test('a contact held by another segment keeps that sequence name and cannot expose the current segment campaign',()=>{
  assert.match(ui,/const sequenceSegment=store\.segments\.find/);
  assert.match(ui,/const sequenceCampaign=store\.campaigns\.find/);
  assert.match(ui,/campaignName:sequenceCampaign\?\.name/);
  assert.match(ui,/journey\.sequenceSegmentId===segment\.id/);
});
test('template follow-ups remain grammatical when the initial draft has no custom context',()=>{
  const campaign={id:'c1',name:'Sequence',steps:[{name:'Intro',channel:'Email'},{name:'Follow-up',channel:'Email'}]};
  const [first,followUp]=composeDrafts(campaign,{id:1,name:'Taylor Jones',dept:'Revenue Operations'},{name:'Acme'},{tone:'friendly',length:'standard'});
  assert.match(first.body,/I’d like to understand your team's priorities at Acme/);
  assert.match(followUp.body,/I wanted to follow up on what may be most useful for Acme right now/);
  assert.doesNotMatch(followUp.body,/Following up on our conversation about I’d like/);
});
test('draft preparation empty state uses the project illustration instead of the generic Empty component',()=>{
  assert.match(ui,/function DraftPreviewEmpty/);
  assert.match(ui,/draft-approval-empty-v1\.png/);
  assert.ok(readFileSync(new URL('../assets/segment-empty-states/draft-approval-empty-v1.png',import.meta.url)).length>0);
  const studio=ui.slice(ui.indexOf('function DraftStudio('),ui.indexOf('function BulkApproval('));
  assert.match(studio,/<DraftPreviewEmpty hasPeople=/);
  assert.doesNotMatch(studio,/!preview\?<Empty title=/);
});
test('bulk approval only changes selected complete, pending and editable drafts',()=>{
  const {store,segment,people,campaign}=lifecycle(),result=approveSelected(store,segment,people,campaign);
  assert.deepEqual(result.ids,[2]);assert.equal(result.segment.drafts[2][0].approved,true);
  assert.equal(result.segment.drafts[4][0].approved,false);assert.equal(result.segment.drafts[5][0].approved,false);
  assert.deepEqual(result.segment.enrollment,{});assert.equal(segment.drafts[2][0].approved,false);
});
test('queue rechecks approval and contact eligibility, rejects repeated IDs and persists a workspace lock',()=>{
  const {store,segment,people,campaign}=lifecycle(),result=queueSelected(store,segment,[...people,people[2]],campaign);
  assert.deepEqual(result.ids,[3]);assert.equal(result.blocked.length,5);
  const updated={...store,segments:[result.segment],sequenceEnrollments:result.registry};
  assert.equal(sequenceGate(updated,segment,people[2],campaign).code,'active-sequence');
  const restored=JSON.parse(JSON.stringify(updated));
  assert.equal(activeEnrollmentFor(restored,people[2]).campaignId,'c1');
});
test('removing, moving, archiving or detaching a segment never bypasses an active sequence',()=>{
  const {store,segment,people,campaign}=lifecycle();
  segment.enrollment[3]='Queued (demo)';store.sequenceEnrollments=enrollmentRegistry(store);
  const removed=removeMembers(segment,'people',[3],people);
  const other={...blankSegment(),id:'s2',campaignId:'c2'};
  store.segments=[{...removed,archived:true,campaignId:null},other];
  assert.equal(sequenceGate(store,other,people[2],{...campaign,id:'c2'}).code,'active-sequence');
  assert.equal(editableContact(store,other,people[2]),false);
});
test('legacy paused and archived enrollments reserve membership; ended statuses do not',()=>{
  const {store,segment,people}=lifecycle();
  segment.archived=true;segment.enrollment[1]='Paused (demo)';segment.enrollment[2]='Exited';
  store.sequenceEnrollments=enrollmentRegistry(store);
  assert.equal(activeEnrollmentFor(store,people[0]).status,'Paused (demo)');
  assert.equal(activeEnrollmentFor(store,people[1]),null);
  assert.equal(activeEnrollmentFor(store,{id:99,activeSequenceId:'external'}).campaignId,'external');
});
test('archived and stale campaign drafts cannot be approved or queued',()=>{
  const {store,segment,people,campaign}=lifecycle();
  segment.archived=true;assert.equal(bulkPlan(store,segment,people,campaign).pending.length,0);assert.equal(queueSelected(store,segment,people,campaign).ids.length,0);
  segment.archived=false;campaign.steps.push({channel:'Call',name:'Call'});
  assert.equal(approveSelected(store,segment,people,campaign).ids.length,0);assert.equal(queueSelected(store,segment,people,campaign).ids.length,0);
});
test('draft context and refinement change preview copy, preserve sequence shape and reset approvals',()=>{
  const {people,campaign}=lifecycle();
  const brief={context:'We help teams improve handoffs.',tone:'friendly',length:'standard'};
  const standard=composeDrafts(campaign,people[0],{name:'QA'},brief),short=composeDrafts(campaign,people[0],{name:'QA'},{...brief,length:'short',tone:'direct'});
  assert.match(standard[0].body,/We help teams improve handoffs/);assert.ok(short[0].body.length<standard[0].body.length);
  assert.match(short[0].body,/Open to a brief call/);assert.equal(short[0].approved,false);
  assert.equal(short[0].campaignId,campaign.id);assert.equal(short[0].name,campaign.steps[0].name);
});
