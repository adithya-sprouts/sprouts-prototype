const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');

const esc=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const context={window:{},esc,ic:()=>'',document:{addEventListener(){}}};
runInNewContext(readFileSync(require.resolve('../../s04-ui.js'),'utf8'),context);

for(const key of ['direction','cadence']){
  test(`select preserves the quoted ${key} argument inside a valid onclick attribute`,()=>{
    const action=`SproutsConnectors.setting(event,"${key}")`;
    const html=context.window.S04UI.select(`cn-${key}`,key,'Current value',action);
    const attribute=html.match(/\bonclick="([^"]*)"/)[1];
    assert.equal(attribute,`SproutsConnectors.setting(event,&quot;${key}&quot;)`);
    let received;
    const event={type:'click'};
    runInNewContext(attribute.replace(/&quot;/g,'"'),{event,SproutsConnectors:{setting:(e,name)=>{received={event:e,key:name};}}});
    assert.equal(received.event,event);assert.equal(received.key,key);
  });
}
