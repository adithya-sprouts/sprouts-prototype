import { createSavantController } from './controller.js';
import { envelope, validEnvelope, validId, METHODS, THEMES, SavantError, publicError } from './protocol.js';
export { createSavantController } from './controller.js';
export { createFrameClient } from './frame-client.js';
export { SavantError, CHANNEL, VERSION } from './protocol.js';

/** Attach to a dedicated, same-origin live panel. Never attach to the demo entry. */
export function attachSavant(frame, options) {
  const hostWindow = options.window || window;
  if (!frame?.contentWindow || !options.panelUrl) throw new TypeError('A mounted iframe and panelUrl are required.');
  const url = new URL(options.panelUrl, hostWindow.location.href);
  if (url.origin !== hostWindow.location.origin) throw new TypeError('Serve the Savant UI from the same origin as your application.');
  const nonce = hostWindow.crypto.randomUUID();
  url.searchParams.set('savantChannel', nonce); url.searchParams.set('savantParentOrigin', url.origin);
  let ready = false, disposed = false, theme = THEMES.has(options.theme) ? options.theme : 'light', activeRequest = null, loadedOnce = false;
  const requests = new Map(), taskRequests = new Map(), seenRequests = new Set();
  const diagnostic = error => { try { options.onError?.(error); } catch {} };
  const post = (type, data) => { if (!disposed) frame.contentWindow.postMessage(envelope(nonce, type, data), url.origin); };
  function reply(requestId, data) {
    if (!requests.has(requestId)) return;
    for (const [taskId, owner] of taskRequests) if (owner === requestId) taskRequests.delete(taskId);
    requests.delete(requestId); post('response', { requestId, ...data });
  }
  const controller = createSavantController({ provider: options.provider, context: options.context, onError: diagnostic,
    onEvent(event) {
      if (event.type === 'task-start' && activeRequest) taskRequests.set(event.taskId, activeRequest);
      post('event', { event });
      if (event.type === 'cancelled') { const requestId = taskRequests.get(event.taskId); if (requestId) reply(requestId, { error: { code: 'CANCELLED', message: 'The request was cancelled.' } }); }
      if (event.type === 'cancelled') taskRequests.delete(event.taskId);
      try { options.onEvent?.(event); } catch (error) { diagnostic(error); }
    }
  });
  const init = () => post('init', { context: controller.getContext(), theme, capabilities: controller.capabilities });
  async function message(event) {
    if (disposed || event.source !== frame.contentWindow || event.origin !== url.origin || !validEnvelope(event.data, nonce)) return;
    const data = event.data;
    if (data.type === 'ready') { ready = true; init(); try { options.onReady?.(); } catch (error) { diagnostic(error); } return; }
    if (!ready || data.type !== 'request' || !METHODS.has(data.method) || !validId(data.requestId) || !validId(data.chatId) || seenRequests.has(data.requestId)) return;
    // Bounded replay history per mounted frame; reject older packets before accepting another.
    if (seenRequests.size >= 10000) { post('response', { requestId: data.requestId, error: { code: 'SESSION_LIMIT', message: 'Reopen Savant to continue.' } }); return; }
    seenRequests.add(data.requestId); requests.set(data.requestId, data.chatId); activeRequest = data.requestId;
    try {
      let promise;
      if (data.method === 'cancel') { controller.cancel(data.chatId); promise = undefined; }
      else if (data.method === 'activate') { controller.activate(data.chatId); promise = undefined; }
      else promise = controller[{'approve-plan':'approvePlan'}[data.method] || data.method](data.chatId, data.payload);
      activeRequest = null;
      const result = await promise;
      if (result?.cancelled) reply(data.requestId, { error: { code: 'CANCELLED', message: 'The request was cancelled.' } });
      else reply(data.requestId, { result: result?.result });
    } catch (error) { activeRequest = null; diagnostic(error); reply(data.requestId, { error: publicError(error) }); }
  }
  function loaded() {
    // Reload is a new UI lifetime. Aborting here also stops recording/provider streams.
    ready = false;
    if (loadedOnce) controller.cancel(null, 'frame-reloaded');
    loadedOnce = true; post('probe');
  }
  hostWindow.addEventListener('message', message); frame.addEventListener('load', loaded);
  frame.title = options.title || 'Savant'; frame.referrerPolicy = 'same-origin';
  frame.setAttribute('allow', 'microphone; clipboard-write'); frame.src = url.href;
  const api = {
    frame, controller,
    setContext(value) { controller.setContext(value); if (ready) init(); },
    setTheme(value) { if (!THEMES.has(value)) throw new TypeError('Theme must be light, dark or system.'); theme = value; if (ready) init(); },
    cancel() { controller.cancel(); },
    dispose() {
      if (disposed) return;
      controller.dispose(); disposed = true; ready = false;
      hostWindow.removeEventListener('message', message); frame.removeEventListener('load', loaded);
      requests.clear(); taskRequests.clear(); seenRequests.clear();
      frame.src = 'about:blank';
    }
  };
  return api;
}
export function mountSavant(options) {
  if (!options.container?.appendChild) throw new TypeError('A container element is required.');
  const frame = options.container.ownerDocument.createElement('iframe');
  frame.style.cssText = 'display:block;width:100%;height:100%;min-width:0;border:0;';
  options.container.appendChild(frame);
  let api;
  try { api = attachSavant(frame, options); }
  catch (error) { frame.remove(); throw error; }
  const dispose = api.dispose;
  return { ...api, dispose() { dispose(); frame.remove(); } };
}
