import React,{useEffect,useMemo,useRef,useState} from "react";
import {BorderBeam} from "border-beam";
import {ArrowUp,AtSign,Check,ChevronRight,CornerDownLeft,Database,FileText,History,Mic,Paperclip,Plus,SlidersHorizontal,Square,X} from "lucide-react";
import {Badge,Button,DropdownMenu,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator,DropdownMenuTrigger,Switch,Textarea} from "../shadcn/ui";
import {SavantOrb} from "../components/SavantOrb";
import SavantDecisionCard from "./SavantDecisionCard";
import "./beautiful-ui.css";

/*
 * Shared natural-language-first Savant built from the actual Beautiful UI
 * PromptBar, ThinkingState, ToolChips, ApprovalCard, RecommendationCard and
 * StreamingText source patterns (MIT). Sprouts supplies product state/tokens;
 * the conversation deliberately avoids exposing Savant's internal workflow.
 * Source: https://github.com/slev12397/beautiful-ui
 */

const RESULT_ACCOUNTS=["Ramp","HighRadius","Block","Chargebee","Klarna","SoFi","Nubank","Brex"];
const SOURCE_ITEMS=[
  {key:"table",name:"Current table",description:"Records in the active workspace"},
  {key:"filters",name:"Current filters",description:"Criteria already applied"},
  {key:"selection",name:"Selected rows",description:"The active workspace selection"},
  {key:"salesforce",name:"Salesforce",description:"Connected account source"}
];
const COMMANDS=[
  {key:"audience",name:"/build-audience",description:"Describe a target audience"},
  {key:"prioritise",name:"/prioritise",description:"Prioritise the current result"},
  {key:"people",name:"/find-people",description:"Find decision makers"},
  {key:"enrich",name:"/enrich",description:"Enrich selected records"}
];
const GEOGRAPHY_OPTIONS=["United States","Europe","India","Anywhere"].map(value=>({value,label:value}));
const SIMPLE_GEOGRAPHY_QUESTIONS=[{id:"geography",q:"Which geography?",type:"radio",required:true,allowCustom:true,options:GEOGRAPHY_OPTIONS}];
const DETAILED_AUDIENCE_QUESTIONS=[
  ...SIMPLE_GEOGRAPHY_QUESTIONS,
  {id:"seniority",q:"Which seniority?",type:"radio",required:true,options:["VP and above","Director and above","Manager and above","Any seniority"].map(value=>({value,label:value}))},
  {id:"functions",q:"Which functions matter?",description:"Select all that apply",type:"check",required:true,allowCustom:true,options:["Sales","RevOps","Growth","Marketing"].map(value=>({value,label:value}))}
];

function dispatchWorkspace(context,type,detail={}){
  window.dispatchEvent(new CustomEvent("sprouts:savant-workspace-action",{detail:{workspace:context.workspace,type,...detail}}));
}

function parseToken(value){
  const match=/(^|\s)([@/])([\w-]*)$/.exec(value);
  if(!match)return null;
  return {kind:match[2]==="@"?"source":"command",query:match[3].toLowerCase(),start:match.index+match[1].length};
}

