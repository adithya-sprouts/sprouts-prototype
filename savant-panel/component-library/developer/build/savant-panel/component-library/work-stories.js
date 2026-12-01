/* Developer stories invoke the shipped Savant runtime. Fresh iframe per state;
   no alternate widget markup, model connection, or production data writes. */
(() => {
  'use strict';
  const state = (id,label,description) => ({id,label,description});
  const item = (id,title,group,description,glyph,surface,sources,contract,states) => ({id,title,group,description,glyph,surface,sources,contract,states});
  const items = [
    item('work-activity','Thinking & activity','Work & responses','The live multi-step thinking rail, source disclosure, and completed handoff.','loader-circle','panel',['savant-studio-activity.js','savant-studio-activity.css','savant-studio-conversation.js'],[
      'One conversation job owns phase timing, cancellation, and the Thinking complete handoff.',
      'Progress reflects completed phases; it is not a fabricated percentage or token estimate.',
      'Sources are local sample labels. Hidden and reduced-motion states use the production motion rules.'
    ],[state('thinking','Thinking','A real cancellable 30-second sample job.'),state('progress','Phase progress','First phase complete, second active.'),state('expanded','Expanded activity','Open the live phase/source disclosure.'),state('completed','Thinking complete','A real job settles into its answer and completed activity.'),state('stopped','Stopped','Stop the same running job through the native stop event.')]),
    item('work-response','Response & actions','Work & responses','Streaming text, interruption, latest-answer actions, feedback, and reply context.','message-square','panel',['savant-studio-activity.js','savant-response-actions.js','savant-response-actions.css','savant-combined-panel.js','savant-long-response.js'],[
      'Actions belong only to the latest settled assistant message; a new user turn removes the old toolbar.',
      'Stop preserves the visible prefix. Retry replays presentation and never repeats a side effect.',
      'Copy uses the real clipboard or its selectable fallback. Feedback is local. Reply preserves a quotation in the composer.'
    ],[state('streaming','Streaming','Real incremental rendering of the shipped sample brief.'),state('settled','Settled answer','Answer with copy, feedback, retry, and reply.'),state('stopped','Interrupted answer','Stop after visible text has appeared.'),state('positive','Positive feedback','Good response selected.'),state('negative','Negative feedback','Bad response selected.'),state('retrying','Retrying response','Replay the same answer through the real response retry action.'),state('reply','Reply context','Native reply action places the answer in the composer.'),state('older','Older response','New user turn removes the previous response toolbar.'),state('long','Long answer','Complete shipped research brief with real scroll behavior.')]),
    item('work-question','Clarifying questions','Decisions','Single and multi-step questions with custom answers, navigation, and receipts.','circle-help','widget',['savant-studio-conversation.js','savant-studio-conversation.css'],[
      'Use real radio/custom-answer controls and the native form submit path.',
      'Next requires an answer; Previous preserves drafts; Skip leaves that step unanswered.',
      'Choices are deterministic local examples, not a model-generated interview.'
    ],[state('single','Single question','One buying-role decision.'),state('selected','Selected option','Choice enables Continue.'),state('custom','Custom answer','Other selected with typed context.'),state('multi','Multi-step','Three-question discovery flow at step one.'),state('next','Next step','Selected role retained while seniority is requested.'),state('previous','Previous step','Return to the role with its draft preserved.'),state('answered','Answered','Single answer submitted and receipt shown.'),state('skipped','Skipped','Skip the single question through its real control.')]),
    item('work-plan','Editable plan','Decisions','Plan approval, editable steps, keyboard reordering, validation, Save, and Cancel.','lightbulb','widget',['savant-studio-conversation.js','savant-studio-conversation.css'],[
      'No work starts until Start is pressed; approval is blocked while editing.',
      'Step IDs and plan revision preserve ownership. Save commits the draft; Cancel discards it.',
      'The preview saves notes and order but still runs the original deterministic workflow. Edited text is not executable automation.'
    ],[state('pending','Awaiting approval','Canonical three-step search plan.'),state('editing','Editing','Actual inline plan editor.'),state('reordered','Reordered draft','Move step one down with the supported keyboard grip action.'),state('invalid','Empty step','Blank step disables Save changes.'),state('saved','Saved edits','Changed wording and order committed with a new revision.'),state('edit-cancelled','Edit cancelled','Discard draft edits and restore the original plan.'),state('approved','Approved & working','Approve through Start and begin the real search job.'),state('cancelled','Plan cancelled','Cancel without beginning any work.'),state('impact-plan','Contact segment plan','Three-step plan awaiting approval.'),state('impact-segment','Choose segment','Search or create a destination after plan approval.'),state('impact-credit','Credit approval','Review estimated credits after selecting a segment.'),state('impact-approved','Enrichment approved','Approve the estimated credit use.'),state('impact-skipped','Enrichment skipped','Keep the added contacts without enrichment.')]),
    item('work-permission','Enrichment permission','Decisions','Scope review, explicit permission, running preview, and unchanged-record receipts.','wand-sparkles','widget',['savant-studio-conversation.js','savant-studio-conversation.css'],[
      'Permission is tied to the result revision and the disclosed record scope.',
      'This sample enrichment changes zero records and spends zero credits.',
      'Decline and Stop preserve the current result set.'
    ],[state('pending','Permission required','Review first 8 of 24 sample contacts.'),state('running','Running preview','Allow triggers the native preview job.'),state('completed','Preview complete','Resolved receipt reports the preview honestly.'),state('declined','Declined','Not now preserves the current contacts.'),state('stopped','Stopped','Stop the running preview before completion.')]),
    item('work-save','Save confirmation','Decisions','List naming, required-field validation, confirmation, and cancellation.','notebook-pen','widget',['savant-studio-conversation.js','savant-studio-conversation.css','savant-studio-workspace.js'],[
      'The displayed count and snapshot belong to the current result revision.',
      'Saving creates a local prototype list only; it does not write to a CRM.',
      'An empty list name cannot submit. Cancel preserves results without creating a list.'
    ],[state('pending','Confirm save','Canonical result snapshot and proposed name.'),state('renamed','Edited name','Native name field with a custom draft.'),state('invalid','Empty name','Required-field state with Save disabled.'),state('saved','Saved locally','Submit through the native confirmation form.'),state('cancelled','Cancelled','Cancel without saving.')]),
    item('work-citations','Citations & source cards','Work & responses','Inline citations, one-source and multi-source popovers, and keyboard navigation.','book-open','panel',['savant-citations.js','savant-citations.css'],[
      'The shipped source-backed example is used unchanged; its verification date is fixture content, not a new live check.',
      'Citation cards remain pinned after click and support source navigation and Escape.',
      'External links stay real reference links; story setup never opens or fetches them.'
    ],[state('inline','Inline citations','Completed cited answer.'),state('single','Single source','Open the OpenAI source card.'),state('multiple','Multiple sources','Open the three-source group.'),state('next','Next source','Advance through the actual source navigation.'),state('last','Last source','Final source with Next disabled.')]),
    item('work-search','Search, refine & Undo','Workspace','The canonical 24-contact search, 8-contact refinement, and reversible result snapshot.','search','workspace',['savant-studio-conversation.js','savant-global-search-context.js','savant-studio-workspace.js'],[
      'Results are the studio’s fictional records, not live prospect data.',
      'Refinement preserves the base filters; Undo restores the previous snapshot and query.',
      'A real search-scene iframe is required; no replacement table markup is generated by this library.'
    ],[state('initial','Empty workspace','Canonical initial search surface.'),state('searching','Searching','Real search job with evolving phase rail.'),state('results','Search results','24 fictional contacts in the actual scene.'),state('refining','Refining','Real frontier-experience refinement job.'),state('refined','Refined results','8 contacts with Undo available.'),state('undone','Undo restored','Invoke Undo to restore the 24-contact snapshot.'),state('missing-scope','Missing starting set','Refinement without results gives the actual guidance state.')]),
    item('work-error','Error & recovery','Work & responses','Search failure, retry, interrupted work, and successful recovery.','triangle-alert','widget',['savant-studio-conversation.js','savant-studio-activity.js'],[
      'Failures and timing are deterministic local fixtures, not network failures.',
      'Retry uses the original intent and preserves current results until a successful result commit.',
      'Stopping produces the native retry receipt; it does not claim successful completion.'
    ],[state('failed','Search failed','Error receipt with Retry search.'),state('retrying','Retry started','Invoke the real retry button.'),state('recovered','Retry completed','The real search job reaches its successful response.'),state('stopped','Stopped work','Cancel a search and expose Try again.')]),
    item('work-computer','Computer use','Workspace','Polished takeover: glowing perimeter, robotic pointer, real fixture profile clicks, selection, and Stop.','monitor','workspace',['savant-takeover.js','savant-takeover.css','savant-takeover-chat.css','savant-studio-computer-use.js','savant-global-search-context.js'],[
      'The normal flow uses the full polished takeover against fictional studio records, with the shipped 36-second choreography.',
      'Stop preserves completed results/selections and prevents later clicks. No real browser agent or external system is connected.',
      'Error uses the shipped browser-error fixture; retry enters the polished takeover. The error fixture is not represented as a failed live browser request.'
    ],[state('running','Savant working','Start the complete takeover and leave it running.'),state('stopped','Stopped takeover','Stop after the first fixture profile has opened.'),state('completed','Takeover completed','Wait for all 9 steps and 2 selected fixture contacts.'),state('error','Browser error','Native browser-error widget with retry exposed.'),state('retrying','Retry takeover','Retry the error through the real action into polished computer use.')])
  ];

  const delay=(_win,ms)=>new Promise(resolve=>setTimeout(resolve,ms));
  async function until(win,predicate,label,timeout=16000){
    const began=Date.now();
    while(Date.now()-began<timeout){if(win.closed)throw new Error('Story iframe was closed: '+label);const value=predicate();if(value)return value;await delay(win,35);}
    throw new Error('Savant work story timed out: '+label);
  }
  const required=(win,name)=>{if(!win[name])throw new Error('Missing Savant runtime API: '+name);return win[name];};
  const chatId=win=>required(win,'SavantChat').getCurrent().id;
  const latestWidget=(win,type)=>win.SavantChat.getCurrent().messages.filter(message=>message.widget?.type===type).at(-1);
  async function target(win,selector){return until(win,()=>{const node=win.document.querySelector(selector);return node&&!node.disabled&&!node.closest('[inert]')&&node.getClientRects().length?node:null;},selector);}
  async function click(win,selector){const node=await target(win,selector);node.click();return node;}
  function input(win,node,value){node.value=value;node.dispatchEvent(new win.Event('input',{bubbles:true}));}
  async function idle(win,timeout=22000){await until(win,()=>!win.SavantStudio.isBusy(chatId(win))&&!win.SavantActivity.isStreaming()&&!win.document.querySelector('.studio-message-settling'), 'work and streaming settle',timeout);await delay(win,280);}
  async function workspace(win){await until(win,()=>win.document.querySelector('.panel-search-context')?.contentWindow?.SavantSearchScene,'real Global Search scene',20000);}
  const action=(win,name)=>click(win,'[data-studio-action="'+name+'"]');
  function stop(win){win.document.dispatchEvent(new win.CustomEvent('savant-stop-request'));}
  function demo(win,name,prepare=false){if(win.SavantStudio.demo(name,{prepare})!==true)throw new Error('Unable to start story '+name);}
  async function submitForm(win,kind){const form=await target(win,'[data-studio-form="'+kind+'"]');form.requestSubmit();}
  async function readyWidget(win,type){await until(win,()=>latestWidget(win,type),'widget '+type);await target(win,'[data-studio-widget="'+latestWidget(win,type).id+'"]');await delay(win,300);}
  async function answer(win,selector='input[type="radio"]:not([value="__custom__"])'){
    const radio=await target(win,'[data-studio-form="question"] '+selector);radio.click();radio.dispatchEvent(new win.Event('change',{bubbles:true}));
  }
  async function run(win,componentId,stateId){
    const component=items.find(entry=>entry.id===componentId);
    if(!component)throw new Error('Unknown work component: '+componentId);
    if(!component.states.some(entry=>entry.id===stateId))throw new Error('Unknown '+componentId+' state: '+stateId);
    await until(win,()=>win.SavantStudio&&win.SavantChat&&win.SavantActivity&&win.document.querySelector('#topbar-conversation'),'mounted Savant runtime');
    win.SavantChat.newChat();
    if(component.surface==='workspace')await workspace(win);
    if(componentId==='work-activity'){
      const steps=['Finding contacts…','Matching role and location…','Preparing your results…'];
      win.SavantStudio.runTask(chatId(win),steps[0],{kind:'search'},()=>win.SavantChat.append({role:'assistant',text:'The sample research is ready to review. No records were changed.'}),{steps,delay:stateId==='completed'?1800:30000});
      if(stateId==='progress')win.SavantActivity.phase(steps[1]);
      if(stateId==='expanded'||stateId==='progress')await click(win,'.studio-activity-toggle');
      if(stateId==='completed')await idle(win);
      if(stateId==='stopped'){await delay(win,450);stop(win);await idle(win);}
    }else if(componentId==='work-response'){
      if(['streaming','stopped','long'].includes(stateId))required(win,'SavantLongResponse').show(chatId(win));
      else win.SavantChat.append({role:'assistant',text:'Start with a small shortlist of relevant accounts. Check each person’s current role and the evidence behind the match before deciding who to contact. No outreach has been sent.'});
      if(stateId==='streaming'){await until(win,()=>win.SavantActivity.isStreaming(),'response stream begins');return;}
      if(stateId==='stopped'){await until(win,()=>win.document.querySelector('.studio-message-streaming p')?.textContent.length>70,'visible streamed prefix');stop(win);await idle(win);return;}
      await idle(win,60000);
      if(stateId==='positive'||stateId==='negative')await click(win,'[data-response-action="'+(stateId==='positive'?'up':'down')+'"]');
      if(stateId==='retrying')await click(win,'[data-response-action="retry"]');
      if(stateId==='reply')await click(win,'.panel-reply-action');
      if(stateId==='older')win.SavantChat.append({role:'user',text:'Which account should I review first?'});
    }else if(componentId==='work-question'){
      const multi=['multi','next','previous'].includes(stateId);
      win.SavantStudio.demo('question',{discovery:multi});await readyWidget(win,'question');
      if(['selected','answered','next','previous'].includes(stateId))await answer(win);
      if(stateId==='custom'){await answer(win,'input[value="__custom__"]');input(win,await target(win,'[name="customAnswer"]'),'Revenue operations leaders');}
      if(['answered','next','previous'].includes(stateId)){await submitForm(win,'question');await delay(win,400);}
      if(stateId==='previous'){await action(win,'question-previous');await delay(win,400);}
      if(stateId==='skipped')await action(win,'question-skip');
      if(stateId==='answered'||stateId==='skipped')await idle(win);
    }else if(componentId==='work-plan'){
      if(stateId.startsWith('impact-')){
        demo(win,'segment-enrich');await readyWidget(win,'plan');
        if(stateId==='impact-plan')return;
        await action(win,'start-plan');
        await until(win,()=>latestWidget(win,'plan')?.widget.demoStage==='segment','segment checkpoint');
        if(stateId==='impact-segment')return;
        await action(win,'segment-new');
        await action(win,'confirm-segment');
        await until(win,()=>latestWidget(win,'plan')?.widget.demoStage==='gate','credit checkpoint');
        if(stateId==='impact-credit')return;
        await action(win,stateId==='impact-approved'?'preview-enrichment':'skip-enrichment');
        return;
      }
      win.SavantStudio.request(chatId(win),{kind:'search'},true);await readyWidget(win,'plan');
      if(['editing','reordered','invalid','saved','edit-cancelled'].includes(stateId)){
        await action(win,'edit-plan');const field=await target(win,'[data-plan-step]');
        if(['saved','edit-cancelled'].includes(stateId))input(win,field,'Review AI companies in the Bay Area and note the strongest matches.');
        if(stateId==='invalid')input(win,field,'');
        if(['reordered','saved'].includes(stateId)){const grip=await target(win,'[data-plan-grip]');grip.focus();grip.dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true,cancelable:true}));}
        if(stateId==='saved')await action(win,'save-plan');
        if(stateId==='edit-cancelled')await action(win,'cancel-plan-edit');
      }
      if(stateId==='approved')await action(win,'start-plan');
      if(stateId==='cancelled')await action(win,'decline');
    }else if(componentId==='work-permission'){
      demo(win,'permission',true);await readyWidget(win,'permission');
      if(['running','completed','stopped'].includes(stateId))await action(win,'allow');
      if(stateId==='declined')await action(win,'decline');
      if(stateId==='completed')await idle(win);
      if(stateId==='stopped'){await delay(win,180);stop(win);await idle(win);}
    }else if(componentId==='work-save'){
      demo(win,'confirmation',true);await readyWidget(win,'confirmation');
      if(['renamed','saved','invalid'].includes(stateId))input(win,await target(win,'[name="listName"]'),stateId==='invalid'?'':'AI leaders — priority review');
      if(stateId==='saved'){await submitForm(win,'confirmation');await idle(win);}
      if(stateId==='cancelled')await action(win,'decline');
    }else if(componentId==='work-citations'){
      required(win,'SavantCitations').example(chatId(win));await idle(win);
      if(stateId!=='inline'){
        const buttons=[...win.document.querySelectorAll('.savant-citation')];const button=buttons[stateId==='single'?0:1];
        if(!button)throw new Error('Citation story did not produce its expected source group');button.focus({preventScroll:true});button.click();await target(win,'.savant-source-card');
        if(stateId==='next'||stateId==='last')await click(win,'[data-citation-next]');
        if(stateId==='last')await click(win,'[data-citation-next]');
        await delay(win,240);await target(win,'.savant-source-card:not([aria-hidden="true"])');
      }
    }else if(componentId==='work-search'){
      if(stateId==='initial')return;
      if(stateId==='missing-scope'){demo(win,'refine');await idle(win);return;}
      if(stateId==='searching'||stateId==='results'){demo(win,'search');if(stateId==='results')await idle(win);return;}
      demo(win,'refine',true);if(stateId==='refining')return;await idle(win);
      if(stateId==='undone'){await action(win,'undo');await idle(win);}
    }else if(componentId==='work-error'){
      if(stateId==='stopped'){demo(win,'search');await delay(win,500);stop(win);await idle(win);return;}
      demo(win,'error',true);await idle(win);await readyWidget(win,'retry');
      if(stateId==='retrying'||stateId==='recovered')await action(win,'retry');
      if(stateId==='recovered')await idle(win);
    }else if(componentId==='work-computer'){
      if(stateId==='error'||stateId==='retrying'){
        demo(win,'browser-error');await idle(win);await click(win,'.studio-computer-toggle');await target(win,'.studio-computer-retry');
        if(stateId==='retrying')await action(win,'computer-retry');
        return;
      }
      demo(win,'product-use');
      await until(win,()=>latestWidget(win,'takeover')?.widget.status==='running','polished takeover starts');
      if(stateId==='stopped'){
        await until(win,()=>win.document.querySelector('.panel-search-context').contentDocument.querySelector('.studio-record'),'first fixture contact opens',22000);
        const button=win.document.querySelector('.panel-search-context').contentDocument.querySelector('.takeover-stop');
        if(!button)throw new Error('Missing Stop Savant control');button.click();await idle(win);
      }
      if(stateId==='completed'){
        await until(win,()=>latestWidget(win,'takeover')?.widget.status==='completed','all 9 takeover steps complete',45000);
        const result=latestWidget(win,'takeover').widget;if(result.reviewed!==2||result.selected!==2)throw new Error('Takeover finished without reviewing and selecting both fixture contacts');
      }
    }
  }
  window.SavantLibraryWork={items,run};
})();
