# Plan, segment and credit approval

This is one conversation widget with three checkpoints. The plan explains the work; approving it starts the search. Choosing a segment authorizes the destination for the 20 contacts. Enrichment has its own approval because it uses credits.

## Preview it

In the isolated prototype, send **Open a plan card for me** as a normal chat message. The phrase opens the fintech contact segment example directly. It does not need Plan mode. You can also open these library states:

| State | What to inspect |
| --- | --- |
| `#work-plan/impact-plan` | Three steps, edit action, plan approval |
| `#work-plan/impact-segment` | Full-width segment picker, search and Create a new segment |
| `#work-plan/impact-credit` | Named segment, 20-contact scope, estimated cost and separate approval |
| `#work-plan/impact-approved` | Receipt after approving the credit step |
| `#work-plan/impact-skipped` | Receipt after keeping contacts without enrichment |

The prototype uses sample data. The 20-credit estimate is `20 contacts × 1 credit`; no production contact is added and no credit is charged by this preview.

## Implementation contract

Keep this as one plan with stable `planId`, `revision` and step IDs. Keep the selected `segmentId` and the ordered contact IDs distinct from display text. The plan approval, destination confirmation and credit approval are separate events. A user can stop at either checkpoint without silently authorizing later steps.

In QA, resolve segments from the same source as Prospects. Search must work for long lists; Create a new segment must return a real ID before adding members. Revalidate the workspace, plan revision, result revision, permissions and target IDs when the user confirms. Show the actual number added, skipped or failed.

Fetch an enrichment quote from the pricing service for the selected contacts. Display the amount and unit in the checkpoint; recalculate if the selected set changes. The final approval must identify the quote, exact contact scope, segment and plan revision. Reject an expired quote or a repeated approval. The server owns the credit check, charge, idempotency and partial-failure result. **Skip enrichment** leaves the added contacts in the segment and spends no credits.

Keep the compact visual source in `savant-studio-conversation.js` and `.css`. The coin glyph is the shared Sprouts credit icon. Secondary action comes first; the primary CTA sits on the right. Use the existing Lucide action icons, Manrope and design-system button styles. Show a real pending state while each operation runs and keep focus on the next decision when it appears. Escape closes the segment menu and returns focus to its trigger.

The QA provider must map the three decisions to authorized application operations. The local `segment-enrich` intent and its 1,100 ms stage timers are only a demonstration. Do not copy those timers, sample counts or name-based intent detection into the backend. See [Connect QA](INTEGRATION.md) for the provider boundary and `behavior-contracts.json` for the acceptance flow.
