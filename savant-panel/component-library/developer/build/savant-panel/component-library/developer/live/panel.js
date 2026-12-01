/** Connect the approved UI to a provider. This file does not invent answers or run workspace actions. */
import { createFrameClient } from '../sdk/frame-client.js';
import { createLiveVoiceSessionFactory } from '../sdk/voice-session.js';
import { createLiveMemory } from './memory.js';
const w = window, $ = selector => document.querySelector(selector);
let initialized = false, queuedInit, contextKey = '', activeChat = '', generation = 0;
let mainTask = null, streamId = null, streamPromise = null, lastRequest = null;
const tasks = new Map(), pages = new Map(), pendingEvents = [];
const current = () => w.SavantChat?.getCurrent();
const status = text => { const node = $('#input-status'); if(node) node.textContent = text; };
const bridge = w.SavantLiveBridge = {
  capabilities: {}, context: null,
  request(method, chatId, payload) { return client.request(method, chatId || current()?.id, payload); },
  error(error) { if(error?.name !== 'AbortError') status(error?.publicMessage || error?.message || 'This action could not finish. Try again.'); }
};
const client = createFrameClient({ onInit(data) { queuedInit = data; if(initialized) init(data); }, onEvent(event) { if(initialized) receive(event); else pendingEvents.push(event); } });
w.SavantVoiceSession = createLiveVoiceSessionFactory({
  request: (payload, chatId) => bridge.request('voice', chatId, payload), getChatId: () => current()?.id, onError: bridge.error
});
w.SavantLiveMemory = createLiveMemory({ request: bridge.request, getChatId: () => current()?.id, getCapabilities: () => bridge.capabilities });
function theme(value) { document.documentElement.dataset.theme = value === 'system' ? matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light' : value; }
function init(data) {
  const key = JSON.stringify([data.context.workspaceId, data.context.pageId]);
  const changed = bridge.context && (contextKey !== key || bridge.context.revision !== data.context.revision);
  bridge.capabilities = data.capabilities; bridge.context = data.context; theme(data.theme);
  if(changed) { generation++; mainTask = streamId = null; w.SavantActivity?.cancel({preservePartial:true}); w.SavantChat.setWorking(false); w.SavantInlineVoice?.end(true); w.SavantLiveMemory.reset(); }
  if(contextKey !== key) {
    if(contextKey && current()) pages.set(contextKey, current().id);
    const chatId = pages.get(key) || (contextKey ? w.SavantChat.create() : current().id);
    contextKey = key; pages.set(key, chatId); if(current().id !== chatId) w.SavantChat.load(chatId);
  }
  if(changed) for(const message of current().messages) if(message.widget?.status === 'pending') Object.assign(message.widget,{status:'superseded',outcome:'The page context changed. Ask Savant to review this again.'});
  w.SavantChat.render(); activate(); syncCapabilities();
}
function activate() {
  const chat = current(); if(!chat || !client.ready || activeChat === chat.id) return;
  generation++; mainTask = streamId = null; activeChat = chat.id;
  pages.set(contextKey, chat.id); bridge.request('activate', chat.id).catch(bridge.error);
}
function syncCapabilities() {
  const c = bridge.capabilities;
  for(const [selector, enabled, label] of [
    ['[data-input-mode="Voice mode"]',c.voice,'Voice is not connected'],
    ['[data-input-mode="Plan first"]',c.plans,'Plan execution is not connected'],
    ['[data-input-mode="Dictation"]',false,'Dictation needs a speech provider']
  ]) { const node=$(selector); if(node) { node.disabled=!enabled; if(!enabled) node.dataset.tooltip=label; } }
}
function errorMessage(error) {
  if(error?.name === 'AbortError') return;
  bridge.error(error); w.SavantChat.setWorking(false);
  if(current()?.messages.at(-1)?.widget?.type==='retry'&&current().messages.at(-1).text===(error.publicMessage||error.message))return;
  w.SavantChat.append({role:'assistant',text:error?.publicMessage||error?.message||'The request could not finish. Please try again.',widget:{type:'retry',status:'pending',label:'Try again',isError:true}});
}
async function submit({chatId,message}) {
  const ticket=++generation; lastRequest={chatId,message};
  for(const m of current().messages) if(m.widget?.status==='pending') Object.assign(m.widget,{status:'superseded',outcome:'Replaced by your new request.'});
  try {
    if(!client.ready) throw new Error('Savant is still connecting. Try again in a moment.');
    await bridge.request('cancel',chatId,{reason:'replaced'});
    if(ticket!==generation||current().id!==chatId)return;
    const files=[];
    if(message.files?.length) {
      if(!bridge.capabilities.uploads) throw new Error('File uploads have not been connected. Your attachments are kept with this message.');
      w.SavantChat.setWorking(true,'Uploading files…');
      for(const file of message.files) {
        if(!file.blob) throw new Error('Choose a local file. Preview attachments cannot be sent to the service.');
        const result=await bridge.request('upload',chatId,{file:file.blob,attachmentId:file.id});
        if(ticket!==generation||current().id!==chatId)return; files.push(result);
      }
    }
    await bridge.request('submit',chatId,{text:message.text||'',files,plan:!!message.plan,reply:message.reply ? {messageId:message.reply.id,text:message.reply.text} : undefined,skill:message.skill||undefined});
  } catch(error) { if(ticket===generation&&current()?.id===chatId&&error?.name!=='AbortError') errorMessage(error); }
}
function getMessage(id) { return current()?.messages.find(m=>m.id===id); }
function finishStream() { if(streamId) w.SavantActivity?.finishLive(streamId); return streamPromise || Promise.resolve(); }
function receive(event) {
  if(event.chatId!==current()?.id)return;
  w.SavantVoiceSession.accept(event);
  if(event.type==='task-start') {
    tasks.set(event.taskId,event.lane);
    if(event.lane==='main') { mainTask=event.taskId; streamId=null;streamPromise=null;w.SavantChat.setWorking(true,'Thinking…'); }
    return;
  }
  const lane=tasks.get(event.taskId);
  if(['complete','error','cancelled'].includes(event.type))tasks.delete(event.taskId);
  if(lane==='upload'||lane==='action')return;
  if(lane!=='voice'&&event.taskId!==mainTask)return;
  if(event.type==='activity') {
    if(streamId)return; w.SavantActivity.start({label:event.label,steps:event.steps}); w.SavantActivity.phase(event.label);
  } else if(event.type==='text-delta') {
    let message=getMessage(event.messageId);
    if(!message) { w.SavantActivity.finish(); message={id:event.messageId,role:'assistant',text:event.text};w.SavantChat.append(message); }
    else message.text+=event.text;
    streamId=event.messageId;
    streamPromise=w.SavantActivity.appendLiveChunk(event.messageId,event.text);
  } else if(event.type==='message') {
    finishStream(); const old=getMessage(event.message.id);
    if(old) Object.assign(old,{text:event.message.text,liveSources:event.message.sources,liveFollowups:event.message.followups});
    else {w.SavantChat.append({role:'assistant',...event.message,liveSources:event.message.sources,liveFollowups:event.message.followups});streamId=event.message.id;streamPromise=w.SavantActivity.stream(event.message.id,event.message.text);}
  } else if(event.type==='plan') {
    w.SavantChat.setWorking(false);
    w.SavantChat.append({role:'assistant',text:'',widget:{type:'plan',status:'pending',title:event.plan.title,steps:event.plan.steps.map(s=>s.text),planStepIds:event.plan.steps.map(s=>s.id),serverPlan:event.plan,planRevision:0,actionLabel:'Start plan'}});
  } else if(event.type==='question') {
    w.SavantChat.setWorking(false);
    w.SavantChat.append({role:'assistant',text:'',widget:{type:'question',status:'pending',title:event.question.title,options:event.question.options.map(o=>o.label),serverQuestion:event.question}});
  } else if(event.type==='complete') {
    const owner=event.taskId;
    finishStream().then(()=>{if(current()?.id!==event.chatId||(lane!=='voice'&&mainTask!==owner))return;
      const last=current().messages.at(-1);
      if(last?.role==='assistant'&&last.liveFollowups?.length)last.widget={type:'followups',items:last.liveFollowups.filter(i=>typeof i.label==='string').map((i,n)=>({label:i.label,action:'live-followup-'+n,prompt:i.prompt||i.label}))};
      w.SavantChat.setWorking(false); mainTask=null;streamId=null;renderSources();
    });
  } else if(event.type==='cancelled') {
    w.SavantActivity.cancel({preservePartial:true});w.SavantChat.setWorking(false);mainTask=streamId=null;
  } else if(event.type==='error') { mainTask=null;w.SavantActivity.cancel({preservePartial:true});errorMessage({message:event.message}); }
}
function renderSources() {
  // Treat citations as data. Never insert provider HTML or allow script URLs.
  for(const message of current()?.messages||[]) {
    const row=[...document.querySelectorAll('[data-message-id]')].find(n=>n.dataset.messageId===message.id);
    if(!row||row.querySelector('[data-live-sources]')||!message.liveSources?.length)continue;
    const group=document.createElement('div');group.className='studio-sources';group.dataset.liveSources='';
    for(const source of message.liveSources) {try {const url=new URL(source.url);if(!['https:','http:'].includes(url.protocol))continue;const a=document.createElement('a');a.className='studio-source-chip';a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent=source.title||url.hostname;group.append(a);}catch{}}
    if(group.childNodes.length)row.append(group);
  }
}
async function action(ctx,name,data,background=false) {
  const ticket=generation,chatId=ctx.chat.id;
  try { const result=await bridge.request('action',chatId,{name,data,background});if(ticket!==generation||current()?.id!==chatId)return;
    if(ctx.widget?.status==='pending') {Object.assign(ctx.widget,{status:'resolved',outcome:result?.outcome||'Response received.'});w.SavantChat.render();}
    return result;
  }catch(error){if(ticket===generation)bridge.error(error);}
}
w.SavantLiveHooks={
  submit,
  async voiceContext(utteranceId,context) {
    const chatId=current()?.id,ticket=generation;
    try {
      const files=[];
      for(const file of context.files||[]) {
        if(!file.blob)throw new Error('Choose a local file for this voice turn.');
        files.push(await bridge.request('upload',chatId,{file:file.blob,attachmentId:file.id}));
        if(ticket!==generation||current()?.id!==chatId)return;
      }
      await bridge.request('voice',chatId,{command:'context',utteranceId,context:{files,reply:context.reply?{messageId:context.reply.id,text:context.reply.text}:undefined,skill:context.skill||undefined,plan:!!context.plan}});
    } catch(error) {
      if(ticket!==generation||current()?.id!==chatId||error.name==='AbortError')return;
      bridge.error(error);w.SavantComposer.setBusy(false);
      w.SavantChat.append({role:'assistant',text:'The files for this voice turn could not be sent. Your attachments are kept with the message.',widget:{type:'retry',status:'pending',label:'Retry voice context',isError:true},voiceRetry:{utteranceId,context}});
      bridge.request('voice',chatId,{command:'mute'}).catch(bridge.error);
    }
  },
  async question(ctx,answers) { return action(ctx,'question.answer',{question:ctx.widget.serverQuestion,answers}); },
  confirm(ctx,name) {return action(ctx,'list.save',{messageId:ctx.message.id,name});},
  execute(chatId,intent) {return bridge.request('action',chatId,{name:intent.kind,data:intent}).catch(bridge.error);}
};
document.addEventListener('savant-studio-submit',event=>{event.stopImmediatePropagation();submit(event.detail);},true);
document.addEventListener('savant-stop-request',()=>{generation++;bridge.request('cancel',current()?.id,{reason:'stopped'}).catch(bridge.error);},true);
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-studio-action],[data-response-action]');if(!button)return;
  const name=button.dataset.studioAction||button.dataset.responseAction;
  if(['edit-plan','save-plan','cancel-plan-edit','question-previous','question-skip','copy'].includes(name))return;
  event.preventDefault();event.stopImmediatePropagation();
  const row=button.closest('[data-message-id]'),message=getMessage(row?.dataset.messageId);if(!message)return;
  const ctx={chat:current(),message,widget:message.widget};
  if(current().messages.at(-1)?.id!==message.id)return;
  if(name==='start-plan') {
    if(ctx.widget.status!=='pending'||mainTask)return;
    const plan={...ctx.widget.serverPlan,steps:ctx.widget.steps.map((text,i)=>({id:ctx.widget.planStepIds[i],text}))};
    Object.assign(ctx.widget,{status:'resolved',outcome:'Plan approved.'});w.SavantChat.render();
    bridge.request('approve-plan',ctx.chat.id,plan).catch(error=>{bridge.error(error);Object.assign(ctx.widget,{status:'superseded',outcome:error.publicMessage||error.message});w.SavantChat.render();});
  } else if(name==='decline') {Object.assign(ctx.widget,{status:'declined',outcome:'Canceled. No action was started.'});w.SavantChat.render();}
  else if(name.startsWith('live-followup-')){const item=ctx.widget.items.find(i=>i.action===name);if(item)w.SavantChat.submit({text:item.prompt});}
  else if(name==='retry'&&message.voiceRetry)w.SavantLiveHooks.voiceContext(message.voiceRetry.utteranceId,message.voiceRetry.context);
  else if(name==='retry'&&button.dataset.studioAction&&lastRequest)submit(lastRequest);
  else if(name==='up'||name==='down') {action(ctx,'response.feedback',{messageId:message.id,value:message.feedback===name?null:name},true).then(result=>{if(result!==undefined){message.feedback=message.feedback===name?null:name;w.SavantChat.render();}});}
  else action(ctx,name==='retry'?'response.regenerate':name,{messageId:message.id});
},true);
function boot() {
  initialized=true;$('#topbar-component')?.addEventListener('savant-chat-render',()=>{activate();renderSources();});
  if(queuedInit)init(queuedInit);for(const event of pendingEvents.splice(0))receive(event);
  if(!client.ready)status('Open this panel through mountSavant to connect it to your application.');
}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot,{once:true}):boot();
window.addEventListener('pagehide',()=>{w.SavantVoiceSession.dispose();client.dispose();});
