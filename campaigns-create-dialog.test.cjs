const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const M=require('./campaigns-model.js');
const source=fs.readFileSync(__dirname+'/campaigns-v2.js','utf8');
const contacts=()=>Array.from({length:3},(_,i)=>({id:100+i,name:['Priya Sharma','Kenji Watanabe','Sofia Duarte'][i],email:'contact'+i+'@example.test',photo:'assets/avatars/person-'+i+'.png',verified:true}));

function setup({failSave=false}={}){
  const origin=M.create('Source campaign','email');origin.contactIds=[100,101,102];origin.sourcePeople=contacts();origin.status='Running';
  origin.messages={100:{[origin.steps[0].id]:'Original campaign draft'}};
  const db={campaigns:[origin]},field={value:'',focus(){},setAttribute(name,value){this[name]=value;}},error={textContent:''},opened=[],notices=[],store=new Map();
  let submit,shown,closed=0,saves=0;
  const context={M,db,persistError:failSave?'Storage is full.':'',
    E:value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])),
    $:selector=>selector==='#cpNewName'?field:error,
    ava:person=>'<span class="ava"><img src="'+person.photo+'" alt=""></span>',dashboardIcon:()=>'',input:()=>'<label>Campaign name</label>',btn:label=>'<button>'+label+'</button>',
    sessionStorage:{getItem:key=>store.get(key),removeItem:key=>store.delete(key)},
    save(){saves++;return !failSave;},closeDialog(){closed++;},open:id=>opened.push(id),notify:message=>notices.push(message),
    dialog(title,body,footer,options){shown={title,body,footer,options};return {querySelector:()=>({addEventListener(type,listener){submit=listener;}})};}
  };
  vm.createContext(context);
  vm.runInContext(source.slice(source.indexOf('  function creationContacts('),source.indexOf('  function useStarter(')),context);
  vm.runInContext(source.slice(source.indexOf('  function createBlank('),source.indexOf('  function savant(')),context);
  return {db,origin,field,error,opened,notices,show:proposal=>context.newDialog(proposal),submit(name){field.value=name;submit({preventDefault(){}});},get shown(){return shown;},get closed(){return closed;},get saves(){return saves;}};
}

test('selected contacts create a fresh named draft with their identities, without copying the source campaign’s flow or activity',()=>{
  const view=setup(),before=JSON.stringify(view.origin);
  view.show({contacts:[...view.origin.sourcePeople,view.origin.sourcePeople[0]]});
  assert.match(view.shown.body,/<strong>3 contacts<\/strong> will be added/);
  assert.equal((view.shown.body.match(/class="cp-create-contact-avatar"/g)||[]).length,3);
  assert.match(view.shown.footer,/Create draft/);
  view.submit('  Renewal follow-up  ');
  const next=view.db.campaigns[0];
  assert.equal(next.name,'Renewal follow-up');assert.equal(next.status,'Draft');
  assert.deepEqual(Array.from(next.contactIds),[100,101,102]);
  assert.deepEqual(Array.from(next.sourcePeople,person=>person.name),['Priya Sharma','Kenji Watanabe','Sofia Duarte']);
  assert.equal(next.steps.length,0);assert.equal(Object.keys(next.messages).length,0);
  assert.equal(next.dialerRecords,undefined);assert.equal(next.contactStates,undefined);
  assert.equal(next.audienceSources[0].type,'Manual');assert.deepEqual(Array.from(next.audienceSources[0].ids),[100,101,102]);
  assert.ok(next.contactIds.every(id=>next.addedAt[id]===next.created));
  assert.equal(view.closed,1);assert.deepEqual(view.opened,[next.id]);
  next.sourcePeople[0].name='Changed in destination';
  assert.equal(JSON.stringify(view.origin),before);
});

test('the selected audience is a fixed snapshot while the name is entered',()=>{
  const view=setup(),selected=contacts();
  view.show({contacts:selected});selected[0].name='Changed elsewhere';selected.pop();
  view.submit('Follow-up');
  assert.equal(view.db.campaigns[0].sourcePeople[0].name,'Priya Sharma');
  assert.equal(view.db.campaigns[0].contactIds.length,3);
});

test('empty names and failed saves retain the dialog context and never create a partial campaign',()=>{
  const view=setup({failSave:true}),before=JSON.stringify(view.db);
  view.show({contacts:view.origin.sourcePeople});
  view.submit('   ');assert.equal(view.error.textContent,'Enter a campaign name.');assert.equal(view.field['aria-invalid'],'true');assert.equal(view.saves,0);
  view.submit('My follow-up');assert.equal(view.error.textContent,'Storage is full.');
  assert.equal(view.closed,0);assert.equal(view.opened.length,0);assert.equal(JSON.stringify(view.db),before);
  assert.match(view.shown.body,/<strong>3 contacts<\/strong> will be added/);
});

test('fresh campaign creation stays unchanged and the strip handles one or many selected contacts compactly',()=>{
  const fresh=setup();fresh.show();
  assert.doesNotMatch(fresh.shown.body,/cp-create-contact-strip/);
  assert.match(fresh.shown.body,/Add contacts and build your flow/);
  fresh.submit('Fresh campaign');assert.equal(fresh.db.campaigns[0].contactIds.length,0);
  const one=setup();one.show({contacts:contacts().slice(0,1)});
  assert.match(one.shown.body,/<strong>1 contact<\/strong> will be added/);
  const many=setup();many.show({contacts:Array.from({length:10},(_,i)=>({id:i,name:'Contact '+i,photo:'photo.png'}))});
  assert.match(many.shown.body,/<strong>10 contacts<\/strong> will be added/);
  assert.equal((many.shown.body.match(/class="cp-create-contact-avatar"/g)||[]).length,3);
  assert.match(many.shown.body,/cp-create-contact-extra">\+7<\/span>/);
});