export function BeautifulPromptBar({context,onSend,busy,onStop,prefill,attention=false,resetVersion=0,placeholder:placeholderOverride,submitLabel="Send to Savant",busyLabel="Stop Savant",submitText="",onFocusChange,beam=false,theme="light"}){
  const [draft,setDraft]=useState("");
  const [active,setActive]=useState(0);
  const [focused,setFocused]=useState(false);
  const [voiceState,setVoiceState]=useState("idle");
  const [attachments,setAttachments]=useState([]);
  const [sourceChips,setSourceChips]=useState([]);
  const [tools,setTools]=useState({fintech:true,champion:false,salesforce:true,slack:false});
  const fileRef=useRef(null),inputRef=useRef(null),uploadTimers=useRef([]),voiceTimer=useRef(null);
  const token=parseToken(draft);
  const menuItems=token?.kind==="source"?SOURCE_ITEMS.filter(item=>item.name.toLowerCase().includes(token.query)):token?.kind==="command"?COMMANDS.filter(item=>item.name.slice(1).includes(token.query)):[];
  useEffect(()=>setActive(0),[token?.kind,token?.query]);
  useEffect(()=>{if(!prefill?.text)return;setDraft(prefill.text);requestAnimationFrame(()=>{inputRef.current?.focus();inputRef.current?.setSelectionRange(prefill.text.length,prefill.text.length)})},[prefill]);
  useEffect(()=>{setDraft("");setAttachments([]);setSourceChips([]);setVoiceState("idle");uploadTimers.current.forEach(id=>window.clearTimeout(id));uploadTimers.current=[];window.clearTimeout(voiceTimer.current)},[resetVersion]);
  useEffect(()=>{const input=inputRef.current;if(!input)return;input.style.height="auto";input.style.height=`${Math.min(Math.max(input.scrollHeight,42),112)}px`},[draft]);
  useEffect(()=>()=>{uploadTimers.current.forEach(id=>window.clearTimeout(id));window.clearTimeout(voiceTimer.current)},[]);
  const pick=item=>token?.kind==="source"?setDraft(value=>`${value.slice(0,token.start)}@${item.name.replace(/\s+/g,"-").toLowerCase()} `):setDraft(`${item.name} `);
  const readyAttachments=attachments.filter(item=>item.status==="ready");
  const canSend=Boolean(draft.trim()||readyAttachments.length);
  const refocus=()=>requestAnimationFrame(()=>inputRef.current?.focus());
  const addSource=item=>{setSourceChips(items=>items.some(source=>source.key===item.key)?items:[...items,item]);refocus()};
  const onFiles=event=>{const files=[...(event.target.files||[])];if(!files.length)return;const additions=files.map(file=>({id:`file-${Date.now()}-${file.name}-${file.size}`,name:file.name,status:"uploading"}));setAttachments(items=>[...items,...additions]);additions.forEach(item=>{const id=window.setTimeout(()=>setAttachments(items=>items.map(candidate=>candidate.id===item.id?{...candidate,status:"ready"}:candidate)),420);uploadTimers.current.push(id)});event.target.value="";refocus()};
  const removeAttachment=id=>setAttachments(items=>items.filter(item=>item.id!==id));
  const submit=event=>{event?.preventDefault();if(!canSend||busy||voiceState!=="idle")return;const value=draft.trim()||`Review ${readyAttachments.length===1?readyAttachments[0].name:"the attached files"} in the context of this ${context.workspace} view.`;onSend(value,{files:readyAttachments,sources:sourceChips});setDraft("");setAttachments([]);setSourceChips([])};
  const onKeyDown=event=>{
    if(menuItems.length){if(event.key==="ArrowDown"){event.preventDefault();setActive(value=>(value+1)%menuItems.length);return}if(event.key==="ArrowUp"){event.preventDefault();setActive(value=>(value-1+menuItems.length)%menuItems.length);return}if(event.key==="Enter"&&!event.nativeEvent.isComposing){event.preventDefault();pick(menuItems[active]);return}if(event.key==="Escape"){event.preventDefault();setDraft(value=>value.slice(0,token.start));return}}
    if(event.key==="Enter"&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();submit()}
  };
  const toggleVoice=()=>{if(voiceState==="idle"){setVoiceState("listening");return}if(voiceState==="listening"){setVoiceState("processing");voiceTimer.current=window.setTimeout(()=>{setDraft(value=>`${value}${value?" ":""}Find high-fit financial services companies hiring RevOps.`);setVoiceState("idle");refocus()},520)}};
  const contextLabel=context.selected?`${context.selected} ${context.tab.toLowerCase()} selected`:context.filters?`Using current ${context.workspace} view`:"";
  const defaultPlaceholder=context.tab==="Segments"?"Ask Savant about your segments…":context.selected?`Ask Savant about these ${context.selected} ${context.tab.toLowerCase()}…`:context.workspace==="Prospects"?`Ask Savant about these ${context.tab.toLowerCase()}…`:context.filters?"Tell Savant what outcome you want…":"Describe the companies you need…";
  const placeholder=placeholderOverride||defaultPlaceholder;
  const beamActive=beam&&(focused||busy||voiceState!=="idle"||attention);
  const composer=<form className="bui-prompt" onSubmit={submit} data-busy={busy||undefined} data-multiline={(draft.includes("\n")||draft.length>70)||undefined} data-beautiful-ui="PromptBar" onFocusCapture={()=>{setFocused(true);onFocusChange?.(true)}} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget)){setFocused(false);onFocusChange?.(false)}}}>
    {(attachments.length>0||sourceChips.length>0)&&<div className="bui-composer-chips">{attachments.map(item=><Badge key={item.id} className={`bui-attachment is-${item.status}`}><FileText size={13}/><span>{item.name}</span>{item.status==="uploading"&&<i aria-label="Uploading"/>}<Button type="button" variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={()=>removeAttachment(item.id)}><X size={12}/></Button></Badge>)}{sourceChips.map(item=><Badge key={item.key} className="bui-source-chip"><AtSign size={12}/><span>{item.name}</span><Button type="button" variant="ghost" size="icon" aria-label={`Remove ${item.name}`} onClick={()=>setSourceChips(items=>items.filter(source=>source.key!==item.key))}><X size={12}/></Button></Badge>)}</div>}
    {menuItems.length>0&&<div className="bui-token-menu" role="listbox" aria-label={token.kind==="source"?`${context.workspace} context`:"Savant commands"}>{menuItems.map((item,index)=><button type="button" role="option" aria-selected={index===active} key={item.key} onMouseEnter={()=>setActive(index)} onClick={()=>pick(item)}><span><strong>{item.name}</strong><small>{item.description}</small></span>{index===active&&<ChevronRight size={13}/>}</button>)}</div>}
    {voiceState!=="idle"&&<div className={`bui-voice-live is-${voiceState}`}><span/><span/><span/><small>{voiceState==="listening"?"Listening":"Transcribing…"}</small></div>}
    <Textarea ref={inputRef} aria-label={submitLabel==="Search"?"Describe who you are looking for":"Ask Savant"} placeholder={placeholder} value={draft} disabled={busy||voiceState==="processing"} onChange={event=>setDraft(event.target.value)} onKeyDown={onKeyDown}/>
    <div className="bui-prompt-footer"><div className="bui-prompt-left"><DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" className="bui-plus" aria-label="Add attachment or source"><Plus size={17}/></Button></DropdownMenuTrigger><DropdownMenuContent side="top" align="start" className="bui-add-menu"><DropdownMenuLabel>Add to prompt</DropdownMenuLabel><DropdownMenuItem onSelect={()=>window.setTimeout(()=>fileRef.current?.click(),0)}><Paperclip size={15}/><span><strong>Attach files</strong><small>PDF, CSV, docs or images</small></span></DropdownMenuItem><DropdownMenuSeparator/><DropdownMenuLabel>Workspace context</DropdownMenuLabel>{SOURCE_ITEMS.slice(0,3).map(item=><DropdownMenuItem key={item.key} onSelect={()=>addSource(item)}><Database size={15}/><span><strong>{item.name}</strong><small>{item.description}</small></span></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu><input ref={fileRef} type="file" multiple aria-label="Choose attachments" onChange={onFiles}/><span className="bui-prompt-context">{contextLabel}</span></div><div className="bui-prompt-actions"><DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label="Savant skills and connectors"><SlidersHorizontal size={16}/></Button></DropdownMenuTrigger><DropdownMenuContent side="top" align="end" className="bui-tools-menu"><DropdownMenuLabel>Skills</DropdownMenuLabel>{[["fintech","Fintech play builder"],["champion","Champion win-back"]].map(([key,label])=><DropdownMenuItem key={key} onSelect={event=>event.preventDefault()}><span>{label}</span><Switch aria-label={`${label} ${tools[key]?"on":"off"}`} checked={tools[key]} onCheckedChange={checked=>setTools(value=>({...value,[key]:checked}))}/></DropdownMenuItem>)}<DropdownMenuSeparator/><DropdownMenuLabel>Connectors</DropdownMenuLabel>{[["salesforce","Salesforce"],["slack","Slack"]].map(([key,label])=><DropdownMenuItem key={key} onSelect={event=>event.preventDefault()}><span>{label}</span><Switch aria-label={`${label} ${tools[key]?"on":"off"}`} checked={tools[key]} onCheckedChange={checked=>setTools(value=>({...value,[key]:checked}))}/></DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu><Button type="button" variant={voiceState==="listening"?"secondary":"ghost"} size="icon" aria-label={voiceState==="idle"?"Start dictation":voiceState==="listening"?"Stop and transcribe":"Transcribing voice"} data-active={voiceState!=="idle"||undefined} disabled={busy||voiceState==="processing"} onClick={toggleVoice}>{voiceState==="listening"?<Square size={13}/>:<Mic size={16}/>}</Button>{busy?<Button className="bui-send" type="button" size="icon" aria-label={busyLabel} onClick={onStop}><Square size={13}/></Button>:<Button className="bui-send" type="submit" size={submitText?"default":"icon"} aria-label={submitLabel} data-text={submitText||undefined} disabled={!canSend}>{submitText&&<span>{submitText}</span>}<ArrowUp size={16}/></Button>}</div></div>
  </form>;
  return beam?<BorderBeam className="bui-prompt-beam" size="md" borderRadius={10} colorVariant="ocean" strength={theme==="dark"?.5:.38} active={beamActive} theme={theme} duration={4.2} brightness={1.05} saturation={1.05} hueRange={0} staticColors data-beam-mode={busy?"working":voiceState!=="idle"?"dictation":attention?"context":focused?"focus":"idle"}>{composer}</BorderBeam>:composer;
}

