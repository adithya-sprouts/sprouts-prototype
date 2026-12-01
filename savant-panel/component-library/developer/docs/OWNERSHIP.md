# Ownership and lifecycle

One conversation store owns Savant. The workspace owns records and application navigation. The provider owns requests and tool execution. Each layer sends data to the next; none watches another layer's DOM to guess what happened.

## Identify every operation

Keep workspace, page, conversation, task and message identities separate. A title is display text, not an ID. A rendered row is not a record ID. A plan revision is not the current result revision.

A request starts in one conversation and one scope. Its response may update only that owner. New chat, manual page navigation, Stop and unmount invalidate the active work. A late completion must not append to whichever chat happens to be visible.

## Navigation

Manual navigation opens that page's conversation or its empty welcome. Preserve the prior page's conversation, draft, attachments, reply context and scroll position. If work cannot safely continue across a page change, stop it and leave a clear receipt in the original conversation.

Assistant-owned navigation is different. Opening search results or a saved list after an approved action keeps the originating conversation. The workspace changes in place. Do not create a fresh chat or add an old generic page greeting.

## Drafts and sent context

A draft belongs to a conversation. A sent message owns a snapshot of its files, skill and reply. Typing the next message must not rewrite the context attached to the previous message.

Welcome suggestions submit directly. Suggestions explicitly offered for editing replace the draft; they do not append repeatedly. Do not change one behavior to the other without changing the control's contract.

## Work and cancellation

Start activity when work starts. Use concise step labels. Settle the trace before showing final response actions. Only the active step animates.

Stop has two responsibilities: cancel the backend operation where possible, and immediately prevent further UI effects from that operation. Preserve completed output and partial text. A stopped click animation must not fire its click later. A stopped Agent build must not commit its next canvas node.

## Overlay ownership

The composer, viewer, Memory dialog and panel menus share the same focus and dismissal rules. Keep one active focus trap for a modal. Escape closes the topmost relevant layer and returns focus to the control that opened it.

During computer use, attach the glow and cursor to the actual work surface. If a record drawer opens, update that boundary. On Stop or route exit, remove the overlay, release inert state and unregister nested-frame listeners.

## State is not decoration

Ready, thinking, working, needs input, approval, complete, stopped and failed must remain distinct. Do not use an animated orb as the only indication of state. Do not show a completed action until the provider returns its result.

See `behavior-contracts.json` for the exact sequences and assertions used across components.
