(() => {
  // savant-panel/component-library/developer/sdk/protocol.js
  var CHANNEL = "savant.ui";
  var VERSION = 1;
  var METHODS = /* @__PURE__ */ new Set(["submit", "approve-plan", "action", "upload", "voice", "cancel", "activate"]);
  var isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  var validId = (value) => typeof value === "string" && value.length > 0 && value.length <= 240;
  function validEnvelope(data, nonce) {
    return isRecord(data) && data.channel === CHANNEL && data.version === VERSION && data.nonce === nonce && typeof data.type === "string";
  }
  function envelope(nonce, type, data = {}) {
    return { channel: CHANNEL, version: VERSION, nonce, type, ...data };
  }

  // savant-panel/component-library/developer/sdk/frame-client.js
  function createFrameClient({ window: frameWindow = window, onInit = () => {
  }, onEvent = () => {
  } } = {}) {
    const params = new URL(frameWindow.location.href).searchParams;
    const nonce = params.get("savantChannel"), origin = params.get("savantParentOrigin");
    if (!validId(nonce) || origin !== frameWindow.location.origin || frameWindow.parent === frameWindow) throw new Error("Mount the live panel with mountSavant().");
    const pending = /* @__PURE__ */ new Map(), sequences = /* @__PURE__ */ new Map();
    let ready = false, disposed = false;
    const send = (type, data) => frameWindow.parent.postMessage(envelope(nonce, type, data), origin);
    function failure(error) {
      const result = new Error(error?.message || "The request failed.");
      result.name = error?.code === "CANCELLED" ? "AbortError" : "SavantError";
      result.code = error?.code;
      return result;
    }
    function message(event) {
      if (disposed || event.source !== frameWindow.parent || event.origin !== origin || !validEnvelope(event.data, nonce)) return;
      const data = event.data;
      if (data.type === "probe") {
        send("ready");
        return;
      }
      if (data.type === "init") {
        ready = true;
        onInit(data);
        return;
      }
      if (!ready) return;
      if (data.type === "response") {
        const call = pending.get(data.requestId);
        if (!call) return;
        pending.delete(data.requestId);
        if (data.error) call.reject(failure(data.error));
        else call.resolve(data.result);
        return;
      }
      if (data.type === "event") {
        const value = data.event;
        if (!value || !validId(value.taskId) || !validId(value.chatId) || !Number.isSafeInteger(value.sequence) || value.sequence <= (sequences.get(value.taskId) || 0)) return;
        sequences.set(value.taskId, value.sequence);
        onEvent(value);
      }
    }
    frameWindow.addEventListener("message", message);
    send("ready");
    return {
      get ready() {
        return ready;
      },
      request(method, chatId, payload = {}) {
        if (disposed || !ready) return Promise.reject(failure({ code: "NOT_READY", message: "Savant is still connecting." }));
        if (!METHODS.has(method) || !validId(chatId)) return Promise.reject(new TypeError("A supported method and chatId are required."));
        const requestId = frameWindow.crypto.randomUUID();
        return new Promise((resolve, reject) => {
          pending.set(requestId, { resolve, reject });
          send("request", { requestId, method, chatId, payload });
        });
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        frameWindow.removeEventListener("message", message);
        for (const call of pending.values()) call.reject(failure({ code: "CANCELLED", message: "The panel was closed." }));
        pending.clear();
        sequences.clear();
      }
    };
  }

  // savant-panel/component-library/developer/sdk/voice-session.js
  function createLiveVoiceSessionFactory({ request, getChatId, onError = () => {
  } }) {
    const sessions = /* @__PURE__ */ new Set();
    function create(options = {}) {
      let active = false, phase = "ended", muted = false, typing = false, busy = false, turn = 0, transcript = "", owner = null, generation2 = 0, disposed = false, pending = false, wasMutedBeforeTyping = false;
      const finalIds = /* @__PURE__ */ new Set();
      const getState = () => ({ active, phase, muted, typing, turn, transcript });
      const change = () => options.onChange?.(getState());
      const rest = () => {
        phase = typing ? "typing" : muted ? "muted" : busy ? "thinking" : "listening";
        change();
      };
      function clearPartial() {
        if (transcript) options.onTranscript?.("", { final: false, cancelled: true, turn });
        transcript = "";
      }
      function report(error) {
        if (error?.name !== "AbortError") onError(error);
      }
      async function command(command2, commit) {
        const ticket = generation2;
        pending = true;
        try {
          const result = await request({ command: command2 }, owner);
          if (ticket !== generation2 || disposed) return;
          commit?.(result);
        } catch (error) {
          if (ticket === generation2 && !disposed) report(error);
          throw error;
        } finally {
          if (ticket === generation2) pending = false;
        }
      }
      function start() {
        if (disposed || active || pending) return;
        owner = getChatId();
        generation2++;
        active = true;
        phase = "connecting";
        muted = typing = busy = false;
        turn = 0;
        transcript = "";
        finalIds.clear();
        change();
        return command("start", () => {
          if (phase === "connecting") rest();
        }).catch(() => {
          if (!disposed && active && phase === "connecting") {
            active = false;
            phase = "ended";
            change();
          }
        });
      }
      function end() {
        if (!active) return;
        const endingOwner = owner;
        generation2++;
        clearPartial();
        active = false;
        muted = typing = busy = pending = false;
        phase = "ended";
        change();
        return Promise.resolve(request({ command: "end" }, endingOwner)).catch(report);
      }
      function mute() {
        if (!active || pending) return;
        const next = !muted;
        return command(next ? "mute" : "unmute", () => {
          muted = next;
          clearPartial();
          rest();
        }).catch(() => {
        });
      }
      function type() {
        if (!active || pending || typing) return;
        wasMutedBeforeTyping = muted;
        const enter = () => {
          typing = true;
          muted = true;
          clearPartial();
          rest();
        };
        if (muted) {
          enter();
          return;
        }
        return command("mute", enter).catch(() => {
        });
      }
      function resume() {
        if (!active || pending || !typing) return;
        const leave = () => {
          typing = false;
          muted = wasMutedBeforeTyping;
          rest();
        };
        if (wasMutedBeforeTyping) {
          leave();
          return;
        }
        return command("unmute", leave).catch(() => {
        });
      }
      function accept(event) {
        if (!active || disposed || event.chatId && event.chatId !== owner || getChatId() !== owner) return;
        if (event.type === "cancelled" || event.type === "voice-state" && event.state === "ended") {
          generation2++;
          clearPartial();
          active = false;
          phase = "ended";
          muted = typing = busy = pending = false;
          change();
          return;
        }
        if (event.type === "voice-state") {
          if (event.state === "muted") muted = true;
          else if (event.state === "listening") muted = false;
          phase = typing ? "typing" : muted ? "muted" : event.state;
          change();
        }
        if (event.type === "transcript" && !muted && !typing) {
          if (event.final && finalIds.has(event.utteranceId)) return;
          transcript = event.text;
          options.onTranscript?.(transcript, { final: !!event.final, turn, utteranceId: event.utteranceId });
          if (event.final) {
            finalIds.add(event.utteranceId);
            transcript = "";
            turn++;
            phase = "thinking";
          }
          change();
        }
      }
      const session = {
        start,
        end,
        mute,
        type,
        resume,
        getState,
        accept,
        interrupt() {
          return end();
        },
        setBusy(value) {
          if (!active || busy === !!value) return;
          busy = !!value;
          if (busy) clearPartial();
          rest();
        },
        dispose() {
          if (disposed) return;
          end();
          disposed = true;
          sessions.delete(session);
        }
      };
      sessions.add(session);
      return session;
    }
    return { create, accept(event) {
      for (const session of sessions) session.accept(event);
    }, dispose() {
      for (const session of [...sessions]) session.dispose();
    } };
  }

  // savant-panel/component-library/developer/live/memory.js
  function createLiveMemory({ request, getChatId, getCapabilities, now = () => Date.now() }) {
    const clone = (value) => structuredClone(value);
    const empty = () => ({ items: [], policy: { enabled: false, months: 6 }, personalEnabled: false, role: "user", revision: null });
    let cache = empty(), loaded = false, failure = "", generation2 = 0, pending = false;
    function cutoff(months) {
      const date = new Date(now()), day = date.getUTCDate();
      date.setUTCDate(1);
      date.setUTCMonth(date.getUTCMonth() - months);
      date.setUTCDate(Math.min(day, new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()));
      return date.getTime();
    }
    function status2(item, policy = cache.policy) {
      if (item.paused) return "Paused";
      if (item.scope === "personal" && !cache.personalEnabled) return "Personal memory paused";
      if (item.scope === "organisation" && policy.enabled && Date.parse(item.updatedAt) < cutoff(policy.months)) return "Excluded by age";
      return "In use";
    }
    function validate(value) {
      if (!value || !Array.isArray(value.items) || !["user", "admin"].includes(value.role) || !["string", "number"].includes(typeof value.revision) || typeof value.personalEnabled !== "boolean" || typeof value.policy?.enabled !== "boolean" || ![3, 6, 12, 24].includes(value.policy.months)) throw Error("Memory returned an incomplete response. Try refreshing.");
      const ids = /* @__PURE__ */ new Set();
      for (const item of value.items) {
        if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id) || typeof item.title !== "string" || typeof item.text !== "string" || !["personal", "organisation"].includes(item.scope) || !Number.isFinite(Date.parse(item.updatedAt)) || typeof item.paused !== "boolean") throw Error("Memory returned an invalid item. Try refreshing.");
        ids.add(item.id);
      }
      return clone(value);
    }
    async function perform(name, data = {}, mutation = false) {
      if (!getCapabilities()?.memory) throw Error("Saved memory is not connected for this workspace.");
      if (pending) throw Error("Wait for the current memory update to finish.");
      if (mutation && !loaded) throw Error("Refresh memory before making changes.");
      const owner = generation2, chatId = getChatId();
      pending = true;
      failure = "";
      try {
        const value = await request("action", chatId, { name: "memory." + name, data: { ...data, revision: cache.revision }, background: true });
        if (owner !== generation2 || getChatId() !== chatId) throw new DOMException("Memory request was cancelled.", "AbortError");
        cache = validate(value);
        loaded = true;
        return clone(cache);
      } catch (error) {
        if (owner === generation2 && error.name !== "AbortError") failure = error.message || "Memory could not be loaded. Try again.";
        throw error;
      } finally {
        if (owner === generation2) pending = false;
      }
    }
    return {
      read: () => clone(cache),
      loadError: () => failure,
      status: status2,
      available: () => getCapabilities()?.memory === true,
      isLoaded: () => loaded,
      refresh: () => perform("list"),
      reset() {
        generation2++;
        cache = empty();
        loaded = false;
        failure = "";
        pending = false;
      },
      save(input) {
        const { id, title, text, scope, updatedAt, source, sourceFile } = input;
        if (!title?.trim() || !text?.trim() || title.length > 80 || text.length > 12e3) return Promise.reject(Error("Enter a title and memory within the character limits."));
        return perform("save", { item: { id, title: title.trim(), text: text.trim(), scope, updatedAt, source, sourceFile } }, true);
      },
      change: (id, action2) => perform("change", { id, action: action2 }, true),
      setPersonal: (enabled) => perform("personal", { enabled: !!enabled }, true),
      setPolicy: (policy) => perform("policy", { policy: clone(policy) }, true),
      affected: (policy) => cache.items.filter((item) => item.scope === "organisation" && !item.paused && policy.enabled && Date.parse(item.updatedAt) < cutoff(policy.months)).length,
      snapshot: () => ({ capturedAt: new Date(now()).toISOString(), unavailable: !loaded || !!failure, revision: cache.revision, items: !loaded || failure ? [] : cache.items.filter((item) => status2(item) === "In use").map(clone) })
    };
  }

  // savant-panel/component-library/developer/live/panel.js
  var w = window;
  var $ = (selector) => document.querySelector(selector);
  var initialized = false;
  var queuedInit;
  var contextKey = "";
  var activeChat = "";
  var generation = 0;
  var mainTask = null;
  var streamId = null;
  var streamPromise = null;
  var lastRequest = null;
  var tasks = /* @__PURE__ */ new Map();
  var pages = /* @__PURE__ */ new Map();
  var pendingEvents = [];
  var current = () => w.SavantChat?.getCurrent();
  var status = (text) => {
    const node = $("#input-status");
    if (node) node.textContent = text;
  };
  var bridge = w.SavantLiveBridge = {
    capabilities: {},
    context: null,
    request(method, chatId, payload) {
      return client.request(method, chatId || current()?.id, payload);
    },
    error(error) {
      if (error?.name !== "AbortError") status(error?.publicMessage || error?.message || "This action could not finish. Try again.");
    }
  };
  var client = createFrameClient({ onInit(data) {
    queuedInit = data;
    if (initialized) init(data);
  }, onEvent(event) {
    if (initialized) receive(event);
    else pendingEvents.push(event);
  } });
  w.SavantVoiceSession = createLiveVoiceSessionFactory({
    request: (payload, chatId) => bridge.request("voice", chatId, payload),
    getChatId: () => current()?.id,
    onError: bridge.error
  });
  w.SavantLiveMemory = createLiveMemory({ request: bridge.request, getChatId: () => current()?.id, getCapabilities: () => bridge.capabilities });
  function theme(value) {
    document.documentElement.dataset.theme = value === "system" ? matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : value;
  }
  function init(data) {
    const key = JSON.stringify([data.context.workspaceId, data.context.pageId]);
    const changed = bridge.context && (contextKey !== key || bridge.context.revision !== data.context.revision);
    bridge.capabilities = data.capabilities;
    bridge.context = data.context;
    theme(data.theme);
    if (changed) {
      generation++;
      mainTask = streamId = null;
      w.SavantActivity?.cancel({ preservePartial: true });
      w.SavantChat.setWorking(false);
      w.SavantInlineVoice?.end(true);
      w.SavantLiveMemory.reset();
    }
    if (contextKey !== key) {
      if (contextKey && current()) pages.set(contextKey, current().id);
      const chatId = pages.get(key) || (contextKey ? w.SavantChat.create() : current().id);
      contextKey = key;
      pages.set(key, chatId);
      if (current().id !== chatId) w.SavantChat.load(chatId);
    }
    if (changed) {
      for (const message of current().messages) if (message.widget?.status === "pending") Object.assign(message.widget, { status: "superseded", outcome: "The page context changed. Ask Savant to review this again." });
    }
    w.SavantChat.render();
    activate();
    syncCapabilities();
  }
  function activate() {
    const chat = current();
    if (!chat || !client.ready || activeChat === chat.id) return;
    generation++;
    mainTask = streamId = null;
    activeChat = chat.id;
    pages.set(contextKey, chat.id);
    bridge.request("activate", chat.id).catch(bridge.error);
  }
  function syncCapabilities() {
    const c = bridge.capabilities;
    for (const [selector, enabled, label] of [
      ['[data-input-mode="Voice mode"]', c.voice, "Voice is not connected"],
      ['[data-input-mode="Plan first"]', c.plans, "Plan execution is not connected"],
      ['[data-input-mode="Dictation"]', false, "Dictation needs a speech provider"]
    ]) {
      const node = $(selector);
      if (node) {
        node.disabled = !enabled;
        if (!enabled) node.dataset.tooltip = label;
      }
    }
  }
  function errorMessage(error) {
    if (error?.name === "AbortError") return;
    bridge.error(error);
    w.SavantChat.setWorking(false);
    if (current()?.messages.at(-1)?.widget?.type === "retry" && current().messages.at(-1).text === (error.publicMessage || error.message)) return;
    w.SavantChat.append({ role: "assistant", text: error?.publicMessage || error?.message || "The request could not finish. Please try again.", widget: { type: "retry", status: "pending", label: "Try again", isError: true } });
  }
  async function submit({ chatId, message }) {
    const ticket = ++generation;
    lastRequest = { chatId, message };
    for (const m of current().messages) if (m.widget?.status === "pending") Object.assign(m.widget, { status: "superseded", outcome: "Replaced by your new request." });
    try {
      if (!client.ready) throw new Error("Savant is still connecting. Try again in a moment.");
      await bridge.request("cancel", chatId, { reason: "replaced" });
      if (ticket !== generation || current().id !== chatId) return;
      const files = [];
      if (message.files?.length) {
        if (!bridge.capabilities.uploads) throw new Error("File uploads have not been connected. Your attachments are kept with this message.");
        w.SavantChat.setWorking(true, "Uploading files\u2026");
        for (const file of message.files) {
          if (!file.blob) throw new Error("Choose a local file. Preview attachments cannot be sent to the service.");
          const result = await bridge.request("upload", chatId, { file: file.blob, attachmentId: file.id });
          if (ticket !== generation || current().id !== chatId) return;
          files.push(result);
        }
      }
      await bridge.request("submit", chatId, { text: message.text || "", files, plan: !!message.plan, reply: message.reply ? { messageId: message.reply.id, text: message.reply.text } : void 0, skill: message.skill || void 0 });
    } catch (error) {
      if (ticket === generation && current()?.id === chatId && error?.name !== "AbortError") errorMessage(error);
    }
  }
  function getMessage(id) {
    return current()?.messages.find((m) => m.id === id);
  }
  function finishStream() {
    if (streamId) w.SavantActivity?.finishLive(streamId);
    return streamPromise || Promise.resolve();
  }
  function receive(event) {
    if (event.chatId !== current()?.id) return;
    w.SavantVoiceSession.accept(event);
    if (event.type === "task-start") {
      tasks.set(event.taskId, event.lane);
      if (event.lane === "main") {
        mainTask = event.taskId;
        streamId = null;
        streamPromise = null;
        w.SavantChat.setWorking(true, "Thinking\u2026");
      }
      return;
    }
    const lane = tasks.get(event.taskId);
    if (["complete", "error", "cancelled"].includes(event.type)) tasks.delete(event.taskId);
    if (lane === "upload" || lane === "action") return;
    if (lane !== "voice" && event.taskId !== mainTask) return;
    if (event.type === "activity") {
      if (streamId) return;
      w.SavantActivity.start({ label: event.label, steps: event.steps });
      w.SavantActivity.phase(event.label);
    } else if (event.type === "text-delta") {
      let message = getMessage(event.messageId);
      if (!message) {
        w.SavantActivity.finish();
        message = { id: event.messageId, role: "assistant", text: event.text };
        w.SavantChat.append(message);
      } else message.text += event.text;
      streamId = event.messageId;
      streamPromise = w.SavantActivity.appendLiveChunk(event.messageId, event.text);
    } else if (event.type === "message") {
      finishStream();
      const old = getMessage(event.message.id);
      if (old) Object.assign(old, { text: event.message.text, liveSources: event.message.sources, liveFollowups: event.message.followups });
      else {
        w.SavantChat.append({ role: "assistant", ...event.message, liveSources: event.message.sources, liveFollowups: event.message.followups });
        streamId = event.message.id;
        streamPromise = w.SavantActivity.stream(event.message.id, event.message.text);
      }
    } else if (event.type === "plan") {
      w.SavantChat.setWorking(false);
      w.SavantChat.append({ role: "assistant", text: "", widget: { type: "plan", status: "pending", title: event.plan.title, steps: event.plan.steps.map((s) => s.text), planStepIds: event.plan.steps.map((s) => s.id), serverPlan: event.plan, planRevision: 0, actionLabel: "Start plan" } });
    } else if (event.type === "question") {
      w.SavantChat.setWorking(false);
      w.SavantChat.append({ role: "assistant", text: "", widget: { type: "question", status: "pending", title: event.question.title, options: event.question.options.map((o) => o.label), serverQuestion: event.question } });
    } else if (event.type === "complete") {
      const owner = event.taskId;
      finishStream().then(() => {
        if (current()?.id !== event.chatId || lane !== "voice" && mainTask !== owner) return;
        const last = current().messages.at(-1);
        if (last?.role === "assistant" && last.liveFollowups?.length) last.widget = { type: "followups", items: last.liveFollowups.filter((i) => typeof i.label === "string").map((i, n) => ({ label: i.label, action: "live-followup-" + n, prompt: i.prompt || i.label })) };
        w.SavantChat.setWorking(false);
        mainTask = null;
        streamId = null;
        renderSources();
      });
    } else if (event.type === "cancelled") {
      w.SavantActivity.cancel({ preservePartial: true });
      w.SavantChat.setWorking(false);
      mainTask = streamId = null;
    } else if (event.type === "error") {
      mainTask = null;
      w.SavantActivity.cancel({ preservePartial: true });
      errorMessage({ message: event.message });
    }
  }
  function renderSources() {
    for (const message of current()?.messages || []) {
      const row = [...document.querySelectorAll("[data-message-id]")].find((n) => n.dataset.messageId === message.id);
      if (!row || row.querySelector("[data-live-sources]") || !message.liveSources?.length) continue;
      const group = document.createElement("div");
      group.className = "studio-sources";
      group.dataset.liveSources = "";
      for (const source of message.liveSources) {
        try {
          const url = new URL(source.url);
          if (!["https:", "http:"].includes(url.protocol)) continue;
          const a = document.createElement("a");
          a.className = "studio-source-chip";
          a.href = url.href;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.textContent = source.title || url.hostname;
          group.append(a);
        } catch {
        }
      }
      if (group.childNodes.length) row.append(group);
    }
  }
  async function action(ctx, name, data, background = false) {
    const ticket = generation, chatId = ctx.chat.id;
    try {
      const result = await bridge.request("action", chatId, { name, data, background });
      if (ticket !== generation || current()?.id !== chatId) return;
      if (ctx.widget?.status === "pending") {
        Object.assign(ctx.widget, { status: "resolved", outcome: result?.outcome || "Response received." });
        w.SavantChat.render();
      }
      return result;
    } catch (error) {
      if (ticket === generation) bridge.error(error);
    }
  }
  w.SavantLiveHooks = {
    submit,
    async voiceContext(utteranceId, context) {
      const chatId = current()?.id, ticket = generation;
      try {
        const files = [];
        for (const file of context.files || []) {
          if (!file.blob) throw new Error("Choose a local file for this voice turn.");
          files.push(await bridge.request("upload", chatId, { file: file.blob, attachmentId: file.id }));
          if (ticket !== generation || current()?.id !== chatId) return;
        }
        await bridge.request("voice", chatId, { command: "context", utteranceId, context: { files, reply: context.reply ? { messageId: context.reply.id, text: context.reply.text } : void 0, skill: context.skill || void 0, plan: !!context.plan } });
      } catch (error) {
        if (ticket !== generation || current()?.id !== chatId || error.name === "AbortError") return;
        bridge.error(error);
        w.SavantComposer.setBusy(false);
        w.SavantChat.append({ role: "assistant", text: "The files for this voice turn could not be sent. Your attachments are kept with the message.", widget: { type: "retry", status: "pending", label: "Retry voice context", isError: true }, voiceRetry: { utteranceId, context } });
        bridge.request("voice", chatId, { command: "mute" }).catch(bridge.error);
      }
    },
    async question(ctx, answers) {
      return action(ctx, "question.answer", { question: ctx.widget.serverQuestion, answers });
    },
    confirm(ctx, name) {
      return action(ctx, "list.save", { messageId: ctx.message.id, name });
    },
    execute(chatId, intent) {
      return bridge.request("action", chatId, { name: intent.kind, data: intent }).catch(bridge.error);
    }
  };
  document.addEventListener("savant-studio-submit", (event) => {
    event.stopImmediatePropagation();
    submit(event.detail);
  }, true);
  document.addEventListener("savant-stop-request", () => {
    generation++;
    bridge.request("cancel", current()?.id, { reason: "stopped" }).catch(bridge.error);
  }, true);
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-studio-action],[data-response-action]");
    if (!button) return;
    const name = button.dataset.studioAction || button.dataset.responseAction;
    if (["edit-plan", "save-plan", "cancel-plan-edit", "question-previous", "question-skip", "copy"].includes(name)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const row = button.closest("[data-message-id]"), message = getMessage(row?.dataset.messageId);
    if (!message) return;
    const ctx = { chat: current(), message, widget: message.widget };
    if (current().messages.at(-1)?.id !== message.id) return;
    if (name === "start-plan") {
      if (ctx.widget.status !== "pending" || mainTask) return;
      const plan = { ...ctx.widget.serverPlan, steps: ctx.widget.steps.map((text, i) => ({ id: ctx.widget.planStepIds[i], text })) };
      Object.assign(ctx.widget, { status: "resolved", outcome: "Plan approved." });
      w.SavantChat.render();
      bridge.request("approve-plan", ctx.chat.id, plan).catch((error) => {
        bridge.error(error);
        Object.assign(ctx.widget, { status: "superseded", outcome: error.publicMessage || error.message });
        w.SavantChat.render();
      });
    } else if (name === "decline") {
      Object.assign(ctx.widget, { status: "declined", outcome: "Canceled. No action was started." });
      w.SavantChat.render();
    } else if (name.startsWith("live-followup-")) {
      const item = ctx.widget.items.find((i) => i.action === name);
      if (item) w.SavantChat.submit({ text: item.prompt });
    } else if (name === "retry" && message.voiceRetry) w.SavantLiveHooks.voiceContext(message.voiceRetry.utteranceId, message.voiceRetry.context);
    else if (name === "retry" && button.dataset.studioAction && lastRequest) submit(lastRequest);
    else if (name === "up" || name === "down") {
      action(ctx, "response.feedback", { messageId: message.id, value: message.feedback === name ? null : name }, true).then((result) => {
        if (result !== void 0) {
          message.feedback = message.feedback === name ? null : name;
          w.SavantChat.render();
        }
      });
    } else action(ctx, name === "retry" ? "response.regenerate" : name, { messageId: message.id });
  }, true);
  function boot() {
    initialized = true;
    $("#topbar-component")?.addEventListener("savant-chat-render", () => {
      activate();
      renderSources();
    });
    if (queuedInit) init(queuedInit);
    for (const event of pendingEvents.splice(0)) receive(event);
    if (!client.ready) status("Open this panel through mountSavant to connect it to your application.");
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", boot, { once: true }) : boot();
  window.addEventListener("pagehide", () => {
    w.SavantVoiceSession.dispose();
    client.dispose();
  });
})();
//# sourceMappingURL=panel.bundle.js.map
