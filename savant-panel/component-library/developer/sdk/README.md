# Connect Savant to your application

This SDK mounts the approved UI and connects it to your application's services. It does not contain a model, authentication, a search backend, microphone capture, or audio playback.

Serve the packaged `live-panel.html` and its assets from your application origin. Use the component library to inspect behavior; do not mount the library's demo entry in QA.

## Mount once

```js
import { mountSavant } from './sdk/index.js';

const savant = mountSavant({
  container: document.querySelector('#savant'),
  panelUrl: '/savant/live-panel.html',
  provider, // Your service adapter. The interface is in index.d.ts.
  context: {
    workspaceId: currentWorkspace.id,
    pageId: 'global-search',
    revision: currentSearch.revision,
  },
  theme: 'light',
});
```

Give the container its final width and height. A 384px desktop rail matches the approved preview. Keep the mounted instance when the user changes pages:

```js
savant.setContext({
  workspaceId: currentWorkspace.id,
  pageId: nextPage.id,
  revision: nextPage.scopeRevision,
});
savant.setTheme('dark');
// When the owning application view is actually removed:
savant.dispose();
```

`revision` identifies the scope of a request. Change it when filters, selection or the active record change. Do not use a fresh timestamp on every render. Scope changes stop the previous task and invalidate its pending plans.

The optional `react.tsx` wrapper follows the same lifecycle. Keep `provider` stable with `useMemo` or module scope. Context and theme updates do not remount the iframe.

## Implement the provider

`provider.submit(request, invocation)` receives the submitted text, attachment references, reply and Plan mode flag. `invocation` contains the chat ID, task ID, captured workspace context, an `AbortSignal`, and `emit`.

Emit real service events as they arrive:

```js
invocation.emit({ type: 'activity', label: 'Finding matching contacts…' });
invocation.emit({ type: 'text-delta', messageId: answer.id, text: nextChunk });
```

You may return an async iterable of these events instead. Returning from the provider ends the task. Do not add cosmetic delays or generate placeholder progress between backend events.

A complete text response may be returned as `{ id, text }`. For stored memory, history, uploads and other actions, return the actual data object. The frame's `request()` promise receives that object, not a request ID.

Use `SavantError(code, publicMessage)` for an error message the user may see. Unexpected errors produce a generic message in the UI; `onError` receives the original error for application logging. Do not put credentials or private diagnostic data in a public error message.

## Plans and actions

Emit a plan with stable step IDs and an integer revision:

```js
invocation.emit({
  type: 'plan',
  plan: {
    id: plan.id,
    revision: plan.revision,
    title: plan.title,
    steps: plan.steps.map(step => ({ id: step.id, text: step.text })),
  },
});
```

Implement `provider.approvePlan(plan, invocation)` to execute the edited, approved plan. The SDK preserves the edited text and step order. It rejects reused, superseded or out-of-scope plans. Your server must still check authorization, plan revision, scope and idempotency before changing data.

Implement `provider.action({ name, data, background }, invocation)` for application actions. Use named actions with validated data; never return JavaScript strings or HTML handlers. Memory/history queries should use `background: true` so opening a panel does not cancel the answer being generated.

Only enable `provider.capabilities.memory`, `history`, `skills` or `computerUse` when those actions have real implementations. Merely defining `action()` does not enable them. Missing capabilities remain unavailable; they do not fall back to demo behavior.

## Files

`provider.upload({ file, attachmentId }, invocation)` receives the actual `File`. Return `{ id, name, size, mimeType, url? }` after the server accepts it. The provider owns file validation, storage permissions and deletion. Upload cancellation uses the same signal as other operations.

Do not treat a local filename or blob URL as proof that an upload succeeded. Submit the server's attachment ID with the message.

## Voice

`provider.voice({ command }, invocation)` receives `start`, `mute`, `unmute` and `end`. The provider owns recording permission, microphone tracks, the voice transport, playback and audio cleanup. Keep the invocation's signal and emit callback for the session.

Emit `voice-state` from actual session state. Emit `transcript` with a stable `utteranceId` and `final` flag. The SDK drops duplicate final transcripts. The voice provider also emits the assistant's messages; do not submit the same final utterance to the text provider a second time.

After each final transcript, wait for `provider.voice({command:'context', utteranceId, context:{files, reply, skill, plan}}, invocation)`. The UI uploads any attached files first and sends their server descriptors with that turn's reply and skill. Acknowledge this command only after the backend has attached the context to that utterance. Start the answer after that acknowledgement. Even a turn without attachments sends an empty `files` array; do not use a timeout to guess that context has arrived. A failed upload must leave the turn waiting and show an error, not silently answer without its files. Duplicate context and context for another session are rejected by the SDK.

The UI adapter in `voice-session.js` keeps the approved controls. It waits for mute confirmation before entering Type mode. It generates no sample words, replies or audio. On abort or end, stop every microphone track, stop playback and close the transport. A stopped browser UI is not enough to cancel server work.

## Cancellation and boundaries

Stop, New chat, context changes, replacement requests, iframe reload and unmount abort their owned work. Late events are ignored even if the provider ignores the signal. The provider must also send the backend's cancellation request when required; an aborted fetch does not guarantee that a server task stopped.

The frame transport checks origin, source window, protocol version and its mount nonce. The nonce identifies a mounted UI; it is not authorization. Keep credentials in the host's authenticated service layer. Do not pass them through the iframe URL or message payloads.

The SDK has no dependency on the prototype's global `S`, `eval`, hidden chat DOM or native control-token bridge. Do not copy those prototype adapters into QA.

## Verify your adapter

From the Sprouts root:

```sh
node --test sprouts-motion-lab-v2/unified-system/savant-clean-integration-2026-11-04/savant-panel/component-library/developer/tests/sdk.test.mjs
```

The tests cover task cancellation, late events, streaming order, plan edits/replay, action results, file return values, voice ownership, frame validation and lifecycle cleanup. Run the live browser example against your own adapter before enabling it for QA users. Provider authentication, backend authorization, actual uploads/audio and deployment remain application responsibilities.