/* Beautiful UI ThinkingState: one active line, with at most one tiny source cue. */
export function SavantThinking({label,details=[]}){
  return <div className="bui-activity" data-beautiful-ui="ThinkingState"><div className="bui-activity-line"><span className="bui-activity-spark">✦</span><strong key={label}>{label}</strong></div>{details.length===1&&<div className="bui-activity-meta" data-beautiful-ui="ToolChips"><span aria-hidden="true"/>{details[0]}</div>}{details.length>1&&<div className="bui-task-rows" data-beautiful-ui="TaskRows">{details.map((detail,index)=><div key={detail} data-status={index===details.length-1?"running":"complete"}>{index===details.length-1?<span aria-hidden="true"/>:<Check size={12}/>}<small>{detail}</small></div>)}</div>}</div>;
}

export function SavantUserMessage({children}){
  return <div className="bui-user-message"><p>{children}</p></div>;
}

export function SavantPromptSuggestion({children,onChoose,delay=0}){
  return <Button type="button" variant="ghost" className="bui-prompt-suggestion" style={{animationDelay:`${delay}ms`}} onClick={onChoose}><CornerDownLeft size={14} aria-hidden="true"/><span>{children}</span></Button>;
}

export function SavantFollowUps({items,onChoose}){
  if(!items?.length)return null;
  return <section className="bui-follow-ups" aria-label="Follow-ups"><p>Follow-ups</p><div>{items.slice(0,3).map((question,index)=><SavantPromptSuggestion key={question} delay={index*60} onChoose={()=>onChoose(question)}>{question}</SavantPromptSuggestion>)}</div></section>;
}

export function SavantSuggestion({children,action="Ask Savant",onAccept,onDismiss}){
  return <div className="bui-recommendation" role="status" data-beautiful-ui="RecommendationCard"><span>{children}</span><button type="button" onClick={onAccept}>{action}</button><button type="button" aria-label="Dismiss Savant suggestion" onClick={onDismiss}><X size={12}/></button></div>;
}

function phraseChunks(text){
  const words=text.trim().split(/\s+/);const chunks=[];let cursor=0;
  while(cursor<words.length){let take=Math.min(words.length-cursor,3+(chunks.length%3));const phrase=words.slice(cursor,cursor+take).join(" ");chunks.push(phrase);cursor+=take}
  return chunks;
}

function BufferedProse({children,onComplete}){
  const chunks=useMemo(()=>phraseChunks(children),[children]);
  const [visible,setVisible]=useState(0);
  useEffect(()=>{setVisible(0);let index=0;let timer;const reveal=()=>{index+=1;setVisible(index);if(index>=chunks.length){onComplete?.();return}const punctuation=/[.!?,:;]$/.test(chunks[index-1]);timer=window.setTimeout(reveal,punctuation?118:74)};timer=window.setTimeout(reveal,36);return()=>window.clearTimeout(timer)},[children]);
  return <>{chunks.slice(0,visible).join(" ")}</>;
}

