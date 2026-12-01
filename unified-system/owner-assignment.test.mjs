import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
test('single account and contact use an anchored picker and assign without a modal',()=>{
 for(const [entity,id] of [['accounts',1],['contacts',10]]){
  const {ctx,accounts,contacts,elements}=boot(),anchor={};ctx.openOwnerAssignment(entity,[id],anchor);
  assert.equal(elements.overlays,undefined);assert.equal(elements.menu.anchor,anchor);
  ctx.chooseAssignmentOwner(1);assert.equal(entity==='accounts'?accounts[0]._p.owner[0]:contacts[0].owner[0],'Alex');
  if(entity==='accounts')assert.equal(contacts[0].owner,undefined);
 }
});
test('duplicate or invalid ids cannot turn a single account into a bulk modal',()=>{
 const {ctx,elements}=boot();ctx.openOwnerAssignment('accounts',[1,1,999],{});assert.equal(elements.overlays,undefined);assert.ok(elements.menu);
});
function boot(){
 const accounts=[{id:1,_p:{}},{id:2,_p:{}}],contacts=[{id:10,acct:1},{id:11,acct:2},{id:12,acct:3}],elements={};
 const ctx={CONTACTS:contacts,OWNERS:[['You'],['Alex']],acctById:id=>accounts.find(a=>a.id===id),prospectize:a=>a._p,document:{getElementById:id=>elements[id]??={innerHTML:'',focus(){}}},popover(anchor,markup){elements.menu={anchor,innerHTML:markup};},closePop(){},closeModal(){},renderPTable(){},logActivity(){},toast(){},requestAnimationFrame(){},ic:()=>'',esc:String};
 ctx.window={};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('let ownerAssignment=null;'),html.indexOf('function ownerMenu(id,e)')),ctx);
 return {ctx,accounts,contacts,elements};
}
test('approved contact copy appears only for multiple accounts',()=>{
 const {ctx,elements}=boot();ctx.openOwnerAssignment('accounts',[1,2]);assert.match(elements.overlays.innerHTML,/Assign their 2 contacts to the same owner/);
 const single=boot();single.ctx.openOwnerAssignment('accounts',[1]);assert.equal(single.elements.overlays,undefined);assert.match(single.elements.menu.innerHTML,/chooseAssignmentOwner/);
 ctx.openOwnerAssignment('contacts',[10,11]);assert.doesNotMatch(elements.overlays.innerHTML,/assignmentContacts/);
});
test('assignment waits for Save and cascade affects only chosen accounts contacts',()=>{
 const {ctx,accounts,contacts,elements}=boot();ctx.openOwnerAssignment('accounts',[1,2]);ctx.chooseAssignmentOwner(1);assert.equal(accounts[0]._p.owner,undefined);
 elements.assignmentContacts={checked:true};ctx.saveOwnerAssignment();assert.equal(accounts[0]._p.owner[0],'Alex');assert.equal(contacts[0].owner[0],'Alex');assert.equal(contacts[1].owner[0],'Alex');assert.equal(contacts[2].owner,undefined);
});
test('cancel and unchecked assignment preserve contact ownership',()=>{
 const {ctx,contacts}=boot();ctx.openOwnerAssignment('accounts',[1,2]);ctx.chooseAssignmentOwner(0);ctx.cancelOwnerAssignment();ctx.saveOwnerAssignment();assert.equal(contacts[0].owner,undefined);
 ctx.openOwnerAssignment('accounts',[1,2]);ctx.chooseAssignmentOwner(0);ctx.saveOwnerAssignment();assert.equal(contacts[0].owner,undefined);
});
