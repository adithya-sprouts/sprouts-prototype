const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),ctx={module:{exports:{}}};
vm.runInNewContext(fs.readFileSync(__dirname+'/background-tasks-model.js','utf8'),ctx);
const {create}=ctx.module.exports;
function harness(){const tasks=[],events=[];let id=0,clock=1000;return {tasks,events,model:create({tasks,nextId:()=>++id,now:()=>clock,delay:async ms=>{clock+=ms},notify:(t,e)=>events.push(e)})};}
test('completion waits for async work; progress cannot reach 100 early',async()=>{
 const h=harness();let release;const work=new Promise(r=>release=r);const t=h.model.start('Job',async({report})=>{report(100);await work},0,[2]);
 assert.equal(t.status,'running');assert.equal(t.prog,99);assert.equal(t.done,false);
 release();await t.settled;assert.equal(t.status,'completed');assert.equal(t.prog,100);assert.deepEqual(h.events,['started','completed']);
});
test('rejected jobs are failed and retry the same task exactly once',async()=>{
 const h=harness();let calls=0,release;const gate=new Promise(r=>release=r);
 const t=h.model.start('Job',async()=>{if(++calls===1)throw Error('service failure');await gate;},0);
 await t.settled;assert.equal(t.status,'failed');assert.equal(t.done,true);assert.equal(t.prog,0);
 assert.equal(h.model.retry(t.id),true);assert.equal(h.model.retry(t.id),false);release();await t.settled;
 assert.equal(h.tasks.length,1);assert.equal(calls,2);assert.equal(t.attempt,2);assert.equal(t.status,'completed');assert.deepEqual(h.events,['started','failed','started','completed']);
});
test('jobs remain independently tracked in newest-first history',async()=>{
 const h=harness(),ids=[1,2];const a=h.model.start('First',()=>{},800,ids),b=h.model.start('Second',()=>{},0);
 ids.push(3);await Promise.all([a.settled,b.settled]);assert.deepEqual([...a.ids],[1,2]);assert.deepEqual(h.tasks.map(t=>t.name),['Second','First']);assert.ok(a.finishedAt>=a.startedAt);assert.equal(h.model.retry(a.id),false);
});
test('synchronous throws are captured and unsafe errors are not exposed',async()=>{
 const h=harness(),t=h.model.start('Job',()=>{throw Error('private token');},0);await t.settled;assert.equal(t.status,'failed');assert.doesNotMatch(t.error,/private/);assert.equal(h.model.retry(404),false);
});
test('progress is monotonic and bounded even for invalid updates',async()=>{
 const h=harness(),t=h.model.start('Job',({report})=>{report(62);report(3);report(NaN);assert.equal(h.tasks[0].prog,62);report(200);assert.equal(h.tasks[0].prog,99)},0);await t.settled;assert.equal(t.prog,100);
});
test('All tasks previews three newest records and only exposes more above that threshold',()=>{
 const tasks=Array.from({length:5},(_,i)=>({id:i,status:'completed'}));
 const result=ctx.module.exports.previewTasks(tasks);assert.deepEqual(Array.from(result.items,t=>t.id),[0,1,2]);assert.equal(result.more,true);assert.equal(tasks.length,5);
 assert.equal(ctx.module.exports.previewTasks(tasks.slice(0,3)).more,false);
 assert.equal(ctx.module.exports.previewTasks([]).items.length,0);
});

test('partial results preserve successes and retry only failed ids without double counting credits',async()=>{
 const h=harness(),seen=[];
 const t=h.model.start('Bulk',({retryIds})=>{seen.push([...retryIds]);return retryIds.length?{total:2,completed:2,credits:4,failed:[]}:{total:20,completed:18,credits:36,failed:[{id:19,reason:'Unavailable'},{id:20,reason:'Unavailable'}]};},0);
 await t.settled;assert.equal(t.status,'partial');assert.equal(t.result.completed,18);assert.equal(t.result.credits,36);
 assert.equal(h.model.retry(t.id),true);await t.settled;
 assert.deepEqual(seen,[[],[19,20]]);assert.equal(t.status,'completed');assert.equal(t.result.total,20);assert.equal(t.result.completed,20);assert.equal(t.result.credits,40);
});

test('successive partial retries shrink the retry scope and accumulate credits once',async()=>{
 const h=harness(),seen=[];
 const t=h.model.start('Bulk',({retryIds,attempt})=>{seen.push([...retryIds]);return attempt===1?{total:4,completed:2,credits:4,failed:[{id:3},{id:4}]}:attempt===2?{total:2,completed:1,credits:2,failed:[{id:4}]}:{total:1,completed:1,credits:2,failed:[]};},0);
 await t.settled;h.model.retry(t.id);await t.settled;assert.equal(t.result.completed,3);assert.equal(t.result.credits,6);h.model.retry(t.id);await t.settled;
 assert.deepEqual(seen,[[],[3,4],[4]]);assert.equal(t.result.completed,4);assert.equal(t.result.total,4);assert.equal(t.result.credits,8);assert.equal(t.status,'completed');
});
test('a failed retry retains earlier successful results and failed-record scope',async()=>{
 const h=harness(),seen=[];
 const t=h.model.start('Bulk',({retryIds,attempt})=>{seen.push([...retryIds]);if(attempt===2)throw Error('temporary outage');return attempt===1?{total:2,completed:1,credits:2,failed:[{id:2}]}:{total:1,completed:1,credits:2,failed:[]};},0);
 await t.settled;h.model.retry(t.id);await t.settled;assert.equal(t.status,'failed');assert.equal(t.result.completed,1);assert.equal(t.result.credits,2);h.model.retry(t.id);await t.settled;
 assert.deepEqual(seen,[[],[2],[2]]);assert.equal(t.result.completed,2);assert.equal(t.result.credits,4);
});
