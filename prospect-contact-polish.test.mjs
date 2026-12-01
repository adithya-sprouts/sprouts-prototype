import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('./discover-prototype-v2.html',import.meta.url),'utf8');
const css=readFileSync(new URL('./prospect-contact-drawer.css',import.meta.url),'utf8');
const iconsSource=html.slice(html.indexOf('const PAI_CONTACT_LUCIDE={'),html.indexOf('function paiProspectContactActionsMenu('));
const unifiedSheetSource=html.slice(html.indexOf('function paiContactUsesUnifiedSheet('),html.indexOf('function paiProspectContactMenuAction('));

test('Prospects contact icons have complete local Lucide geometry',()=>{
  const icons=runInNewContext(`${iconsSource};PAI_CONTACT_LUCIDE`,{});
  for(const key of ['search','users','user','trend','pulse','link','chevR','chevD','x','more','mappin','building','clock','folder','folderPlus','send','li','mail','phone','check','briefcase','globe','cal','sparkle','edit','lock']){
    assert.match(icons[key],/^<(?:path|circle|rect|line)/,`${key} has visible SVG geometry`);
    assert.doesNotMatch(icons[key],/\\"/,`${key} has valid attributes`);
  }
  const sharedLinkedIn=html.match(/^\s*li:'([^']+)',/m)?.[1];
  assert.equal(icons.li,sharedLinkedIn,'Prospects uses the exact LinkedIn glyph shown beside Philips');
  assert.match(iconsSource,/if\(name==='li'\)return ic\('li',cls\)/,'LinkedIn uses the same renderer as Philips');
  assert.match(iconsSource,/data-icon-library="lucide"/);
  assert.match(html,/host\.querySelectorAll\('svg\.ic'\)/);
  assert.match(html,/paiContactUsesUnifiedSheet\(target,'Philips'\)\?paiContactLucide\(kind\.key==='colleague'\?'building':kind\.key==='education'\?'users':'link','pai-central-icon pai-contact-lucide'\)/);
  assert.doesNotMatch(html,/host\.querySelectorAll\('\.pai-warm-connector b svg'\)/);
});

