/* Local prototype authentication states. Passwords are never stored in clear text. */
(()=>{
  let verification=null,resendTimer=0,resetExpires=0,emailChanges=0,providerWork=null,pendingLink=null,pendingSignup=null;
  const accounts=new Map(),loginFailures=new Map(),resetSends=new Map();
  const accountKey='sprouts:auth-accounts:v1';
  let accountWrites=Promise.resolve();
  try{const saved=JSON.parse(localStorage.getItem(accountKey)||'[]');if(Array.isArray(saved))saved.forEach(([email,record])=>{if(email&&record&&typeof record==='object')accounts.set(email,{...record,password:null,history:[]});});}catch{}
  const salt=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  async function passwordHash(password,accountSalt){
    const bytes=new TextEncoder().encode(`${accountSalt}:${password}`);
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function persistAccounts(){
    if(!crypto.subtle||typeof localStorage==='undefined')return Promise.resolve();
    accountWrites=accountWrites.then(async()=>{
      const records=[];
      for(const [email,account] of accounts){
        account.salt??=salt();
        if(account.password!=null){account.credential=await passwordHash(account.password,account.salt);account.historyCredentials=[account.credential,...(account.historyCredentials||[])].slice(0,3);account.password=null;account.history=[];}
        const {password,history,...safe}=account;records.push([email,safe]);
      }
      localStorage.setItem(accountKey,JSON.stringify(records));
    }).catch(()=>{});
    return accountWrites;
  }
  async function matchesPassword(account,password){return account?.password===password||!!account?.credential&&!!crypto.subtle&&await passwordHash(password,account.salt)===account.credential;}
  const hour=3600000;
  const normalized=value=>authNormalizeEmail(value);
  const randomCode=()=>String(100000+(crypto.getRandomValues(new Uint32Array(1))[0]%900000));
  function register(email,password,details={}){
    email=normalized(email);
    pendingSignup={password,details:{...details,email}};
    const existing=accounts.get(email);
    if(existing?.verified){
      verification={email,resends:0,windowStarted:Date.now(),expires:Date.now()+600000,nextSend:Date.now()+30000,code:randomCode(),attempts:0,decoy:true};
      return;
    }
    accounts.set(email,{password,history:[password],verified:false,details:{...details},provider:null,created:Date.now(),salt:salt()});
    verification=null;
    return persistAccounts();
  }
  function hasAccount(email){return accounts.has(normalized(email));}
  function registerInvite(email,password,details={}){pendingSignup=null;accounts.set(normalized(email),{password,history:[password],verified:true,details:{...details},providers:[],created:Date.now(),salt:salt()});return persistAccounts();}
  async function authenticate(email,password){
    email=normalized(email);
    const now=Date.now(),failures=(loginFailures.get(email)||[]).filter(time=>now-time<900000);
    if(failures.length>=5)return 'locked';
    const account=accounts.get(email);
    if(account&&!account.verified&&account.created&&now-account.created>=7*86400000){accounts.delete(email);persistAccounts();}
    if(await matchesPassword(accounts.get(email),password)){loginFailures.delete(email);return account.verified?'ok':'unverified';}
    failures.push(now);loginFailures.set(email,failures);
    return 'invalid';
  }
  const providerIdentity={
    Google:{id:'google-review',email:'review@gusto.com',firstName:'Review',lastName:'User',company:'Gusto',verified:true},
    LinkedIn:{id:'linkedin-review',email:'review@gmail.com',firstName:'Review',lastName:'User',company:'',verified:false},
    Microsoft:{id:'microsoft-review',email:'review@sprouts.ai',firstName:'Review',lastName:'User',company:'Sprouts',verified:true}
  };
  function provider(name,mode='login'){
    clear();
    const result=new URLSearchParams(location.search).get('providerResult');
    if(result==='error'||result==='timeout'){errorScreen();return;}
    const identity=providerIdentity[name];if(!identity){errorScreen();return;}
    if(!authBusinessEmailValid(identity.email)){
      providerWork={name,mode,identity};
      screen('Use your work email',`Your ${E(name)} account uses a personal email. Enter your work email to continue.`,`<form data-auth-step="provider-work-email" onsubmit="AuthStates.saveProviderEmail(event)" novalidate><div class="auth-field"><input id="authProviderEmail" name="email" type="email" autocomplete="email" required><label for="authProviderEmail">Work email</label></div><div class="auth-error" role="alert"></div><button class="auth-continue" type="submit">Send verification code</button></form>`,'',mode==='signup'?'Back to sign up options':'Back to sign in',mode==='signup'?'authOpenCreateAccount()':'authReturnToLogin()');
      validate(document.querySelector('[data-auth-step="provider-work-email"]'));
      return;
    }
    providerContinue(name,mode,identity,identity.email,identity.verified);
  }
  function saveProviderEmail(event){event.preventDefault();const form=event.currentTarget;if(!validate(form,true))return;const address=normalized(form.elements.email.value);const flow=providerWork;if(!flow)return;flow.workEmail=address;authEmailValue=address;authSignupDetails.email=address;verification=null;startVerification();}
  function providerContinue(name,mode,identity,address,verified){
    address=normalized(address);authEmailValue=address;authSignupProvider=name;
    const linked=[...accounts.entries()].find(([,account])=>account.providerIds?.[name]===identity.id);
    if(linked){authEmailValue=linked[0];enterSprouts(name);return;}
    authSignupDetails={...authSignupDetails,email:address,firstName:identity.firstName,lastName:identity.lastName,company:identity.company||address.split('@')[1].split('.')[0]};
    authOrgName=authSignupDetails.company;
    const account=accounts.get(address);
    if(account&&!account.providers?.includes(name)){
      pendingLink={name,address,verified,providerId:identity.id};
      screen('Link your sign-in',`An account with ${E(address)} exists. Link your ${E(name)} login?`,`<button class="auth-continue" type="button" onclick="AuthStates.confirmLink()">Link ${E(name)}</button><button class="auth-secondary" type="button" onclick="AuthStates.cancelLink()">No, cancel</button>`);
      return;
    }
    if(account){enterSprouts(name);return;}
    accounts.set(address,{password:null,history:[],verified:true,details:{...authSignupDetails},providers:[name],providerIds:{[name]:identity.id}});persistAccounts();
    authOpenOrganizationChoice();
  }
  function confirmLink(){
    if(!pendingLink)return;
    if(!pendingLink.verified){
      screen('Confirm your account','Enter your Sprouts password before linking this sign-in.',`<form data-auth-step="provider-link-password" onsubmit="AuthStates.verifyLinkPassword(event)" novalidate><div class="auth-field"><input id="authLinkPassword" name="password" type="password" autocomplete="current-password" required><label for="authLinkPassword">Password</label></div><div class="auth-error" role="alert"></div><button class="auth-continue" type="submit">Confirm and link</button></form>`);
      validate(document.querySelector('[data-auth-step="provider-link-password"]'));
      return;
    }
    const account=accounts.get(pendingLink.address);if(account){account.providers=[...new Set([...(account.providers||[]),pendingLink.name])];account.providerIds={...(account.providerIds||{}),[pendingLink.name]:pendingLink.providerId};persistAccounts();}
    const name=pendingLink.name;pendingLink=null;enterSprouts(name);
  }
  async function verifyLinkPassword(event){event.preventDefault();const form=event.currentTarget;if(!validate(form,true))return;const account=accounts.get(pendingLink?.address);if(!await matchesPassword(account,form.elements.password.value)){form.querySelector('.auth-error').textContent='Invalid email or password.';return;}pendingLink.verified=true;confirmLink();}
  function cancelLink(){pendingLink=null;authReturnToLogin();}
  const E=value=>esc(String(value??''));
  const fieldError=(input,form)=>{
    if(input.required&&(input.type==='checkbox'?!input.checked:!input.value.trim()))return input.type==='checkbox'?'Please accept to continue.':`${input.labels?.[0]?.textContent.replace('*','').trim()||'This field'} is required.`;
    if(input.name==='email'&&!authBusinessEmailValid(input.value))return AUTH_BLOCKED_DOMAINS.has(normalized(input.value).split('@')[1])?'Please use your work email.':'Enter a valid email address, like name@company.com.';
    if(input.name==='password'){
      const creating=['create-password','reset-password','invite-password'].includes(form.dataset.authStep);
      if(creating&&!authPasswordValid(input.value))return 'Use all four password requirements below.';
    }
    if(input.name==='confirmPassword'&&input.value!==form.elements.password?.value)return 'Passwords don’t match. Please check both entries.';
    return '';
  };
  function clearValidation(form){
    if(!form)return;
    form.querySelectorAll('[required]').forEach(input=>{
      delete input.dataset.touched;
      delete input.dataset.edited;
      input.setAttribute('aria-invalid','false');
      const message=document.getElementById(`${input.id}-error`);if(message)message.textContent='';
    });
    const summary=form.querySelector('.auth-error');if(summary)summary.textContent='';
  }
  function clear(){pendingSignup=null;document.querySelectorAll('#authGate form').forEach(clearValidation);}
  function validate(form,submit=false){
    if(!form)return false;
    const inputs=[...form.querySelectorAll('[required]')];let valid=true,firstInvalid;
    inputs.forEach(input=>{
      if(!input.dataset.validationBound){
        input.dataset.validationBound='true';
        input.addEventListener('blur',event=>{
          const action=event.relatedTarget?.closest?.('button,a');
          // Changing authentication method must not validate or move the email form.
          if(action&&(action.tagName==='A'||action.type==='button')){clearValidation(form);return;}
          if(input.value.trim()||input.dataset.edited==='true')input.dataset.touched='true';
          validate(form);
        });
        input.addEventListener('input',()=>{input.dataset.edited='true';validate(form);});
        const message=document.createElement('span');message.className='auth-field-error';message.id=`${input.id}-error`;message.setAttribute('aria-live','polite');input.closest('.auth-field')?.append(message);
        input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),message.id].filter(Boolean).join(' '));
      }
      const error=fieldError(input,form);if(error){valid=false;firstInvalid??=input;}
      // Confirmation is evaluated on blur or submit, never halfway through typing.
      const editingPassword=input.name==='confirmPassword'&&document.activeElement===form.elements.password;
      const show=submit||input.dataset.touched==='true'&&document.activeElement!==input&&!editingPassword;
      const message=document.getElementById(`${input.id}-error`);if(message)message.textContent=show?error:'';
      input.setAttribute('aria-invalid',String(!!error&&show));
    });
    const password=form.elements.password;
    if(password){const checks=authPasswordRequirements(password.value);form.querySelectorAll('[data-password-rule]').forEach(rule=>rule.classList.toggle('met',!!checks[rule.dataset.passwordRule]));}
    const summary=form.querySelector('.auth-error');if(summary)summary.textContent='';
    // Allow submission to explain missing fields rather than silently disabling.
    const button=form.querySelector('.auth-continue');if(button)button.disabled=false;
    if(submit&&firstInvalid)firstInvalid.focus({preventScroll:true});
    return valid;
  }
  function screen(title,description,body,asset='',backLabel='Back to sign in',backAction='authReturnToLogin()'){
    clearInterval(resendTimer);
    if(!document.querySelector('.auth-split-main'))renderAuth('login');
    document.querySelector('.auth-flow-header')?.remove();
    const main=document.querySelector('.auth-split-main');
    authSwapSplitMain(main,`${asset?`<img class="auth-glass-asset" src="assets/onboarding/${asset}-blue-v4.png" alt="">`:''}<h1 class="auth-split-title" id="authTitle" tabindex="-1">${title}</h1><p class="auth-split-sub">${description}</p>${body}`,'email-flow-active auth-state-main');
    if(typeof authMountFlowBackHeader==='function')authMountFlowBackHeader(backLabel,backAction);
    requestAnimationFrame(()=>{(main.querySelector('input:not([type="hidden"])')||main.querySelector('#authTitle'))?.focus({preventScroll:true});const form=main.querySelector('form[data-auth-step="reset-password"]');if(form)validate(form);});
  }
  function startVerification(){
    const email=normalized(authEmailValue||authSignupDetails.email);
    if(!email)return changeEmail();
    if(!verification||verification.email!==email)verification={email,resends:0,windowStarted:Date.now(),expires:Date.now()+600000,nextSend:Date.now()+30000,code:randomCode(),attempts:0,decoy:false};
    showVerification();
  }
  function showVerification(){
    if(!verification)return startVerification();
    screen('Check your email',`Enter the 6-digit code sent to <span class="auth-email-inline"><strong>${E(verification.email)}</strong><button type="button" class="auth-email-edit" aria-label="Change email address" title="Change email address" onclick="AuthStates.changeEmail()">${typeof ic==='function'?ic('edit','ic sm'):'✎'}</button></span>`,`
      <form class="auth-recovery-form" onsubmit="AuthStates.verify(event)" novalidate>
        <div class="auth-code-group" role="group" aria-label="6-digit verification code">${Array.from({length:6},(_,i)=>`<input class="auth-code-digit" aria-label="Digit ${i+1} of 6" data-digit="${i}" type="text" inputmode="numeric" autocomplete="${i===0?'one-time-code':'off'}" maxlength="6" aria-describedby="authCodeError" onfocus="this.select()" oninput="AuthStates.codeInput(this)" onkeydown="AuthStates.codeKey(event,this)" onpaste="AuthStates.codePaste(event,this)">`).join('')}</div><input id="authCode" name="code" type="hidden">
        <div id="authCodeError" class="auth-error" role="alert"></div>
        <button class="auth-continue" type="submit">Verify email</button>
      </form>
      <div class="auth-resend-row"><button id="authResend" class="auth-text-link" onclick="AuthStates.resend()">Resend code</button><span id="authResendStatus" role="status"></span></div>
      ${verification.resends>=3?`<section class="auth-delivery-help"><h2>Code hasn’t arrived?</h2><p>Check your spam or junk folder. You can also try a different email address.</p><div><button class="auth-text-link" onclick="AuthStates.changeEmail()">Try another email</button><button class="auth-text-link" onclick="AuthStates.support()">Contact support</button></div></section>`:''}
      ${location.protocol==='file:'||new URLSearchParams(location.search).get('authDemo')==='1'?`<p class="auth-demo-code">Local review code: <strong>${verification.code}</strong></p>`:''}`);
    const tick=()=>{const button=document.getElementById('authResend');if(!button){clearInterval(resendTimer);return;}if(Date.now()-verification.windowStarted>=hour){verification.resends=0;verification.windowStarted=Date.now();}const seconds=Math.max(0,Math.ceil((verification.nextSend-Date.now())/1000));button.disabled=seconds>0||verification.resends>=3;button.textContent=verification.resends>=3?'Resend limit reached':seconds?`Resend in ${seconds}s`:'Resend code';};tick();resendTimer=setInterval(tick,1000);
  }
  function syncCode(){const digits=[...document.querySelectorAll('.auth-code-digit')];document.getElementById('authCode').value=digits.map(d=>d.value).join('');digits.forEach(d=>d.removeAttribute('aria-invalid'));document.getElementById('authCodeError').textContent='';return digits;}
  function codeInput(input){const digits=[...document.querySelectorAll('.auth-code-digit')],index=Number(input.dataset.digit),value=input.value.replace(/\D/g,'').slice(0,6-index);input.value='';[...value].forEach((v,i)=>digits[index+i].value=v);syncCode();if(value)digits[Math.min(5,index+value.length)].focus();}
  function codePaste(event,input){event.preventDefault();const value=event.clipboardData.getData('text').replace(/\D/g,'').slice(0,6);if(!value)return;input.value=value;codeInput(input);}
  function codeKey(event,input){const digits=[...document.querySelectorAll('.auth-code-digit')],index=Number(input.dataset.digit);if(event.key==='Backspace'){event.preventDefault();if(input.value)input.value='';else if(index>0)digits[index-1].value='';syncCode();digits[Math.max(0,index-1)].focus();}else if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();digits[Math.max(0,Math.min(5,index+(event.key==='ArrowRight'?1:-1)))].focus();}}
  function verify(event){
    if(!verification){event.preventDefault();return;}
    event.preventDefault();const input=event.currentTarget.elements.code,error=document.getElementById('authCodeError');
    const message=!/^\d{6}$/.test(input.value)?'Enter all 6 digits.':Date.now()>verification.expires?(verification.resends>=3?'This code has expired. Try another email or contact support below.':'This code has expired. Request a new code.'):verification.attempts>=5?'Too many incorrect codes. Request a new code.':verification.decoy||input.value!==verification.code?'That code isn’t right. Please try again.':'';
    if(message&&/^\d{6}$/.test(input.value)&&Date.now()<=verification.expires)verification.attempts++;
    if(message){error.textContent=message;input.setAttribute('aria-invalid','true');(document.querySelector('.auth-code-digit')||input).focus();return;}
    const address=verification.email,account=accounts.get(address);if(account){account.verified=true;persistAccounts();}
    verification=null;pendingSignup=null;
    if(providerWork){const flow=providerWork;providerWork=null;providerContinue(flow.name,flow.mode,flow.identity,address,true);return;}
    screen('You’re all set','Your email is verified. Let’s set up your workspace.',`<button class="auth-continue" onclick="authOpenOrganizationChoice()">Continue</button>`,'verified');
  }
  function resend(){
    if(!verification||verification.resends>=3||Date.now()<verification.nextSend)return;
    verification.resends++;verification.expires=Date.now()+600000;verification.nextSend=Date.now()+30000;verification.attempts=0;verification.code=randomCode();
    showVerification();document.getElementById('authResendStatus').textContent='New code sent';
  }
  function changeEmail(){
    if(emailChanges>=3){const error=document.getElementById('authCodeError');if(error)error.textContent='Email change limit reached. Contact support for help.';return;}
    clearInterval(resendTimer);
    screen('Change your email','We’ll send a new verification code to this address.',`<form data-auth-step="verification-email" onsubmit="AuthStates.saveEmail(event)" novalidate><div class="auth-field"><input id="authNewEmail" name="email" type="email" autocomplete="email" value="${E(verification?.email||authEmailValue)}" required><label for="authNewEmail">Email address</label></div><button class="auth-continue" type="submit">Send code</button></form><button class="auth-recovery-back" onclick="AuthStates.showVerification()">Back to verification</button>`);
    validate(document.querySelector('form[data-auth-step="verification-email"]'));
  }
  function saveEmail(event){event.preventDefault();if(!validate(event.currentTarget,true))return;const email=normalized(event.currentTarget.elements.email.value);if(email===verification?.email){showVerification();return;}const previous=verification?.email,old=accounts.get(previous);emailChanges++;authEmailValue=email;authSignupDetails.email=email;if(pendingSignup){if(old&&!old.verified){accounts.delete(previous);persistAccounts();}register(email,pendingSignup.password,{...pendingSignup.details,email});}else if(old&&!old.verified){accounts.delete(previous);old.details={...old.details,email};accounts.set(email,old);persistAccounts();verification=null;}else verification=null;startVerification();}
  function support(){screen('Need help with your code?','Check your spam or junk folder. If the code still has not arrived, contact Sprouts support or use another work email.',`<button class="auth-continue" onclick="authOpenLegal('Contact support')">Contact support</button><button class="auth-secondary" onclick="AuthStates.changeEmail()">Use another email</button><button class="auth-recovery-back" onclick="AuthStates.showVerification()">Back to verification</button>`);}
  function resetPassword(expired=false){
    if(expired){screen('This link has expired','Request a new link to reset your password.',`<button class="auth-continue" onclick="authOpenForgotPassword()">Send a new reset link</button><button class="auth-recovery-back" onclick="authReturnToLogin()">Back to sign in</button>`);return;}
    resetExpires=Date.now()+1800000;
    const form=authCreatePasswordMarkup().replace('data-auth-step="create-password"','data-auth-step="reset-password"').replace('onsubmit="authSubmit(event)"','onsubmit="AuthStates.savePassword(event)"').replace('Create password<span','New password<span').replace('Activate Account','Save password').replace(/<p class="auth-legal"[\s\S]*?<\/p>/,'');
    screen('Set a new password','Choose a strong password you haven’t used before.',form);
  }
  function openLocalReset(){if(accounts.has(normalized(authEmailValue)))resetPassword();else resetPassword(true);}
  async function savePassword(event){event.preventDefault();if(Date.now()>resetExpires){resetPassword(true);return;}if(!validate(event.currentTarget,true))return;const password=event.currentTarget.elements.password.value,email=normalized(authEmailValue),account=accounts.get(email);const candidate=account?.salt&&crypto.subtle?await passwordHash(password,account.salt):null;if(account&&(account.history?.slice(0,3).includes(password)||candidate&&account.historyCredentials?.includes(candidate))){event.currentTarget.querySelector('.auth-error').textContent="Choose a password you haven't used recently.";return;}if(account){account.password=password;account.history=[password,...(account.history||[])].slice(0,3);persistAccounts();}event.currentTarget.reset();resetExpires=0;screen('Password changed','You can now sign in with your new password.',`<div class="auth-recovery-mark">${authRecoveryIcon('sent')}</div><button class="auth-continue" onclick="authReturnToLogin()">Sign in</button>`);}
  function startReset(email){return !!normalized(email);}
  function resetRetryAfter(email){
    const sends=(resetSends.get(normalized(email))||[]).filter(time=>Date.now()-time<hour);
    return sends.length>=3?Math.max(0,hour-(Date.now()-sends[0])):0;
  }
  function resendReset(email){
    email=normalized(email);const now=Date.now(),sends=(resetSends.get(email)||[]).filter(time=>now-time<hour);
    if(sends.length>=3)return false;
    sends.push(now);resetSends.set(email,sends);return true;
  }
  function loginNotice(state){
    const main=document.querySelector('.auth-split-main');if(!main)return;
    main.querySelector('.auth-status-notice')?.remove();
    main.insertAdjacentHTML('afterbegin',`<p class="auth-status-notice" role="status">${state==='session-expired'?'Your session has expired. Please sign in again.':'You’ve been signed out.'}</p>`);
  }
  function errorScreen(){screen('Something went wrong','We couldn’t complete that step. Please try again.',`<button class="auth-continue" onclick="authReturnToLogin()">Back to sign in</button>`);}
  window.AuthStates={codeInput,codeKey,codePaste,validate,clear,register,registerInvite,hasAccount,authenticate,startReset,resendReset,resetRetryAfter,provider,saveProviderEmail,confirmLink,verifyLinkPassword,cancelLink,startVerification,showVerification,verify,resend,changeEmail,saveEmail,support,resetPassword,openLocalReset,savePassword,loginNotice,errorScreen};
  document.querySelectorAll('#authGate form').forEach(form=>validate(form));
  const state=new URLSearchParams(location.search).get('authState');
  if(state){
    document.getElementById('authGate').hidden=false;document.getElementById('app').setAttribute('aria-hidden','true');authLoginStep='email';renderAuth('login');
    if(state==='reset-password'||state==='reset-expired')resetPassword(state==='reset-expired');
    else if(state==='session-expired'||state==='logged-out')loginNotice(state);
    else if(state==='error')errorScreen();
    else if(state==='verify'){authEmailValue='review@example.com';startVerification();}
    else if(state==='google-callback'||state==='google-callback-error')authShowGoogleCallback(new URLSearchParams(location.search).get('auth')==='signup'?'signup':'login',state==='google-callback-error'?'error':'pending',true);
  }
})();
