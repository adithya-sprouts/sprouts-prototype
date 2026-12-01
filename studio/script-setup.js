(function(host){
  'use strict';
  let dialog,options,draft,stage=0,error='',generating=false;
  const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const directory=new URL('.',document.currentScript.src);
  const icon=name=>`<span class="ic" aria-hidden="true" style="--size:15px;--icon:url(${new URL('icons/'+name+'.svg',directory).href})"></span>`;
  const button=(text,action,primary=false,disabled=false)=>action==='generate'?parent.ProspectMessageLibrary.messageButton(options.person,0,`data-brief-act="${action}" ${disabled?'disabled':''}`,generating?'Generating…':text.includes('Regenerate')?'Regenerate':'Generate Script'):`<button type="button" class="button ${primary?'primary':''}" data-brief-act="${action}" ${disabled?'disabled':''}>${text}</button>`;
  const field=(label,key,value,rows=3)=>`<label class="bs-field"><span>${label}</span><textarea rows="${rows}" data-brief-field="${key}" data-brief-title="${E(label)}">${E(value)}</textarea></label>`;
  function sections(){
    return options.parse(draft.script);
  }
  function body(){
    if(stage===0&&!draft.script)return `<div class="bs-blank"><span class="bs-blank-icon">${icon('square-pen')}</span><h3>Prepare your call script</h3><p>Generate a brief for ${E(options.person.name.split(' ')[0])}, or import the campaign’s Personalization.</p><div>${button(icon('sparkles')+(generating?' Generating…':' Generate call script'),'generate',true,generating)}${button('Import from Personalization','import',false,generating)}</div><small>${options.canCall===false?'The assigned BDR can use this brief in their queue.':'You can also close this and start calling without a script.'}</small></div>`;
    if(stage===0)return `${draft.origin==='personalization'?`<p class="bs-source-note">${icon('files')}Imported from Personalization</p>`:''}<div class="bs-section-intro"><h3>${icon('square-pen')}Call script</h3><p>Make it sound like you. These lines are filled in for ${E(options.person.name.split(' ')[0])}.</p></div>${sections().map((s,i)=>field(s.title,'script:'+i,s.body,i===0?4:3)).join('')}<div class="bs-secondary-actions">${button(icon('refresh-cw')+' Regenerate','generate',false,generating)}</div>`;
    if(stage===1)return `<div class="bs-section-intro"><h3>${icon('list')}Talking points</h3><p>Keep the points you want beside you during the call.</p></div><div class="bs-points">${draft.points.map((point,i)=>`<article><div><span class="bs-pill" data-kind="${E(String(point.kind).toLowerCase())}">${E(point.kind)}</span>${field('Talking point '+(i+1),'point:'+i,point.text,3)}<small>Personalization · Company model · proof linked</small></div><button class="bs-remove" type="button" data-brief-remove-point="${i}" aria-label="Remove talking point ${i+1}">${icon('x')}</button></article>`).join('')||'<p class="bs-hint">No talking points selected. Add one, or continue.</p>'}</div>${button(icon('plus')+' Add a talking point','add-point')}`;
    return `<div class="bs-section-intro"><h3>${icon('handshake')}Objections & answers</h3><p>Review responses you can use when these topics come up.</p></div>${draft.objections.map((o,i)=>`<article class="bs-objection"><label class="bs-field"><span>When they mention</span><input data-brief-field="trigger:${i}" value="${E(o.trigger)}"></label>${field('Your answer','answer:'+i,o.answer)}<div>${button('Remove','remove-objection:'+i)}</div></article>`).join('')}${button(icon('plus')+' Add an objection','add-objection')}<section class="bs-knowledge"><h4>${icon('files')}Answers from Personalization</h4><p>Whisper can look up the company’s talking points, testimonials and knowledge base when a prospect asks a question.</p><div><span><strong>27</strong> talking points</span><span><strong>9</strong> testimonials</span><span><strong>44</strong> files</span></div><small>When there is no matching fact, Whisper offers a follow-up.</small></section>`;
  }
  function render(){
    dialog.innerHTML=`<header><div><small>${E(options.person.name)} · ${E(options.person.company)}</small><h2 id="bs-title">Prepare call brief</h2></div><button class="bs-close" type="button" data-brief-act="close" aria-label="Close call brief">${icon('x')}</button></header><nav aria-label="Call brief steps">${['Call script','Talking points','Objections & answers'].map((label,i)=>`<button type="button" data-brief-stage="${i}" ${i>stage?'disabled':''} ${stage===i?'aria-current="step"':''}><span>${i<stage?'✓':i+1}</span>${label}</button>`).join('')}</nav><div class="bs-body">${body()}<p class="bs-error" role="alert">${E(error)}</p></div><footer>${button(stage?'Back':'Cancel',stage?'back':'close')}<span></span>${button(stage===2?'Save and continue':'Next','next',true,!draft.script||generating)}</footer>`;
  }
  function save(approved=false){
    draft.approved=approved;draft.reviewStage=stage;
    if(!options.api.saveCallBrief(options.ctx.id,options.ctx.step,options.person.id,draft)){error='The call brief could not be saved. Try again.';render();return false;}return true;
  }
  function validate(){
    if(stage===0&&!draft.script.trim())return 'Generate or import a script to continue.';
    if(stage===1&&draft.points.some(p=>!p.text.trim()))return 'Complete or remove the empty talking point.';
    if(stage===2&&draft.objections.some(o=>!o.trigger.trim()||!o.answer.trim()))return 'Complete or remove the unfinished objection.';
    return '';
  }
  async function generate(importExisting=false){
    if(generating)return;const owner=dialog,config=options;generating=true;render();await new Promise(resolve=>setTimeout(resolve,450));
    if(!owner?.isConnected||dialog!==owner||options!==config)return;
    const result=config.api.generateCallBrief(config.ctx.id,config.ctx.step,config.person.id,importExisting);generating=false;
    if(result){draft=result;stage=0;error='';}else error=importExisting?'There is no generated script to import yet.':'The script could not be generated. Try again.';render();
  }
  function open(config){
    if(dialog?.isConnected)dialog.close();options=config;draft=structuredClone(config.api.getCallBrief(config.ctx.id,config.ctx.step,config.person.id)||{script:'',points:[],objections:[],close:'',approved:false,reviewStage:0});
    if(!draft.script&&config.person.brief){draft.script=config.person.brief;draft.points=(config.person.talkingPoints||[]).map(text=>({text,kind:'Feature'}));draft.objections=config.person.objections||[];}
    stage=0;error='';generating=false;dialog=document.createElement('dialog');dialog.className='bs-dialog'+(host===host.parent?' bs-host':'');dialog.setAttribute('aria-labelledby','bs-title');document.body.append(dialog);render();
    dialog.addEventListener('click',e=>{
      const el=e.target.closest('button');if(!el||el.disabled)return;
      if(el.hasAttribute('data-brief-stage')){stage=Number(el.dataset.briefStage);error='';render();return;}
      if(el.hasAttribute('data-brief-remove-point')){draft.points.splice(Number(el.dataset.briefRemovePoint),1);render();return;}
      const action=el.dataset.briefAct;
      if(action==='close'){dialog.close();return;}
      if(action==='generate'||action==='import'){generate(action==='import');return;}
      if(action==='back'){stage--;error='';render();return;}
      if(action==='next'){error=validate();if(error){render();return;}if(!save(stage===2))return;if(stage<2){stage++;render();dialog.querySelector('.bs-body').scrollTop=0;}else{config.onSaved?.();dialog.close();}return;}
      if(action==='add-point'){draft.points.push({text:'',kind:'Feature'});render();dialog.querySelector(`[data-brief-field="point:${draft.points.length-1}"]`)?.focus();return;}
      if(action==='add-objection'){draft.objections.push({trigger:'',answer:''});render();dialog.querySelector(`[data-brief-field="trigger:${draft.objections.length-1}"]`)?.focus();return;}
      if(action?.startsWith('remove-objection:')){draft.objections.splice(Number(action.split(':')[1]),1);render();}
    });
    dialog.addEventListener('input',e=>{
      const [key,index]=String(e.target.dataset.briefField||'').split(':');if(!key)return;
      if(key==='script'){const rows=[...dialog.querySelectorAll('[data-brief-field^="script:"]')];draft.script=rows.map(row=>'### '+row.dataset.briefTitle+'\n'+row.value).join('\n\n');const closing=rows.findIndex(row=>/next step|interest|close/i.test(row.dataset.briefTitle));if(closing>=0)draft.close=rows[closing].value;}
      if(key==='point')draft.points[Number(index)].text=e.target.value;
      if(key==='trigger'||key==='answer')draft.objections[Number(index)][key]=e.target.value;
    });
    const opened=dialog;opened.addEventListener('close',()=>{opened.remove();if(dialog===opened){host.frameElement?.removeAttribute('data-brief-open');dialog=null;options=null;}config.onClosed?.();},{once:true});host.frameElement?.setAttribute('data-brief-open','');opened.showModal();
  }
  host.SproutsCallScript={open};
})(window);
