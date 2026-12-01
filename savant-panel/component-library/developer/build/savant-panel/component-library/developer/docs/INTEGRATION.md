# Connect Savant to QA

Mount one Savant frame in the application shell. Keep it mounted while the user switches pages. Change its context and conversation; do not recreate the UI on every response or route.

## Mount

Install the supplied local package or import its source directly. Copy the ZIP’s `savant-panel/` directory to your app’s `public/savant/` directory so its relative assets stay together. Supply a container, a provider and the current workspace context.

```js
import { mountSavant } from "@sprouts/savant-handoff";

const savant = mountSavant({
  container: document.querySelector("#savant-slot"),
  panelUrl: "/savant/live-panel.html?view=full&showcase=embed&host=clean&glow=behind#panel",
  provider: qaProvider,
  context: {
    workspaceId: currentWorkspace.id,
    pageId: currentPage.id,
    revision: currentResults.revision,
  },
  theme: "light",
  onError: reportSavantError,
});

// A real page or result-scope change:
savant.setContext({
  workspaceId: currentWorkspace.id,
  pageId: nextPage.id,
  revision: nextResults.revision,
});

// Keep the live panel light; full dark-panel parity is not supplied.
savant.setTheme("light");
savant.dispose();
```

`qaProvider` and the application variables above belong to your app. They are not bundled endpoints. Adjust the asset URL if your public mount is different. The package root exports the SDK; `@sprouts/savant-handoff/react` exports the React wrapper. See the SDK README and type definitions for the runnable setup and exact arguments.

## Provider responsibilities

| Method | Input | What QA must do |
| --- | --- | --- |
| `submit` | Text, server attachment references, reply context and Plan flag | Start an authorized request and emit ordered activity/text/result events |
| `approvePlan` | Plan ID, revision, scope and ordered step IDs/text | Revalidate the approved revision and scope, then execute exactly that plan |
| `action` | A named action and typed application data | Resolve the action through an explicit allowlist; return the actual result |
| `upload` | File bytes and an attachment ID | Upload, scan/validate and return a server attachment reference |
| `voice` | Start, mute, unmute or end | Own microphone permission, capture, transcription, playback and cleanup |

The first argument contains the requested operation. The second contains `chatId`, `taskId`, `context`, `signal` and `emit`. Forward `signal` to fetch, streams and tool work. Release audio tracks and sockets when it aborts.

`submit` is required. Optional methods advertise capabilities. Do not expose an enabled control for a capability you have not connected.

## Streaming

Emit `activity`, `text-delta`, `message`, `plan`, `question`, `complete` or `error` events using the SDK types. Keep a stable `messageId` for a streamed answer. Do not turn each delta into a new message.

The SDK adds conversation, task and sequence identity. It drops events from cancelled or superseded work. The server still needs its own cancellation and idempotency checks: closing a browser view does not prove that a server operation stopped.

Render activity labels from real steps such as searching contacts or saving a list. Do not send internal reasoning. Stop the loading state when the operation ends, even if the answer is short.

## Plan approval

A plan is data, not an authorization token. Save edits with stable step IDs. Approval must include the edited revision and order. If a record scope, workspace, permission or credit requirement changed, reject the old approval and ask for a new review.

Never execute a Plan request when the plan first arrives. Never map the approval button to the original prompt while ignoring edited steps.

The contact-segment flow adds two decisions after Plan approval: choose the destination segment, then approve or skip estimated enrichment credits. Treat each as a separate, scoped operation. See [Plan, segment and credit approval](PLAN-APPROVAL.md) for IDs, pricing and failure handling.

## Files, voice and memory

For files, replace browser object URLs with server attachment IDs before submitting. The starter keeps a failed upload with its sent message and offers retry. Add server-backed upload progress and per-file errors through the attachment component when connecting your file service; do not discard the original file on failure. Serve previews with the right content type and access controls.

For voice, connect mute to the audio track. Type mode preserves the voice session. End, New chat, navigation and unmount must release or abort the owned session. A late transcript must not enter the next chat.