test('breadcrumb and hero match the shared list grammar without an overcrowded action lane',()=>{
  const source=html.slice(html.indexOf('function paiContactProfileHeader('),html.indexOf('function paiProspectContactViewMarkup('));
  const context={S:{module:'prospects'},esc:value=>String(value),paiBadge:value=>`<span class="pai-badge">${value}</span>`,paperAIRoleTone:()=>'',savantOrbMarkup:()=>'<span class="pai-contact-action-orb"></span>',ic:(name,cls)=>`<svg class="${cls}" data-philips-icon="${name}"></svg>`};
  runInNewContext(iconsSource+unifiedSheetSource+source+';this.renderHeader=paiContactProfileHeader',context);
  const markup=context.renderHeader({name:'Anita Rao',title:'VP RevOps',role:'Champion',score:94,photo:'avatar.png',activity:'4m ago'}, {opportunities:[],location:'Amsterdam, NL',tenure:'3 yr 2 mo'},'Philips','Anita Rao');
  assert.match(markup,/class="crumb pai-prospect-contact-crumbs"/);
  assert.match(markup,/class="ent"/);
  assert.match(markup,/class="qchip"/);
  assert.match(markup,/aria-current="page"/);
  assert.doesNotMatch(markup,/ICP fit|94%|pai-prospect-contact-score/);
  assert.match(markup,/<button class="btn primary sm" onclick="paperAIAddContactToSegment\('Anita Rao'\)">[\s\S]*?Add to segment<\/button>/);
  assert.match(markup,/<button class="btn ghost sm" onclick="paperAIGenerateMessage\('Anita Rao'\)">[\s\S]*?Generate message<\/button>/);
  assert.ok(markup.indexOf('Add to segment')<markup.indexOf('Generate message'));
  assert.match(markup,/Generate message/);
  assert.match(markup,/aria-label="More contact actions" aria-haspopup="menu"/);
  assert.doesNotMatch(markup,/pai-prospect-contact-fit|pai-prospect-contact-tools/);
  assert.match(markup,/class="pai-prospect-contact-name"><h2>Anita Rao<\/h2><button type="button" class="dai-account-name-link pai-prospect-contact-linkedin" aria-label="LinkedIn profile for Anita Rao" title="LinkedIn"/);
  assert.match(markup,/pai-prospect-contact-linkedin[^>]*><svg class="ic sm" data-philips-icon="li"><\/svg><\/button>/);
  assert.doesNotMatch(markup.slice(markup.indexOf('class="pai-prospect-contact-actions"')),/pai-prospect-contact-linkedin/);
  const heroMeta=markup.match(/<div class="pai-prospect-contact-meta">([\s\S]*?)<\/div>/)?.[1]||'';
  assert.match(heroMeta,/Amsterdam, NL[\s\S]*?3 yr 2 mo/);
  assert.doesNotMatch(heroMeta,/4 min ago|4m ago|data-philips-icon="clock"/);
  assert.match(css,/\.pai-prospect-contact-meta>span\+span::before\{content:'';width:1px;height:12px/);
  assert.match(css,/:is\(#overlays,\.or-contact-layer\) \.pai-prospect-contact-name \.pai-prospect-contact-linkedin\{width:26px;height:26px/);
  const other=context.renderHeader({name:'Another Person',title:'VP Finance',role:'Approver',score:82,activity:'1d ago'}, {opportunities:[],location:'New York',tenure:'2 yr'},'Gusto','Another Person');
  assert.doesNotMatch(other,/Add to segment/);
  assert.doesNotMatch(other,/ICP|82%/);
  assert.match(other,/<button class="btn primary sm" onclick="paperAIGenerateMessage/);
});

test('Anita uses the same contact sheet from Global Search and Prospects, with source-aware breadcrumbs',()=>{
  const headerSource=html.slice(html.indexOf('function paiContactProfileHeader('),html.indexOf('function paiProspectContactMembershipMarkup('));
  const context={S:{module:'discover'},esc:value=>String(value),paiBadge:value=>`<span>${value}</span>`,paperAIRoleTone:()=>'',savantOrbMarkup:()=>'<span class="orb"></span>',ic:(name)=>`<svg data-icon="${name}"></svg>`};
  runInNewContext(iconsSource+unifiedSheetSource+headerSource+';this.renderHeader=paiContactProfileHeader;this.usesSheet=paiContactUsesUnifiedSheet',context);
  const anita={name:'Anita Rao',title:'VP Revenue Operations',role:'Champion',photo:'anita.png'};
  const profile={opportunities:[],location:'Amsterdam, NL',tenure:'3 yr 2 mo'};
  const global=context.renderHeader(anita,profile,'Philips','Anita Rao');
  assert.equal(context.usesSheet(anita,'Philips'),true);
  assert.match(global,/Global Search[\s\S]*?Contacts[\s\S]*?Anita Rao/);
  assert.match(global,/pai-prospect-contact-hero/);
  assert.match(global,/Add to segment[\s\S]*?Generate message/);
  context.S.module='prospects';
  const prospects=context.renderHeader(anita,profile,'Philips','Anita Rao');
  assert.match(prospects,/Prospects[\s\S]*?Contacts[\s\S]*?Anita Rao/);
  assert.match(prospects,/pai-prospect-contact-hero/);
  context.S.module='discover';
  assert.equal(context.usesSheet({name:'Another Person'},'Philips'),false);
  assert.equal(context.usesSheet(anita,'Gusto'),false);
  assert.equal(context.usesSheet(anita,'Philips',{embedded:true}),false);
  assert.match(html,/const prospectSheet=paiContactUsesUnifiedSheet\(person,accountName\)/);
  assert.match(html,/if\(!paiContactUsesUnifiedSheet\(person,accountName\)\)return content/);
});

test('Overview shows recorded sequence and segment memberships without person ICP fit',()=>{
  const source=html.slice(html.indexOf('function paiProspectContactMembershipMarkup('),html.indexOf('function paiProspectContactViewMarkup('));
  const context={ACCTS:[{id:1000001,name:'Philips'}],CONTACTS:[{id:1000001,acct:1000001,name:'Anita Rao'},{id:2000001,acct:'philips',name:'Anita Rao'}],window:{SproutsSegments:{ready:true,emoji:name=>name.includes('Pricing')?'🏷️':'⚙️',contactAssociations(ids){context.ids=ids;return {segments:[{id:'seg-1',name:'RevOps leaders',mode:'static'},{id:'seg-2',name:'Enterprise buyers',mode:'dynamic'},{id:'seg-3',name:'Finance leaders',mode:'static'},{id:'seg-4',name:'Salesforce accounts',mode:'static'}],sequences:[{id:'camp-1',name:'Pricing follow-up',status:'Queued (demo)'}]}}}},esc:value=>String(value),paiContactLucide:name=>`<svg data-lucide="${name}"></svg>`};
  runInNewContext(source+';this.render=paiProspectContactMembershipMarkup',context);
  const markup=context.render({name:'Anita Rao',segment:'Pricing-intent'},'Philips');
  assert.deepEqual([...context.ids],[1000001,2000001]);
  assert.match(markup,/Sequences[\s\S]*?Pricing follow-up[\s\S]*?Queued locally/);
  assert.match(markup,/Segments[\s\S]*?RevOps leaders[\s\S]*?Static segment/);
  assert.match(markup,/pai-prospect-segment-emoji[^>]*>🏷️<\/span>[\s\S]*?Pricing-intent/);
  assert.match(markup,/pai-prospect-membership-head[\s\S]*?Sequences/);
  assert.match(markup,/data-extra hidden/);
  assert.match(markup,/View \+2/);
  assert.doesNotMatch(markup,/ICP fit|94%/);
  context.window.SproutsSegments.contactAssociations=()=>({segments:[],sequences:[]});
  const preview=context.render({name:'Anita Rao'},'Philips');
  assert.match(preview,/Pricing follow-up[\s\S]*?Prototype example · no outreach sent/);
  assert.match(preview,/Enterprise nurture[\s\S]*?Prototype example · no outreach sent/);
  const empty=context.render({name:'Another Person'},'Philips');
  assert.match(empty,/Not added to any sequence/);
  assert.match(empty,/Not part of any segment yet/);
  assert.match(html,/onSaved:paiProspectContactMembershipRefresh/);
  assert.match(css,/\.pai-prospect-memberships\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(html,/main\.append\(experience,membershipNode\)/);
  assert.match(html,/else if\(experience\)experience\.after\(membershipNode\)/);
});

test('membership View +N expands and collapses only the hidden rows',()=>{
  const source=html.slice(html.indexOf('function paiProspectMembershipToggle('),html.indexOf('function paiProspectContactMembershipRefresh('));
  const rows=[{hidden:true},{hidden:true}];
  const button={dataset:{more:'2'},expanded:'false',getAttribute(){return this.expanded},setAttribute(name,value){this.expanded=value},closest(){return {querySelectorAll:()=>rows}}};
  const context={paiContactLucide:()=>'<svg></svg>'};
  runInNewContext(source+';this.toggle=paiProspectMembershipToggle',context);
  context.toggle(button);
  assert.equal(button.expanded,'true');
  assert.deepEqual(rows.map(row=>row.hidden),[false,false]);
  assert.match(button.innerHTML,/Show less/);
  context.toggle(button);
  assert.equal(button.expanded,'false');
  assert.deepEqual(rows.map(row=>row.hidden),[true,true]);
  assert.match(button.innerHTML,/View \+2/);
});

test('actions, filters, tabs, and responsive styles keep every control reachable',()=>{
  assert.match(html,/function paiProspectContactActionsMenu\(event\)/);
  assert.match(html,/onclick="paperAIAddContactToSegment\('\$\{safeName\}'\)"/);
  assert.match(html,/paiProspectContactMenuAction\('note'\)/);
  assert.match(html,/function paiProspectContactNoteDialog\(name\)/);
  assert.match(html,/function paiProspectMembershipToggle\(button\)/);
  assert.match(html,/select\.dispatchEvent\(new Event\('change'/);
  assert.match(html,/function paiProspectContactTabKeydown\(event\)/);
  assert.match(html,/tabIndex=active\?0:-1/);
  assert.match(css,/\.pai-contact-sheet-tabs\{[\s\S]*?overflow:visible/);
  assert.match(css,/@media\(max-width:800px\)\{[\s\S]*?grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.pai-warm-select select\{display:none\}/);
  assert.match(css,/\.pai-contact-experience-summary,[\s\S]*?font-weight:600/);
  assert.match(css,/\.pai-contact-experience-copy h4,[\s\S]*?font-weight:700/);
});

test('Prospects tabs use an inset segmented track with no squared-off selected edge',()=>{
  assert.match(html,/prospectSheet\?'<div class="pai-prospect-contact-tabgroup" role="presentation">'/);
  assert.match(css,/\.pai-prospect-contact-tabgroup\{[\s\S]*?gap:2px;[\s\S]*?padding:3px;[\s\S]*?border-radius:10px/);
  assert.match(css,/\.pai-contact-sheet-tabs button\{[\s\S]*?border-radius:8px;background:transparent/);
  assert.doesNotMatch(css,/\.pai-contact-sheet-tabs button:(?:first-child|last-child|not\(:first-child\))/);
  assert.match(css,/@media\(max-width:800px\)\{[\s\S]*?\.pai-prospect-contact-tabgroup\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('overview groups experience beside education and insights while warm filters hug content',()=>{
  assert.match(html,/if\(view==='overview'\)\{[\s\S]*?grid\.className='pai-prospect-profile-grid';main\.className='pai-prospect-profile-main';aside\.className='pai-prospect-profile-aside'/);
  assert.match(css,/\.pai-prospect-profile-grid\{display:grid;grid-template-columns:minmax\(0,1\.35fr\) minmax\(320px,\.95fr\)/);
  assert.match(css,/\.pai-prospect-profile-main\{display:grid;gap:16px/);
  assert.match(css,/@media\(max-width:940px\)\{[\s\S]*?\.pai-prospect-profile-grid\{grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css,/\.pai-warm-controls\{display:flex;align-items:flex-end;justify-content:flex-start;flex-wrap:wrap/);
  assert.match(css,/\.pai-warm-select\{position:relative;display:inline-grid;flex:none;width:max-content/);
  assert.match(css,/\.pai-prospect-warm-trigger\{[\s\S]*?min-width:136px;width:max-content;max-width:100%/);
});

test('Prospects Overview stretches separate contact cards and groups work history lines',()=>{
  const source=html.slice(html.indexOf('function paiProspectContactExperienceMarkup('),html.indexOf('function paiProspectContactViewMarkup('));
  const context={esc:value=>String(value),paperAIExperienceDuration:()=> '1 yr 10 mos',paperAIProfileLogo:()=>'<img alt="Philips logo">'};
  runInNewContext(source+';this.render=paiProspectContactExperienceMarkup',context);
  const markup=context.render({location:'Amsterdam, NL',history:[{company:'Philips',mark:'PH',dates:'Jan 2025 – Present',roles:[['VP Revenue Operations','Jan 2025 – Present','Owns revenue operations.']]}]});
  assert.match(markup,/pai-contact-experience-company"><strong>Philips<\/strong><span class="pai-contact-experience-location">Amsterdam, NL<\/span><\/div>/);
  assert.match(markup,/pai-contact-experience-meta"><span class="pai-contact-experience-dates">Jan 2025 – Present<\/span><span class="pai-prospect-experience-duration">1 yr 10 mos<\/span><\/div>/);
  assert.match(markup,/Owns revenue operations/);
  assert.match(html,/about\.classList\.add\('pai-prospect-about-section'\);about\.querySelector\(':scope > p'\)\?\.remove\(\)/);
  assert.match(css,/\.pai-prospect-about-section \.pai-contact-detail-list\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/\.pai-prospect-about-section \.pai-contact-detail-row\{[^}]*width:100%;min-height:40px;padding:8px 12px;border:1px solid var\(--border\);border-radius:8px/);
  assert.match(css,/\.pai-prospect-about-section \.pai-contact-detail-row\+\.pai-contact-detail-row\{border:1px solid var\(--border\)\}/);
  assert.match(css,/@media\(max-width:640px\)\{[\s\S]*?\.pai-prospect-about-section \.pai-contact-detail-list\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(html,/person\.name==='Anita Rao'&&accountName==='Philips'[\s\S]*?phoneRow\.querySelector\('strong'\)\.textContent=PAPER_AI\.prospectPhoneEnriched\?person\.phone:'Not enriched'/);
  assert.match(html,/pai-prospect-enrich-phone" onclick="paiProspectEnrichPhone\(this\)">Enrich<\/button>/);
  assert.match(css,/\.pai-prospect-profile-grid \.pai-contact-experience-meta\{[^}]*grid-column:2;grid-row:1\/3[^}]*justify-self:end;flex-flow:row nowrap/);
  assert.match(css,/@media\(max-width:640px\)\{[\s\S]*?\.pai-prospect-profile-grid \.pai-contact-experience-meta\{grid-column:1;grid-row:auto;justify-self:start/);
});

test('Anita phone Enrich loads in place, then reveals the existing number without charging credits',()=>{
  const source=html.slice(html.indexOf('function paiProspectEnrichPhone('),html.indexOf('openPaperPersonDrawer=function',html.indexOf('function paiProspectEnrichPhone(')));
  const phone={textContent:'Not enriched'};
  const row={classList:{added:[],removed:[],add(value){this.added.push(value)},remove(...values){this.removed.push(...values)}},setAttribute(name,value){this[name]=value},removeAttribute(name){delete this[name]},querySelector:()=>phone};
  const body={dataset:{contact:'Anita Rao',account:'Philips',context:''}};
  const button={outerHTML:'',isConnected:true,disabled:false,closest(selector){return selector==='.pai-contact-sheet-body'?body:row}};
  const context={PAPER_AI:{prospectPhoneEnriched:false},paperAIContactPerson:()=>({phone:'+1 415-555-0142'}),paiContactLucide:()=>'<svg></svg>',paiToast:message=>{context.message=message},setTimeout(callback,delay){context.finish=callback;context.delay=delay}};
  runInNewContext(source+';this.enrich=paiProspectEnrichPhone',context);
  context.enrich(button);
  assert.equal(button.disabled,true);
  assert.match(button.innerHTML,/pai-prospect-enrich-spinner[\s\S]*?Enriching…/);
  assert.equal(row['aria-busy'],'true');
  assert.equal(phone.textContent,'Not enriched');
  assert.equal(context.delay,900);
  context.finish();
  assert.equal(context.PAPER_AI.prospectPhoneEnriched,true);
  assert.equal(phone.textContent,'+1 415-555-0142');
  assert.ok(row.classList.removed.includes('is-unenriched'));
  assert.ok(row.classList.added.includes('is-revealing'));
  assert.equal(row['aria-busy'],undefined);
  assert.match(button.outerHTML,/Enriched/);
  assert.match(context.message,/No credits were used/);
  assert.match(css,/@keyframes pai-prospect-contact-reveal\{from\{opacity:0;transform:translateY\(6px\)\}to\{opacity:1;transform:translateY\(0\)\}\}/);
  assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});

test('work logos and sequence and segment identity tiles share a 40px container',()=>{
  for(const selector of ['pai-contact-experience-logo','pai-contact-history-logo','pai-prospect-membership-icon','pai-prospect-segment-emoji']){
    const declaration=css.match(new RegExp(`^:is\\(#overlays,\\.or-contact-layer\\) [^\\n]*?\\.${selector}\\{([^}]+)\\}`,'m'))?.[1];
    assert.ok(declaration,`${selector} has a scoped container rule`);
    assert.match(declaration,/width:40px;height:40px/);
    assert.match(declaration,/border-radius:10px/);
  }
});

test('Prospects AI insights separate signal context from a tinted suggested next step',()=>{
  const source=html.slice(html.indexOf('function paiProspectAIInsightsMarkup('),html.indexOf('function paiProspectContactViewMarkup('));
  const article={querySelector(selector){return selector.includes('strong')?{textContent:'Hiring momentum'}:selector.includes('.pai-badge')?{outerHTML:'<span class="pai-badge">Hiring signal</span>'}:selector==='p'?{textContent:'Four RevOps roles open.'}:{textContent:'Reference their signal language.'}}};
  const context={esc:value=>String(value),paiContactLucide:name=>`<svg data-lucide="${name}"></svg>`,savantOrbMarkup:()=>'<span class="orb"></span>',paiBadge:value=>`<span>${value}</span>`};
  runInNewContext(source+';this.render=paiProspectAIInsightsMarkup',context);
  const markup=context.render({querySelectorAll:()=>[article]});
  assert.match(markup,/pai-prospect-ai-widget[\s\S]*?AI insights/);
  assert.match(markup,/Hiring momentum[\s\S]*?Hiring signal[\s\S]*?Context[\s\S]*?Four RevOps roles open/);
  assert.match(markup,/Suggested next step[\s\S]*?Reference their signal language/);
  assert.doesNotMatch(markup,/pai-contact-savant|pai-contact-ai-insight/);
  assert.match(html,/host\.querySelector\('\.pai-contact-notes'\)\?\.remove\(\)/);
  assert.match(css,/:is\(#overlays,\.or-contact-layer\) \.pai-prospect-profile-grid \.pai-prospect-ai-widget\{[^}]*padding:0/);
  assert.match(css,/\.pai-prospect-ai-next\{[\s\S]*?border-radius:8px;background:color-mix\(in srgb,var\(--ctx-violet\) 8%,var\(--surface\)\)/);
});

test('former-colleague and shared-connection routes render their Lucide icons directly',()=>{
  const source=html.slice(html.indexOf('function paperAIWarmRouteKind('),html.indexOf('function paperAIWarmFilter('));
  const context={S:{module:'prospects'},esc:value=>String(value),paiActivityArg:encodeURIComponent,centralIc:()=>'<svg data-central></svg>',paiContactLucide:name=>`<svg data-lucide="${name}"></svg>`};
  runInNewContext(unifiedSheetSource+source+';this.render=paperAIContactPaths',context);
  const routes=[
    {names:'Former Teammate',meta:'Your team',relationship:'Former colleague',channel:'Former colleague',copy:'Worked together.',photos:['avatar.png']},
    {names:'Shared Contact',meta:'Your network',relationship:'Shared connection',channel:'Network Path Finder',copy:'Connected.',photos:['avatar.png']}
  ];
  const markup=context.render({paths:routes,limitedProfile:false},{name:'Anita Rao',title:'VP RevOps',photo:'anita.png',paths:2});
  assert.match(markup,/pai-warm-link colleague[\s\S]*?data-lucide="building"/);
  assert.match(markup,/pai-warm-link connection[\s\S]*?data-lucide="link"/);
  assert.doesNotMatch(markup,/data-central/);
});

test('overflow opens Notes while visible LinkedIn and warm filters preserve their handlers',()=>{
  const source=html.slice(html.indexOf('function paiProspectContactActionsMenu('),html.indexOf('function paiProspectContactTabKeydown('));
  const select={value:'all',selectedOptions:[{textContent:'All paths'}],dispatchEvent(event){this.changed=event.type}};
  const valueLabel={textContent:'All paths'};
  const trigger={parentElement:{querySelector:()=>select},querySelector:()=>valueLabel,focus(){this.focused=true}};
  const sheet={setAttribute(name,value){this[name]=value}};
  const context={document:{querySelector(selector){return selector==='.pai-prospect-note-modal'?null:selector==='.pai-prospect-contact-sheet'?sheet:{dataset:{account:'Philips',contact:'Anita Rao'}}},getElementById(){return {insertAdjacentHTML(position,markup){context.noteMarkup=markup}}}},popover(anchor,markup){context.menu=markup;context.popAnchor=anchor},closePop(){context.closed=true},paiContactNotesSection:()=>'<section class="pai-contact-notes"></section>',esc:value=>String(value),requestAnimationFrame:()=>{},Event:class{constructor(type){this.type=type}},popAnchor:trigger};
  runInNewContext(iconsSource+source+';this.actionsMenu=paiProspectContactActionsMenu;this.choose=paiProspectWarmChoose;this.action=paiProspectContactMenuAction',context);
  context.actionsMenu({currentTarget:trigger});
  assert.doesNotMatch(context.menu,/Add to segment/);
  assert.match(context.menu,/Add a note/);
  assert.doesNotMatch(context.menu,/LinkedIn/);
  context.choose({dataset:{value:'Education'}});
  assert.equal(select.value,'Education');
  assert.equal(select.changed,'change');
  assert.equal(trigger.focused,true);
  context.action('note');
  assert.match(context.noteMarkup,/Notes for Anita Rao/);
  assert.equal(sheet['aria-hidden'],'true');
  assert.equal(context.closed,true);
  assert.match(context.noteMarkup,/role="dialog" aria-modal="true"/);
  context.document.querySelector=()=>({dataset:{account:'Gusto',contact:'Another Person'}});
  context.actionsMenu({currentTarget:trigger});
  assert.doesNotMatch(context.menu,/Add to segment/);
});

test('contact drawer keeps Add to segment as its sole primary action for Philips',()=>{
  assert.match(html,/prospectSheet&&accountName==='Philips'\?'ghost pai-prospect-sequence-action':'primary'/);
  assert.match(css,/\.pai-contact-sheet-foot \.btn\.pai-prospect-sequence-action\{order:2;margin-right:0\}/);
  assert.match(css,/@media\(max-width:460px\)\{[\s\S]*?\.pai-prospect-contact-actions\{flex-wrap:wrap\}/);
});

test('contact tabs support roving keyboard navigation',()=>{
  const source=html.slice(html.indexOf('function paiProspectContactTabKeydown('),html.indexOf('function openRosterContactDrawer('));
  const tabs=Array.from({length:4},(_,index)=>({click(){this.clicked=true},focus(){this.focused=true},index}));
  const context={document:{activeElement:tabs[0]}};
  runInNewContext(source+';this.handle=paiProspectContactTabKeydown',context);
  const event={key:'ArrowRight',currentTarget:{querySelectorAll:()=>tabs},preventDefault(){this.prevented=true}};
  context.handle(event);
  assert.equal(event.prevented,true);
  assert.equal(tabs[1].clicked,true);
  assert.equal(tabs[1].focused,true);
});


test('committee contacts use the Anita header with scoped context and actions',()=>{
  const headerSource=html.slice(html.indexOf('function paiContactProfileHeader('),html.indexOf('function paiProspectContactMembershipMarkup('));
  const context={S:{module:'account-intelligence'},esc:value=>String(value),paiBadge:value=>`<span class="pai-badge">${value}</span>`,paperAIRoleTone:()=>'',savantOrbMarkup:()=>'',ic:()=>'<svg></svg>'};
  runInNewContext(iconsSource+unifiedSheetSource+headerSource+';this.renderHeader=paiContactProfileHeader',context);
  const markup=context.renderHeader({name:'Pedro Andrade',title:'Head of Commercial Operations',role:'Champion',photo:'pedro.png'},{opportunities:[],location:'Eindhoven',tenure:'In role since 1 Jul 2025'},'Philips','Pedro Andrade',{unified:true,source:{label:'Account Intelligence',icon:'building'},breadcrumbMiddle:'Philips',actionsMarkup:'<button data-action="committee-context">View committee context</button>'});
  assert.match(markup,/Account Intelligence[\s\S]*?Philips[\s\S]*?Pedro Andrade/);
  assert.match(markup,/pai-prospect-contact-hero/);
  assert.match(markup,/pai-prospect-contact-identity/);
  assert.match(markup,/pai-prospect-contact-actions/);
  assert.match(markup,/View committee context/);
  assert.doesNotMatch(markup,/Generate message|paperAIAddContactToSegment/);
});
