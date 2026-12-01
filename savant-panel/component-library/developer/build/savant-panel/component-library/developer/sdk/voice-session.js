/** Drop-in state adapter for the approved voice controls. No generated speech,
 * transcript timers, microphone access or audio playback is implemented here.
 * request is supplied by the live panel: (payload, chatId) => client.request('voice', chatId, payload).
 */
export function createLiveVoiceSessionFactory({ request, getChatId, onError = () => {} }) {
  const sessions = new Set();
  function create(options = {}) {
    let active = false, phase = 'ended', muted = false, typing = false, busy = false, turn = 0, transcript = '', owner = null, generation = 0, disposed = false, pending = false, wasMutedBeforeTyping = false;
    const finalIds = new Set();
    const getState = () => ({ active, phase, muted, typing, turn, transcript });
    const change = () => options.onChange?.(getState());
    const rest = () => { phase = typing ? 'typing' : muted ? 'muted' : busy ? 'thinking' : 'listening'; change(); };
    function clearPartial() { if (transcript) options.onTranscript?.('', { final: false, cancelled: true, turn }); transcript = ''; }
    function report(error) { if (error?.name !== 'AbortError') onError(error); }
    async function command(command, commit) {
      const ticket = generation; pending = true;
      try { const result = await request({ command }, owner); if (ticket !== generation || disposed) return; commit?.(result); }
      catch (error) { if (ticket === generation && !disposed) report(error); throw error; }
      finally { if (ticket === generation) pending = false; }
    }
    function start() {
      if (disposed || active || pending) return;
      owner = getChatId(); generation++; active = true; phase = 'connecting'; muted = typing = busy = false; turn = 0; transcript = ''; finalIds.clear(); change();
      return command('start', () => { if (phase === 'connecting') rest(); }).catch(() => { if (!disposed && active && phase === 'connecting') { active = false; phase = 'ended'; change(); } });
    }
    function end() {
      if (!active) return;
      const endingOwner = owner; generation++; clearPartial(); active = false; muted = typing = busy = pending = false; phase = 'ended'; change();
      return Promise.resolve(request({ command: 'end' }, endingOwner)).catch(report);
    }
    function mute() {
      if (!active || pending) return;
      const next = !muted;
      return command(next ? 'mute' : 'unmute', () => { muted = next; clearPartial(); rest(); }).catch(() => {});
    }
    function type() {
      if (!active || pending || typing) return;
      wasMutedBeforeTyping = muted;
      const enter = () => { typing = true; muted = true; clearPartial(); rest(); };
      if (muted) { enter(); return; }
      // Do not present a typing-only UI while the provider still records speech.
      return command('mute', enter).catch(() => {});
    }
    function resume() {
      if (!active || pending || !typing) return;
      const leave = () => { typing = false; muted = wasMutedBeforeTyping; rest(); };
      if (wasMutedBeforeTyping) { leave(); return; }
      return command('unmute', leave).catch(() => {});
    }
    function accept(event) {
      if (!active || disposed || (event.chatId && event.chatId !== owner) || getChatId() !== owner) return;
      if (event.type === 'cancelled' || (event.type === 'voice-state' && event.state === 'ended')) { generation++; clearPartial(); active = false; phase = 'ended'; muted = typing = busy = pending = false; change(); return; }
      if (event.type === 'voice-state') {
        if (event.state === 'muted') muted = true;
        else if (event.state === 'listening') muted = false;
        phase = typing ? 'typing' : muted ? 'muted' : event.state; change();
      }
      if (event.type === 'transcript' && !muted && !typing) {
        if (event.final && finalIds.has(event.utteranceId)) return;
        transcript = event.text;
        options.onTranscript?.(transcript, { final: !!event.final, turn, utteranceId: event.utteranceId });
        if (event.final) { finalIds.add(event.utteranceId); transcript = ''; turn++; phase = 'thinking'; }
        change();
      }
    }
    const session = { start, end, mute, type, resume, getState, accept,
      interrupt() { return end(); },
      setBusy(value) { if (!active || busy === !!value) return; busy = !!value; if (busy) clearPartial(); rest(); },
      dispose() { if (disposed) return; end(); disposed = true; sessions.delete(session); }
    };
    sessions.add(session); return session;
  }
  return { create, accept(event) { for (const session of sessions) session.accept(event); }, dispose() { for (const session of [...sessions]) session.dispose(); } };
}
