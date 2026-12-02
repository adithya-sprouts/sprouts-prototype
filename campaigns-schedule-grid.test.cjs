const {test}=require('node:test');
const assert=require('node:assert/strict');
const grid=require('./campaigns-schedule-grid.js');
const settings=require('./campaigns-settings-model.js');

test('drawing works in either direction and snaps to quarter-hour boundaries',()=>{
  const original={start:540,end:1020};
  assert.deepEqual(grid.dragRange(original,'draw',540,1020),{start:540,end:1020});
  assert.deepEqual(grid.dragRange(original,'draw',1020,540),{start:540,end:1020});
  assert.deepEqual(grid.dragRange(original,'draw',548,1009),{start:555,end:1005});
  assert.deepEqual(grid.dragRange(original,'draw',540,540),{start:540,end:555});
});
test('resizing keeps the opposite edge and prevents zero or inverted sending windows',()=>{
  const original={start:540,end:1020};
  assert.deepEqual(grid.dragRange(original,'start',540,1125),{start:1005,end:1020});
  assert.deepEqual(grid.dragRange(original,'end',1020,0),{start:540,end:555});
  assert.deepEqual(grid.dragRange(original,'start',540,-500),{start:0,end:1020});
  assert.deepEqual(grid.dragRange(original,'end',1020,2000),{start:540,end:1440});
});
test('moving preserves the duration and clamps the whole window to the day',()=>{
  const original={start:540,end:1020};
  assert.deepEqual(grid.dragRange(original,'move',600,660),{start:600,end:1080});
  assert.deepEqual(grid.dragRange(original,'move',600,-100),{start:0,end:480});
  assert.deepEqual(grid.dragRange(original,'move',600,2000),{start:960,end:1440});
  assert.deepEqual(original,{start:540,end:1020});
});
test('the last slot can end at 24:00 and all-day windows validate without permitting a 24:00 start',()=>{
  assert.equal(grid.minutes('24:00'),1440);assert.equal(grid.clock(1440),'24:00');
  assert.equal(grid.minutes('25:00'),null);assert.equal(grid.minutes('9:00'),null);
  assert.deepEqual(grid.dragRange({start:540,end:1020},'draw',1440,1440),{start:1425,end:1440});
  const schedule={...settings.newSchedule(),name:'All day'};
  schedule.windows[0].from='00:00';schedule.windows[0].to='24:00';
  assert.equal(settings.validateSchedule(schedule),null);
  schedule.windows[0].from='24:00';assert.equal(settings.validateSchedule(schedule).field,'Mon');
  schedule.windows[0].from='00:00';schedule.windows[0].to='24:15';assert.equal(settings.validateSchedule(schedule).field,'Mon');
});
