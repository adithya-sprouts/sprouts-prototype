const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const review=require('./campaigns-review-model.js'),shared=require('./campaigns-settings-model.js'),grid=require('./campaigns-schedule-grid.js');
const scope={window:{SproutsCampaignReview:review,SproutsCampaignSettingsModel:shared,SproutsScheduleGrid:grid}};vm.runInNewContext(fs.readFileSync(__dirname+'/campaigns-settings.js','utf8'),scope);
const api=scope.window.SproutsCampaignSettings;
const valid=()=>({daily:40,days:['Mon','Tue','Wed','Thu','Fri'],timezone:'Recipient timezone',start:'09:00',end:'17:00'});
const deps={E:String,icon:()=>'',input:(name,value,attrs,type)=>`<input aria-label="${name}" type="${type}" value="${value}" ${attrs}>`,select:(name,value,items,attrs)=>`<select aria-label="${name}" ${attrs}>${items.map(x=>`<option value="${Array.isArray(x)?x[0]:x}" ${String(Array.isArray(x)?x[0]:x)===String(value)?'selected':''}>${Array.isArray(x)?x[1]:x}</option>`).join('')}</select>`,checkbox:(name,on,attrs)=>`<input type="checkbox" aria-label="${name}" ${on?'checked':''} ${attrs}>`,editable:()=>true};
test('campaign delivery offers only saved schedules without changing legacy delivery settings',()=>{
 const saved={...shared.newSchedule(),id:'us',name:'US business hours'},c={settings:valid()},before=JSON.stringify(c);
 const html=api.renderDelivery(c,{...deps,db:{channelSettings:{schedules:[saved]}}});
 assert.match(html,/US business hours/);assert.match(html,/Select a schedule/);assert.match(html,/Manage schedules/);
 assert.doesNotMatch(html,/Custom schedule|value="custom"|data-campaign-custom|data-schedule-timeline/);assert.equal(JSON.stringify(c),before);
});
test('missing or removed saved schedules offer the existing schedules rather than a custom editor',()=>{
 const saved={...shared.newSchedule(),id:'us',name:'US business hours'};
 const c={settings:{...valid(),scheduleId:'removed',customSchedule:{...saved,name:'Legacy campaign hours'}}},before=JSON.stringify(c);
 const html=api.renderDelivery(c,{...deps,db:{channelSettings:{schedules:[saved]}}});
 assert.match(html,/Select a schedule/);assert.match(html,/value="us"/);assert.doesNotMatch(html,/Legacy campaign hours|data-campaign-custom|data-schedule-timeline/);assert.equal(JSON.stringify(c),before);
});
test('an empty shared schedule list explains where to create one and disables the picker',()=>{
 const html=api.renderDelivery({settings:valid()},{...deps,db:{channelSettings:{schedules:[]}}});
 assert.match(html,/No schedules available/);assert.match(html,/data-campaign-schedule disabled/);assert.match(html,/Create a schedule in Settings/);assert.match(html,/manage-saved-schedules/);
 assert.doesNotMatch(html,/value="custom"|data-campaign-custom|data-schedule-timeline/);
});
test('a saved schedule is summarized read-only with an edit link and exact per-day times',()=>{
 const saved={...shared.newSchedule(),id:'us',name:'US business hours'};saved.windows[2].from='10:15';
 const html=api.renderDelivery({settings:{...valid(),scheduleId:'us'}},{...deps,db:{channelSettings:{schedules:[saved]}}});
 assert.match(html,/10:15/);assert.match(html,/Edit in Settings/);assert.doesNotMatch(html,/data-campaign-custom|data-schedule-timeline/);
});
test('read-only campaign schedules disable the schedule picker and preserve the selected summary',()=>{
 const saved={...shared.newSchedule(),id:'us',name:'US business hours'};
 const html=api.renderDelivery({settings:{...valid(),scheduleId:'us'}},{...deps,editable:()=>false,db:{channelSettings:{schedules:[saved]}}});
 assert.match(html,/data-campaign-schedule disabled/);assert.match(html,/US business hours/);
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
  for(const end of ['08:00','09:00','25:00'])assert.equal(api.deliveryIssues({...valid(),end}).field,'end');
});

test('delivery validation accepts IANA zones and the end-of-day boundary',()=>{assert.equal(api.deliveryIssues({...valid(),timezone:'Asia/Kolkata',end:'24:00'}),null);});
