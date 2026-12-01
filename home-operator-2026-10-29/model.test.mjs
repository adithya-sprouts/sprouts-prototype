import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultLayout,cleanLayout,moveWidget,remaining,initialApproved,DRAFTS,CATALOG,AGENTS} from './model.mjs';
test('approval removes the same draft from the queue and its owning agent',()=>{
 const approved=['priya'];
 assert.equal(remaining(DRAFTS,approved).length,2);
 assert.equal(remaining(DRAFTS,approved,'visitor').length,0);
 assert.equal(remaining(DRAFTS,approved,'outbound').length,2);
 assert.equal(remaining(DRAFTS,approved.filter(x=>x!=='priya'),'visitor').length,1);
});
test('all-caught-up and just-approved previews agree with the review queue',()=>{
 assert.equal(remaining(DRAFTS,initialApproved('caught-up')).length,0);
 assert.equal(remaining(DRAFTS,initialApproved('approved')).length,2);
 assert.equal(remaining(DRAFTS,initialApproved('returning')).length,3);
});
test('saved layouts survive unknown widgets, duplicates and invalid widths',()=>{
 assert.deepEqual(cleanLayout([{id:'unknown'},{id:'waiting',size:4},{id:'waiting',size:12},null,{id:'agents',size:8,scope:'fintech'}]),[{id:'waiting',size:8,scope:'all'},{id:'agents',size:8,scope:'fintech'}]);
 assert.deepEqual(cleanLayout(null),defaultLayout());
 assert.deepEqual(cleanLayout([]),[]);
});
test('reordering preserves widget settings and safely bounds destinations',()=>{
 const start=defaultLayout(),before=structuredClone(start),next=moveWidget(start,'agents',0);
 assert.equal(next[0].id,'agents');assert.deepEqual(start,before);
 assert.deepEqual(next.find(w=>w.id==='agents'),start[1]);
 assert.equal(moveWidget(start,'waiting',999).at(-1).id,'waiting');
 assert.deepEqual(moveWidget(start,'unknown',0),start);
});
test('day-one and returning layouts reference supported widgets and agents own every draft',()=>{
 for(const day of [false,true])for(const w of defaultLayout(day))assert.ok(CATALOG.some(c=>c.id===w.id&&c.sizes.includes(w.size)));
 for(const d of DRAFTS)assert.ok(AGENTS.some(a=>a.id===d.agent));
 assert.ok(defaultLayout(true).some(w=>w.id==='setup'));
 assert.ok(!defaultLayout(true).some(w=>w.id==='waiting'));
});

test('outreach work pauses without losing its place and ends without looping',async()=>{
 const {advanceOutreach}=await import('./model.mjs');
 let step=0;
 for(let i=0;i<3;i++)step=advanceOutreach(step,false);
 assert.equal(step,3);
 for(let i=0;i<10;i++)step=advanceOutreach(step,true);
 assert.equal(step,3);
 for(let i=0;i<20;i++)step=advanceOutreach(step,false);
 assert.equal(step,6);
});
test('checking a batch does not approve or send prepared messages',async()=>{
 const {advanceOutreach}=await import('./model.mjs');
 const before=structuredClone(DRAFTS),approved=[];
 let step=0;while(step<6)step=advanceOutreach(step,false);
 assert.deepEqual(DRAFTS,before);
 assert.equal(remaining(DRAFTS,approved,'outbound').length,2);
});
