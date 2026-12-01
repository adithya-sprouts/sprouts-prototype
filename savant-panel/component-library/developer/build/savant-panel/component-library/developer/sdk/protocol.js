/** The frame protocol carries data, never HTML, scripts or credentials. */
export const CHANNEL = 'savant.ui';
export const VERSION = 1;
export const METHODS = new Set(['submit', 'approve-plan', 'action', 'upload', 'voice', 'cancel', 'activate']);
export const THEMES = new Set(['light', 'dark', 'system']);
export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const validId = value => typeof value === 'string' && value.length > 0 && value.length <= 240;
export const clone = value => typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
export function contextKey(context) {
  validateContext(context);
  return JSON.stringify([context.workspaceId, context.pageId, context.revision]);
}
export function validateContext(context) {
  if (!isRecord(context) || !validId(context.workspaceId) || !validId(context.pageId) || !['string', 'number'].includes(typeof context.revision)) {
    throw new TypeError('context needs workspaceId, pageId and revision. Change revision when the visible scope changes.');
  }
  return context;
}
export function validEnvelope(data, nonce) {
  return isRecord(data) && data.channel === CHANNEL && data.version === VERSION && data.nonce === nonce && typeof data.type === 'string';
}
export function envelope(nonce, type, data = {}) {
  return { channel: CHANNEL, version: VERSION, nonce, type, ...data };
}
export class SavantError extends Error {
  constructor(code, publicMessage, cause) {
    super(publicMessage, cause ? { cause } : undefined);
    this.name = 'SavantError'; this.code = code; this.publicMessage = publicMessage;
  }
}
export function publicError(error) {
  return error instanceof SavantError
    ? { code: error.code, message: error.publicMessage }
    : { code: 'PROVIDER_ERROR', message: 'Savant could not finish that request. Please try again.' };
}
export function assertPlan(plan) {
  if (!isRecord(plan) || !validId(plan.id) || !Number.isSafeInteger(plan.revision) || plan.revision < 0 || typeof plan.title !== 'string' || !Array.isArray(plan.steps) || !plan.steps.length || plan.steps.length > 100) throw new SavantError('INVALID_PLAN', 'The plan is incomplete. Ask Savant for a new plan.');
  const ids = new Set();
  for (const step of plan.steps) {
    if (!isRecord(step) || !validId(step.id) || ids.has(step.id) || typeof step.text !== 'string' || !step.text.trim() || step.text.length > 4000) throw new SavantError('INVALID_PLAN', 'Every plan step needs a unique ID and clear instructions.');
    ids.add(step.id);
  }
  return plan;
}
export function normalizeEvent(event) {
  if (!isRecord(event)) throw new SavantError('INVALID_RESPONSE', 'Savant returned an unreadable response.');
  switch (event.type) {
    case 'text-delta':
      if (!validId(event.messageId) || typeof event.text !== 'string') break;
      return { type: event.type, messageId: event.messageId, text: event.text };
    case 'message': {
      const m = event.message;
      if (!isRecord(m) || !validId(m.id) || typeof m.text !== 'string') break;
      // Only supported, data-only message fields cross this boundary.
      const sources = Array.isArray(m.sources) ? m.sources.filter(s => isRecord(s) && typeof s.url === 'string' && typeof s.title === 'string').map(s => ({url:s.url,title:s.title})) : undefined;
      const followups = Array.isArray(m.followups) ? m.followups.filter(s => isRecord(s) && typeof s.label === 'string').map(s => ({label:s.label,prompt:typeof s.prompt === 'string'?s.prompt:s.label})) : undefined;
      return { type: 'message', message: { id: m.id, text: m.text, ...(sources ? { sources } : {}), ...(followups ? { followups } : {}) } };
    }
    case 'activity':
      if (typeof event.label !== 'string') break;
      return { type: event.type, label: event.label, ...(Array.isArray(event.steps) ? { steps: event.steps.filter(s => typeof s === 'string') } : {}) };
    case 'plan': return { type: event.type, plan: clone(assertPlan(event.plan)) };
    case 'question': {
      if (!isRecord(event.question) || !validId(event.question.id) || typeof event.question.title !== 'string' || !Array.isArray(event.question.options)) break;
      const q=event.question, ids=new Set();
      if (!q.options.length || q.options.length>100 || q.options.some(o=>!isRecord(o)||!validId(o.id)||typeof o.label!=='string'||!o.label.trim()||ids.has(o.id)||(ids.add(o.id),false))) break;
      return { type: event.type, question: {id:q.id,title:q.title,options:q.options.map(o=>({id:o.id,label:o.label}))} };
    }
    case 'voice-state':
      if (!['connecting','listening','muted','thinking','speaking','ended'].includes(event.state)) break;
      return { type: event.type, state: event.state };
    case 'transcript':
      if (typeof event.text !== 'string' || !validId(event.utteranceId)) break;
      return { type: event.type, text: event.text, utteranceId: event.utteranceId, final: event.final === true };
    case 'complete': return { type: event.type };
    case 'error':
      if (typeof event.message !== 'string') break;
      return { type: event.type, code: typeof event.code === 'string' ? event.code : 'REQUEST_FAILED', message: event.message };
  }
  throw new SavantError('INVALID_RESPONSE', 'Savant returned an unsupported response.');
}
