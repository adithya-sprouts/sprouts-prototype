const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const model={exports:{}};new Function('module',fs.readFileSync(__dirname+'/campaigns-model.js','utf8'))(model);const M=model.exports;
function setup(){
 const current=M.create('Current','email'),target=M.create('Target','email');
 current.id='old';current.status='Running';current.contactIds=[1,2];current.segmentIds=['segment'];target.id='new';
 const db={campaigns:[current,target]},members=[{id:'segment',contactIds:[1,3]}];
 const contacts=[{id:1,verified:true},{id:2,verified:false,emailStatus:'catch-all'},{id:3,verified:true}];
 const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
 const api=source.slice(source.indexOf('    audiencePeople:'),source.indexOf('    handlePrompt,',source.indexOf('  window.SproutsCampaigns =')));
 const drafted=[];
 const ctx={draftInitialMessages:(c,ids)=>drafted.push({campaign:c.id,ids}),window:{},db,M,load(){},people:()=>contacts,segments:()=>members,editable:c=>c.status==='Draft',campaignTypes:c=>c.steps.map(s=>s.channel),storageBlocked:false,touch(){}};
 vm.runInNewContext('window.SproutsCampaigns={'+api+'}',ctx);
 return {api:ctx.window.SproutsCampaigns,current,target,members,contacts,drafted};
}
test('active conflicts include individual and segment enrollment; unresolved conflicts cannot commit',()=>{
 const s=setup();assert.equal(s.api.audienceConflicts([1,3],'new').length,2);
 assert.equal(s.api.commitReviewedAudience('new',[1],{},false),false);assert.deepEqual(s.target.contactIds,[]);
});
test('move removes individual and segment enrollment',()=>{
 const s=setup();assert.equal(s.api.commitReviewedAudience('new',[1],{1:'move'},false).added,1);
 assert.equal(M.recipientIds(s.current,s.members).includes(1),false);
 assert.equal(s.target.contactIds.includes(1),true);
});
test('keep both preserves original enrollment; catch-all requires separate campaign consent',()=>{
 const s=setup();assert.equal(s.api.commitReviewedAudience('new',[2],{2:'both'},false),false);
 assert.equal(s.api.commitReviewedAudience('new',[2],{2:'both'},true).added,1);
 assert.equal(s.current.contactIds.includes(2),true);assert.equal(s.target.catchAllApproved.includes(2),true);
 assert.equal(s.contacts[1].verified,false);
});
test('target already running cannot be silently changed',()=>{
 const s=setup();s.target.status='Running';assert.equal(s.api.commitReviewedAudience('new',[1],{1:'both'},false),false);
});

test('Discover can explicitly review active campaign targets and prepare drafts',()=>{
 const s=setup();s.target.status='Running';
 assert.equal(s.api.audienceTargets().some(c=>c.id==='new'),false);
 assert.equal(s.api.audienceTargets(true).some(c=>c.id==='new'),true);
 assert.equal(s.api.commitReviewedAudience('new',[1],{},false,true),false);
 assert.equal(s.api.commitReviewedAudience('new',[1],{1:'both'},false,true).added,1);
 assert.equal(s.target.approvals,undefined);
 assert.deepEqual(JSON.parse(JSON.stringify(s.drafted)),[{campaign:'new',ids:[1]}]);
});

function attachmentSetup(){
 const legacy=M.create('Legacy destination','email'),target=M.create('New destination','email');
 legacy.id='old';target.id='new';
 legacy.contactIds=[1];
 legacy.segmentIds=['segment'];
 const directory=[1,2,3].map(id=>({id,verified:true,email:'test'+id+'@example.com'}));
 const membership=[{id:'segment',name:'Test segment',contactIds:[2]}];
 const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
 const ctx={db:{campaigns:[legacy,target]},M,segments:()=>membership,people:()=>directory,storageBlocked:false,
   save:()=>true,root:null,draftInitialMessages(){}};
 vm.runInNewContext(source.slice(source.indexOf('  function segmentsFor('),source.indexOf('  function sourceRecords(')),ctx);
 return {ctx,membership};
}
test('switching a legacy segment preserves already enrolled contacts and sends only new members to the replacement',()=>{
 const {ctx,membership}=attachmentSetup();
 assert.equal(ctx.replaceSegmentAttachment('new','segment','old').id,'new');
 const [prior,next]=ctx.db.campaigns;
 assert.deepEqual(prior.segmentIds,[]);
 assert.deepEqual(prior.contactIds,[1,2]);
 assert.deepEqual(next.contactIds,[]);
 membership[0].contactIds.push(3);
 ctx.reconcileLinkedAudience();
 assert.deepEqual(Array.from(next.contactIds),[3]);
 assert.equal(ctx.segmentCampaignAttachments().segment.id,'new');
});
test('detach clears automatic enrollment without losing logical legacy recipients',()=>{
 const {ctx}=attachmentSetup();
 assert.equal(ctx.replaceSegmentAttachment(null,'segment','old'),true);
 assert.equal(ctx.segmentCampaignAttachments().segment,undefined);
 assert.deepEqual(ctx.db.campaigns[0].contactIds,[1,2]);
});
test('attachment mutations reject stale expectations and roll back on persistence failure',()=>{
 const {ctx}=attachmentSetup();
 const original=JSON.stringify(ctx.db);
 assert.equal(ctx.replaceSegmentAttachment('new','segment',null),false);
 assert.equal(JSON.stringify(ctx.db),original);
 ctx.save=()=>false;
 assert.equal(ctx.replaceSegmentAttachment('new','segment','old'),false);
 assert.equal(JSON.stringify(ctx.db),original);
});
test('segment campaign disclosure deduplicates explicit sources and keeps one automatic destination',()=>{
 const {ctx}=attachmentSetup();
 const [legacy,target]=ctx.db.campaigns;
 target.contactIds=[2];
 assert.deepEqual(Array.from(ctx.segmentCampaignAssociations().segment,c=>c.id),['old']);
 const source={type:'Segment',mode:'static',segmentId:'segment',ids:[2]};
 legacy.audienceSources=[source];
 target.audienceSources=[source,{...source,ids:[3]}];
 const associations=ctx.segmentCampaignAssociations().segment;
 assert.deepEqual(Array.from(associations,c=>[c.id,c.automatic]),[['old',true],['new',false]]);
 assert.equal(ctx.segmentCampaignAttachments().segment.id,'old');
 target.excluded=[2];
 assert.deepEqual(Array.from(ctx.segmentCampaignAssociations().segment,c=>c.id),['old']);
});
