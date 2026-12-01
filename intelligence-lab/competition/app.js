/* QA content with the user's approved presentation edits. Portraits reuse
   the Contacts prototype library; they are illustrative, not verified photos. */
window.competitionPortraitBase=new URL('../../assets/avatars/',document.currentScript.src).href;
window.mountFaithfulCompetition = (mount) => {
'use strict';
const {shell,competitors,icons}=window.COMPETITION_CAPTURE;
const base='https://qa.gtmsprouts.ai';
const account='/account-intelligence/01a13480-030e-7fd4-b2af-48b68ea898b4';
const params=new URLSearchParams(location.search);
const embedded=params.has('embedded');
let root;
if(mount){
 const temp=document.createElement('template');temp.innerHTML=shell;
 root=temp.content.querySelector('.op-dai-competition-tab');mount.replaceChildren(root);
}else{
 document.documentElement.dataset.theme=params.get('theme')||'dark';
 document.body.classList.toggle('embedded',embedded);
 document.querySelector('#app').innerHTML=shell;
 root=document.querySelector('.op-dai-competition-tab');
 if(embedded) document.querySelector('#app').replaceChildren(root);
}
let selected=params.get('competitor')||Object.keys(competitors)[0];
let currentTab='Win themes';
const checklistByCompetitor=new Map();
window.cleanupFaithfulCompetition?.();
const lifecycle=new AbortController();
let sourcePreview=null,sourceTrigger=null,sourcePinned=false,sourceTimer=null,leaveTimer=null;
let suppressFocus=false;
let inputMode='pointer',pendingTrigger=null;
window.cleanupFaithfulCompetition=()=>{hideSource();lifecycle.abort();};
const icon=(name,cls)=>{const s=document.createElement('span');s.className=cls;s.setAttribute('aria-hidden','true');s.innerHTML=icons[name]||icons.target;return s;};
const qaLink=(tab='competition')=>base+account+'?tab='+tab+(tab==='competition'?'&competitor='+selected:'');
function externalize(scope){
 scope.querySelectorAll('a[href^="/"]').forEach(a=>{a.href=base+a.getAttribute('href');a.target='_blank';a.rel='noopener noreferrer';});
 scope.querySelectorAll('img[src^="/"]').forEach(img=>img.src=base+img.getAttribute('src'));
}
externalize(mount?root:document);
root.querySelector('.op-dai-competition-situation')?.remove();
const folded=root.querySelector('.op-dai-competitor-fold');if(folded){folded.setAttribute('aria-expanded','false');folded.nextElementSibling.hidden=true;}
function paint(id){
 const capture=competitors[id];if(!capture)return;
 hideSource();
 selected=id;currentTab='Win themes';
 const t=document.createElement('template');t.innerHTML=capture.html;
 const brief=t.content.firstElementChild;
 brief.querySelector('.op-dai-brief-banner')?.remove();
 root.querySelector('.op-dai-competitor-brief').replaceWith(brief);
 root.querySelectorAll('.op-dai-competitor-choice').forEach(b=>b.setAttribute('aria-current',String(b.classList.contains('op-dai-competitor-choice-'+id))));
 brief.querySelectorAll('.op-dai-brief-section > h3').forEach(h=>{
 const section=h.parentElement;const map={'at-account':'target',deal:'users','talk-track':'sticky-note',battlecard:'telescope',positioning:'coins',swot:'trending-up',unknowns:'list-checks',sources:'newspaper'};
 const kind=Object.keys(map).find(k=>section.classList.contains('op-dai-brief-section-'+k));
 const copy=document.createElement('span');copy.className='section-heading-copy';
 const title=document.createElement('span');title.className='section-heading-title';
 [...h.childNodes].filter(n=>n.nodeType===3).forEach(n=>title.append(n));
 copy.append(title);
 [...h.children].forEach(n=>{n.classList.add('section-heading-subtitle');copy.append(n);});
 h.replaceChildren(icon(map[kind]||'target','section-icon'),copy);
 });
 const portraits={
  'Miety Heiden':'claire-donovan.png',
  'Joseph Prindle':'alan-prescott.png',
  'Alexander Weinstock':'ryan-mitchell.png',
  'Henry Highley':'mark-sullivan.png',
  'David Conner':'daniel-cohen.png',
  'Christine Miele':'rebecca-hall.png',
  'Andrew Ellis':'chris-dalton.png'
 };
 brief.querySelectorAll('.op-dai-brief-person').forEach(button=>{
  const name=[...button.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();
  const file=portraits[name],avatar=button.firstElementChild;if(!file||!avatar)return;
  avatar.classList.add('brief-contact-avatar');avatar.setAttribute('aria-hidden','true');
  const photo=document.createElement('img');photo.src=new URL(file,window.competitionPortraitBase).href;photo.alt='';photo.decoding='async';
  photo.onerror=()=>photo.remove();avatar.append(photo);
 });
 brief.querySelectorAll('.op-dai-brief-section-positioning .op-dai-brief-says > div > dt').forEach((dt,i)=>dt.prepend(icon(i%2?'target':'coins','comparison-icon')));
 // Add presentation hooks around intact captured nodes; claims and metadata are never rewritten.
 const pillars=[...brief.querySelectorAll('.op-dai-brief-section-at-account .op-dai-brief-card')];
 pillars.forEach((card,i)=>card.classList.add(['brief-why','brief-threat','brief-installed'][i]));
 pillars[0]?.querySelectorAll('.op-dai-brief-opportunity-link').forEach((button,i)=>{
  button.parentElement.classList.add('brief-opportunity');
  button.prepend(icon(i?'mouse-pointer-click':'link-2','opportunity-icon'));
 });
 pillars[1]?.firstElementChild.prepend(icon('triangle-alert','pillar-icon'));
 pillars[2]?.firstElementChild.prepend(icon('newspaper','pillar-icon'));
 brief.querySelectorAll('.op-dai-brief-role').forEach(role=>{
  const identity=role.firstElementChild;identity.classList.add('role-identity');
  identity.prepend(icon('users','role-icon'));
  const lanes=role.lastElementChild;lanes.classList.add('role-comparison');
  [...lanes.children].forEach((lane,i)=>{
   lane.classList.add(['role-concern','role-competitor','role-counter'][i]);
   lane.firstElementChild.prepend(icon(['message-square-quote','radar','shield-check'][i],'role-lane-icon'));
  });
 });
 const opener=brief.querySelector('.op-dai-brief-opener');
 if(opener){opener.querySelector('span')?.classList.add('opener-copy');opener.prepend(icon('quote','quote-icon'));}
 brief.querySelectorAll('.op-dai-brief-section-swot .op-dai-brief-card').forEach(card=>{
  const h=card.firstElementChild,label=h.textContent.toLowerCase();
  const own=label.includes('your'),weak=label.includes('weakness');
  card.classList.add('swot-'+(own?'own':'their')+'-'+(weak?'weakness':'strength'));
  h.prepend(icon(weak?'triangle-alert':own?'trending-up':'radar','swot-icon'));
 });
 brief.querySelectorAll('.op-dai-brief-section-sources .op-competitor-source').forEach(row=>{
  const kind=row.lastElementChild,label=kind.textContent.toLowerCase();
  kind.dataset.sourceKind=label.includes('your company')?'own':label.includes('opportunity')?'opportunity':label.includes('competitor')?'competitor':label.includes('account fact')?'account':'third-party';
 });
 const details=brief.querySelector('.op-dai-brief-about details');if(details)details.open=false;
 const checked=checklistByCompetitor.get(id);
 brief.querySelectorAll('[role=checkbox]').forEach(button=>{
  const key=button.getAttribute('aria-label')||button.id;
  renderChecklistState(button,checked?checked.has(key):button.getAttribute('aria-checked')==='true');
 });
 // Replace only the panel. The original labels/IDs/content are preserved per capture.
 const tabbox=brief.querySelector('.op-dai-brief-battlecard');
 if(tabbox){
   tabbox.querySelectorAll('[role=tabpanel]').forEach(p=>p.remove());
   for(const [name,html] of Object.entries(capture.tabs)){
    const temp=document.createElement('template');temp.innerHTML=html;const panel=temp.content.firstElementChild;
    panel.dataset.captureTab=name;panel.hidden=name!==currentTab;panel.dataset.state=name===currentTab?'active':'inactive';tabbox.append(panel);
   }
   setTab(currentTab);
   tabbox.querySelectorAll('[role=tabpanel]').forEach(panel=>{
    if(panel.dataset.captureTab==='Objections'){
     panel.querySelectorAll('dl').forEach(dl=>{
      const original=[...dl.children];
      ['battle-objection-prompt','battle-objection-response'].forEach((cls,i)=>{
       const pair=document.createElement('div');pair.className=cls;
       original.slice(i*2,i*2+2).forEach(n=>pair.append(n));dl.append(pair);
      });
     });
    }else{
     [...panel.children].filter(n=>n.tagName==='DIV').forEach(item=>{
      const landmine=panel.dataset.captureTab==='Landmines';
      item.classList.add(landmine?'battle-landmine':'battle-win');
      item.prepend(icon(landmine?'triangle-alert':'shield-check','battle-item-icon'));
     });
    }
   });
 }
 const jump=document.createElement('nav');jump.className='brief-jumps';jump.setAttribute('aria-label','Brief sections');
 const jumpTrigger=document.createElement('button');jumpTrigger.type='button';jumpTrigger.className='op-button brief-jump-trigger';
 jumpTrigger.setAttribute('aria-haspopup','menu');jumpTrigger.setAttribute('aria-expanded','false');jumpTrigger.setAttribute('aria-controls','brief-menu-'+id);
 jumpTrigger.innerHTML=icons['list-checks']+'<span>Sections</span>'+icons['chevron-down'];
 const menu=document.createElement('div');menu.className='brief-jump-menu';menu.id='brief-menu-'+id;menu.setAttribute('role','menu');menu.setAttribute('aria-label','Brief sections');menu.hidden=true;
 brief.querySelectorAll('.op-dai-brief-section').forEach((s,i)=>{
  s.id='section-'+id+'-'+i;
  const a=document.createElement('a');a.href='#'+s.id;a.textContent=s.querySelector('.section-heading-title').textContent.trim();a.setAttribute('role','menuitem');
  const glyph=s.querySelector('.section-icon').cloneNode(true);glyph.className='brief-menu-icon';a.prepend(glyph);menu.append(a);
 });
 if(menu.childElementCount){jump.append(jumpTrigger,menu);brief.querySelector('.op-dai-competitor-brief-header > div:last-child').prepend(jump);}
 externalize(brief);
 if(!mount){const url=new URL(location.href);url.searchParams.set('competitor',id);history.replaceState(null,'',url);}
}
function setTab(name,focus=false){
 hideSource();
 currentTab=name;
 root.querySelectorAll('.op-dai-brief-battlecard [role=tab]').forEach(b=>{const yes=b.textContent.trim()===name;b.setAttribute('aria-selected',yes);b.dataset.state=yes?'active':'inactive';b.tabIndex=yes?0:-1;if(yes&&focus)b.focus();});
 root.querySelectorAll('.op-dai-brief-battlecard [role=tabpanel]').forEach(p=>{p.hidden=p.dataset.captureTab!==name;p.dataset.state=p.hidden?'inactive':'active';});
}
function sourceInfo(trigger){
 // Research references have their own numbering; their href is authoritative.
 if(trigger.matches('a.op-competitor-citation')){
  const href=trigger.getAttribute('href');
  return {number:trigger.textContent.trim(),title:(trigger.getAttribute('aria-label')||'').replace(/^Source \d+:\s*/,''),href,meta:new URL(href).hostname,kind:''};
 }
 const number=trigger.matches('.op-competitor-citation')?trigger.textContent.trim():trigger.closest('.op-competitor-source')?.firstElementChild.textContent.trim();
 const row=root.querySelector('.op-dai-brief-section-sources [id$="-src-'+number+'"]');
 if(!row)return null;
 const body=row.children[1],link=body.querySelector('a');
 return {number,title:body.firstElementChild.textContent.trim(),href:link?.getAttribute('href')||'',meta:[...body.children].slice(1).map(n=>n.textContent.trim()).join(' '),kind:row.lastElementChild.textContent.trim()};
}
function hideSource(restoreFocus=false){
 clearTimeout(sourceTimer);clearTimeout(leaveTimer);pendingTrigger=null;
 const trigger=sourceTrigger;
 if(trigger){trigger.removeAttribute('aria-describedby');trigger.removeAttribute('data-preview-open');}
 sourcePreview?.remove();sourcePreview=null;sourceTrigger=null;sourcePinned=false;
 if(restoreFocus&&trigger?.isConnected){suppressFocus=true;trigger.focus({preventScroll:true});queueMicrotask(()=>suppressFocus=false);}
}
function placeSource(){
 if(!sourcePreview||!sourceTrigger?.isConnected)return hideSource();
 const viewportWidth=document.documentElement.clientWidth;
 sourcePreview.style.maxWidth=(viewportWidth-24)+'px';
 const anchor=sourceTrigger.getBoundingClientRect(),box=sourcePreview.getBoundingClientRect();
 const left=Math.max(12,Math.min(anchor.left-8,viewportWidth-box.width-12));
 let top=anchor.bottom+8;if(top+box.height>window.innerHeight-12)top=Math.max(12,anchor.top-box.height-8);
 sourcePreview.style.left=left+'px';sourcePreview.style.top=top+'px';
}
function showSource(trigger,pin=false){
 clearTimeout(sourceTimer);clearTimeout(leaveTimer);
 if(sourceTrigger===trigger&&sourcePreview){sourcePinned=sourcePinned||pin;return;}
 const info=sourceInfo(trigger);if(!info)return;
 hideSource();sourceTrigger=trigger;sourcePinned=pin;
 const card=document.createElement('div');card.id='competition-source-preview';card.className='source-preview';card.setAttribute('role','dialog');card.setAttribute('aria-label','Source '+info.number+': '+info.title);
 const head=document.createElement('div');head.className='source-preview-head';
 const label=document.createElement('span');label.textContent='Source '+info.number;
 const kind=document.createElement('span');kind.className='source-preview-kind';kind.textContent=info.kind;
 const close=document.createElement('button');close.className='source-preview-close';close.setAttribute('aria-label','Close source');close.innerHTML=icons.x;close.addEventListener('click',()=>hideSource(true));
 head.append(label,kind,close);card.append(head);
 const title=document.createElement('strong');title.className='source-preview-title';title.textContent=info.title;card.append(title);
 if(info.meta){const meta=document.createElement('p');meta.className='source-preview-meta';meta.textContent=info.meta;card.append(meta);}
 if(info.href){const link=document.createElement('a');link.className='source-preview-url';link.href=info.href;link.target='_blank';link.rel='noopener noreferrer';const url=document.createElement('span');url.textContent=info.href;link.append(url,icon('external-link','source-preview-external'));card.append(link);}
 sourcePreview=card;root.append(card);trigger.setAttribute('aria-describedby',card.id);trigger.setAttribute('data-preview-open','true');placeSource();
 card.addEventListener('pointerenter',()=>clearTimeout(leaveTimer));
 card.addEventListener('pointerleave',()=>scheduleSourceClose());
}
function scheduleSourceClose(){
 clearTimeout(leaveTimer);leaveTimer=setTimeout(()=>{if(!sourcePinned&&!sourcePreview?.contains(document.activeElement)&&document.activeElement!==sourceTrigger)hideSource();},160);
}
function adjacentTabStop(anchor,direction=1){
 // Portalled previews must continue from their invoker, not the end of the page.
 const selector='a[href],area[href],button,input,select,textarea,summary,iframe,[contenteditable="true"],[tabindex]';
 const stops=[...document.querySelectorAll(selector)].filter(el=>{
  if(el.tabIndex<0||el.matches(':disabled')||el.closest('[hidden],[inert]')||sourcePreview?.contains(el))return false;
  const style=getComputedStyle(el);return el.getClientRects().length&&style.visibility!=='hidden'&&style.visibility!=='collapse';
 }).sort((a,b)=>(a.tabIndex>0?a.tabIndex:Infinity)-(b.tabIndex>0?b.tabIndex:Infinity));
 const index=stops.indexOf(anchor);return index<0?null:stops[index+direction]||null;
}
function renderChecklistState(button,checked){
 button.setAttribute('aria-checked',String(checked));button.dataset.state=checked?'checked':'unchecked';
 button.closest('li')?.classList.toggle('is-complete',checked);
 button.innerHTML=checked?'<svg class="lucide lucide-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>':'';
}
function toggleSections(open,focus=false){
 const nav=root.querySelector('.brief-jumps');if(!nav)return;
 const button=nav.querySelector('button'),menu=nav.querySelector('[role=menu]');
 const menuHadFocus=menu.contains(document.activeElement);
 button.setAttribute('aria-expanded',String(open));menu.hidden=!open;
 if(open){
  menu.style.position='fixed';menu.style.right='auto';menu.style.maxWidth=(document.documentElement.clientWidth-24)+'px';
  const anchor=button.getBoundingClientRect(),box=menu.getBoundingClientRect();
  menu.style.left=Math.max(12,Math.min(anchor.right-box.width,document.documentElement.clientWidth-box.width-12))+'px';
  menu.style.top=(anchor.bottom+box.height+8>window.innerHeight-12?Math.max(12,anchor.top-box.height-8):anchor.bottom+8)+'px';
 }
 if(open&&focus)menu.querySelector('a')?.focus();
 if(!open&&(focus||menuHadFocus))button.focus({preventScroll:true});
}
async function copyText(text){
 try{await navigator.clipboard.writeText(text);toast('Copied');}catch{toast('Copy unavailable in this browser');}
}
function clipboardText(node){
 if(node.nodeType===3)return node.nodeValue;
 if(node.nodeType!==1)return '';
 if(node.tagName==='BR')return '\n';
 const text=[...node.childNodes].map(clipboardText).join('');
 if(/^(ARTICLE|SECTION|HEADER|DIV|H[1-6]|P|LI|DT|DD|SUMMARY)$/.test(node.tagName))return '\n'+text+'\n';
 if(node.matches('.op-competitor-citation,.op-claim-tag'))return ' '+text+' ';
 return text;
}
function toast(message){const old=document.querySelector('.preview-toast');if(old)old.remove();const t=document.createElement('div');t.className='preview-toast';t.setAttribute('role','status');t.textContent=message;root.append(t);setTimeout(()=>t.remove(),2400);}
function handoff(){window.open(qaLink(),'_blank','noopener');}
root.addEventListener('click',e=>{
 const jump=e.target.closest('.brief-jumps a');if(jump){e.preventDefault();e.stopPropagation();toggleSections(false);const section=root.querySelector(jump.getAttribute('href'));section?.scrollIntoView({block:'start',behavior:'auto'});if(section){section.tabIndex=-1;section.focus({preventScroll:true});}return;}
 const button=e.target.closest('button');if(!button)return;
 if(button.matches('.brief-jump-trigger')){toggleSections(button.getAttribute('aria-expanded')!=='true',true);return;}
 if(button.closest('.source-preview'))return;
 if(button.matches('.op-dai-competitor-choice')){
  const id=Object.keys(competitors).find(id=>button.classList.contains('op-dai-competitor-choice-'+id));
  if(id&&id!==selected){paint(id);root.querySelector('.op-dai-competitor-brief').scrollIntoView({block:'start',behavior:'auto'});}
  return;
 }
 if(button.matches('.op-dai-competitor-fold')){const list=button.nextElementSibling;list.hidden=!list.hidden;button.setAttribute('aria-expanded',!list.hidden);return;}
 if(button.matches('.op-dai-brief-battlecard [role=tab]')){setTab(button.textContent.trim());return;}
 if(button.matches('.op-competitor-citation')){showSource(button,true);return;}
 if(button.matches('[role=checkbox]')){
  const checked=button.getAttribute('aria-checked')!=='true';
  const checks=checklistByCompetitor.get(selected)||new Set();
  const key=button.getAttribute('aria-label')||button.id;
  if(checked)checks.add(key);else checks.delete(key);
  checklistByCompetitor.set(selected,checks);renderChecklistState(button,checked);return;
 }
 if(button.textContent.trim()==='Copy brief'){
  const doc=new DOMParser().parseFromString(competitors[selected].html,'text/html');doc.querySelector('.op-dai-brief-banner')?.remove();const battle=doc.querySelector('.op-dai-brief-battlecard');if(battle){battle.querySelectorAll('[role=tabpanel]').forEach(p=>p.remove());Object.values(competitors[selected].tabs).forEach(html=>battle.insertAdjacentHTML('beforeend',html));}copyText(clipboardText(doc.body).replace(/[\t ]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim());return;
 }
 if(button.closest('.op-dai-brief-opener')){copyText(button.parentElement.querySelector('.opener-copy').textContent.trim());return;}
 if(button.closest('.op-dai-brief-section-at-account')&&!button.matches('.op-competitor-citation')){
  const id=button.textContent.includes('private sales')?'b08ad5dd-d7df-4d16-9a92-98d60174f151':'cd67c268-a363-42c8-b0bc-002ce308b73d';window.open(qaLink('opportunities')+'&opportunity='+id,'_blank','noopener');return;
 }
 handoff();
});
root.addEventListener('keydown',e=>{
 inputMode='keyboard';
 if(e.key==='Escape'){
  if(sourcePreview){e.preventDefault();e.stopPropagation();hideSource(true);return;}
  if(root.querySelector('.brief-jump-trigger[aria-expanded=true]')){e.preventDefault();e.stopPropagation();toggleSections(false,true);return;}
 }
 if(e.key==='Tab'&&sourcePreview?.contains(e.target)){
  const stops=[...sourcePreview.querySelectorAll('button,a[href]')].filter(el=>!el.disabled&&el.tabIndex>=0);
  const first=stops[0],last=stops[stops.length-1];
  if(e.shiftKey&&e.target===first){e.preventDefault();hideSource(true);return;}
  if(!e.shiftKey&&e.target===last){
   const next=adjacentTabStop(sourceTrigger);
   if(next){e.preventDefault();hideSource();next.focus();}
   else hideSource(true); // Native Tab may leave the document from the invoker.
   return;
  }
 }
 if(e.key==='Tab'&&!e.shiftKey&&e.target===sourceTrigger&&sourcePreview?.querySelector('a')){e.preventDefault();sourcePinned=true;sourcePreview.querySelector('a').focus();return;}
 const jump=e.target.closest('.brief-jumps');
 if(jump&&e.key==='Tab'&&jump.querySelector('.brief-jump-trigger[aria-expanded=true]')){
  const trigger=jump.querySelector('.brief-jump-trigger');
  toggleSections(false);
  if(e.shiftKey&&e.target!==trigger){e.preventDefault();trigger.focus();}
  else{const next=adjacentTabStop(trigger,e.shiftKey?-1:1);if(next){e.preventDefault();next.focus();}else trigger.focus();}
  return;
 }
 if(jump&&['ArrowDown','ArrowUp','Home','End'].includes(e.key)){
  e.preventDefault();const items=[...jump.querySelectorAll('[role=menuitem]')];let index=items.indexOf(document.activeElement);
  if(!items.length)return;
  toggleSections(true);
  index=e.key==='Home'?0:e.key==='End'?items.length-1:index<0?(e.key==='ArrowUp'?items.length-1:0):(index+(e.key==='ArrowUp'?-1:1)+items.length)%items.length;
  items[index].focus();return;
 }
 const tab=e.target.closest('.op-dai-brief-battlecard [role=tab]');if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();const names=Object.keys(competitors[selected].tabs);let i=names.indexOf(currentTab);i=e.key==='Home'?0:e.key==='End'?names.length-1:(i+(e.key==='ArrowRight'?1:-1)+names.length)%names.length;setTab(names[i],true);
});
const previewSelector='.op-competitor-citation,.op-competitor-source a';
root.addEventListener('pointermove',e=>{
 if(!e.movementX&&!e.movementY)return;
 inputMode='pointer';
 const trigger=e.target.closest(previewSelector);if(!trigger)return;
 clearTimeout(leaveTimer);
 if(trigger===sourceTrigger||trigger===pendingTrigger)return;
 clearTimeout(sourceTimer);pendingTrigger=trigger;
 sourceTimer=setTimeout(()=>{pendingTrigger=null;if(inputMode==='pointer')showSource(trigger);},160);
});
root.addEventListener('pointerout',e=>{
 const trigger=e.target.closest(previewSelector);if(!trigger||trigger.contains(e.relatedTarget))return;
 clearTimeout(sourceTimer);pendingTrigger=null;if(!sourcePreview?.contains(e.relatedTarget))scheduleSourceClose();
});
root.addEventListener('focusin',e=>{
 const trigger=e.target.closest(previewSelector);if(trigger&&!suppressFocus){inputMode='keyboard';showSource(trigger);}
});
root.addEventListener('focusout',e=>{
 const jump=e.target.closest('.brief-jumps');if(jump&&!jump.contains(e.relatedTarget))toggleSections(false);
 if(sourcePreview&&!sourcePreview.contains(e.relatedTarget)&&e.relatedTarget!==sourceTrigger){sourcePinned=false;scheduleSourceClose();}
});
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('.brief-jumps'))toggleSections(false);
 if(sourcePreview&&!sourcePreview.contains(e.target)&&!sourceTrigger?.contains(e.target))hideSource();
},{signal:lifecycle.signal});
document.addEventListener('scroll',e=>{
 const menu=root.querySelector('.brief-jump-menu');
 if(menu&&!menu.hidden&&!menu.contains(e.target))toggleSections(false);
 if(!sourcePreview||sourcePreview.contains(e.target))return;
 const rect=sourceTrigger?.getBoundingClientRect();
 if(rect&&rect.bottom>48&&rect.top<window.innerHeight&&(document.activeElement===sourceTrigger||sourcePreview.contains(document.activeElement)))placeSource();
 else hideSource();
}, {capture:true,passive:true,signal:lifecycle.signal});
window.addEventListener('resize',()=>{hideSource();toggleSections(false);},{signal:lifecycle.signal});
if(!mount)document.querySelectorAll('.op-dai-account-tab').forEach(b=>b.addEventListener('click',()=>{const name=[...b.classList].find(x=>x.startsWith('op-dai-account-tab-')).replace('op-dai-account-tab-','');if(name!=='competition')window.open(qaLink(name),'_blank','noopener');}));
const toggle=document.createElement('button');toggle.className='preview-theme icon-button';toggle.title='Switch color theme';toggle.setAttribute('aria-label','Switch color theme');toggle.innerHTML=icons.lightbulb;toggle.onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';};if(!embedded&&!mount)document.body.append(toggle);
paint(selected);
// Theme synchronization is limited to the same-origin prototype parent.
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.data?.type==='competition-theme')document.documentElement.dataset.theme=e.data.theme==='light'?'light':'dark';},{signal:lifecycle.signal});
};
if(document.querySelector('#app') && window.COMPETITION_CAPTURE)window.mountFaithfulCompetition();
