import { envelope, validEnvelope, validId, METHODS } from './protocol.js';
/** Used by live-panel.html. Do not duplicate this transport in the product UI. */
export function createFrameClient({ window: frameWindow = window, onInit = () => {}, onEvent = () => {} } = {}) {
  const params = new URL(frameWindow.location.href).searchParams;
  const nonce = params.get('savantChannel'), origin = params.get('savantParentOrigin');
  if (!validId(nonce) || origin !== frameWindow.location.origin || frameWindow.parent === frameWindow) throw new Error('Mount the live panel with mountSavant().');
  const pending = new Map(), sequences = new Map(); let ready = false, disposed = false;
  const send = (type, data) => frameWindow.parent.postMessage(envelope(nonce, type, data), origin);
  function failure(error) { const result = new Error(error?.message || 'The request failed.'); result.name = error?.code === 'CANCELLED' ? 'AbortError' : 'SavantError'; result.code = error?.code; return result; }
  function message(event) {
    if (disposed || event.source !== frameWindow.parent || event.origin !== origin || !validEnvelope(event.data, nonce)) return;
    const data = event.data;
    if (data.type === 'probe') { send('ready'); return; }
    if (data.type === 'init') { ready = true; onInit(data); return; }
    if (!ready) return;
    if (data.type === 'response') {
      const call = pending.get(data.requestId); if (!call) return;
      pending.delete(data.requestId); if (data.error) call.reject(failure(data.error)); else call.resolve(data.result); return;
    }
    if (data.type === 'event') {
      const value = data.event;
      if (!value || !validId(value.taskId) || !validId(value.chatId) || !Number.isSafeInteger(value.sequence) || value.sequence <= (sequences.get(value.taskId) || 0)) return;
      sequences.set(value.taskId, value.sequence); onEvent(value);
    }
  }
  frameWindow.addEventListener('message', message);
  send('ready');
  return {
    get ready() { return ready; },
    request(method, chatId, payload = {}) {
      if (disposed || !ready) return Promise.reject(failure({code:'NOT_READY',message:'Savant is still connecting.'}));
      if (!METHODS.has(method) || !validId(chatId)) return Promise.reject(new TypeError('A supported method and chatId are required.'));
      const requestId = frameWindow.crypto.randomUUID();
      return new Promise((resolve, reject) => { pending.set(requestId, { resolve, reject }); send('request', { requestId, method, chatId, payload }); });
    },
    dispose() { if (disposed) return; disposed = true; frameWindow.removeEventListener('message', message); for (const call of pending.values()) call.reject(failure({code:'CANCELLED',message:'The panel was closed.'})); pending.clear(); sequences.clear(); }
  };
}
