/* Local, source-backed research example. No search or CRM request is made. */
(()=>{
  'use strict';
  const sources=[
    {name:'OpenAI',icon:'./assets/integrations/openai-black.svg',title:'About OpenAI',description:'AI research and deployment, with a mission to make artificial general intelligence benefit humanity.',url:'https://openai.com/about/'},
    {name:'Anthropic',letter:'A',title:'AI research and products that put safety at the frontier',description:'Research, safety techniques and products built around reliable, interpretable and steerable AI systems.',url:'https://www.anthropic.com/company'},
    {name:'Google DeepMind',icon:'./assets/settings/providers/google.png',title:'About Google DeepMind',description:'Building AI responsibly to benefit humanity, with work spanning AI models, research and scientific discovery.',url:'https://deepmind.google/about/'}
  ];
  const groups=[{text:'OpenAI describes itself as an AI research and deployment company.',sources:[0]}, {text:'For a broader research shortlist, compare it with Anthropic and Google DeepMind—three different approaches to developing AI.',sources:[0,1,2]}];
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const glyph=name=>typeof SavantLucide!=='undefined'?SavantLucide[name]||'':'';
  const brand=source=>`<span class="savant-source-mark" aria-hidden="true">${source.icon?`<img src="${source.icon}" alt="">`:`<span>${esc(source.letter)}</span>`}</span>`;
  let active=null,card=null,index=0,pinned=false,closeTimer=0,openTimer=0,animation=null;
  function example(chatId){
    if(window.SavantChat?.getCurrent()?.id!==chatId)return;
    window.SavantChat.append({role:'assistant',text:groups.map(g=>g.text).join(' '),citationGroups:groups,widget:{type:'followups',items:[{label:'Find VP+ contacts at AI companies',action:'search'}]}});
  }
  function decorate(){
    const chat=window.SavantChat?.getCurrent();if(!chat)return;
    for(const message of chat.messages){
      if(!message.citationGroups||message.interrupted)continue;
      const node=[...document.querySelectorAll('[data-message-id]')].find(el=>el.dataset.messageId===message.id);
      const p=node?.querySelector(':scope > p');
      if(!p||node.classList.contains('studio-message-streaming')||p.querySelector('.savant-citation'))continue;
      p.innerHTML=message.citationGroups.map((g,i)=>`${esc(g.text)}<button type="button" class="savant-citation" data-tooltip="" data-citation-message="${esc(message.id)}" data-citation-group="${i}" aria-label="View ${g.sources.length===1?'source':g.sources.length+' sources'}: ${esc(sources[g.sources[0]].name)}" aria-haspopup="dialog" aria-expanded="false">${brand(sources[g.sources[0]])}<span>${esc(sources[g.sources[0]].name)}${g.sources.length>1?' +'+(g.sources.length-1):''}</span></button>`).join(' ');
    }
  }
  function sourceGroup(){
    return window.SavantChat?.getCurrent()?.messages.find(m=>m.id===active?.dataset.citationMessage)?.citationGroups?.[Number(active?.dataset.citationGroup)]?.sources||[];
  }
  function position(){
    if(!card||!active?.isConnected)return close();
    const r=active.getBoundingClientRect(),h=card.getBoundingClientRect().height,w=card.offsetWidth;
    const below=r.bottom+6,top=below+h>innerHeight-12?Math.max(12,r.top-h-6):below;
    card.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';card.style.top=top+'px';
  }
  function content(direction=0){
    const list=sourceGroup(),s=sources[list[index]];if(!s)return close();
    const previousHeight=card.getBoundingClientRect().height;
    // Keep navigation nodes stable so keyboard focus survives source changes.
    let nav=card.querySelector('.savant-source-nav');
    if(!nav&&list.length>1){nav=document.createElement('div');nav.className='savant-source-nav';nav.innerHTML=`<button type="button" data-citation-prev aria-label="Previous source">${glyph('arrow-up')}</button><button type="button" data-citation-next aria-label="Next source">${glyph('arrow-up')}</button><span class="savant-source-count" aria-live="polite"></span>`;card.prepend(nav);}
    if(nav){nav.querySelector('[data-citation-prev]').disabled=index===0;nav.querySelector('[data-citation-next]').disabled=index===list.length-1;nav.querySelector('.savant-source-count').textContent=`${index+1} / ${list.length}`;}
    let body=card.querySelector('.savant-source-body');if(!body){body=document.createElement('div');body.className='savant-source-body';card.append(body);}
    const restoreLinkFocus=body.contains(document.activeElement);
    body.innerHTML=`<div class="savant-source-brand">${brand(s)}<span>${esc(s.name)}</span></div><a href="${s.url}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.title)} (opens in a new tab)">${esc(s.title)}</a><p>${esc(s.description)}</p><span class="savant-source-meta">Company overview · Verified November 3, 2026</span>`;
    if(restoreLinkFocus)body.querySelector('a')?.focus({preventScroll:true});
    animation?.cancel();
    if(direction){
      card.style.height='auto';const nextHeight=card.getBoundingClientRect().height;card.style.height=previousHeight+'px';
      void card.offsetHeight;card.style.height=nextHeight+'px';
      animation=body.animate([{opacity:0,transform:`translateX(${direction*5}px)`},{opacity:1,transform:'translateX(0)'}],{duration:180,easing:'cubic-bezier(.22,1,.36,1)'});
    }
    position();
  }
  function close(){
    clearTimeout(openTimer);clearTimeout(closeTimer);animation?.cancel();
    active?.setAttribute('aria-expanded','false');active?.removeAttribute('aria-controls');
    const old=card;card=null;active=null;pinned=false;
    if(old){old.removeAttribute('id');old.setAttribute('aria-hidden','true');old.inert=true;old.style.pointerEvents='none';old.animate([{opacity:1},{opacity:0,transform:'translateY(2px)'}],{duration:100}).finished.catch(()=>{}).then(()=>old.remove());}
  }
  function open(button){
    clearTimeout(openTimer);clearTimeout(closeTimer);if(active===button&&card)return;
    close();active=button;index=0;
    card=document.createElement('section');card.className='savant-source-card';card.id='savant-source-popover';card.setAttribute('role','dialog');card.setAttribute('aria-label','Citation sources');
    active.setAttribute('aria-expanded','true');active.setAttribute('aria-controls',card.id);document.body.append(card);content();
    card.animate([{opacity:0,transform:'translateY(-3px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:180,easing:'cubic-bezier(.22,1,.36,1)'});
    card.addEventListener('pointerenter',()=>clearTimeout(closeTimer));card.addEventListener('pointerleave',scheduleClose);
  }
  function scheduleClose(){if(!pinned)closeTimer=setTimeout(()=>{if(!card?.contains(document.activeElement)&&document.activeElement!==active)close();},180);}
  document.addEventListener('pointerover',e=>{const b=e.target.closest('.savant-citation');if(b){clearTimeout(closeTimer);clearTimeout(openTimer);openTimer=setTimeout(()=>open(b),80);}});
  document.addEventListener('pointerout',e=>{if(e.target.closest('.savant-citation')&&!e.relatedTarget?.closest('.savant-citation')){clearTimeout(openTimer);scheduleClose();}});
  document.addEventListener('focusin',e=>{const b=e.target.closest('.savant-citation');if(b)open(b);else if(card&&!card.contains(e.target)){pinned=false;scheduleClose();}});
  document.addEventListener('click',e=>{
    const b=e.target.closest('.savant-citation');if(b){open(b);pinned=true;return;}
    if(e.target.closest('[data-citation-next]')){if(index<sourceGroup().length-1){index++;content(1);}return;}
    if(e.target.closest('[data-citation-prev]')){if(index>0){index--;content(-1);}return;}
    if(card&&!card.contains(e.target))close();
  });
  document.addEventListener('keydown',e=>{
    if(!card)return;
    if(e.key==='Escape'){const focusInside=card.contains(document.activeElement),trigger=active;close();e.preventDefault();e.stopImmediatePropagation();if(focusInside){trigger?.focus({preventScroll:true});close();}return;}
    if((e.target===active||card.contains(e.target))&&['ArrowLeft','ArrowRight','ArrowDown'].includes(e.key)){
      e.preventDefault();e.stopImmediatePropagation();if(e.key==='ArrowDown'){card.querySelector('a')?.focus({preventScroll:true});return;}
      const direction=e.key==='ArrowRight'?1:-1,next=index+direction;if(next>=0&&next<sourceGroup().length){index=next;content(direction);}
    }
  },true);
  document.addEventListener('scroll',e=>{if(card&&!card.contains(e.target))position();},true);window.addEventListener('resize',close);
  document.addEventListener('savant-stream-settled',e=>{if(!e.detail?.preservePartial)decorate();});
  function init(){const host=document.getElementById('topbar-component');host?.addEventListener('savant-before-render',close);host?.addEventListener('savant-chat-render',decorate);decorate();}
  window.SavantCitations={example};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
