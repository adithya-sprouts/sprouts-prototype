const {test}=require('node:test');const assert=require('node:assert/strict');
const model={exports:{}};new Function('module',require('node:fs').readFileSync(require('node:path').join(__dirname,'workforce-analytics.js'),'utf8'))(model);const {paginate,dedupe,departments}=model.exports;
test('pagination shows each listing once across pages',()=>{const rows=Array.from({length:29},(_,i)=>i);const all=[1,2,3].flatMap(n=>paginate(rows,n).rows);assert.deepEqual(all,rows);assert.equal(paginate(rows,99).page,3);assert.equal(paginate(rows,0).page,1)});
test('empty search produces a valid empty first page',()=>assert.deepEqual(paginate([],7),{rows:[],page:1,pages:1}));
test('repeated evidence keeps separate locations and removes duplicates',()=>{const a=['Engineer','Amsterdam'],b=['Engineer','Boston'];assert.deepEqual(dedupe([a,a,b]),[a,b])});
test('department distribution does not exceed the whole workforce',()=>{const sum=departments.reduce((n,r)=>n+r[1],0);assert.ok(Math.abs(sum-89.9)<.00001)});
