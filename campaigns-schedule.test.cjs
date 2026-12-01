const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const scope={window:{}};vm.runInNewContext(fs.readFileSync(__dirname+'/campaigns-settings.js','utf8'),scope);
const api=scope.window.SproutsCampaignSettings;
const valid=()=>({daily:40,days:['Mon','Tue','Wed','Thu','Fri'],timezone:'Recipient timezone',start:'09:00',end:'17:00'});
const deps={E:String,icon:n=>`<svg data-icon="${n}"></svg>`,input:(name,value,attrs,type)=>`<input aria-label="${name}" type="${type}" value="${value}" ${attrs}>`,select:(name,value,items,attrs)=>`<select aria-label="${name}" ${attrs}>${items.map(x=>`<option ${x===value?'selected':''}>${x}</option>`).join('')}</select>`,editable:()=>true};
test('schedule overlay reuses delivery fields with isolated draft attributes',()=>{
  const c={settings:valid()},before=JSON.stringify(c);
  const html=api.renderDelivery(c,deps,{fieldAttribute:'data-call-schedule-field',dayAttribute:'data-call-schedule-day'});
  for(const field of ['daily','timezone','start','end'])assert.match(html,new RegExp(`data-call-schedule-field="${field}"`));
  assert.equal((html.match(/data-call-schedule-day/g)||[]).length,7);
  assert.doesNotMatch(html,/data-setting=|data-cp="day"/);
  assert.match(html,/Enrollment/);assert.match(html,/Sending window/);
  assert.equal(JSON.stringify(c),before);
});
test('normal campaign Settings retains its native field and day actions',()=>{
  const html=api.renderDelivery({settings:valid()},deps);
  assert.match(html,/data-setting="daily"/);assert.match(html,/data-cp="day"/);
  assert.doesNotMatch(html,/data-call-schedule-field/);
});
test('read-only schedules expose the same values with disabled controls',()=>{
  const html=api.renderDelivery({settings:valid()},{...deps,editable:()=>false},{fieldAttribute:'data-call-schedule-field',dayAttribute:'data-call-schedule-day'});
  assert.equal((html.match(/disabled/g)||[]).length,11);
  assert.match(html,/value="09:00"/);assert.match(html,/value="17:00"/);
});
test('delivery validation accepts valid windows and rejects invalid enrollment/day values',()=>{
  assert.equal(api.deliveryIssues(valid()),null);
  for(const daily of [0,1001,1.5,NaN])assert.equal(api.deliveryIssues({...valid(),daily}).field,'daily');
  assert.equal(api.deliveryIssues({...valid(),days:[]}).field,'days');
  assert.equal(api.deliveryIssues({...valid(),days:['Unknown']}).field,'days');
});
test('delivery validation rejects invalid timezone, malformed times and reversed windows',()=>{
  assert.equal(api.deliveryIssues({...valid(),timezone:'Not a timezone'}).field,'timezone');
  for(const start of ['25:00','','9:00'])assert.equal(api.deliveryIssues({...valid(),start}).field,'start');
  for(const end of ['08:00','09:00','24:00'])assert.equal(api.deliveryIssues({...valid(),end}).field,'end');
});
