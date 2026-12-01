import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
const source=readFileSync(new URL('../auth-states.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../discover-prototype-v2.html',import.meta.url),'utf8');
test('legacy reset confirmation uses the shared left-aligned illustration structure',()=>{
 const markup=html.slice(html.indexOf('function authForgotConfirmationMarkup'),html.indexOf('function authOpenForgotPassword'));
 assert.match(markup,/auth-inbox-state/);assert.match(markup,/inbox-blue-v4.png/);assert.ok(markup.indexOf('auth-glass-asset')<markup.indexOf('<h1'));assert.doesNotMatch(markup,/auth-recovery-mark/);
 const css=readFileSync(new URL('../auth-states.css',import.meta.url),'utf8');
 assert.match(css,/\.auth-split-main>\.auth-brand\{margin-left:0;margin-right:0\}/);
 assert.match(css,/\.auth-inbox-state\{text-align:left\}/);
});
test('verification prioritizes input focus and puts email edit inline',()=>{
 assert.match(source,/main.querySelector\('input:not\(\[type="hidden"\]\)'\)\|\|main.querySelector\('#authTitle'\)/);
 const c=boot();c.api.startVerification();assert.match(c.markup,/aria-label="Change email address"/);assert.doesNotMatch(c.markup,/>Change email<\/button>/);
 const css=readFileSync(new URL('../auth-states.css',import.meta.url),'utf8');assert.match(css,/\.auth-shell \.auth-continue\{height:44px/);assert.match(css,/\.auth-resend-row\{[^}]*justify-content:center/);
});
test('state illustrations precede headings and back navigation is mounted',()=>{
 assert.match(source,/asset\?[`]<img class="auth-glass-asset"/);
 assert.ok(source.indexOf('src="assets/onboarding/${asset}')<source.indexOf('<h1 class="auth-split-title"'));
 assert.match(source,/authMountFlowBackHeader\(backLabel,backAction\)/);
 const css=readFileSync(new URL('../auth-states.css',import.meta.url),'utf8');
 assert.match(css,/\.auth-shell \.auth-split-main\{text-align:left\}/);
});
test('six digit fields advance, paste, and backspace without auto-submitting',()=>{
 const c=boot();const digits=Array.from({length:6},(_,i)=>({value:'',dataset:{digit:String(i)},removeAttribute(){},focus(){c.focus=i;}}));c.document.querySelectorAll=()=>digits;c.nodes.authCode={value:''};c.nodes.authCodeError={textContent:''};
 digits[0].value='1';c.api.codeInput(digits[0]);assert.equal(c.focus,1);
 c.api.codePaste({preventDefault(){},clipboardData:{getData:()=> '123 456'}},digits[0]);assert.equal(c.nodes.authCode.value,'123456');assert.equal(c.focus,5);
 c.api.codeKey({key:'Backspace',preventDefault(){}},digits[5]);assert.equal(c.nodes.authCode.value,'12345');assert.equal(c.focus,4);
 digits[4].value='';c.api.codeKey({key:'Backspace',preventDefault(){}},digits[4]);assert.equal(digits[3].value,'');assert.equal(c.focus,3);
});
function boot({storage,cryptoImpl,protocol}={}){
 const nodes={},main={querySelector:()=>null,insertAdjacentHTML(){}},ctx={window:{},Date:{now:()=>ctx.now},now:0,authSignupDetails:{email:'person@example.com'},authEmailValue:'person@example.com',esc:String,authRecoveryIcon:()=>'',authOpenOrganizationChoice(){},crypto:cryptoImpl||{getRandomValues:a=>(a[0]=23456,a)},TextEncoder,localStorage:storage,URLSearchParams,location:{search:'',protocol:protocol||''},requestAnimationFrame(){},clearInterval(){},setInterval:()=>1,authSwapSplitMain:(m,text)=>ctx.markup=text,document:{activeElement:null,querySelector:s=>s==='.auth-split-main'?main:null,querySelectorAll:()=>[],getElementById:id=>nodes[id]??={textContent:'',setAttribute(){},focus(){}},createElement:()=>({setAttribute(){}})}};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function authNormalizeEmail('),html.indexOf('function authRecoveryIcon(')),ctx);
 vm.runInContext(source.slice(0,source.indexOf("  document.querySelectorAll('#authGate form')"))+'})();',ctx);ctx.api=ctx.window.AuthStates;ctx.nodes=nodes;return ctx;
}
function form(ctx,values,step='create-password'){
 const inputs=Object.entries(values).map(([name,value])=>({id:name,name,value,required:true,type:name==='email'?'email':'password',dataset:{},listeners:{},labels:[{textContent:name}],getAttribute:()=>'',setAttribute(k,v){this[k]=v;},addEventListener(name,fn){this.listeners[name]=fn;},closest:()=>({append(){}}),focus(){ctx.document.activeElement=this;}}));
 const button={},summary={textContent:''};return {elements:Object.fromEntries(inputs.map(i=>[i.name,i])),dataset:{authStep:step},querySelectorAll:s=>s==='[required]'?inputs:[],querySelector:s=>s==='.auth-continue'?button:summary};
}
test('confirmation is quiet during typing, errors on blur, clears when corrected',()=>{
 const c=boot(),f=form(c,{password:'Password1!',confirmPassword:'P'}),confirm=f.elements.confirmPassword;
 c.document.activeElement=confirm;c.api.validate(f);assert.equal(c.nodes['confirmPassword-error'].textContent,'');
 confirm.dataset.touched='true';c.document.activeElement=null;c.api.validate(f);assert.match(c.nodes['confirmPassword-error'].textContent,/don’t match/);
 c.document.activeElement=confirm;confirm.value='Pass';c.api.validate(f);assert.equal(c.nodes['confirmPassword-error'].textContent,'');
 confirm.value='Password1!';assert.equal(c.api.validate(f),true);
});
test('invalid email and empty fields explain errors on blur or submit',()=>{
 const c=boot(),f=form(c,{email:'abc'},'signup-email');f.elements.email.dataset.touched='true';assert.equal(c.api.validate(f),false);assert.match(c.nodes['email-error'].textContent,/valid email/);
 f.elements.email.value='';c.api.validate(f,true);assert.match(c.nodes['email-error'].textContent,/required/);
});
test('leaving an untouched email field does not create a required error',()=>{
 const c=boot(),f=form(c,{email:''},'signup-email');c.api.validate(f);
 f.elements.email.listeners.blur({relatedTarget:null});
 assert.equal(c.nodes['email-error'].textContent,'');
 assert.equal(f.elements.email['aria-invalid'],'false');
 c.api.validate(f,true);assert.match(c.nodes['email-error'].textContent,/required/);
});
test('switching sign-in methods bypasses blur validation and clears stale errors',()=>{
 for(const label of ['Sign in','Google','LinkedIn','Microsoft']){
  const c=boot(),f=form(c,{email:''},'signup-email');c.api.validate(f,true);
  assert.match(c.nodes['email-error'].textContent,/required/);
  c.document.activeElement=null;
  f.elements.email.listeners.blur({relatedTarget:{closest:()=>({type:'button',tagName:'BUTTON',textContent:label})}});
  assert.equal(c.nodes['email-error'].textContent,'');assert.equal(f.elements.email['aria-invalid'],'false');
  c.document.querySelectorAll=()=>[f];c.api.clear();assert.equal(c.nodes['email-error'].textContent,'');
 }
});
test('Google sign-in opens its callback state without submitting the email form',()=>{
 const calls=[],ctx={authShowGoogleCallback:mode=>calls.push(['callback',mode]),window:{AuthStates:{provider:(name,mode)=>calls.push([name,mode])}}};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function authSocial('),html.indexOf('function logoutSprouts(')),ctx);
 ctx.authSocial('Google');assert.deepEqual(calls,[['callback','login']]);
 ctx.authSocial('LinkedIn');assert.deepEqual(calls,[['callback','login'],['LinkedIn','login']]);
});
test('Google callback is a readable Sprouts state before provider completion',()=>{
 const calls=[],gate={hidden:true,className:'',innerHTML:'',removeAttribute() {},querySelector:()=>({focus(){}})},app={setAttribute(){}},timers=[];
 gate.classList={contains:name=>gate.className.split(' ').includes(name)};
 const ctx={authGoogleMark:()=>'<svg></svg>',authStopDemo(){},authGoogleCallbackTimer:null,document:{getElementById:id=>id==='authGate'?gate:app},requestAnimationFrame:fn=>fn(),setTimeout:fn=>{timers.push(fn);return timers.length},clearTimeout(){},URL,URLSearchParams,location:{href:'https://prototype.test/?auth=signup',search:'?auth=signup'},history:{state:{},replaceState(){}},window:{AuthStates:{provider:(name,mode)=>calls.push([name,mode])}}};
 vm.createContext(ctx);vm.runInContext(html.slice(html.indexOf('function authGoogleCallbackMarkup('),html.indexOf('function authSplitMarkup(')),ctx);
 ctx.authShowGoogleCallback('signup');
 assert.match(gate.innerHTML,/Signing you in with Google/);assert.match(gate.innerHTML,/Confirming your account/);assert.doesNotMatch(gate.innerHTML,/Try again with Google/);
 assert.equal(gate.hidden,false);assert.equal(timers.length,1);timers[0]();assert.deepEqual(calls,[['Google','signup']]);
 ctx.authShowGoogleCallback('login');gate.className='auth-shell split';timers[1]();assert.deepEqual(calls,[['Google','signup']]);
 ctx.authShowGoogleCallback('signup','error',true);assert.match(gate.innerHTML,/return to sign up/);assert.doesNotMatch(gate.innerHTML,/account is safe/i);
});
test('code rejects incomplete, wrong and expired codes then accepts correct code',()=>{
 const c=boot();c.api.startVerification();assert.match(c.markup,/person@example.com/);
 const input={value:'12',setAttribute(){},focus(){}},event={preventDefault(){},currentTarget:{elements:{code:input}}};
 c.api.verify(event);assert.match(c.nodes.authCodeError.textContent,/all 6/);input.value='000000';c.api.verify(event);assert.match(c.nodes.authCodeError.textContent,/isn’t right/);
 input.value='123456';c.now=600001;c.api.verify(event);assert.match(c.nodes.authCodeError.textContent,/expired/);
 c.api.resend();c.api.verify(event);assert.match(c.markup,/You’re all set/);
});
test('resend is rate limited and stops after three sends with recovery options',()=>{
 const c=boot();c.api.startVerification();c.api.resend();assert.doesNotMatch(c.markup,/Code hasn’t arrived/);
 for(let i=0;i<3;i++){c.now+=30001;c.api.resend();}
 assert.match(c.markup,/Code hasn’t arrived/);assert.match(c.markup,/Contact support/);assert.equal(c.nodes.authResend.disabled,true);
 const previous=c.markup;c.now+=30001;c.api.resend();assert.equal(c.markup,previous);
});
test('reset form shares policy, handles expiry and shows confirmation',async()=>{
 const c=boot();c.api.resetPassword();assert.match(c.markup,/8 to 16 characters/);assert.match(c.markup,/reset-password/);
 const f=form(c,{password:'Password1!',confirmPassword:'Password1!'},'reset-password');f.reset=()=>{};
 await c.api.savePassword({preventDefault(){},currentTarget:f});assert.match(c.markup,/Password changed/);
 c.api.resetPassword();c.now=1800001;await c.api.savePassword({preventDefault(){},currentTarget:f});assert.match(c.markup,/This link has expired/);
});
test('initial reset request allows three further resends in the hour',()=>{
 const c=boot();assert.equal(c.api.startReset('person@example.com'),true);
 for(let i=0;i<3;i++)assert.equal(c.api.resendReset('person@example.com'),true);
 assert.equal(c.api.resendReset('person@example.com'),false);
 assert.equal(c.api.resetRetryAfter('person@example.com'),3600000);
 c.now=3600001;assert.equal(c.api.resendReset('person@example.com'),true);
});
test('work email normalization preserves plus addresses and blocks personal domains',()=>{
 const c=boot();
 assert.equal(vm.runInContext("authNormalizeEmail('  Name+Sales@EXAMPLE.COM  ')",c),'name+sales@example.com');
 assert.equal(vm.runInContext("authBusinessEmailValid('Name+Sales@EXAMPLE.COM')",c),true);
 assert.equal(vm.runInContext("authBusinessEmailValid('name@gmail.com')",c),false);
});
test('registered accounts reject wrong passwords and require verification',async()=>{
 const c=boot();c.api.register('person@example.com','Password1!',{});
 assert.equal(await c.api.authenticate('person@example.com','x'),'invalid');
 assert.equal(await c.api.authenticate('person@example.com','Password1!'),'unverified');
 c.api.startVerification();
 c.api.verify({preventDefault(){},currentTarget:{elements:{code:{value:'123456',setAttribute(){},focus(){}}}}});
 assert.equal(await c.api.authenticate('person@example.com','Password1!'),'ok');
});
test('re-signup for a verified email cannot verify through the signup code screen',async()=>{
 const c=boot();c.api.registerInvite('person@example.com','Password1!',{});
 c.api.register('person@example.com','Different1!',{});c.api.startVerification();
 c.api.verify({preventDefault(){},currentTarget:{elements:{code:{value:'123456',setAttribute(){},focus(){}}}}});
 assert.match(c.nodes.authCodeError.textContent,/isn’t right/);
 assert.equal(await c.api.authenticate('person@example.com','Password1!'),'ok');
});
test('local preview shows its verification code without a URL flag',()=>{
 const c=boot({protocol:'file:'});c.api.startVerification();assert.match(c.markup,/Local review code: <strong>123456<\/strong>/);
});
test('demo account survives reload without storing its password in clear text',async()=>{
 const values=new Map(),storage={getItem:key=>values.get(key)||null,setItem:(key,value)=>values.set(key,value)};
 const first=boot({storage,cryptoImpl:webcrypto});await first.api.registerInvite('person@example.com','Password1!',{firstName:'Person'});
 const saved=storage.getItem('sprouts:auth-accounts:v1');assert.ok(saved);assert.doesNotMatch(saved,/Password1!/);
 const second=boot({storage,cryptoImpl:webcrypto});
 assert.equal(await second.api.authenticate('person@example.com','Password1!'),'ok');
 assert.equal(await second.api.authenticate('person@example.com','wrong'),'invalid');
});
test('re-signup replaces an unverified account and its verification code',()=>{
 let code=0;const c=boot({protocol:'file:',cryptoImpl:{getRandomValues:a=>(a[0]=a.BYTES_PER_ELEMENT===4?++code:1,a)}});
 c.api.register('person@example.com','Password1!',{firstName:'Old'});c.api.startVerification();
 const before=c.markup.match(/Local review code: <strong>(\d+)<\/strong>/);
 c.api.register('person@example.com','Different1!',{firstName:'New'});c.api.startVerification();
 const after=c.markup.match(/Local review code: <strong>(\d+)<\/strong>/);
 assert.notEqual(before?.[1],after?.[1]);
});
test('changing verification email moves the local signup account',async()=>{
 const c=boot();c.api.register('person@example.com','Password1!',{});c.api.startVerification();
 const f=form(c,{email:'new@example.com'},'verification-email');c.api.saveEmail({preventDefault(){},currentTarget:f});
 assert.equal(await c.api.authenticate('person@example.com','Password1!'),'invalid');
 assert.equal(await c.api.authenticate('new@example.com','Password1!'),'unverified');
 c.api.verify({preventDefault(){},currentTarget:{elements:{code:{value:'123456',setAttribute(){},focus(){}}}}});
 assert.equal(await c.api.authenticate('new@example.com','Password1!'),'ok');
});
test('provider-only account can open a local reset and set its first password',async()=>{
 const c=boot({protocol:'file:'});c.api.provider('Google');c.authEmailValue='review@gusto.com';
 c.api.openLocalReset();assert.match(c.markup,/Set a new password/);
 const f=form(c,{password:'Password1!',confirmPassword:'Password1!'},'reset-password');f.reset=()=>{};
 await c.api.savePassword({preventDefault(){},currentTarget:f});
 assert.equal(await c.api.authenticate('review@gusto.com','Password1!'),'ok');
 assert.match(html.slice(html.indexOf('function authForgotConfirmationMarkup'),html.indexOf('function authOpenForgotPassword')), /Open local reset link/);
});