Each final voice transcript needs a stable `utteranceId`. After that event, the panel uploads attached files and sends `provider.voice({command: "context", utteranceId, context: {files, reply, skill, plan}}, invocation)` on the same voice session. `files` contains server attachment descriptors; `reply` uses `{messageId, text}`. Wait for this command even when `files` is empty. Acknowledge only after the backend associates the context with that utterance, then generate the answer. Do not start answering on the final transcript alone or fall back to answering without a failed attachment. The UI does not send the utterance again through the text provider.

For memory, use backend IDs, scope, permissions and revisions. The visual member/admin switch in a story is a test fixture. Server authorization must decide who can edit organisation memory or policy.

## Workspace actions

Use application APIs to change filters, create lists, open records or update a canvas. Return structured results to Savant. Do not pass HTML strings, inline JavaScript or hidden chat DOM between the workspace and panel.

The clean merged prototype has a compatibility adapter for old local product callbacks. It is reference integration code for the prototype, not the QA provider. Do not transplant its callback evaluation or sample query interpreter into production.

## Frame boundary

Serve the live frame from the same origin as QA. The SDK checks the message source, origin, channel, protocol version and per-mount handshake identity. Do not replace those checks with `"*"` or a permissive message listener.

Keep credentials and provider functions in the application host. Frame messages carry data, not secrets or executable code. If the deployment requires a different origin, design and review that boundary explicitly rather than weakening this contract.

## Memory actions

The live Memory adapter uses `provider.action` with `background: true`. These requests do not replace an active answer. Implement `memory.list`, `memory.save`, `memory.change`, `memory.personal` and `memory.policy` using the shapes in `live/memory.js`. Each result returns the full `{items, policy, personalEnabled, role, revision}` snapshot. Every mutation carries the cached revision; reject stale writes and enforce scope/role on the server. A text-file import only stages the parsed text; Save is the operation that persists it.

## Host computer-use visuals

Import `mountComputerUse` from `live/computer-use.js` in the host window that owns the workspace. This adapter shows the approved cursor, edge glow and Stop dock. It does not automate the page.

```js
import { mountComputerUse } from "./live/computer-use.js";

const computerUse = mountComputerUse({
  container: workspaceElement,
  onStop: () => automationClient.cancel(currentTaskId),
});
computerUse.start("Reviewing the current contacts");
computerUse.setActivity("Opening a contact");
await computerUse.move({ x: 280, y: 140, click: true });
// When the real task completes or its owner changes:
computerUse.stop();
// When the workspace is unmounted:
computerUse.dispose();
```

Coordinates are CSS pixels relative to the supplied container. `click: true` plays a ripple and press; it never dispatches a DOM click. `move` resolves `true` when its visual finishes and `false` when interrupted. A new move cancels the old one. Reduced motion places the pointer immediately. Escape and the dock button hide the view first, then call `onStop`; your host must cancel the real executor. Calling `stop()` directly does not call `onStop` again.

Keep the styles, exact extracted markup and membrane assets listed in `live/computer-use-sources.json` together. The adapter loads its shared CSS and orb renderer; the host supplies Manrope and its application tokens. The orb renderer is shared for the document, so disposing one view removes its orb without shutting down another orb. No demo timeline or sample record code is imported.

## Reference components that need application wiring

The live starter owns the chat panel and its provider boundary. The full reference library also contains spatial placement, persistent-history presentation, skills, dictation, inline entity details, permission and save widgets. These require application-specific data or host layout adapters; they are not automatically enabled by mounting the iframe. Reuse their source and state contracts when connecting them. Keep controls unavailable until their owner is connected. The starter disables dictation and prevents the local skill-settings and standalone voice demos from opening.

### Plan in a voice session

Voice and typing use the same Plan preference. Keep the toggle visible beside Add and show the existing review banner while it is selected. Switching to Type, returning to voice, muting or ending the session must not clear the selection.

At a final transcript, `voice.context` sends the selected `plan` value with that turn’s files and reply. Snapshot it for that turn: toggling the control afterward affects the next request. When `plan` is true, return a `plan` event and wait for `approvePlan`; do not start tool execution from the transcript or from the Plan toggle.
