/* Competition deal brief: native data, selection, editor and export retained. */
(() => {
 window.installCompetitionCheckpoint=frame=>{
  const doc=frame.contentDocument,win=frame.contentWindow;
  if(frame.dataset.ai02Workspace!=='competition'||doc.getElementById('competition-checkpoint-style'))return;
  const style=doc.createElement('link');style.id='competition-checkpoint-style';style.rel='stylesheet';style.href='intelligence-lab/competition-components.css?v=20261014-comparison-complete-1';doc.head.append(style);
  doc.documentElement.classList.add('competition-checkpoint');
  const original=win.paperAICompetition;
  const el=(tag,cls,text)=>{const n=doc.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
  let activeView='battlecard';
  win.paiCompetitionSetView=(view,focus=false)=>{
   activeView=view==='swot'?'swot':'battlecard';
   doc.querySelectorAll('[data-comp-panel]').forEach(n=>n.hidden=n.dataset.compPanel!==activeView);
   doc.querySelectorAll('[data-comp-view]').forEach(n=>{const selected=n.dataset.compView===activeView;n.setAttribute('aria-selected',String(selected));n.tabIndex=selected?0:-1;if(selected&&focus)n.focus();});
  };
  win.paiCompetitionViewKey=event=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
   event.preventDefault();win.paiCompetitionSetView(event.key==='Home'?'battlecard':event.key==='End'?'swot':activeView==='battlecard'?'swot':'battlecard',true);
  };
  win.paperAICompetition=function(...args){
   const template=doc.createElement('template');template.innerHTML=original.apply(this,args);
   const root=template.content,old=root.querySelector('.pai-comp-v7');if(!old)return template.innerHTML;
   const layout=el('div','comp-brief-layout'),rail=el('aside','comp-brief-rail');rail.setAttribute('aria-label','Competitors');
   const railHead=el('header','comp-rail-head');railHead.append(el('h2','','Competitors'),el('p','',/Page\s+1\s+of/i.test(root.querySelector('.pai-list-pagination')?.textContent||'')?'Detected in Philips · 4':'Other alternatives · account presence unverified'));rail.append(railHead);
   const choices=el('div','comp-choices');
   root.querySelectorAll('.pai-comp-v7-card').forEach(button=>{
    button.className='comp-choice';
    const logo=button.querySelector('.pai-comp-v7-logo');if(logo)logo.className='comp-choice-logo';
    const name=button.querySelector('strong'),badge=button.querySelector('.pai-badge'),meta=[...button.querySelectorAll('small')];
    const content=el('span','comp-choice-content'),primary=el('span','comp-choice-primary');primary.append(...[name,badge].filter(Boolean));content.append(primary);
    meta.forEach((n,i)=>{n.classList.add(i===1?'comp-choice-footprint':'comp-choice-category');content.append(n);});
    button.replaceChildren(...[logo,content].filter(Boolean));choices.append(button);
   });
   rail.append(choices);
   const pager=root.querySelector('.pai-list-pagination');
   if(pager){pager.classList.add('comp-rail-pager');pager.querySelector('.pai-list-range')?.remove();rail.append(pager);}
   const add=root.querySelector('.pai-comp-v7-nav-actions button');if(add){add.classList.add('comp-add');rail.append(add);}
   const main=el('main','comp-brief-main');layout.append(rail,main);
   const summary=root.querySelector('.pai-comp-summary'),playbook=root.querySelector('.pai-comp-playbook'),swot=root.querySelector('.pai-comp-swot-v2');
   if(!summary||!playbook||!swot){
    const draft=root.querySelector('.pai-comp-v7-draft'),name=old.querySelector('.pai-comp-v7-card.on strong')?.textContent||draft?.querySelector('h2')?.textContent||'Competitor';
    const hero=el('section','comp-strategy comp-pending');hero.append(el('span','comp-eyebrow','ACCOUNT COMPETITIVE ASSESSMENT'));
    const identity=el('div','comp-pending-identity'),mark=draft?.querySelector('.pai-comp-v7-draft-logo');if(mark)identity.append(mark);
    const title=el('div','');title.append(el('h1','',name),el('span','comp-pending-status','Account presence unverified'));identity.append(title);hero.append(identity);
    const description=draft?.querySelector('p');if(description)hero.append(description);
    const facts=el('div','comp-pending-facts');[
     ['Account detection','Not verified at Philips'],
     ['Detection source','No account source attached'],
     ['Usage', 'Not confirmed'],
     ['Threat level','Not assessed']
    ].forEach(([label,value])=>{const item=el('div','');item.append(el('small','',label),el('strong','',value));facts.append(item);});hero.append(facts);main.append(hero);
    const bar=el('div','comp-view-bar'),switcher=el('div','comp-view-switch');switcher.setAttribute('role','tablist');switcher.setAttribute('aria-label','Competitive analysis view');
    [['battlecard','Battlecard'],['swot','SWOT analysis']].forEach(([key,label])=>{const b=el('button','',label);b.id='comp-tab-'+key;b.dataset.compView=key;b.setAttribute('role','tab');b.setAttribute('aria-controls','comp-panel-'+key);b.setAttribute('aria-selected',String(activeView===key));b.tabIndex=activeView===key?0:-1;b.setAttribute('onclick',"paiCompetitionSetView('"+key+"')");b.setAttribute('onkeydown','paiCompetitionViewKey(event)');switcher.append(b);});bar.append(switcher);main.append(bar);
    const panel=key=>{const n=el('section','comp-panel comp-pending-panel');n.dataset.compPanel=key;n.id='comp-panel-'+key;n.setAttribute('role','tabpanel');n.setAttribute('aria-labelledby','comp-tab-'+key);n.hidden=activeView!==key;return n;};
    const battle=panel('battlecard'),swotPanel=panel('swot');
    battle.append(el('h2','','Battlecard needs account context'),el('p','','Confirm this company’s presence and role at Philips before recommending a position.'));
    swotPanel.append(el('h2','','SWOT needs supporting evidence'),el('p','','This alternative is not verified at Philips. Add account context before using a comparison in a deal.'));
    const action=draft?.querySelector('button');if(action){battle.append(action.cloneNode(true));swotPanel.append(action);}main.append(battle,swotPanel);
    old.replaceWith(layout);return template.innerHTML;
   }
   const readout=swot.querySelector('.pai-swot-readout'),hero=el('section','comp-strategy');
   hero.append(el('span','comp-eyebrow','COMPETITIVE DEAL BRIEF'));
   const identity=summary.querySelector('header');identity.classList.add('comp-identity');hero.append(identity);
   readout.classList.add('comp-recommendation');readout.querySelector('small').textContent=['Clay','Apollo'].includes(identity.querySelector('h1')?.textContent)?'Working approach':'Recommended approach';readout.querySelector('button')?.remove();hero.append(readout);const actionRow=identity.querySelector('.pai-comp-actions');const overflow=[...actionRow.querySelectorAll('button')].find(button=>/more|actions|export/i.test((button.getAttribute('aria-label')||'')+' '+button.textContent)||button.querySelector('.ic--more'));if(overflow)actionRow.append(overflow);
   [['Refresh','Refresh analysis'],['Copy','Copy analysis'],['Export','Export analysis']].forEach(([visible,label])=>{const button=[...actionRow.querySelectorAll('button')].find(item=>item.textContent.trim()===visible);if(!button)return;button.classList.add('comp-icon-action');button.setAttribute('aria-label',label);button.title=label;[...button.childNodes].filter(node=>node.nodeType===3).forEach(node=>node.remove());});
   // Preserve the exact native editor summary selector.
   const context=summary.querySelector(':scope > p');summary.replaceChildren(context);summary.classList.add('comp-context');hero.append(summary);main.append(hero);
   const bar=el('div','comp-view-bar'),switcher=el('div','comp-view-switch');switcher.setAttribute('role','tablist');switcher.setAttribute('aria-label','Competitive analysis view');
   [['battlecard','Battlecard'],['swot','SWOT analysis']].forEach(([key,label])=>{
    const b=el('button','',label);b.id='comp-tab-'+key;b.dataset.compView=key;b.setAttribute('role','tab');b.setAttribute('aria-controls','comp-panel-'+key);b.setAttribute('aria-selected',String(activeView===key));b.tabIndex=activeView===key?0:-1;b.setAttribute('onclick',"paiCompetitionSetView('"+key+"')");b.setAttribute('onkeydown','paiCompetitionViewKey(event)');switcher.append(b);
   });
   bar.append(switcher);main.append(bar);
   const panel=key=>{const n=el('div','comp-panel');n.dataset.compPanel=key;n.id='comp-panel-'+key;n.setAttribute('role','tabpanel');n.setAttribute('aria-labelledby','comp-tab-'+key);n.hidden=activeView!==key;return n;};
   const battle=panel('battlecard'),matrix=panel('swot');main.append(battle,matrix);
   const prep=el('div','comp-prep-grid');battle.append(prep);
   const laneNames=['Lead the conversation','Questions that uncover the gap','When the buyer pushes back'];
   playbook.querySelectorAll('.pai-battle-lane').forEach((lane,index)=>{
    const section=el('section','comp-play-section comp-play-'+index),head=el('header','comp-section-head');
    const glyph=lane.querySelector('.pai-battle-lane-icon');glyph.className='comp-section-icon comp-tone-'+index;head.append(glyph,el('h2','',laneNames[index]));section.append(head);
    const items=el('div','comp-play-items');
    lane.querySelectorAll('.pai-battle-actions>article').forEach((card,i)=>{
     const item=el('article','comp-play-item'),title=card.querySelector('strong'),guidance=card.querySelector('p');
     if(index===2){const objection=el('div','comp-objection'),response=el('div','comp-response');objection.append(el('small','','Buyer concern'),title);response.append(el('small','','Response direction'),guidance);item.append(objection,response);}
     else{item.append(el('span','comp-item-number',String(i+1).padStart(2,'0')));const body=el('div','comp-item-body');body.append(title,guidance);item.append(body);}
     items.append(item);
    });
    // Repeated guidance belongs to the section, not every question.
    if(index===1){const notes=[...items.querySelectorAll('p')];if(notes.length&&notes.every(n=>n.textContent===notes[0].textContent)){const shared=el('p','comp-shared-guidance',notes[0].textContent);notes.forEach(n=>n.remove());section.append(shared);}}
    section.append(items);(index===2?battle:prep).append(section);
   });
   const opening=root.querySelector('.pai-comp-opening-v2');opening.classList.add('comp-commercial');
   opening.querySelectorAll('article').forEach((article,index)=>{article.querySelector('h2').textContent=index?'Positioning opportunity':'Commercial leverage';article.querySelector('header small')?.remove();});battle.append(opening);
   const matrixHead=el('header','comp-matrix-head');matrixHead.append(el('h2','','Where we stand'),el('p','','Our position and the competitor dynamics that shape this deal.'));matrix.append(matrixHead);
   const grid=el('div','comp-swot-matrix');
   swot.querySelectorAll('.pai-swot-quadrant').forEach((quadrant,index)=>{
    quadrant.className='comp-quadrant '+['strength','weakness','opportunity','threat'][index];
    const head=quadrant.querySelector('header'),letter=quadrant.querySelector('.pai-swot-letter');letter.innerHTML=icon(['purpose','research','readiness','company'][index]);letter.className='comp-quadrant-icon';
    const action=quadrant.querySelector('li small')?.textContent;quadrant.querySelectorAll('li small').forEach(n=>n.remove());
    quadrant.prepend(el('small','comp-matrix-context',index<2?'OUR POSITION':'COMPETITOR CONTEXT'));
    if(action)head.append(el('span','comp-quadrant-action',action));grid.append(quadrant);
   });matrix.append(grid);
   old.replaceWith(layout);return template.innerHTML;
  };
  win.paiCompetitionEvidenceStatus=()=>win.paiOpenDrawer({title:'Evidence status',subtitle:'Competitive deal brief',icon:'sources',body:'<section class="pai-drawer-section"><h3>Source records not linked</h3><p>This is prototype competitive guidance. No supporting source records are attached. Verify claims independently before using them in a deal or sharing them externally.</p></section>',footer:'<button class="btn ghost" onclick="closePaperAIOverlay()">Close</button>'});
 };
})();
