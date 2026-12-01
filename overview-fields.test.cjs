const {test}=require('node:test');const assert=require('node:assert/strict');
const {normalize,move,defaults}=require('./intelligence-lab/overview-fields.js');
test('missing preferences preserve the original four fields',()=>assert.deepEqual(normalize(null),defaults));
test('stored preferences discard unknown fields and duplicates',()=>assert.deepEqual(normalize(['website','bad','website','stage']),['website','stage']));
test('hiding all fields remains a valid saved layout',()=>assert.deepEqual(normalize([]),[]));
test('reordering moves a field without altering the draft input',()=>{const initial=['founded','stage','headquarters'];assert.deepEqual(move(initial,'headquarters',0),['headquarters','founded','stage']);assert.deepEqual(initial,['founded','stage','headquarters']);assert.deepEqual(move(initial,'founded',2),['stage','headquarters','founded']);});