export function SavantStreamingResponse({result,onAction,onFollowUp,showFollowUps=false}){
  const structured=result.structured??/\b\d[\d,.]*\b/.test(result.headline);
  const [headlineDone,setHeadlineDone]=useState(structured);
  const [bodyDone,setBodyDone]=useState(!result.body);
  const [noteVisible,setNoteVisible]=useState(false);
  const [actionVisible,setActionVisible]=useState(false);
  const [followUpsVisible,setFollowUpsVisible]=useState(false);
  useEffect(()=>{setHeadlineDone(structured);setBodyDone(!result.body);setNoteVisible(false);setActionVisible(false);setFollowUpsVisible(false)},[result,structured]);
  useEffect(()=>{if(!headlineDone||!bodyDone)return;const noteTimer=window.setTimeout(()=>setNoteVisible(Boolean(result.note)),70);const actionTimer=window.setTimeout(()=>setActionVisible(Boolean(result.action)),result.note?150:85);return()=>{window.clearTimeout(noteTimer);window.clearTimeout(actionTimer)}},[headlineDone,bodyDone,result.note,result.action]);
  useEffect(()=>{setFollowUpsVisible(false);if(!showFollowUps||!headlineDone||!bodyDone||!result.followUps?.length)return;const timer=window.setTimeout(()=>setFollowUpsVisible(true),result.action||result.note?230:130);return()=>window.clearTimeout(timer)},[showFollowUps,headlineDone,bodyDone,result.action,result.note,result.followUps]);
  return <div className="bui-response" aria-live="polite" data-beautiful-ui="StreamingText"><p className="bui-response-headline">{structured?result.headline:<BufferedProse onComplete={()=>setHeadlineDone(true)}>{result.headline}</BufferedProse>}</p>{result.body&&headlineDone&&<p className="bui-response-body"><BufferedProse onComplete={()=>setBodyDone(true)}>{result.body}</BufferedProse></p>}{result.note&&noteVisible&&<p className="bui-response-note">{result.note}</p>}{result.action&&actionVisible&&<Button type="button" variant="ghost" size="sm" className="bui-response-action" onClick={()=>onAction(result.action.key)}>{result.action.label}<span aria-hidden="true">→</span></Button>}{followUpsVisible&&<SavantFollowUps items={result.followUps} onChoose={onFollowUp}/>}</div>;
}

function selectionGuidance(context){
  const count=context.selected||0;
  if(!count)return null;
  const entity=context.tab.toLowerCase();
  const meta=context.selectionMeta||{};
  if(context.workspace==="Prospects"&&entity==="segments")return {lead:`${count} segment${count===1?"":"s"} selected`,starters:[
    {label:"Compare these segments",prompt:`Compare these ${count} segments by fit, growth and recent activity.`},
    {label:"Find missing prospects",prompt:`Find strong prospects that should be added to these ${count} segments.`},
    {label:"Summarise recent changes",prompt:`Summarise how these ${count} segments have changed recently.`}
  ]};
  if(entity==="accounts"){
    const missing=Math.min(meta.missingDecisionMakers||0,count);
    if(context.workspace==="Discover"&&count>=10&&missing>=Math.ceil(count*.35))return {
      lead:`${missing} of these accounts are missing senior decision makers.`,
      starters:[{label:`Find decision makers for the ${missing}`,prompt:`Find and prioritise the most relevant VP+ Sales, Growth and RevOps leaders for the ${missing} selected accounts missing senior coverage.`}]
    };
    const starters=context.workspace==="Prospects"?[
      {label:"Compare and rank these accounts",prompt:`Compare these ${count} accounts and rank them using ICP fit, engagement and recent signals.`},
      {label:"Find the strongest buying signals",prompt:`Find the strongest buying signals across these ${count} selected accounts.`},
      {label:"Identify the best next action",prompt:`Identify the best next action for each of these ${count} accounts.`}
    ]:[
      {label:"Find decision makers",prompt:`Find the most relevant VP+ Sales, Growth and RevOps leaders across these ${count} accounts.`},
      {label:"Compare these accounts",prompt:`Compare these ${count} accounts by ICP fit, engagement, company size and current buying signals.`},
      {label:"Research buying signals",prompt:`Research recent buying signals across these ${count} accounts and highlight the strongest opportunities.`}
    ];
    if(count>=8&&meta.highEngagement>=Math.ceil(count*.45))starters[0]={label:"Prioritise strongest accounts",prompt:`Prioritise the strongest opportunities across these ${count} accounts using ICP fit, engagement and buying signals.`};
    return {lead:`${count} account${count===1?"":"s"} selected`,starters};
  }
  const missing=Math.min(meta.missingEmail||0,count);
  if(count>=8&&missing>=Math.ceil(count*.25))return {
    lead:`${missing} of these contacts are missing confirmed email addresses.`,
    starters:[{label:`Complete contact data for the ${missing}`,prompt:`Complete the missing contact data for the ${missing} selected contacts, using confirmed sources only.`}]
  };
  return {lead:`${count} contact${count===1?"":"s"} selected`,starters:[
    {label:context.workspace==="Prospects"?"Compare these contacts":"Prioritise prospects",prompt:`Prioritise these ${count} contacts by seniority, persona fit and recent engagement.`},
    {label:context.workspace==="Prospects"?"Enrich missing contact details":"Research backgrounds",prompt:`Research and complete missing details for these ${count} contacts using confirmed sources.`},
    {label:context.workspace==="Prospects"?"Who should I reach out to first?":"Complete contact data",prompt:`Rank these ${count} contacts and explain who I should reach out to first.`}
  ]};
}

export function SavantEmptyState({context,onChoose}){
  const guidance=useMemo(()=>selectionGuidance(context),[context]);
  if(!guidance){
    const starters=context.workspace==="Discover"?[
      ["Find fintech companies hiring sales leaders","Find fintech companies hiring sales leaders."],
      ["Show companies similar to Ramp","Show companies similar to Ramp."]
    ]:context.tab==="Contacts"?[
      ["Who should I reach out to first?","Who should I reach out to first?"],
      ["Which contacts are missing enrichment?","Which contacts are missing enrichment?"],
      ["Find decision makers and champions","Find decision makers and champions."]
    ]:context.tab==="Segments"?[
      ["Which segment deserves attention?","Which segment deserves attention this week?"],
      ["Find prospects to add to a segment","Find prospects that should be added to a segment."],
      ["Summarise how my segments are changing","Summarise how my segments are changing."]
    ]:[
      ["Which accounts should I prioritise?","Which accounts should I prioritise?"],
      ["Summarise the strongest opportunities","Summarise the strongest opportunities here."],
      ["Which accounts need more research?","Which accounts are worth researching further?"]
    ];
    return <section className="bui-selection-start bui-discover-start" aria-label="Savant prompt starters"><p>{context.workspace==="Discover"?"What do you want to find?":"What do you want to do?"}</p><div>{starters.map(([label,prompt],index)=><SavantPromptSuggestion key={label} delay={index*40} onChoose={()=>onChoose(prompt)}>{label}</SavantPromptSuggestion>)}</div></section>;
  }
  const question=guidance.starters.length>1?"What would you like Savant to do with them?":"I noticed a useful next step.";
  return <section className="bui-selection-start" aria-label="Savant prompt starters"><p>{guidance.lead}</p><h2>{question}</h2><div>{guidance.starters.slice(0,3).map((item,index)=><SavantPromptSuggestion key={item.label} delay={index*40} onChoose={()=>onChoose(item.prompt)}>{item.label}</SavantPromptSuggestion>)}</div></section>;
}

