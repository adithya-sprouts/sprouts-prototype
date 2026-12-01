import { SavantError, assertPlan, clone, contextKey, isRecord, normalizeEvent, publicError, validId, validateContext } from './protocol.js';

/** Provider adapters own networking and authorization. This controller owns UI task lifetimes. */
export function createSavantController({ provider, context, onEvent = () => {}, onError = () => {} }) {
  if (!provider || typeof provider.submit !== 'function') throw new TypeError('A provider.submit implementation is required.');
  let scope = clone(validateContext(context)), activeChat = null, disposed = false, voiceSession = null;
  const operations = new Map(), plans = new Map(), completedUtterances = new Set(), voiceContexts = new Set();
  const unique = () => globalThis.crypto?.randomUUID?.() || `savant-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const diagnostic = error => { try { onError(error); } catch {} };
  function notify(event) { try { onEvent(event); } catch (error) { diagnostic(error); } }
  function alive() { if (disposed) throw new SavantError('DISPOSED', 'This Savant panel has been closed.'); }
  function stopOperation(op, reason) {
    if (!op || op.controller.signal.aborted) return;
    op.controller.abort(reason); operations.delete(op.taskId);
    notify({ type: 'cancelled', chatId: op.chatId, taskId: op.taskId, sequence: ++op.sequence, reason });
  }
  function cancel(chatId = activeChat, reason = 'stopped') {
    for (const op of operations.values()) if (!chatId || op.chatId === chatId) stopOperation(op, reason);
    for (const [id, plan] of plans) if (!chatId || plan.chatId === chatId) plans.delete(id);
    if (voiceSession && (!chatId || voiceSession.chatId === chatId)) {
      stopOperation(voiceSession, reason); voiceSession = null; completedUtterances.clear(); voiceContexts.clear();
    }
  }
  function activate(chatId) {
    alive(); if (!validId(chatId)) throw new TypeError('A chatId is required.');
    if (activeChat !== chatId) { cancel(activeChat, 'chat-changed'); activeChat = chatId; }
  }
  function setContext(next) {
    alive(); const changed = contextKey(next) !== contextKey(scope);
    if (changed) cancel(null, 'context-changed');
    scope = clone(next); return changed;
  }
  function valid(op) { return !disposed && !op.controller.signal.aborted && activeChat === op.chatId && contextKey(scope) === op.scopeKey && operations.get(op.taskId) === op; }
  function createOperation(chatId, lane, start = true) {
    activate(chatId);
    if (lane === 'main') for (const op of operations.values()) if (op.lane === lane) stopOperation(op, 'replaced');
    const op = { taskId: unique(), chatId, lane, sequence: 0, controller: new AbortController(), context: clone(scope), scopeKey: contextKey(scope), terminal: false };
    operations.set(op.taskId, op);
    if (start) notify({ type: 'task-start', chatId, taskId: op.taskId, sequence: ++op.sequence, lane });
    return op;
  }
  function emit(op, raw) {
    if (!valid(op) || op.terminal) return false;
    const event = normalizeEvent(raw);
    if (event.type === 'plan') {
      const old = plans.get(event.plan.id);
      if (old && event.plan.revision <= old.plan.revision) throw new SavantError('STALE_PLAN', 'The plan changed. Ask Savant for the latest version.');
      plans.set(event.plan.id, { plan: clone(event.plan), chatId: op.chatId, scopeKey: op.scopeKey, approved: false });
    }
    if (event.type === 'transcript' && event.final) {
      if (completedUtterances.has(event.utteranceId)) return false;
      completedUtterances.add(event.utteranceId);
    }
    // Voice has several turns within one recording session. Completing an answer
    // must not prevent the next transcript or mute acknowledgement from arriving.
    if (op.lane !== 'voice' && (event.type === 'complete' || event.type === 'error')) op.terminal = true;
    notify({ ...event, chatId: op.chatId, taskId: op.taskId, sequence: ++op.sequence });
    return true;
  }
  function invocation(op) { return { chatId: op.chatId, taskId: op.taskId, context: clone(op.context), signal: op.controller.signal, emit: event => emit(op, event) }; }
  async function consume(op, value) {
    if (value && typeof value[Symbol.asyncIterator] === 'function') {
      for await (const event of value) { if (!valid(op)) break; emit(op, event); }
      return undefined;
    }
    const result = await value;
    if (!valid(op)) return undefined;
    if (result && typeof result[Symbol.asyncIterator] === 'function') return consume(op, result);
    if (isRecord(result) && typeof result.type === 'string') emit(op, result);
    else if (isRecord(result) && typeof result.text === 'string') emit(op, { type: 'message', message: { ...result, id: result.id || unique() } });
    return result;
  }
  async function run(chatId, method, payload, lane = 'main') {
    alive();
    if (typeof provider[method] !== 'function') throw new SavantError('NOT_CONFIGURED', 'This action has not been connected yet.');
    const op = createOperation(chatId, lane);
    try {
      const result = await consume(op, provider[method](payload, invocation(op)));
      if (!valid(op)) return { taskId: op.taskId, cancelled: true };
      if (!op.terminal) emit(op, { type: 'complete' });
      return { taskId: op.taskId, result: result === undefined ? undefined : clone(result) };
    } catch (error) {
      if (!valid(op)) return { taskId: op.taskId, cancelled: true };
      diagnostic(error); const safe = publicError(error);
      if (!op.terminal) emit(op, { type: 'error', ...safe });
      throw new SavantError(safe.code, safe.message);
    } finally { operations.delete(op.taskId); }
  }
  function submit(chatId, payload) {
    if (!isRecord(payload) || typeof payload.text !== 'string' || (!payload.text.trim() && !payload.files?.length)) throw new SavantError('EMPTY_MESSAGE', 'Write a message or add a file before sending.');
    for (const [id, plan] of plans) if (plan.chatId === chatId) plans.delete(id);
    return run(chatId, 'submit', clone(payload));
  }
  function approvePlan(chatId, payload) {
    alive(); activate(chatId); assertPlan(payload);
    const stored = plans.get(payload.id);
    if (!stored || stored.chatId !== chatId || stored.scopeKey !== contextKey(scope) || stored.approved || stored.plan.revision !== payload.revision) throw new SavantError('STALE_PLAN', 'This plan is no longer current. Ask Savant for a new plan.');
    const before = new Set(stored.plan.steps.map(step => step.id));
    if (before.size !== payload.steps.length || payload.steps.some(step => !before.has(step.id))) throw new SavantError('INVALID_PLAN', 'The plan steps changed. Ask Savant to revise the plan first.');
    if (typeof provider.approvePlan !== 'function') throw new SavantError('NOT_CONFIGURED', 'Plan execution has not been connected yet.');
    stored.approved = true;
    // Preserve edits and order exactly. The server must reauthorize this scope/revision.
    return run(chatId, 'approvePlan', clone(payload));
  }
  function action(chatId, payload) {
    if (!isRecord(payload) || !validId(payload.name)) throw new SavantError('INVALID_ACTION', 'This action is not available.');
    return run(chatId, 'action', clone(payload), payload.background === true ? 'action' : 'main');
  }
  async function upload(chatId, payload) {
    if (!isRecord(payload) || !payload.file || typeof payload.file.name !== 'string' || typeof payload.file.arrayBuffer !== 'function' || !Number.isFinite(payload.file.size)) throw new SavantError('INVALID_FILE', 'Choose a file to upload.');
    const response = await run(chatId, 'upload', payload, 'upload');
    if (response.cancelled) return response;
    const file = response.result;
    if (!isRecord(file) || !validId(file.id) || typeof file.name !== 'string' || !Number.isFinite(file.size) || typeof file.mimeType !== 'string') throw new SavantError('INVALID_UPLOAD', 'The file upload returned an incomplete attachment. Please try again.');
    return response;
  }
  async function voice(chatId, payload) {
    alive(); activate(chatId);
    if (typeof provider.voice !== 'function') throw new SavantError('NOT_CONFIGURED', 'Voice has not been connected yet.');
    if (!isRecord(payload) || !['start','mute','unmute','end','context'].includes(payload.command)) throw new SavantError('INVALID_VOICE_COMMAND', 'This voice action is not available.');
    if (payload.command === 'context') {
      const data = payload.context;
      const attachment = file => isRecord(file) && validId(file.id) && typeof file.name === 'string' && Number.isFinite(file.size) && file.size >= 0 && typeof file.mimeType === 'string';
      const knownTurn = validId(payload.utteranceId) && completedUtterances.has(payload.utteranceId) && !voiceContexts.has(payload.utteranceId);
      const validReply = data?.reply === undefined || (isRecord(data.reply) && validId(data.reply.messageId) && (data.reply.text === undefined || typeof data.reply.text === 'string'));
      if (!knownTurn || !isRecord(data) || !Array.isArray(data.files) || !data.files.every(attachment) || !validReply || (data.plan !== undefined && typeof data.plan !== 'boolean')) {
        throw new SavantError('INVALID_VOICE_CONTEXT', 'This voice turn needs its current attachments and reply context.');
      }
    }
    if (payload.command === 'start') {
      if (voiceSession) stopOperation(voiceSession, 'replaced');
      completedUtterances.clear(); voiceContexts.clear(); voiceSession = createOperation(chatId, 'voice');
    }
    const op = voiceSession;
    if (!op || !valid(op)) throw new SavantError('VOICE_NOT_STARTED', 'Start a voice conversation first.');
    if(payload.command==='context')voiceContexts.add(payload.utteranceId);
    try {
      const result = await provider.voice(clone(payload), invocation(op));
      if (!valid(op)) return { cancelled: true, taskId: op.taskId };
      if (payload.command === 'end') { emit(op, { type: 'voice-state', state: 'ended' }); stopOperation(op, 'voice-ended'); voiceSession = null; }
      return { taskId: op.taskId, result: result === undefined ? undefined : clone(result) };
    } catch (error) {
      if(payload.command==='context')voiceContexts.delete(payload.utteranceId);
      if (!valid(op)) return { cancelled: true, taskId: op.taskId };
      diagnostic(error); const safe = publicError(error);
      if (payload.command === 'start' || payload.command === 'end') { stopOperation(op, 'voice-error'); voiceSession = null; }
      throw new SavantError(safe.code, safe.message);
    }
  }
  function dispose() { if (disposed) return; cancel(null, 'disposed'); disposed = true; plans.clear(); }
  return { submit, approvePlan, action, upload, voice, activate, cancel, setContext, dispose,
    getContext: () => clone(scope), getActiveChat: () => activeChat,
    capabilities: Object.freeze({ memory: provider.capabilities?.memory === true && typeof provider.action === 'function', history: provider.capabilities?.history === true && typeof provider.action === 'function', skills: provider.capabilities?.skills === true && typeof provider.action === 'function', computerUse: provider.capabilities?.computerUse === true && typeof provider.action === 'function', plans: typeof provider.approvePlan === 'function', actions: typeof provider.action === 'function', uploads: typeof provider.upload === 'function', voice: typeof provider.voice === 'function' }) };
}
