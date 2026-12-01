/* Shared stakeholder launcher and bounded natural-language demo commands. */
(()=>{
 const rows=[
 ['thinking','Work','Thinking state','Rolling reasoning, elapsed time, and an expandable trace.','show me thinking state','Watch the phases change, then expand the completed activity.',['thinking','thinking state','reasoning','activity']],
 ['websearch','Work','Web search','Source chips, research progress, and a cited answer.','show me web search','Watch source discovery, then inspect the citations in the answer.',['web search','websearch','research']],
 ['streaming','Work','Streaming text','Continuous text reveal with the soft moving color edge.','show me streaming text','Press Stop while text is arriving. Your next draft stays intact.',['streaming','streaming text','text streaming']],
 ['questions','Decisions','Question card','Step through questions without leaving the chat.','show me question card','Choose a lettered answer, type your own, or go back and edit.',['questions','question','question card','follow up questions']],
 ['plan','Decisions','Plan first','A proposed sequence before any work begins.','show me a plan','Review the steps, then start or cancel.',['plan','plan first','planning']],
 ['permission','Decisions','Permission','Approve or decline a scoped enrichment.','show me permission card','Allow the preview or choose Not now. Sample results are prepared.',['permission','permission card','approval','enrichment']],
 ['confirmation','Decisions','Save confirmation','Name and save a sample contact list.','show me save confirmation','Edit the list name, save it, or cancel.',['save confirmation','confirmation','save list']],
 ['citations','Evidence','Citations','Inline sources with a navigable source preview.','show me citations','Hover or click a source pill; use arrows to switch grouped sources.',['citations','citation','sources']],
 ['search','Work','Contact search','Thinking, streaming, and results in one flow.','show me contact search','Run the sample search, then follow up with a refinement.',['contact search','search results','search']],
 ['refine','Work','Refine & undo','Narrow a result set, then restore it.','show me refine and undo','After completion, choose Restore 24 contacts.',['refine and undo','refinement','refine','undo']],
 ['browser','Work','Computer use','Savant operates the sample workspace with glowing edges and a responsive AI cursor.','show me computer use','Watch nine steps: search, inspect two profiles and select contacts. Stop Savant at any time.',['computer use','browser','browser task']],
 ['recovery','Work','Error & retry','An interrupted task with an actionable recovery.','show me retry','Retry the task and watch it recover.',['retry','error','recovery','error state']],
 ['browsererror','Work','Browser error','The computer-use failure and retry state.','show me browser error','Retry the failed browser step without losing its context.',['browser error']],
 ['dictation','Input','Dictation','Recording bars, processing wave, then editable text.','show me dictation','Finish with the check; the transcript stays in the composer.',['dictation','dictation mode']],
 ['voice','Input','Voice mode','Voice glow, live transcript, and Stop to send.','show me voice mode','Let the sample statement appear, then press Stop to send.',['voice','voice mode']],
 ['attachments','Input','Attachments & gallery','Insert images, watch loading, and switch previews.','show me attachments','Open a thumbnail; use the arrows to compare images.',['attachments','attachment','images','gallery','image viewer']],
 ['addmenu','Input','Add context','The attachment and skill menu inside the composer.','show me add menu','Explore Files and screenshots, skills, and context.',['add menu','plus menu','add context']],
 ['longtext','Input','Growing input','Smooth input height as a longer draft arrives.','show me long text','Edit or delete the draft to see the input resize.',['long text','input height','multiline']],
 ['skills','Context','Skills','Create a reusable skill and bring it into your chat.','show me skills','Name a skill, add its instructions, then choose Save and use.',['skills','skill']],
 ['memory','Context','Memory','Review and manage remembered context.','show me memory','Explore the existing memory surface.',['memory','memories']],
 ['reply','Context','Reply context','Bring an assistant message into the next request.','show me reply context','Use Reply to Savant message beneath the response.',['reply','reply context','quote']],
 ['help','Context','Command guide','Discover the widget commands in the conversation.','show me all widgets','Choose any demo from the guide, or type its name.',['all widgets','widgets','help','commands']]
 ];
 const items=rows.map(([id,group,title,description,prompt,tip,aliases])=>({id,group,title,description,prompt,tip,aliases}));
 function match(text){const normalized=String(text||'').trim().toLowerCase().replace(/[.!?]+$/,'').replace(/[()]/g,'').replace(/\s+/g,' ');const lead=normalized.match(/^(?:(?:please|can you) )?(?:show(?: me)?|demo|preview|demonstrate)(?: the| a| an)? (.+)$/);if(!lead)return null;const name=lead[1];return items.find(item=>item.aliases.some(alias=>name===alias||name===alias+' we made'||name===alias+' we built'))?.id||null;}
 const glyphs={thinking:'lightbulb',websearch:'globe',streaming:'align-left',questions:'message-square-plus',plan:'list-checks',permission:'shield-check',confirmation:'notebook-pen',citations:'quote',search:'search',refine:'rotate-ccw',browser:'monitor',recovery:'rotate-ccw',browsererror:'circle-alert',dictation:'mic',voice:'audio-lines',attachments:'image',addmenu:'plus',longtext:'align-left',skills:'wand-sparkles',memory:'brain',reply:'corner-down-right',help:'list-checks'};items.forEach(item=>item.glyph=glyphs[item.id]);window.SavantDemoCatalog={items,match};
})();
