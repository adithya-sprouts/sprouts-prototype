/* Prototype-only entry points for reproducible authentication QA. */
(()=>{
  const states=[
    {key:'sign-in',group:'Account entry',label:'Sign in',query:'auth=login'},
    {key:'sign-up',group:'Account entry',label:'Sign up',query:'auth=signup'},
    {key:'sign-up-details',group:'Account entry',label:'Sign-up details',query:'auth=signup&reviewState=sign-up-details'},
    {key:'sign-in-password',group:'Account entry',label:'Sign-in password',query:'auth=login&reviewState=sign-in-password'},
    {key:'verification',group:'Account entry',label:'Email verification',query:'authState=verify&authDemo=1'},
    {key:'google-sign-in',group:'Provider sign-in',label:'Google connecting',query:'authState=google-callback&auth=login'},
    {key:'google-sign-in-error',group:'Provider sign-in',label:'Google connection error',query:'authState=google-callback-error&auth=login'},
    {key:'google-sign-up',group:'Provider sign-in',label:'Google sign-up connecting',query:'authState=google-callback&auth=signup'},
    {key:'provider-work-email',group:'Provider sign-in',label:'Use a work email',query:'auth=signup&reviewState=provider-work-email'},
    {key:'forgot-password',group:'Recovery',label:'Forgot password',query:'auth=login&reviewState=forgot-password'},
    {key:'reset-password',group:'Recovery',label:'Set a new password',query:'authState=reset-password&authDemo=1'},
    {key:'reset-expired',group:'Recovery',label:'Reset link expired',query:'authState=reset-expired'},
    {key:'session-expired',group:'Recovery',label:'Session expired',query:'authState=session-expired'},
    {key:'general-error',group:'Recovery',label:'General error',query:'authState=error'},
    {key:'workspace-choice',group:'Workspaces',label:'Choose a workspace',query:'auth=signup&reviewState=workspace-choice'},
    {key:'workspace-create',group:'Workspaces',label:'Create a workspace',query:'auth=signup&reviewState=workspace-create'},
    {key:'workspace-join',group:'Workspaces',label:'Join a workspace',query:'auth=signup&reviewState=workspace-join'},
    {key:'invite-valid',group:'Invitations',label:'Accept an invitation',query:'auth=login&invite=demo&reviewState=invite-preview'},
    {key:'invite-expired',group:'Invitations',label:'Invitation expired',query:'auth=login&invite=expired&reviewState=invite-preview'},
    {key:'invite-revoked',group:'Invitations',label:'Invitation revoked',query:'auth=login&invite=revoked&reviewState=invite-preview'}
  ];
  const actions={
    'sign-up-details':()=>authOpenSignupDetails(),
    'sign-in-password':()=>{authEmailValue='review@sprouts.ai';authLoginStep='password';renderAuth('login');},
    'provider-work-email':()=>window.AuthStates?.provider('LinkedIn','signup'),
    'forgot-password':()=>authOpenForgotPassword(),
    'workspace-choice':()=>window.WorkspaceFlow?.choice(),
    'workspace-create':()=>window.WorkspaceFlow?.create(),
    'workspace-join':()=>window.WorkspaceFlow?.join()
  };
  const grouped=states.reduce((groups,state)=>{(groups[state.group]??=[]).push(state);return groups;},{});
  const current=new URLSearchParams(location.search);
  const previewTheme=current.get('previewTheme');
  if(['light','dark'].includes(previewTheme))document.documentElement.dataset.theme=previewTheme;
  function currentKey(){
    if(current.has('invite'))return current.get('invite')==='demo'?'invite-valid':current.get('invite')==='expired'?'invite-expired':'invite-revoked';
    const review=current.get('reviewState');if(actions[review])return review;
    const authState=current.get('authState');
    if(authState==='google-callback')return current.get('auth')==='signup'?'google-sign-up':'google-sign-in';
    if(authState==='google-callback-error')return 'google-sign-in-error';
    if(authState==='verify')return 'verification';
    if(authState==='reset-password')return 'reset-password';
    if(authState==='reset-expired')return 'reset-expired';
    if(authState==='session-expired')return 'session-expired';
    if(authState==='error')return 'general-error';
    return current.get('auth')==='signup'?'sign-up':'sign-in';
  }
  function mount(){
    const gate=document.getElementById('authGate');
    if(!gate)return;
    if(gate.hidden){document.querySelector('.auth-review-control')?.remove();return;}
    const host=gate;
    const existing=document.querySelector('.auth-review-control');
    if(existing){if(existing.parentElement!==host)host.append(existing);return;}
    const control=document.createElement('div');
    control.className='auth-review-control';
    control.innerHTML=`<button class="auth-review-trigger" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="auth-review-menu"><span>Preview states</span>${ic('chevD','ic xs')}</button>
      <div class="auth-review-menu" id="auth-review-menu" role="dialog" aria-label="Prototype state selector" hidden>
        <div class="auth-review-head"><strong>Preview a state</strong><span>Prototype QA</span></div>
        <label class="auth-review-search">${ic('search','ic sm')}<input type="search" autocomplete="off" aria-label="Find a prototype state" placeholder="Find a state"></label>
        <div class="auth-review-list">${Object.entries(grouped).map(([group,items])=>`<section class="auth-review-group" data-group><h2>${group}</h2>${items.map(item=>`<button type="button" data-auth-review-key="${item.key}" ${currentKey()===item.key?'aria-current="page"':''}>${item.label}${currentKey()===item.key?ic('check','ic xs'):''}</button>`).join('')}</section>`).join('')}</div>
        <div class="auth-review-foot"><span>Choose a state to open its review link.</span><button type="button" data-auth-review-copy>Copy link</button></div>
        <div class="auth-review-theme" role="group" aria-label="Preview theme"><span>Theme</span><button type="button" data-auth-review-theme="light" aria-pressed="${document.documentElement.dataset.theme!=='dark'}">Light</button><button type="button" data-auth-review-theme="dark" aria-pressed="${document.documentElement.dataset.theme==='dark'}">Dark</button></div>
        <p class="auth-review-status" role="status" aria-live="polite"></p>
      </div>`;
    host.append(control);
    control.addEventListener('click',event=>{
      if(event.target.closest('.auth-review-trigger'))return toggle(control);
      const item=event.target.closest('[data-auth-review-key]');
      if(item)return choose(item.dataset.authReviewKey);
      if(event.target.closest('[data-auth-review-copy]'))copyLink(control);
      const theme=event.target.closest('[data-auth-review-theme]');
      if(theme)return chooseTheme(control,theme.dataset.authReviewTheme);
    });
    control.querySelector('input').addEventListener('input',event=>filter(control,event.target.value));
  }
  function toggle(control,force){
    const menu=control.querySelector('.auth-review-menu'),trigger=control.querySelector('.auth-review-trigger');
    const open=force??menu.hidden;
    menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));
    if(open){
      const list=control.querySelector('.auth-review-list');
      const selected=list?.querySelector('[aria-current="page"]');
      if(selected){
        const listBounds=list.getBoundingClientRect(),selectedBounds=selected.getBoundingClientRect();
        list.scrollTop+=selectedBounds.top-listBounds.top-(list.clientHeight-selectedBounds.height)/2;
      }
      control.querySelector('input')?.focus();
    }else trigger.focus();
  }
  function filter(control,value){
    const term=value.trim().toLowerCase();
    control.querySelectorAll('[data-group]').forEach(group=>{
      let matches=0;
      group.querySelectorAll('[data-auth-review-key]').forEach(button=>{
        button.hidden=!button.textContent.toLowerCase().includes(term);
        if(!button.hidden)matches++;
      });
      group.hidden=matches===0;
    });
  }
  function choose(key){
    const item=states.find(state=>state.key===key);if(!item)return;
    const url=new URL(location.href);url.search='?'+item.query;
    url.searchParams.set('previewTheme',document.documentElement.dataset.theme==='dark'?'dark':'light');
    location.assign(url.href);
  }
  function chooseTheme(control,theme){
    document.documentElement.dataset.theme=theme;
    if(typeof applyThemeUI==='function')applyThemeUI();
    control.querySelectorAll('[data-auth-review-theme]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.authReviewTheme===theme)));
    const url=new URL(location.href);url.searchParams.set('previewTheme',theme);
    history.replaceState(history.state,'',url.href);
  }
  async function copyLink(control){
    const status=control.querySelector('.auth-review-status');
    try{await navigator.clipboard.writeText(location.href);status.textContent='Link copied.';}
    catch{status.textContent='Copy this page’s address from your browser.';}
  }
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    const open=document.querySelector('.auth-review-control .auth-review-menu:not([hidden])');
    if(open){event.preventDefault();event.stopPropagation();toggle(open.closest('.auth-review-control'),false);}
  },true);
  document.addEventListener('pointerdown',event=>{
    const open=document.querySelector('.auth-review-control .auth-review-menu:not([hidden])');
    if(open&&!event.target.closest('.auth-review-control'))toggle(open.closest('.auth-review-control'),false);
  });
  const gate=document.getElementById('authGate');
  if(gate){new MutationObserver(mount).observe(gate,{childList:true,attributes:true,attributeFilter:['hidden']});mount();}
  const action=actions[current.get('reviewState')];
  if(action)requestAnimationFrame(()=>action());
})();
