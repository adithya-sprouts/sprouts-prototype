/* Review tools are outside the product frame. All model/service behavior here is local. */
(()=>{
  const header=document.querySelector('.page-header');
  const title=header?.querySelector('h1');if(title)title.textContent='Savant studio';
  const version=document.createElement('span');version.className='studio-version';version.textContent='Sprouts · New direction';header?.append(version);
  const panel=document.querySelector('#panel-component');
  const review=document.createElement('details');review.className='studio-review';
  review.innerHTML='<summary>Review interaction states</summary><div class="studio-review-body"><span>Conversation</span>'+[
    ['search','Search'],['refine','Refine'],['undo','Undo'],['question','Question'],['permission','Permission'],['confirmation','Confirmation'],['plan','Plan'],['error','Recovery'],['computer-use','Computer use'],['browser-error','Browser error'],['citations','Citations']
  ].map(([action,label])=>`<button type="button" data-studio-demo="${action}">${label}</button>`).join('')+'</div><p class="studio-preview-disclosure">Local UI prototype. Search, enrichment, saved lists and voice use sample data; no live service is called. Dictation returns text to the composer for editing. Computer use is a custom local simulation: no browser or company pages are opened, and it does not claim parity with the existing SDK presentation. <a href="http://127.0.0.1:5232/savant-components.html?motionPreview=1&glow=behind#panel" target="_blank" rel="noopener">Open saved original</a></p>';
  panel.append(review);
  const placeDictation=()=>{if(location.hash==='#panel'){const controls=document.querySelector('.dictation-review');if(controls)review.append(controls);}};
  placeDictation();window.addEventListener('hashchange',placeDictation);
  review.addEventListener('click',event=>{const button=event.target.closest('[data-studio-demo]');if(button)window.SavantStudio?.demo(button.dataset.studioDemo);});
  const suggestions=[...document.querySelectorAll('.input-suggestion')];
  const samples=['Find VP+ contacts at AI companies in the Bay Area','Choose which buying role to prioritize','Review company pages with the browser'];
  suggestions.forEach((button,i)=>{if(!samples[i])return;const label=button.querySelector('span');if(label)label.textContent=samples[i];button.dataset.suggestion=samples[i];});
  // The latest result snapshot is replayed after the copied GS scene finishes booting.
  document.addEventListener('savant-results-change',event=>{document.querySelector('#panel-scene')?.setAttribute('data-result-key',event.detail.key);});
})();

// One menu inventory for the composer and slash picker, including local saved skills.
window.SavantSkillCatalog={groups:()=>sprouts.map(group=>{
  if(group.label!=='Skills')return group;
  const saved=(window.SavantDestinations?.getSkills()||[]).map(skill=>['weekly',skill.name,skill.instructions,'skill',skill.slug]);
  return {...group,items:[...group.items.filter(item=>item[3]==='skill'),...saved,...group.items.filter(item=>item[3]!=='skill')]};
})};
