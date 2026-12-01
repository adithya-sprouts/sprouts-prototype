import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../workspace-flow.js',import.meta.url),'utf8');
test('matching workspace rows use a compact result variant',()=>{
 const c=boot();c.api.join();c.ctx.document.getElementById('wf-search').value='gusto';c.api.find();assert.match(c.markup,/auth-org-options wf-matches/);
 const css=readFileSync(new URL('../workspace-flow.css',import.meta.url),'utf8');assert.match(css,/\.wf-matches \.auth-org-option\{min-height:64px;padding:12px 16px/);
});
test('workspace form errors precede CTA and duplicate back links are absent',()=>{
 const c=boot();c.api.create();assert.ok(c.markup.indexOf('id="wf-name-error"')<c.markup.indexOf('type="submit"'));assert.doesNotMatch(c.markup,/>Back<\/button>/);
 c.api.request('sprouts');assert.match(c.markup,/waiting-blue-v4.png/);assert.match(c.markup,/class="auth-secondary"/);
});
function boot(){
 const elements={},store=new Map(),listeners={};let markup='',entered='';
 const ctx={localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},esc:s=>String(s),ic:()=>'',authNormalizeEmail:s=>String(s).trim().toLowerCase(),authBusinessEmailValid:s=>/^[^@]+@[^@]+\.[^@]+$/.test(s),authSignupDetails:{email:'new@example.com',firstName:'New',lastName:'User'},authEmailValue:'new@example.com',authWorkspaceDetails:{name:''},authOrgChoiceState:'',authSignupProvider:'',document:{activeElement:null,getElementById:id=>elements[id]??={value:'',innerHTML:'',textContent:'',setAttribute(){},focus(){}},querySelector:()=>null,addEventListener(){}},closePop(){},closeModal(){},requestAnimationFrame(){},toast(){},authRenderOrganizationPanel:html=>markup=html,authStartWorkspaceSetup:p=>entered=p,authReturnToLogin(){},popover:(t,h)=>markup=h,S:{selection:new Set(),module:'get-started'},goModule(){},URL,URLSearchParams,location:{search:'',href:'http://localhost/'},setTimeout(){},Date,console,addEventListener:(type,fn)=>listeners[type]=fn};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);return {ctx,api:ctx.WorkspaceFlow,elements,listeners,get markup(){return markup},get entered(){return entered}};
}
test('request remains inaccessible, duplicate requests collapse, cancellation permits creation',()=>{
 const c=boot();c.api.start();c.api.request('sprouts');c.api.request('sprouts');
 assert.equal(c.api.getState().requests.length,1);assert.equal(c.api.getState().members.length,2);
 c.api.enter('sprouts');assert.equal(c.entered,'');
 const r=c.api.getState().requests[0];c.api.cancel(r.id);assert.equal(c.api.getState().requests[0].status,'cancelled');assert.match(c.markup,/Create a workspace/);
});
test('admin approval creates membership and cannot approve a second time',()=>{
 const c=boot();c.api.request('sprouts');const id=c.api.getState().requests[0].id;
 assert.equal(c.api.decide(id,'approved'),false);
 c.ctx.authEmailValue='dharam@sprouts.ai';assert.equal(c.api.decide(id,'approved'),true);assert.equal(c.api.decide(id,'approved'),false);
 c.ctx.authEmailValue='new@example.com';c.api.start(false);c.api.status(id);assert.match(c.markup,/You’re in/);c.api.enter('sprouts');assert.equal(c.entered,'Workspace member');
});
test('declined requests offer retry and never create membership',()=>{
 const c=boot();c.api.request('sprouts');const id=c.api.getState().requests[0].id;c.ctx.authEmailValue='dharam@sprouts.ai';c.api.decide(id,'declined');c.ctx.authEmailValue='new@example.com';c.api.start(false);c.api.status(id);assert.match(c.markup,/Request again/);assert.equal(c.api.getState().members.length,2);c.api.request('sprouts');assert.equal(c.api.getState().requests.filter(r=>r.status==='pending').length,1);
});
test('creation requires name and creates an owner membership',()=>{
 const c=boot();c.api.create();c.api.submitCreate();assert.equal(c.api.getState().workspaces.length,3);c.elements['wf-name'].value='New Company';c.api.submitCreate();const s=c.api.getState();assert.equal(s.workspaces.length,4);assert.equal(s.members.at(-1).role,'owner');assert.equal(s.workspaces.at(-1).domain,'example.com');assert.match(c.markup,/Invite your team/);
});
test('invalid invites and wrong recipients cannot gain membership',()=>{
 const c=boot();for(const token of ['expired','revoked','unknown']){c.api.invite(token);assert.doesNotMatch(c.markup,/Accept invite/);c.api.accept(token);}c.api.accept('demo');assert.equal(c.api.getState().accepted.length,0);c.ctx.authEmailValue='dharam@sprouts.ai';c.api.accept('demo');c.api.accept('demo');assert.equal(c.api.getState().accepted.length,1);assert.equal(c.api.getState().members.length,2);
});
test('switcher marks current membership and separates join requests',()=>{
 const c=boot();c.ctx.authEmailValue='dharam@sprouts.ai';c.api.switcher({});assert.match(c.markup,/Sprouts AI/);assert.match(c.markup,/Growth team/);assert.match(c.markup,/Create or join a workspace/);assert.match(c.markup,/Join requests/);c.api.enter('growth');assert.equal(c.api.getState().active,'growth');c.api.switcher({});assert.doesNotMatch(c.markup,/> Join requests/);
});
test('workspace search stays within the person’s email domain',()=>{
 const c=boot();c.api.join();c.ctx.document.getElementById('wf-search').value='Gusto';c.api.find();assert.match(c.markup,/No workspace found for your work email domain/);
 c.api.create();c.ctx.document.getElementById('wf-name').value='Example team';c.api.submitCreate();c.api.join();c.ctx.document.getElementById('wf-search').value='Example team';c.api.find();assert.match(c.markup,/Example team/);
});
test('an invite to a person without an account starts a name and password path',()=>{
 const c=boot();c.api.invite('demo');assert.match(c.markup,/Create account to accept/);c.api.inviteSignupName('demo');assert.match(c.markup,/First name/);assert.match(c.markup,/Last name/);
 assert.match(c.markup,/aria-describedby="wf-first-name-error"/);assert.match(c.markup,/aria-describedby="wf-last-name-error"/);
 assert.equal((c.markup.match(/id="wf-first-name-error"/g)||[]).length,1);
 assert.equal((c.markup.match(/id="wf-last-name-error"/g)||[]).length,1);
});
test('lost access preserves the workspace record and returns to workspace choice',()=>{
 const c=boot();const before=c.api.getState().workspaces.length;
 assert.equal(c.api.enter('sprouts'),false);
 assert.equal(c.api.getState().workspaces.length,before);
 assert.match(c.markup,/Choose a workspace/);
});
test('a matching pending invitation is accepted after sign in',()=>{
 const c=boot();c.ctx.authEmailValue='dharam@sprouts.ai';c.api.invite('demo');
 assert.equal(c.api.afterLogin(),true);
 assert.equal(c.api.getState().accepted.includes('demo'),true);
 assert.equal(c.api.getState().active,'growth');
});
test('all matching valid invitations are applied on first sign in',()=>{
 const c=boot();c.ctx.authEmailValue='dharam@sprouts.ai';c.ctx.document.getElementById('wf-invite-email').value='dharam@sprouts.ai';
 c.api.sendInvite('sprouts');assert.equal(c.api.afterLogin(),true);
 assert.equal(c.api.getState().accepted.length,2);
});
test('an expired join request cannot be approved from the owner queue',()=>{
 const c=boot();c.ctx.Date={now:()=>1000};c.api.request('sprouts');
 const id=c.api.getState().requests[0].id;
 c.ctx.Date={now:()=>1000+15*86400000};c.ctx.authEmailValue='dharam@sprouts.ai';
 assert.equal(c.api.decide(id,'approved'),false);
 assert.equal(c.api.getState().requests[0].expired,true);
});
test('an existing pending request stays accessible after reaching the weekly cap',()=>{
 const c=boot();c.api.request('sprouts');c.api.request('growth');c.api.request('gusto');
 assert.equal(c.api.getState().requests.length,3);
 c.api.request('sprouts');assert.match(c.markup,/Waiting for approval/);
 assert.equal(c.api.getState().requests.length,3);
});
test('expired access requests are no longer shown as pending in the switcher',()=>{
 const c=boot();c.ctx.Date={now:()=>1000};c.api.request('sprouts');
 c.ctx.Date={now:()=>1000+15*86400000};c.api.switcher({});
 assert.match(c.markup,/Not approved/);assert.doesNotMatch(c.markup,/· Pending/);
});
test('accepting an invitation activates the matching Manage Users row',()=>{
 const c=boot(),updates=[];c.ctx.SproutsSettings={syncInviteAcceptance:invite=>updates.push(invite)};
 c.ctx.authEmailValue='dharam@sprouts.ai';c.api.accept('demo');
 assert.equal(updates.length,1);assert.equal(updates[0].email,'dharam@sprouts.ai');
});
test('an open invitation updates when another tab revokes it',()=>{
 const c=boot();c.api.invite('demo');assert.match(c.markup,/Create account to accept/);
 const saved=c.api.getState();saved.invites.demo.status='revoked';
 c.listeners.storage({key:'sprouts:workspace-flow:v1',newValue:JSON.stringify(saved)});
 assert.match(c.markup,/Invite unavailable/);assert.doesNotMatch(c.markup,/Create account to accept/);
});
