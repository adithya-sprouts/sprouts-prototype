/* GS-SAVANT-01: local, approval-gated Signals checkpoint. No live research or billing. */
(()=>{
  const library=[
    ['Sales team growth','Find evidence of sales team expansion, including open roles and new sales leaders.'],
    ['Leadership changes','Find recent executive appointments and leadership changes.'],
    ['Competitive risks','Find evidence of competitive pressure, market share decline and business impact.'],
    ['Market expansion','Find evidence of expansion into new regions or customer segments.'],
    ['New product launches','Find recent product launches and significant product announcements.'],
    ['Hiring activity','Find recent hiring activity and the teams being expanded.']
  ];
  let flow=null,questionId=null,answer=null,turn=0;
  const E=value=>esc(String(value??''));
  const noun=()=>flow.entity==='contacts'?'contacts':'accounts';
  function clearQuestion(){if(questionId){document.getElementById(questionId)?.remove();delete SV_FOLLOWUPS[questionId];questionId=null;}answer=null;}
  function valid(){return flow&&S.module===flow.module&&S.entity===flow.entity;}
  function ask(step,question,options,onAnswer,placeholder,intro){
    if(!flow)return;clearQuestion();flow.step=step;const current=flow;
    answer=value=>{if(flow!==current)return;if(!valid()){toast('Return to the original Global Search view to continue.');return;}clearQuestion();onAnswer(String(value).trim());};
    questionId=showSavantFollowup({question,options:options.map(([label,value])=>({label,value})),autoAdvance:false,customPlaceholder:placeholder||'Type your answer…',skipLabel:'Cancel',continueLabel:'Continue',intro,focus:true,onAnswer:value=>answer?.(value),onSkip:cancel});
    renderSuggest([]);nudgeComposer(placeholder||'Reply to Savant…');
  }
  function start(ctx,trigger){
    if(flow){openPane(true);toast('Finish or cancel your current signal first.');return;}
    // Retire the older column question without affecting persisted columns.
    if(S.savantColumn){for(const id of Object.keys(SV_FOLLOWUPS)){document.getElementById(id)?.remove();delete SV_FOLLOWUPS[id];}S.savantColumn=null;}
    flow={...ctx,trigger,name:'',prompt:'',window:'Past 6 months',region:'Global',source:'Sprouts Research',refresh:'Off',future:false,type:'Text',signalCheckpoint:true,scope:'Selected rows',rowIds:[],id:++turn};
    S.nlScope={mode:'savantSignals'};openPane(true);setCtx('Add signal with Savant','');setSessionTitle('Add signal');
    chooseSignal();
  }
  function chooseSignal(){
    ColumnStudio.previewSignal(null);
    ask('intent','What would you like to detect?',[[library[0][0],'preset:0'],['Browse signal library','library'],['Reuse an existing signal','existing']],value=>{
      if(value==='library')return showLibrary();if(value==='existing')return existing();setIntent(value);
    },'e.g. Companies expanding into Europe','Choose a starting point or describe your own signal.');
  }
  function showLibrary(query=''){
    const matches=library.map((item,index)=>({item,index})).filter(({item})=>item.join(' ').toLowerCase().includes(query.toLowerCase()));
    ask('library',query?`Signals matching “${query}”`:'Choose a signal to start from',matches.map(({item,index})=>[item[0],`preset:${index}`]),value=>{
      if(value.startsWith('preset:'))setIntent(value);else showLibrary(value);
    },'Search this sample library…','Six example templates in this prototype. You can refine any question before adding it.');
  }
  function existing(){
    const available=ColumnStudio.columns.filter(c=>c.module===flow.module&&c.entity===flow.entity&&c.mode==='ai'&&!c.output);
    ask('existing','Which signal would you like to reuse?',available.map(c=>[c.name,c.key]),value=>{
      const c=available.find(c=>c.key===value||c.name.toLowerCase()===value.toLowerCase());
      if(!c){toast('Choose an existing signal, or create a new one.');return chooseSignal();}
      flow.prompt=c.prompt;flow.name=`${c.name} copy`;flow.window=c.window||flow.window;flow.region=c.region||flow.region;nameSignal();
    },'Enter an existing signal name',available.length?'Reuses the question, not the old results.':'No saved signals yet. Cancel to leave, or describe a new signal in the next step.');
  }
  function setIntent(value){
    const preset=/^preset:(\d+)$/.exec(value),item=preset&&library[Number(preset[1])];
    if(item){[flow.name,flow.prompt]=item;}else{if(value.length<8){toast('Describe the evidence you want to find.');return chooseSignal();}flow.prompt=value;flow.name='Custom signal';}
    nameSignal();
  }
  function nameSignal(){
    ask('name','What should we call this column?',[[flow.name,flow.name]],value=>{
      if(!value||value.length>80){toast('Use a column name of 1–80 characters.');return nameSignal();}
      if(ColumnStudio.columns.some(c=>c.module===flow.module&&c.entity===flow.entity&&c.name.toLowerCase()===value.toLowerCase())){toast('That name already exists. Use a new name or edit the existing column.');return nameSignal();}
      flow.name=value;chooseScope();
    },'Enter a column name',flow.prompt);
  }
  function chooseScope(){
    const rows=ColumnStudio.scopeRows(flow),selected=rows.filter(r=>r.selected);
    ask('scope','Which rows should I use?',[[`Selected ${noun()} · ${selected.length}`,'selected'],[`First ${Math.min(10,rows.length)} ${noun()}`,'first:10'],[`Current results · ${rows.length}`,'all']],value=>{
      let chosen;if(value==='selected')chosen=rows.filter(r=>r.selected);else if(value==='all')chosen=rows;else{const match=/^(?:first[:\s]*)?(\d+)(?:\s+(?:rows|accounts|contacts))?$/i.exec(value);if(!match){toast('Choose a scope or enter a row count, such as 25.');return chooseScope();}const n=Number(match[1]);if(n<1||n>rows.length){toast(`Choose between 1 and ${rows.length} rows.`);return chooseScope();}chosen=rows.slice(0,n);}
      if(!chosen.length){toast(`Select ${noun()} in the table, then choose Selected rows again.`);return chooseScope();}
      // Freeze membership, not just the count, for the subsequent approval.
      flow.rowIds=chosen.map(r=>r.id);flow.scope=value==='selected'?'Selected rows':value==='all'?'Current results':'First rows';review();
    },'Or enter a row count, e.g. 25','No enrichment will run until you approve.');
  }
  function review(){
    if(!flow)return;clearQuestion();retireSavantActions();flow.step='review';S.lastMsgKey='';
    ColumnStudio.previewSignal(flow);const id=flow.id;
    const msg=pushSavant(`<strong>${E(flow.name)}</strong><p class="ss-question">${E(flow.prompt)}</p><dl class="ss-summary"><div><dt>Scope</dt><dd>${flow.rowIds.length} ${noun()}</dd></div><div><dt>Research</dt><dd>${E(flow.region)} · ${E(flow.window)}</dd></div><div><dt>Source</dt><dd>${E(flow.source)}</dd></div><div><dt>Keep updated</dt><dd>${E(flow.refresh==='Off'?'One-time':flow.refresh)}${flow.future?' · future rows included':''}</dd></div></dl><p class="ss-disclosure">The draft column shows up to 3 illustrative values—not research about these companies. Estimated ${flow.rowIds.length*3} credits at 3 per row; demo only, no charge. ${flow.refresh!=='Off'||flow.future?'Recurring runs are settings only in this prototype.':''}</p>`,{actions:[{label:`Add signal · ${flow.rowIds.length} rows`,fn:`SavantSignals.confirm(${id})`},{label:'Adjust',fn:'SavantSignals.adjust()'}],onDone:()=>queueMicrotask(()=>{if(flow?.id!==id||flow.step!=='review'){msg?.querySelector('.sv-actions')?.remove();return;}msg?.querySelector('.sv-actions')?.insertAdjacentHTML('beforeend','<button class="sv-act ss-cancel" onclick="SavantSignals.cancel()">Cancel</button>');})});
    nudgeComposer('Use Adjust to change the signal or its settings');
  }
  function adjust(){
    if(!flow)return;
    ask('adjust','What would you like to change?',[['Question or name','question'],['Rows to include','scope'],['Research settings','research'],['Refresh & future rows','refresh']],value=>{
      if(value==='question')return chooseSignal();if(value==='scope')return chooseScope();if(value==='research')return research();if(value==='refresh')return refresh();toast('Choose one of the settings above.');adjust();
    },'Choose a setting');
  }
  function research(){ask('research','Which research setting should change?',[['Time window','window'],['Region','region'],['Keep current settings','keep']],value=>{
    if(value==='keep')return review();if(value==='window')return ask('window','How far back should I look?',[['Past 3 months','Past 3 months'],['Past 6 months','Past 6 months'],['Past 12 months','Past 12 months']],v=>{if(!['Past 3 months','Past 6 months','Past 12 months'].includes(v)){toast('Choose one of the supported time windows.');return research();}flow.window=v;review();});
    if(value==='region')return ask('region','Where should I look?',[['Global','Global'],['North America','North America'],['Europe','Europe'],['APAC','APAC']],v=>{if(v.length>80||!v){toast('Enter a region of up to 80 characters.');return research();}flow.region=v;review();});
    toast('Choose Time window or Region.');research();
  },'Choose a research setting','Sprouts Research is the configured demo source. No live research providers are connected.');}
  function refresh(){ask('refresh','Should this signal stay updated?',[['One-time only','Off'],['Every 7 days','Every 7 days'],['Every 30 days','Every 30 days']],value=>{
    if(!['Off','Every 7 days','Every 30 days'].includes(value)){toast('Choose a supported refresh schedule.');return refresh();}flow.refresh=value;
    ask('future','Include future accounts in this view?',[['No, only the approved rows','no'],['Yes, include future rows','yes']],v=>{if(!['yes','no'].includes(v)){toast('Choose Yes or No.');return refresh();}flow.future=v==='yes';review();},'Choose Yes or No','Future runs may use additional credits. This demo saves the preference but does not schedule jobs.');
  });}
  function confirm(id){
    if(!flow||flow.id!==id||flow.step!=='review')return;
    if(!valid()){toast('Return to the original Global Search view before adding the signal.');review();return;}
    const currentIds=new Set(ColumnStudio.scopeRows(flow).map(r=>r.id));
    if(flow.rowIds.some(id=>!currentIds.has(id))){ColumnStudio.previewSignal(null);toast('The result set changed. Review the row scope again.');return chooseScope();}
    const config={...flow};delete config.trigger;delete config.id;delete config.step;
    const result=ColumnStudio.createFromSavant({...config,kind:'signals'});
    if(!result.ok){toast(result.reason);nameSignal();return;}
    clearQuestion();ColumnStudio.previewSignal(null);retireSavantActions();flow=null;S.nlScope=null;resetComposerPlaceholder();
    pushEvt(`<b>${E(result.column.name)}</b> added for ${result.rows} ${config.entity}. Values are prototype samples; no research ran and no credits were charged.`,[{label:'View column',fn:`ColumnStudio.revealColumn('${result.column.key}')`}]);
    requestAnimationFrame(()=>ColumnStudio.revealColumn(result.column.key));
  }
  function cancel(silent=false){if(!flow)return;const trigger=flow.trigger;clearQuestion();retireSavantActions();ColumnStudio.previewSignal(null);flow=null;if(S.nlScope?.mode==='savantSignals')S.nlScope=null;resetComposerPlaceholder();if(!silent)pushEvt('Signal cancelled. No columns were added.');(trigger?.isConnected?trigger:document.querySelector('.add-column-trigger'))?.focus();}
  function handle(value){if(!flow)return false;if(/^(cancel|stop|never mind)$/i.test(value)){cancel();return true;}if(answer)answer(value);else{toast('Choose Adjust to change the draft, or approve it when ready.');}return true;}
  window.SavantSignals={start,adjust,confirm,cancel,handle};
})();