function responseParts(value,action=null){
  if(typeof value==="object")return {...value,action:value.action||action};
  const sentences=value.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map(item=>item.trim())||[value];
  return {headline:sentences[0],body:sentences.slice(1).join(" ")||null,note:null,action};
}

export default function Savant({open,onClose,selected,workspaceContext,onAmbientStateChange,theme="light"}){
  const [view,setView]=useState("operator");
  const context=workspaceContext||{workspace:"Discover",tab:"Accounts",filters:0,filterLabels:[],selected:selected.size,selectedNames:[...selected],selectionMeta:{}};
  const dispatchDiscover=(type,detail={})=>dispatchWorkspace(context,type,detail);
  const [state,setState]=useState("idle");
  const [request,setRequest]=useState("");
  const [activity,setActivity]=useState("");
  const [details,setDetails]=useState([]);
  const [result,setResult]=useState(null);
  const [turns,setTurns]=useState([]);
  const [suggestion,setSuggestion]=useState(null);
  const [prefill,setPrefill]=useState(null);
  const [decisionFlow,setDecisionFlow]=useState(null);
  const [approvalCount,setApprovalCount]=useState(0);
  const [approvalScope,setApprovalScope]=useState("selected");
  const [attention,setAttention]=useState(false);
  const [showJumpToLatest,setShowJumpToLatest]=useState(false);
  const [composerResetVersion,setComposerResetVersion]=useState(0);
  const [orbState,setOrbState]=useState("idle");
  const [history,setHistory]=useState([{id:"audience",title:"US fintech audience",updated:"Today"},{id:"research",title:"Research top accounts",updated:"Yesterday"}]);
  const timers=useRef([]),runGeneration=useRef(0),attentionTimer=useRef(null),conversationRef=useRef(null),conversationContentRef=useRef(null),nearBottomRef=useRef(true),lastRequestRef=useRef("");
  const previousState=useRef("idle");
  const busy=state==="working";
  const clearTimers=()=>{runGeneration.current+=1;timers.current.forEach(id=>window.clearTimeout(id));timers.current=[]};
  const later=(delay,callback)=>{const generation=runGeneration.current;const id=window.setTimeout(()=>{if(generation===runGeneration.current)callback()},delay);timers.current.push(id)};
  const wake=()=>{setAttention(true);window.clearTimeout(attentionTimer.current);attentionTimer.current=window.setTimeout(()=>setAttention(false),1300)};
  useEffect(()=>()=>{clearTimers();window.clearTimeout(attentionTimer.current)},[]);
  useEffect(()=>{
    if(state==="working")setOrbState("thinking");
    else if(previousState.current==="working"&&state==="result")setOrbState("success");
    else setOrbState("idle");
    previousState.current=state;
  },[state]);
  useEffect(()=>{const onIntercept=event=>{if(event.detail.workspace&&event.detail.workspace!==context.workspace)return;setView("operator");if(event.detail.type==="enrich"){const text=event.detail.message||"Enrich the selected contacts";lastRequestRef.current=text;setRequest(text);setTurns(items=>[...items,{id:`user-${Date.now()}`,type:"user",text}]);setSuggestion(null);setDecisionFlow(null);setApprovalCount(event.detail.count);setApprovalScope("selected");setState("approval");setResult(null)}else{setSuggestion(event.detail);wake()}};const onNudge=event=>{if(event.detail.workspace&&event.detail.workspace!==context.workspace)return;setSuggestion(event.detail);wake()};window.addEventListener("sprouts:savant-intercept",onIntercept);window.addEventListener("sprouts:savant-nudge",onNudge);return()=>{window.removeEventListener("sprouts:savant-intercept",onIntercept);window.removeEventListener("sprouts:savant-nudge",onNudge)}},[context.workspace]);
  const scrollToLatest=(behavior="smooth")=>{const viewport=conversationRef.current;if(!viewport)return;nearBottomRef.current=true;setShowJumpToLatest(false);requestAnimationFrame(()=>viewport.scrollTo({top:viewport.scrollHeight,behavior}))};
  const onConversationScroll=event=>{const viewport=event.currentTarget;const near=viewport.scrollHeight-viewport.scrollTop-viewport.clientHeight<56;nearBottomRef.current=near;setShowJumpToLatest(!near)};
  useEffect(()=>{const content=conversationContentRef.current;if(!content||typeof ResizeObserver==="undefined")return;const observer=new ResizeObserver(()=>{if(nearBottomRef.current)scrollToLatest("auto")});observer.observe(content);return()=>observer.disconnect()},[]);
  useEffect(()=>{if(nearBottomRef.current)scrollToLatest(turns.at(-1)?.type==="user"?"smooth":"auto")},[turns,activity,details,state,suggestion]);
  const reset=()=>{clearTimers();setState("idle");setActivity("");setDetails([]);setResult(null);setTurns([]);setRequest("");lastRequestRef.current="";setSuggestion(null);setDecisionFlow(null);setApprovalCount(0);setApprovalScope("selected");setComposerResetVersion(value=>value+1);dispatchWorkspace(context,"reset")};
  const finish=(message,action=null,focusNames=null,followUps=[])=>{const next={...responseParts(message,action),followUps:(message?.followUps||followUps).slice(0,3)};setState("result");setActivity("");setDetails([]);setResult(next);setTurns(items=>[...items,{id:`assistant-${Date.now()}`,type:"assistant",result:next}]);dispatchDiscover("complete",focusNames?{focusNames}:{});setHistory(items=>[{id:`run-${Date.now()}`,title:lastRequestRef.current||next.headline.replace(/[.!?]$/,"") ,updated:"Now"},...items])};
  const runAudience=(geography="United States")=>{clearTimers();setState("working");setResult(null);setSuggestion(null);setActivity("Searching accounts…");setDetails([]);dispatchDiscover("show-accounts");dispatchDiscover("working",{active:true,label:"Searching accounts"});later(520,()=>{dispatchDiscover("apply-filters",{filters:["Account ICP · Strong fit"]});setActivity("Checking hiring signals…");setDetails(["Applied strong fit"])});later(900,()=>{dispatchDiscover("apply-filters",{filters:["Account ICP · Strong fit","Industry · Financial Services","Country · "+geography]});setActivity("Ranking matches…");setDetails(["Applied strong fit","Applied industry and geography"])});later(1280,()=>{dispatchDiscover("apply-filters",{filters:["Account ICP · Strong fit","Industry · Financial Services","Country · "+geography,"Hiring signal · RevOps"]});finish("Found 8 strong matches and updated Discover. Five show particularly strong engagement.",{key:"people",label:"Find decision makers"},RESULT_ACCOUNTS,["Which five accounts have the strongest engagement?","Who are the most relevant decision makers across these accounts?"])})};
  const startDecisionFlow=mode=>{setDecisionFlow({id:`decision-${Date.now()}`,mode,questions:mode==="detailed"?DETAILED_AUDIENCE_QUESTIONS:SIMPLE_GEOGRAPHY_QUESTIONS});setState("clarification");setResult(null)};
  const completeDecisionFlow=answers=>{const geography=answers.geography||"United States";const displayGeography=geography;const searchGeography=geography==="Europe"?"Germany":geography==="Anywhere"?"United States":geography;const detail=decisionFlow?.mode==="detailed"?[displayGeography,answers.seniority,...(answers.functions||[])].filter(Boolean).join(" · "):`Geography · ${displayGeography}`;setTurns(items=>[...items,{id:`resolved-${Date.now()}`,type:"decision",text:`${detail} ✓`}]);setDecisionFlow(null);runAudience(searchGeography)};
  const runPrioritise=()=>{const names=[...selected];const chosen=(names.length?names:RESULT_ACCOUNTS).slice(0,Math.min(5,names.length||5));clearTimers();setRequest(value=>value||`Prioritise the strongest ${context.tab.toLowerCase()}`);setState("working");setResult(null);setActivity("Comparing fit and engagement…");setDetails([]);dispatchDiscover("working",{active:true,label:`Prioritising ${context.tab.toLowerCase()}`});later(620,()=>{setActivity("Selecting the strongest matches…");setDetails(["Compared fit and seniority","Checked recent engagement"])});later(1080,()=>{dispatchDiscover("select",{names:chosen});finish(`Prioritised the ${chosen.length} strongest ${context.tab.toLowerCase()} and selected them in Discover.`,null,context.tab==="Accounts"?chosen:null,["Why did these rank highest?","Which buying signals separate the top three?","Who should I contact first at these accounts?"])})};
  const runPeople=()=>{const accountCount=context.tab==="Accounts"&&selected.size?selected.size:5;clearTimers();setRequest(value=>value||`Find decision makers across these ${accountCount} accounts`);setState("working");setResult(null);setActivity("Reading selected accounts…");setDetails([`Reading ${accountCount} selected accounts`]);dispatchDiscover("working",{active:true,label:"Reading selected accounts"});later(420,()=>{setActivity("Searching relevant leaders…");setDetails([`Read ${accountCount} selected accounts`,`Searching people across ${accountCount} accounts`]);dispatchDiscover("working",{active:true,label:"Searching relevant leaders"})});later(840,()=>{setActivity("Checking roles and seniority…");setDetails([`Read ${accountCount} selected accounts`,"Found 12 relevant people","Checking VP+ Sales, Growth and RevOps leaders"]);dispatchDiscover("working",{active:true,label:"Checking roles and seniority"})});later(1260,()=>{setActivity("Updating Discover…");setDetails([`Read ${accountCount} selected accounts`,"Found 12 relevant leaders","Opening the strongest matches in Discover"]);dispatchDiscover("working",{active:true,label:"Updating Discover"});dispatchDiscover("show-contacts")});later(1660,()=>finish({headline:`Found 12 relevant leaders across these ${accountCount} accounts.`,body:"I opened them in Discover.",note:"4 are missing verified work emails.",followUps:["Which four leaders should I prioritise first?","What recent role changes stand out?","Which selected accounts still need senior Sales, Growth or RevOps coverage?"]},{key:"enrich",label:"Enrich missing emails"}))};
  const runCompare=()=>{const count=selected.size;clearTimers();setState("working");setResult(null);setActivity(`Comparing ${count} accounts…`);setDetails([]);dispatchDiscover("working",{active:true,label:`Comparing ${count} accounts`});later(680,()=>{setActivity("Checking fit, engagement and buying signals…");setDetails(["Compared company and intent data"])});later(1120,()=>finish(`Compared these ${count} accounts. The strongest opportunities combine high ICP fit with recent engagement and active buying signals.`,{key:"prioritise",label:"Prioritise strongest accounts"},[...selected],["Which account should I prioritise first?","What recent buying signals support that ranking?"]))};
  const runSignalResearch=()=>{const count=selected.size;clearTimers();setState("working");setResult(null);setActivity(`Researching signals across ${count} accounts…`);setDetails([]);dispatchDiscover("working",{active:true,label:"Researching buying signals"});later(720,()=>setDetails(["Checked recent coverage and company activity"]));later(1180,()=>finish(`Research is complete for these ${count} accounts. I found recent expansion, partnership and buying-intent signals and kept the selection in view.`,null,[...selected],["Which accounts have the strongest signals?","Who are the decision makers at those accounts?"]))};
  const runBackgroundResearch=()=>{const count=selected.size;clearTimers();setState("working");setResult(null);setActivity(`Researching ${count} contact backgrounds…`);setDetails([]);dispatchDiscover("working",{active:true,label:"Researching contact backgrounds"});later(720,()=>setDetails(["Checked roles and recent job changes"]));later(1160,()=>finish(`Reviewed the backgrounds of these ${count} contacts and highlighted the strongest seniority, role-change and engagement signals.`,null,null,["Which contacts should I prioritise first?","Which profiles show the strongest recent role changes?"]))};
  const runRankingExplanation=()=>{clearTimers();setState("working");setResult(null);setActivity("Explaining the ranking…");setDetails(["Reviewing fit, engagement and buying signals"]);dispatchDiscover("working",{active:true,label:"Explaining the ranking"});later(880,()=>finish("The highest-ranked records combine strong ICP fit, recent engagement and clearer buying intent. Recent activity breaks ties between otherwise similar matches.",null,null,["Which buying signals separate the top three?","Who should I contact first at these accounts?"]))};
  const requestEnrich=()=>{if(selected.size===0){finish("Select the contacts you want to enrich, then ask again.");return}const requested=/\b4\b/.test(lastRequestRef.current)?4:selected.size;setDecisionFlow(null);setApprovalCount(requested);setApprovalScope("selected");setState("approval");setResult(null)};
  const runEnrich=count=>{clearTimers();setApprovalCount(0);setState("working");setResult(null);setActivity(`Enriching ${count} contacts…`);setDetails([]);dispatchDiscover("working",{active:true,label:`Enriching ${count} contacts`});later(720,()=>{setActivity("Validating confirmed contact data…");setDetails(["Checked email and phone","Discarded unconfirmed values"])});later(1160,()=>{const failed=count>4?1:0;dispatchDiscover("enrich-complete",{count,failed});finish(failed?`${count-1} of ${count} contacts were enriched. One did not have enough public data.`:`Enriched ${count} contacts and updated Discover.`,failed?{key:"review",label:"Review 1 unresolved contact"}:null,null,["Which enriched contacts should I prioritise first?","What recent role changes stand out across these contacts?"])})};
  const handleInstruction=text=>{clearTimers();nearBottomRef.current=true;setShowJumpToLatest(false);lastRequestRef.current=text;setRequest(text);setTurns(items=>[...items,{id:`user-${Date.now()}`,type:"user",text}]);setSuggestion(null);setPrefill(null);setDecisionFlow(null);const lower=text.toLowerCase();const missingGeography=(lower.includes("fintech")||lower.includes("audience"))&&!/(us|united states|india|europe|anywhere)/.test(lower);if(missingGeography){startDecisionFlow(lower.includes("detailed")||lower.includes("multi-step")?"detailed":"geography");return}if(lower.includes("enrich")||lower.includes("complete contact data")||lower.includes("missing contact data")){requestEnrich();return}if(lower.includes("decision")||lower.includes("people")||lower.includes("head of")||lower.includes("leader")||lower.includes("vp+")||lower.includes("find-people")||lower.includes("contact first")||lower.includes("senior sales")){runPeople();return}if(lower.includes("compare")&&context.tab==="Accounts"){runCompare();return}if((lower.includes("buying signal")||lower.includes("intent signal"))&&context.tab==="Accounts"){runSignalResearch();return}if((lower.includes("background")||lower.includes("role change")||lower.includes("role-change"))&&context.tab==="Contacts"){runBackgroundResearch();return}if(lower.includes("why did")||lower.includes("why are")){runRankingExplanation();return}if(lower.includes("priorit")||lower.includes("relevant")||lower.includes("rank")||lower.includes("strongest")){runPrioritise();return}if(lower.includes("email them")||lower.includes("send campaign")){finish("Campaign sending is not available in Discover. I can source the contacts or export this selection.",{key:"people",label:"Source contacts"});return}runAudience(lower.includes("india")?"India":lower.includes("europe")?"Germany":"United States")};
  const stop=()=>{clearTimers();setState("cancelled");setActivity("");setDetails([]);const next=responseParts("Stopped. I kept the changes already applied in Discover.",{key:"resume",label:"Resume"});setResult(next);setTurns(items=>[...items,{id:`assistant-${Date.now()}`,type:"assistant",result:next}]);dispatchDiscover("working",{active:false})};
  const action=key=>{if(key==="people")handleInstruction("Find the most relevant VP+ Sales, Growth and RevOps leaders across the accounts in this view.");else if(key==="prioritise")handleInstruction(`Prioritise the strongest ${context.tab.toLowerCase()} using fit, engagement and buying signals.`);else if(key==="enrich")handleInstruction("Enrich verified work emails for the 4 people missing them.");else if(key==="resume")handleInstruction(request||"Build the audience");else if(key==="review")dispatchDiscover("review-failed",{name:"Anita Rao"})};
  const acceptSuggestion=()=>{const text=suggestion?.draft||(suggestion?.type==="selection"?`Prioritise the ${context.selected} selected ${context.tab.toLowerCase()}`:"Find the strongest companies matching my current filters");setSuggestion(null);window.dispatchEvent(new CustomEvent("sprouts:savant-nudge-dismissed"));handleInstruction(text)};
  const dismissSuggestion=()=>{setSuggestion(null);window.dispatchEvent(new CustomEvent("sprouts:savant-nudge-dismissed"))};
  const selectedApprovalCount=Math.max(approvalCount,selected.size);
  const approvalCost=approvalScope==="selected"?selectedApprovalCount:Math.max(selectedApprovalCount,20);
  useEffect(()=>{
    if(!onAmbientStateChange)return;
    let ambient={state:"idle",label:""};
    if(state==="approval")ambient={state:"approval",label:`Approval needed · ${approvalCost.toLocaleString()} credits`,detail:"Review enrichment scope",actionLabel:"Review"};
    else if(state==="clarification")ambient={state:"approval",label:"Savant needs your input",detail:"Answer one question to continue",actionLabel:"Continue"};
    else if(state==="working")ambient={state:"working",label:(activity||"Savant is working").replace(/…$/,""),detail:details.at(-1)||"Working in this workspace"};
    else if(state==="result"&&result?.action?.key==="review")ambient={state:"error",label:"1 contact needs review",detail:"Enrichment completed with one exception",actionLabel:"Review"};
    else if(state==="result"){
      const headline=result?.headline||"Task complete";
      const label=/research is complete/i.test(headline)?"Research complete · buying signals":/found 12 relevant leaders/i.test(headline)?"Discover updated · 12 leaders":/found 8 strong matches/i.test(headline)?"Discover updated · 8 matches":/enriched/i.test(headline)?"Discover updated · enrichment complete":"Savant task complete";
      ambient={state:"complete",label,detail:headline,actionLabel:"View"};
    }else if(state==="cancelled")ambient={state:"complete",label:"Savant stopped",detail:"Applied changes were kept",actionLabel:"View"};
    else if(suggestion){
      const message=suggestion.message||"Savant noticed an opportunity";
      const selectionMatch=message.match(/work across these ([\d,]+) (accounts|contacts)/i);
      ambient={state:"suggestion",label:selectionMatch?`I can research these ${selectionMatch[1]}`:message,detail:"Open to review",actionLabel:"Ask Savant"};
    }
    onAmbientStateChange(ambient);
  },[state,activity,details,result,suggestion,approvalCost,onAmbientStateChange]);
  return <aside className={`sh-savant-panel bui-savant${open?" is-open":""}${attention?" is-attention":""}`} aria-hidden={!open} inert={!open?true:undefined}>
    <header className="bui-savant-header"><div><SavantOrb state={orbState} size={34} label="Savant"/><span><strong>Savant</strong><small>Workspace assistant</small></span></div><nav aria-label="Savant controls"><button type="button" aria-label="Recent tasks" aria-pressed={view==="history"} onClick={()=>setView(value=>value==="history"?"operator":"history")}><History size={16}/></button><button type="button" aria-label="New task" onClick={()=>{reset();setView("operator")}}><Plus size={16}/></button><button type="button" aria-label="Close Savant" onClick={onClose}><X size={16}/></button></nav></header>
    {view==="history"?<div className="bui-history"><header><strong>Recent tasks</strong><button type="button" onClick={()=>{reset();setView("operator")}}><Plus size={13}/>New task</button></header>{history.map(item=><button type="button" key={item.id} onClick={()=>{const next=responseParts("The resulting Discover view is ready to continue.");setRequest(item.title);lastRequestRef.current=item.title;setTurns([{id:`user-${Date.now()}`,type:"user",text:item.title},{id:`assistant-${Date.now()+1}`,type:"assistant",result:next}]);setView("operator");setState("result");setResult(next)}}><span><strong>{item.title}</strong><small>{item.updated}</small></span><ChevronRight size={13}/></button>)}</div>:<>
      <div className="bui-conversation-shell"><div className="bui-conversation" ref={conversationRef} onScroll={onConversationScroll}><div className="bui-conversation-content" ref={conversationContentRef}>
        {state==="idle"&&turns.length===0&&!suggestion&&<SavantEmptyState context={context} onChoose={handleInstruction}/>}
        {turns.map(turn=>turn.type==="user"?<SavantUserMessage key={turn.id}>{turn.text}</SavantUserMessage>:turn.type==="context"?<p className="bui-context-event" key={turn.id}>{turn.text}</p>:turn.type==="decision"?<p className="bui-decision-resolved" key={turn.id}>{turn.text}</p>:<SavantStreamingResponse key={turn.id} result={turn.result} onAction={action} onFollowUp={handleInstruction} showFollowUps={state==="result"&&turn.id===turns.at(-1)?.id}/>) }
        {state==="working"&&<SavantThinking label={activity} details={details}/>}
        {state==="clarification"&&decisionFlow&&<SavantDecisionCard key={decisionFlow.id} questions={decisionFlow.questions} actionType="clarification" finalActionLabel="Search" onComplete={completeDecisionFlow} onCancel={()=>{setDecisionFlow(null);finish("Paused. I still need those details before I can continue.")}}/>}
        {state==="approval"&&<SavantDecisionCard key={`approval-${approvalCount}`} actionType="consequential" initialAnswers={{scope:approvalScope}} questions={[{id:"scope",q:`Enrich ${approvalCost.toLocaleString()} contacts?`,description:`Uses ${approvalCost.toLocaleString()} credits`,type:"radio",required:true,autoAdvance:false,options:[{value:"selected",label:"Selected rows",meta:selectedApprovalCount.toLocaleString()},{value:"all",label:"Current results",meta:Math.max(selectedApprovalCount,20).toLocaleString()}]}]} onAnswerChange={answers=>setApprovalScope(answers.scope||"selected")} onCancel={()=>finish("Cancelled. No credits were used and Discover was not changed.")} onComplete={answers=>{const scope=answers.scope||"selected";const count=scope==="all"?Math.max(selectedApprovalCount,20):selectedApprovalCount;setTurns(items=>[...items,{id:`resolved-${Date.now()}`,type:"decision",text:`Enrichment approved · ${count.toLocaleString()} contacts ✓`}]);runEnrich(count)}} finalActionLabel="Continue"/>}
        {suggestion&&state!=="working"&&<SavantSuggestion action={suggestion.actionLabel||"Ask Savant"} onAccept={acceptSuggestion} onDismiss={dismissSuggestion}>{suggestion.message}</SavantSuggestion>}
      </div></div>{showJumpToLatest&&<Button type="button" variant="secondary" size="sm" className="bui-jump-latest" onClick={()=>scrollToLatest("auto")}>Jump to latest <ArrowUp size={13}/></Button>}</div>
      <BeautifulPromptBar context={context} onSend={handleInstruction} busy={busy} onStop={stop} prefill={prefill} attention={attention} resetVersion={composerResetVersion} beam theme={theme}/>
    </>}
  </aside>;
}
