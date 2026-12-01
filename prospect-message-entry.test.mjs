import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';

const source=readFileSync(new URL('./prospect-message-entry.js',import.meta.url),'utf8');
const contacts=[{id:1,name:'Alan Prescott',acct:10},{id:2,name:'Daniel Cohen',acct:20},{id:3,name:'Aria Novak',acct:10}];
const recipient=(contact,company)=>({id:`${company}:${contact.name}`,name:contact.name,account:company,title:'Sales Operations',email:'test@example.com',sourcePerson:contact});
const draft=(people,content,createdAt)=>({version:1,origin:'prospects',createdAt,recipients:people,stepIds:['email-1','email-2','linkedin-1','call'],content});

function setup(initial={}){
  const entries=new Map(Object.entries(initial)),storage={getItem:key=>entries.get(key)||null,setItem:(key,value)=>entries.set(key,value),key:index=>[...entries.keys()][index]||null,get length(){return entries.size}};
  let modal;
  const context={window:{addEventListener:()=>{}},localStorage:storage,CONTACTS:contacts,document:{querySelectorAll:()=>[],querySelector:()=>null},S04UI:{modal:payload=>{modal=payload}},ic:name=>`<icon-${name}>`,toast:()=>{},setTimeout,URL,Blob};
  vm.createContext(context);vm.runInContext(source,context);
  return {library:context.window.ProspectMessageLibrary,storage,entries,getModal:()=>modal};
}

test('the shared Generate action keeps existing copy and supports a calling label',()=>{
  const {library}=setup();
  assert.match(library.messageButton(contacts[0],0,'data-test="message"'),/>[^<]*Generate message<\/button>/);
  const calling=library.messageButton(contacts[0],0,'data-dm-generate="1"','Generate Script');
  assert.match(calling,/aria-label="Generate Script for Alan Prescott"/);
  assert.match(calling,/data-dm-generate="1"/);
  assert.match(calling,/Generate Script<\/button>/);
  assert.match(library.messageButton(contacts[0],2,''),/View messages/);
});

test('older audience drafts become viewable per contact without leaking another contact’s copy',()=>{
  const alan=recipient(contacts[0],'Ramp'),daniel=recipient(contacts[1],'Gusto');
  const older=draft([alan,daniel],{
    [alan.id]:{'email-1':{subject:'Ramp: account prioritization',body:'Hi Alan, first note.'}},
    [daniel.id]:{call:{body:'Hi Daniel, call opening.'}}
  },'2026-10-12T08:00:00.000Z');
  const newer=draft([alan],{[alan.id]:{'email-2':{subject:'Following up',body:'Hi Alan, second note.'}}},'2026-10-12T09:00:00.000Z');
  const {library}=setup({'sprouts-prospect-messages:bulk':JSON.stringify(older),'sprouts-prospect-messages:single':JSON.stringify(newer)});
  assert.equal(library.rowsFor(contacts[0]).length,2);
  assert.equal(library.rowsFor(contacts[1]).length,1);
  assert.equal(library.recordFor(contacts[2]),null);
  assert.match(library.columnCell(contacts[0]),/View messages/);
  assert.doesNotMatch(library.columnCell(contacts[2]),/View messages/);
  assert.doesNotMatch(library.csvFor(contacts[0]),/Daniel/);
});

test('new saves merge message types and the modal displays all saved drafts with export',()=>{
  const alan=recipient(contacts[0],'Ramp'),{library,entries,getModal}=setup();
  library.saveDraft(draft([alan],{[alan.id]:{'email-1':{subject:'A, "quoted" subject',body:'First line\nSecond line'}}},'2026-10-12T09:00:00.000Z'));
  library.saveDraft(draft([alan],{[alan.id]:{'linkedin-1':{body:'LinkedIn note'},call:{body:'Call points'}}},'2026-10-12T10:00:00.000Z'));
  assert.equal(library.rowsFor(contacts[0]).length,3);
  assert.ok(entries.has('sprouts-prospect-contact-messages:v1'));
  library.open(1);
  const modal=getModal();
  assert.equal(modal.title,'Messages for Alan Prescott');
  assert.match(modal.body,/First line\nSecond line/);
  assert.match(modal.body,/LinkedIn note/);
  assert.match(modal.body,/Call points/);
  assert.equal((modal.body.match(/class="pm-sequence-message pm-saved-message(?: is-channel-last)?"/g)||[]).length,3);
  assert.match(modal.body,/class="pm-sequence-channel" data-channel="linkedin"/);
  assert.match(modal.body,/class="pm-sequence-end"/);
  assert.match(modal.body,/id="pm-saved-linkedin"/);
  assert.match(modal.footer,/Copy all/);
  assert.match(modal.footer,/Download CSV/);
  assert.doesNotMatch(modal.body,/Daniel Cohen/);
  assert.match(library.csvFor(contacts[0]),/"A, ""quoted"" subject"/);
});

test('saved message positions and CSV steps restart for each available channel',()=>{
  const alan=recipient(contacts[0],'Ramp'),{library,getModal}=setup();
  library.saveDraft(draft([alan],{[alan.id]:{
    'email-1':{body:'First email'},'email-3':{body:'Last email'},
    'linkedin-1':{body:'First LinkedIn'},'linkedin-2':{body:'Next LinkedIn'},call:{body:'Call points'}
  }},'2026-10-12T10:00:00.000Z'));
  const rows=library.rowsFor(contacts[0]);
  assert.deepEqual(Array.from(rows,row=>[row.group,row.number,row.channelTotal]),[
    ['Email',1,2],['Email',2,2],['LinkedIn',1,2],['LinkedIn',2,2],['Call script',1,1]
  ]);
  library.open(1);
  const body=getModal().body;
  assert.match(body,/id="pm-saved-step-linkedin-1"[^]*?<small>1 of 2<\/small>/);
  assert.match(body,/id="pm-saved-step-call"[^]*?<small>1 of 1<\/small>/);
  assert.match(library.csvFor(contacts[0]),/"LinkedIn","1"/);
  assert.match(library.csvFor(contacts[0]),/"Call script","1"/);
});

test('CSV export neutralizes spreadsheet formulas in saved message fields',()=>{
  const alan=recipient(contacts[0],'Ramp'),{library}=setup();
  library.saveDraft(draft([alan],{[alan.id]:{'email-1':{subject:'=SUM(A1:A2)',body:'@unsafe'}}},'2026-10-12T10:00:00.000Z'));
  const csv=library.csvFor(contacts[0]);
  assert.match(csv,/"'=SUM\(A1:A2\)"/);
  assert.match(csv,/"'@unsafe"/);
});
