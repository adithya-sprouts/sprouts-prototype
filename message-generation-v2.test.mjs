import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
const source=readFileSync(new URL('./message-generation-v2.js',import.meta.url),'utf8');
test('single-contact Generate Message enters the shared Anita journey while bulk and introductions stay unchanged',()=>{
  const actions=readFileSync(new URL('./account-contact-actions.js',import.meta.url),'utf8');
  const entry=readFileSync(new URL('./prospect-message-entry.js',import.meta.url),'utf8');
  assert.match(actions,/paperAIGenerateMessage=name=>\{\s*if\(window\.openAccountIntelMessageChoice\)return window\.openAccountIntelMessageChoice\(name\)/);
  assert.match(entry,/openProspectMessageChoice\(audience,'account-intelligence'\)/);
  assert.match(entry,/SproutsMessageFlow\.openSelected\(people,method,audience\?\.origin/);
  assert.match(actions,/open\(names,target=''\)/);
  assert.match(actions,/Request an introduction/);
  assert.match(actions,/message\(scope\)\{AccountMessage\.open\(\[\.\.\.checked\(scope\)\]\)/);
});
test('Anita message reader has one recipient header and horizontal channel navigation',()=>{
  const css=readFileSync(new URL('./prospect-message-entry.css',import.meta.url),'utf8');
  assert.match(source,/singleAccountRecipient=state\.origin==='account-intelligence'&&people\.length===1/);
  assert.match(source,/singleAccountRecipient\?'':`<aside class="cp-approval-queue"/);
  assert.match(source,/singleAccountRecipient\?'':`<nav class="pm-reader-commandbar"/);
  assert.match(css,/\.cp-approval-inbox\.pm-single-recipient\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css,/\.pm-single-recipient \.cp-mail-person\{display:flex;align-items:center;justify-content:space-between/);
  assert.match(css,/\.pm-single-recipient \.cp-draft-navigation\{display:flex;align-items:center/);
});
function motionHarness(reduced=false){
  const controls=readFileSync(new URL('./message-generation-controls.jsx',import.meta.url),'utf8');
  const calls=[];
  const context={window:{},WeakMap,getComputedStyle:()=>({opacity:'0.5'}),matchMedia:()=>({matches:reduced}),animate:(element,frames,options)=>{const animation={frames,options,stopped:false,stop(){this.stopped=true},then(done){this.done=done}};calls.push(animation);return animation}};
  vm.createContext(context);
  vm.runInContext(controls.slice(controls.indexOf('const channelAnimations'),controls.indexOf('// Uses the same Base UI')),context);
  const element={hidden:true,inert:true,style:{height:'',opacity:''},closest:()=>null,getBoundingClientRect:()=>({height:42}),firstElementChild:{getBoundingClientRect:()=>({height:128})}};
  return {reveal:context.window.SproutsMessageMotion.revealChannel,element,calls};
}
test('channel motion measures content and cleans up after completion',()=>{
  const {reveal,element,calls}=motionHarness();reveal(element,true);
  assert.equal(element.hidden,false);assert.equal(element.inert,false);
  assert.deepEqual(Array.from(calls[0].frames.height),[0,128]);assert.equal(calls[0].options.duration,.24);
  element.style.height='128px';calls[0].done();assert.equal(element.style.height,'');assert.equal(element.hidden,false);
  reveal(element,false);assert.equal(element.inert,true);assert.equal(element.hidden,false);
  calls[1].done();assert.equal(element.hidden,true);
});
test('rapid channel reversals stop previous motion and ignore stale completion',()=>{
  const {reveal,element,calls}=motionHarness();reveal(element,true);reveal(element,false);reveal(element,true);
  assert.equal(calls[0].stopped,true);assert.equal(calls[1].stopped,true);
  assert.deepEqual(Array.from(calls[2].frames.height),[42,128]);
  calls[1].done();assert.equal(element.hidden,false);assert.equal(element.inert,false);
  calls[2].done();assert.equal(element.style.height,'');
});
test('reduced motion changes channel state immediately without animation',()=>{
  const {reveal,element,calls}=motionHarness(true);reveal(element,true);assert.equal(element.hidden,false);
  reveal(element,false);assert.equal(element.hidden,true);assert.equal(element.inert,true);assert.equal(calls.length,0);
});
test('expanded channels scroll only their list by the minimum required distance',()=>{
  for(const [bounds,expected] of [[{top:240,bottom:380,height:140},144],[{top:120,bottom:200,height:80},null],[{top:140,bottom:540,height:400},88]]){
    const {reveal,element,calls}=motionHarness();const scrolls=[];
    const list={scrollTop:56,getBoundingClientRect:()=>({top:100,bottom:300}),scrollTo:options=>scrolls.push(options)};
    element.closest=selector=>selector==='.mg-shape-channels'?list:{getBoundingClientRect:()=>bounds};
    reveal(element,true);calls[0].done();
    assert.equal(scrolls[0].behavior,'instant');
    if(expected===null)assert.equal(scrolls.length,1);
    else {assert.equal(scrolls[1].top,expected);assert.equal(scrolls[1].behavior,'smooth');}
  }
});
test('reduced-motion auto scroll is immediate and collapse does not follow content',()=>{
  const {reveal,element}=motionHarness(true),scrolls=[];
  const list={scrollTop:0,getBoundingClientRect:()=>({top:100,bottom:300}),scrollTo:o=>scrolls.push(o)};
  element.closest=s=>s==='.mg-shape-channels'?list:{getBoundingClientRect:()=>({top:240,bottom:380,height:140})};
  reveal(element,true);assert.equal(scrolls[1].top,88);assert.equal(scrolls[1].behavior,'instant');
  reveal(element,false);assert.equal(scrolls.length,3);
});
test('profile reuses flat drawer sections and adds local progressive disclosure',()=>{assert.match(source,/function groupContactProfile/);assert.match(source,/section.replaceChildren\(heading,body\)/);assert.match(source,/profile-work/);const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');assert.doesNotMatch(css,/\.pai-contact-sheet-section.mg-profile-group/);assert.match(css,/\.mg-person-rail.pai-contact-sheet\{[^}]*background:var\(--surface\)/);});
test('profile refinement scopes contrast, larger unpadded logos, and leading section icons',()=>{
  const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');
  assert.match(css,/\.mg-profile-category\{[^}]*background:transparent;border-bottom:1px solid var\(--hair\)/);
  assert.match(css,/\.pai-contact-experience-logo\{width:44px;height:44px/);
  assert.match(css,/\.pai-contact-experience-logo img\{[^}]*padding:4px/);
  assert.match(source,/key==='profile-work'\?'briefcase':key==='profile-education'\?'education':title==='Skills'\?'target'/);
  assert.match(source,/mg-profile-heading-label/);
});
function setup(fixtures={}){
  const context={window:{},URL,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem:()=>{}},...fixtures};
  vm.createContext(context);
  vm.runInContext(source.replace('  // Both the Account Intelligence','  window.testFlow={availableModels,normalizeModel,resetEnrichment,enrichmentSnapshot,editorText,state,STEPS,credits,fillContent,generatedCopy,confirmDialog,assistantPanel,promptScreen,chooseScreen,previewScreen,messageCard,profileContext,availablePeople,applyAudienceSelection,audienceMarkup};\n  // Both the Account Intelligence'),context);
  const t=context.window.testFlow;
  t.state.people=[{id:'one',name:'Anita Rao',title:'VP Revenue Operations',account:'Philips'},{id:'two',name:'Marcus Lee',title:'Director Demand Gen',account:'Philips'}];
  t.state.selected=['one','two'];return t;
}
test('credit totals follow selected types and recipients',()=>{const t=setup();assert.equal(t.credits(),14);t.state.enabled.delete('call');assert.equal(t.credits(),12);t.state.enabled.clear();assert.equal(t.credits(),0);assert.equal(t.confirmDialog(),'');});
test('recipient candidates resolve account IDs and never leak another account',()=>{
  const t=setup({ACCTS:[{id:1,name:'Ramp'},{id:2,name:'Gusto'}],CONTACTS:[{acct:1,name:'Alan Prescott'},{acct:1,name:'Aria Novak'},{acct:1,name:'Arun Nair'},{acct:2,name:'Daniel Cohen'}],PAI_CONTACTS:[{name:'Anita Rao'}],PAPER_AI:{externalContact:{name:'Alan Prescott',accountName:'Ramp'}}});
  const people=t.availablePeople('Alan Prescott');
  assert.deepEqual(Array.from(people,p=>p.name),['Alan Prescott','Aria Novak','Arun Nair']);
  assert.ok(people.every(p=>p.account==='Ramp'));
});
test('profile includes production sections using only the matched account and safe links',()=>{
  const t=setup({ACCTS:[{name:'Philips',fit:82,industry:'Healthcare',empRange:'10K+',techs:['Salesforce'],domain:'philips.com'},{name:'Ramp',intentScore:99}],paiContactProfileHeader:()=>'<header>Shared identity</header>',paperAIContactOverview:()=>'<section>Shared overview</section>'});
  const person={...t.state.people[0],sourcePerson:{skills:['Planning','Operations','Forecasting','Leadership'],linkedinUrl:'javascript:alert(1)'},profile:{education:[]}};
  const view=t.profileContext(person);
  for(const label of ['Shared identity','Shared overview','Education','Skills','Account details','Account ICP','Intent Topics','Intent Score','Industry','Employee Count','Tech Stack','AI Signals'])assert.ok(view.includes(label),label);
  assert.match(view,/82% fit/);assert.match(view,/Healthcare/);assert.match(view,/Salesforce/);assert.match(view,/https:\/\/philips.com\//);assert.match(view,/Show 1 more/);
  assert.doesNotMatch(view,/javascript:|99|Leadership<\/span>/);
  t.state.disclosures.add('profile-skills');assert.match(t.profileContext(person),/Leadership<\/span>/);
  const missing=t.profileContext({...person,account:'Unknown',sourcePerson:{},profile:{education:[]}});
  assert.match(missing,/Not available/);assert.doesNotMatch(missing,/82%|Salesforce|Healthcare/);
});
test('recipient navigation renders the selected profile without mixing identities or accounts',()=>{
  const t=setup({paiContactProfileHeader:person=>`<header>${person.name}</header>`,paperAIContactOverview:()=>'<section>Profile details</section>',ACCTS:[{name:'Philips',industry:'Healthcare'},{name:'Ramp',industry:'FinTech'}]});
  t.state.people[1].account='Ramp';t.fillContent();
  let view=t.previewScreen();assert.match(view,/<header>Anita Rao<\/header>/);assert.match(view,/data-action="prev-person"[^>]*disabled/);
  t.state.index=1;view=t.previewScreen();assert.match(view,/<header>Marcus Lee<\/header>/);assert.doesNotMatch(view,/<header>Anita Rao/);assert.match(view,/FinTech/);assert.doesNotMatch(view,/Healthcare/);assert.match(view,/data-action="next-person"[^>]*disabled/);
});
test('contact fixture profiles resolve their own account and avoid rich fallback assumptions',()=>{
  const seen=[];const t=setup({ACCTS:[{id:1,name:'Ramp'}],CONTACTS:[{acct:1,name:'Aria Novak',title:'Sales Ops Manager'}],paperAIProfileFor:p=>{seen.push(p);return {history:[],education:[]}}});
  t.availablePeople('Aria Novak');assert.ok(seen.length);assert.ok(seen.every(p=>p.accountName==='Ramp'&&p.limitedProfile));
});
test('audience selection is deduplicated, scoped, and preserves existing drafts',()=>{
  const t=setup();t.fillContent();const body=t.state.content.one['email-1'].body;
  const newPerson={id:'three',name:'Taylor Doe',account:'Philips',title:'Sales'};
  t.applyAudienceSelection(['one','three','three','invalid'],[t.state.people[0],t.state.people[1],newPerson]);
  assert.deepEqual(Array.from(t.state.selected),['one','three']);assert.equal(t.credits(),7);
  assert.equal(t.state.content.one['email-1'].body,body);
  assert.match(t.audienceMarkup(),/Add people from Philips/);
  t.applyAudienceSelection([],t.state.people);assert.equal(t.state.selected.length,0);
  assert.match(t.audienceMarkup(),/No recipients selected/);assert.match(t.chooseScreen(),/data-action="start-smart" disabled/);
});
test('fresh generation skips existing drafts; regeneration changes selected steps only',()=>{const t=setup();t.fillContent();t.state.content.one['email-1'].body='An edited draft';assert.equal(t.credits(),0);t.fillContent();assert.equal(t.state.content.one['email-1'].body,'An edited draft');t.state.screen='preview';t.state.enabled=new Set(['linkedin-1']);t.state.regenerating=true;assert.equal(t.credits(),2);t.fillContent();assert.equal(t.state.content.one['email-1'].body,'An edited draft');assert.equal(t.state.outputSteps.size,7);});
test('context and tone are recorded with each generated draft',()=>{const t=setup();t.state.context.Offerings=['Intent Signal Mapping'];t.state.tone='Casual';t.fillContent();assert.match(t.state.content.one['email-1'].body,/Hey Anita/);assert.ok(t.state.content.one['email-1'].context.includes('Offerings: Intent Signal Mapping'));});
test('brief prompt retains a question and selected context',()=>{const t=setup();t.state.method='prompt';t.state.prompt='Write a brief introduction about pricing. Ask one question.';t.fillContent();assert.match(t.state.content.one['email-1'].body,/pricing/);assert.match(t.state.content.one['email-1'].body,/\?/);assert.equal(t.state.content.one['email-1'].prompt,t.state.prompt);});
test('no native select remains in either custom-prompt surface',()=>{const t=setup();t.state.assistantTab='prompt';assert.doesNotMatch(t.promptScreen()+t.assistantPanel(),/<select/);assert.match(t.assistantPanel(),/Prompt library/);});
test('credit review includes all editable message selections and zero-selection validation',()=>{const t=setup();t.state.confirm='generate';assert.equal((t.confirmDialog().match(/data-step=/g)||[]).length,7);t.state.enabled.clear();assert.match(t.confirmDialog(),/data-action="confirm-generate" disabled/);});
test('channel disclosure preserves selection and totals',()=>{const t=setup();t.state.confirm='generate';const before=t.credits();assert.match(t.confirmDialog(),/id="mg-section-credit-email"[^>]*hidden/);t.state.disclosures.add('credit-email');assert.doesNotMatch(t.confirmDialog(),/id="mg-section-credit-email"[^>]*hidden/);assert.equal(t.state.enabled.size,7);assert.equal(t.credits(),before);t.state.disclosures.delete('credit-email');assert.equal(t.credits(),before);});
test('shape review owns artwork, per-channel selection and credit totals without changing other confirmations',()=>{
  const t=setup();t.state.confirm='generate';t.state.enabled.delete('email-2');
  const view=t.confirmDialog();
  assert.match(view,/shape-sequence-glass-v1.png/);assert.doesNotMatch(view,/touches selected|message types|mg-channel-cost/);
  assert.match(view,/2 selected/);assert.match(view,/Total credits[\s\S]*<strong[^>]*>[\s\S]*12<\/strong>/);
  assert.equal((view.match(/Total credits/g)||[]).length,1);
  assert.equal((view.match(/2 recipients/g)||[]).length,1);
  assert.doesNotMatch(view,/class="mg-credit-row"[^]*?<b>/);
  assert.equal((view.match(/class="mg-shape-channel /g)||[]).length,3);
  t.state.confirm='sync';assert.doesNotMatch(t.confirmDialog(),/shape-sequence-glass/);
  t.state.confirm='regenerate';assert.doesNotMatch(t.confirmDialog(),/shape-sequence-glass/);
});
test('preview has a connected numbered sequence with one expanded step',()=>{const t=setup();t.fillContent();t.state.expanded='email-1';const view=t.previewScreen();assert.match(view,/aria-label="Draft sequence"/);assert.equal((view.match(/class="mg-step-node"/g)||[]).length,4);assert.equal((view.match(/class="mg-message expanded"/g)||[]).length,1);assert.equal((view.match(/class="mg-step-inline"/g)||[]).length,3);assert.doesNotMatch(view,/Delivery timing is set in Campaign Manager|Review the copy here/);});
test('S1 preserves sequence order and groups only present channels with quiet draft state',()=>{
  const t=setup();t.fillContent();t.state.expanded='email-1';
  const view=t.previewScreen();
  assert.equal((view.match(/class="mg-sequence-chapter"/g)||[]).length,3);
  assert.deepEqual([...view.matchAll(/class="mg-sequence-chapter" data-channel="([^"]+)"/g)].map(x=>x[1]),['email','linkedin','call']);
  assert.doesNotMatch(view,/Drafts only/);
  assert.doesNotMatch(view,/>Draft<\/span>/);
  assert.deepEqual([...view.matchAll(/data-action="expand" data-step-id="([^"]+)"/g)].map(x=>x[1]),Array.from(t.STEPS,x=>x.id));
  const p=t.state.people[0];t.state.content[p.id]['email-1'].edited=true;
  assert.match(t.previewScreen(),/>Edited<\/span>/);
  assert.match(t.previewScreen(),/Why this message\?/);
  t.state.outputSteps=new Set(['call']);
  const callOnly=t.previewScreen();
  assert.equal((callOnly.match(/class="mg-sequence-chapter"/g)||[]).length,1);
  assert.match(callOnly,/>1 touch<\/span>/);
});
test('sequence title uses the selected recipient photo with an initials fallback',()=>{
  const t=setup();t.fillContent();t.state.people[0].photo='assets/avatars/anita.png';
  const title=()=>t.previewScreen().split('<div class="mg-sequence-title">')[1].split('<div class="mg-preview-tools">')[0];
  assert.match(title(),/src="assets\/avatars\/anita.png"/);
  assert.match(title(),/<h1>Anita Rao’s sequence<\/h1>/);
  assert.match(title(),/mg-initials" hidden>AR<\/span>/);
  t.state.index=1;
  assert.match(title(),/mg-initials">ML<\/span>/);
  assert.match(title(),/<h1>Marcus Lee’s sequence<\/h1>/);
  assert.doesNotMatch(title(),/anita.png|Anita Rao/);
});
test('email step icons distinguish touches without changing other channels or labels',()=>{
  const t=setup({ic:name=>'<svg data-icon="'+name+'"></svg>'});t.fillContent();
  const expected=['mail','undo','refresh','li','li','li','phone'];
  for(const [index,step] of t.STEPS.entries()){
    for(const expanded of ['',step.id]){
      t.state.expanded=expanded;
      const view=t.messageCard(step,t.state.people[0]);
      assert.ok(view.includes('<span class="mg-message-channel"><svg data-icon="'+expected[index]+'"></svg></span>'));
      const label=step.channel==='email'?['Initial email','Follow-up','Second follow-up'][index]:step.label;
      assert.ok(view.includes(label+'</strong>'));
      assert.ok(view.includes('data-step-id="'+step.id+'"'));
    }
  }
});
test('sequence begins directly with its first channel without an extra start marker',()=>{
  const t=setup();t.fillContent();const view=t.previewScreen();
  assert.doesNotMatch(view,/Sequence starts|mg-sequence-start/);
  assert.match(view,/aria-label="Draft sequence"><section class="mg-sequence-chapter" data-channel="email"/);
});
test('Email touches have inline numbering and individual sections without altering other channels',()=>{
  const t=setup();t.fillContent();
  const view=t.previewScreen(),email=view.split('data-channel="email"')[1].split('</section>')[0];
  assert.match(email,/class="mg-email-touches"/);
  assert.doesNotMatch(email,/class="mg-step-node"/);
  for(const [index,label] of ['Initial email','Follow-up','Second follow-up'].entries()){
    assert.ok(email.includes('<span class="mg-step-inline">0'+(index+1)+'</span><span> · </span>'+label));
  }
  for(const channel of ['linkedin','call']){
    const group=view.split('data-channel="'+channel+'"')[1].split('</section>')[0];
    assert.doesNotMatch(group,/mg-email-touches|mg-step-inline/);
    assert.match(group,/mg-step-node/);
  }
  const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');
  assert.match(css,/\.mg-email-touches\{display:grid;gap:12px;padding:0;background:transparent/);
  assert.ok(css.includes('.mg-sequence-chapter[data-channel="email"]{--mg-channel-ink:var(--mg-email-ink);border:0;border-radius:0;background:transparent}'));
});
test('Edit belongs to the expanded message header, outside the collapse button',()=>{
  const t=setup();t.fillContent();
  for(const step of ['email-1','email-2','email-3','linkedin-1','linkedin-2','linkedin-3','call']){
    t.state.expanded=step;
    const view=t.previewScreen();
    assert.equal((view.match(/data-action="edit"/g)||[]).length,1);
    assert.match(view,/<\/button><button class="btn ghost sm mg-header-edit" data-action="edit"/);
    assert.doesNotMatch(view,/<div class="mg-copy-foot">[^]*?data-action="edit"/);
    t.state.edit={person:'one',step,subject:'Subject',body:'Draft'};
    const editing=t.previewScreen();
    assert.doesNotMatch(editing,/data-action="edit"/);
    assert.match(editing,/data-action="cancel-edit"/);
    assert.match(editing,/data-action="save-edit"/);
    t.state.edit=null;
  }
});
test('plain-text editor serialization preserves paragraphs without added blank lines',()=>{
  const t=setup();
  const text=value=>({nodeType:3,nodeValue:value});
  const el=(name,...children)=>({nodeType:1,nodeName:name,childNodes:children});
  assert.equal(t.editorText(el('DIV',text('One'),el('DIV',el('BR')),el('DIV',text('Two')))),'One\n\nTwo');
  assert.equal(t.editorText(el('DIV',el('DIV',text('One')),el('DIV',text('Two')))),'One\nTwo');
  assert.equal(t.editorText(el('DIV',text('One\n\nTwo'))),'One\n\nTwo');
  assert.equal(t.editorText(el('DIV',text('One'),el('BR'),el('BR'),text('Two'))),'One\n\nTwo');
  assert.equal(t.editorText(el('DIV',el('BR'))).trim(),'');
  assert.equal(t.editorText(el('DIV',text('<b>plain</b>'))),'<b>plain</b>');
});
test('inline editing preserves the preview copy markup for every message type',()=>{
  const t=setup();t.fillContent();
  const clean=view=>view.split('<div class="mg-message-body"')[1].split('<div class="mg-reason">')[0]
    .replace(/ contenteditable="plaintext-only" role="textbox" tabindex="0" aria-label="[^"]*" aria-multiline="(?:true|false)" data-edit-(?:subject|body|call-title|call-body)/g,'')
    .replace(/ data-edit-call-section/g,'');
  for(const step of t.STEPS){
    t.state.expanded=step.id;
    const preview=t.messageCard(step,t.state.people[0]);
    t.state.edit={person:'one',step:step.id,...t.state.content.one[step.id]};
    const editing=t.messageCard(step,t.state.people[0]);
    assert.equal(clean(editing),clean(preview),step.id);
    assert.doesNotMatch(editing,/<input|<textarea|mg-edit-field/);
    assert.match(editing,/contenteditable="plaintext-only"/);
    assert.ok(editing.indexOf('data-action="save-edit"')<editing.indexOf('class="mg-message-body"'));
    t.state.edit=null;
  }
  assert.match(source,/\.focus\(\{preventScroll:true\}\);return\}/);
});
test('channel groups own the boundary while expanded drafts stay inline',()=>{
  const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');
  assert.match(css,/\.mg-sequence-chapter\{[^}]*border:1px solid var\(--border-strong\);border-radius:var\(--r-card\);background:var\(--surface\)/);
  assert.match(css,/\.mg-chapter-heading\{[^}]*background:var\(--mg-channel-soft\)/);
  const expanded=[...css.matchAll(/\.mg-message\.expanded\{([^}]+)\}/g)].at(-1)[1];
  assert.match(expanded,/margin:0;/);assert.match(expanded,/box-shadow:none/);
  assert.doesNotMatch(expanded,/border-radius|border:1px/);
});
test('Savant starts with progressive disclosure and contextual identity',()=>{const t=setup();const view=t.assistantPanel();assert.match(view,/Savant sequence assistant/);assert.match(view,/Anita/);assert.doesNotMatch(view,/AI Assistant/);for(const key of ['types','tone','context','advanced'])assert.match(view,new RegExp('id="mg-section-'+key+'"[^>]*hidden'));});
test('opening promotes Savant while preserving custom prompt entry',()=>{const t=setup();const view=t.chooseScreen();assert.match(view,/Build with Savant/);assert.match(view,/Write your own prompt/);assert.match(view,/Nothing is sent automatically/);});
test('chooser groups audience and methods in an aligned workspace and preserves Savant identity',()=>{
  assert.ok(source.includes('<span class="mg-method-kicker">'+ '${orb()}' +' Built with Savant'));
  assert.ok(!source.includes('<div class="mg-studio-signature">'+ '${orb()}'));
  const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');
  const view=setup().chooseScreen();
  assert.match(view,/<h1>Create your sequence<\/h1>/);
  assert.match(view,/aria-labelledby="mg-audience-title"/);
  assert.match(view,/aria-labelledby="mg-methods-title"/);
  assert.equal((view.match(/class="mg-method-composition"/g)||[]).length,2);
  assert.doesNotMatch(view,/mg-studio-signature/);
  assert.match(css,/\.mg-studio-intro\{[^}]*text-align:left/);
  assert.match(css,/\.mg-studio-audience \.mg-recipient-list\{justify-content:flex-start/);
  assert.match(css,/linear-gradient\(105deg,var\(--mg-ai-surface-start\)/);
});
test('shared contact renderer remains the profile source and embedded mode is scoped',()=>{assert.match(source,/paiContactProfileHeader\(person,profile,p.account,'',\{embedded:true\}\)/);assert.match(source,/paperAIContactOverview\(person,profile\)/);const page=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');assert.match(page,/function paiContactProfileHeader\(person,profile,accountName,safeName,options=\{\}\)/);assert.doesNotMatch(source,/function hydrateProfile/);assert.match(source,/select:not\(\[disabled\]\),summary/);});
test('Savant chooser CTA reuses the card violet palette without recoloring other primary actions',()=>{
  const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');
  assert.match(css,/\.mg-method-smart \.btn.primary\{background:var\(--mg-ai-ink\);border-color:var\(--mg-ai-ink\);color:var\(--mg-ai-surface-start\)/);
  assert.match(css,/\.mg-method-smart \.btn.primary:hover:not\(:disabled\)/);
  assert.match(css,/\.btn.primary\{background:var\(--ink-btn\)/);
});

test('embedded contact layout reserves field lanes and preserves visible work history',()=>{const css=readFileSync(new URL('./message-generation-v2.css',import.meta.url),'utf8');assert.match(css,/grid-template-columns:360px minmax\(0,1fr\)/);assert.match(css,/grid-template-columns:80px minmax\(0,1fr\)/);assert.match(css,/grid-template-columns:16px minmax\(0,1fr\) auto/);assert.match(css,/\.pai-contact-experience-meta\{position:static/);assert.doesNotMatch(source,/heading.remove\(\)/);});

test('model selectors exclude every Haiku variant and keep the available alternatives',()=>{
  const t=setup({window:{EnrichmentStudio:{models:[['Claude 4.5 Haiku',1],['claude-haiku-4-5',1],['HAIKU',1],['Claude 4.5 Sonnet',7],['GPT-6 Luna',3]]}}});
  t.state.model='Claude 4.5 Haiku';
  assert.deepEqual(Array.from(t.availableModels()),['Claude 4.5 Sonnet','GPT-6 Luna']);
  for(const legacy of ['Claude 4.5 Haiku','claude-haiku-4-5','HAIKU',undefined])assert.equal(t.normalizeModel(legacy),'Claude 4.5 Sonnet');
  assert.equal(t.normalizeModel('GPT-6 Luna'),'GPT-6 Luna');
});
test('resetting legacy enrichment settings replaces Haiku while retaining instructions and drafts',()=>{
  const t=setup();t.state.model='Claude 4.5 Haiku';t.state.prompt='Keep this instruction';
  t.state.content={one:{'email-1':{body:'Keep this edited draft',edited:true}}};
  t.state.enrichmentBaseline=t.enrichmentSnapshot();t.state.prompt='Changed instruction';
  t.resetEnrichment();
  assert.equal(t.state.model,'Claude 4.5 Sonnet');assert.equal(t.state.prompt,'Keep this instruction');
  assert.equal(t.state.content.one['email-1'].body,'Keep this edited draft');
});
