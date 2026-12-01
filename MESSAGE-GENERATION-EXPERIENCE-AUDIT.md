# Message generation: experience audit and upgrade proposal

Date: 22 September 2026

Status: audit complete; proposals below are not implemented or user-approved. Existing repair and illustration work is a separate checkpoint. No runtime UI changed during this audit.

## Direction

Keep the reference journey: choose a method → configure/review credits → generate → review and edit → optionally regenerate → hand off to Campaign Manager. Upgrade the quality of decisions and continuity within that journey, not its information architecture.

The visual source of truth is the live Sprouts V2 Manrope typography, compact controls, neutral surfaces and restrained indigo selection. The video is the source for capabilities. Glass illustrations belong at the method choice and completion moments; message editing and settings should remain quiet, functional work surfaces.

## Evidence and limits

- Reviewed the supplied `msg-generation_HwqMHlal.mp4` through extracted overview sheets and detailed frames covering setup, credit review, generation, message review, editing, assistant settings, custom prompts and handoff.
- Inspected the current candidate's rendered chooser and review journey, plus its JS, CSS and picker implementation. Existing repair QA records the browser paths already exercised.
- Ran all six existing unit tests: pass. These cover only a small subset of the journey and do not establish reference parity.
- Ran isolated state probes: seven available recipients render only five choices; a missing recipient/message combination renders as a populated “Draft” while remaining absent from stored content. These are reproduced function-level defects, not yet separately reproduced through a full multi-recipient browser journey.
- Persistence, scope and handoff findings below are code inspection unless noted. The recording cannot establish backend reliability, persistence or unshown error states. No claims are made about those aspects of the original product.
- This implementation is a local simulation: generation is deterministic, the model selector does not invoke an LLM, and no credits or outreach are sent.

## Reference strengths to retain

1. Separate Smart generation and Write your own paths, each with its own action.
2. Editable message-type selection and a credit review before generation.
3. Recipient context beside channel-based messages, without leaving the review workspace.
4. Rich-text editing, a structured call script, and generation of an individual missing message.
5. Specific context selection, custom prompts, dynamic fields, prompt improvement and saving.
6. An explicit Campaign Manager handoff rather than automatic sending.

## Visual and functional comparison

| Area | Reference observation | Current candidate / gap | Recommended standard |
| --- | --- | --- | --- |
| Method choice | Two distinct actions make the paths understandable. | Glass art helps recognition, but cards consume most of the first viewport and available recipients can be hidden. | Retain two actions and illustrations; compact supporting text; expose every recipient with a bounded, searchable list when needed. |
| Credits | Message selections and costs are editable together. | The repaired grouped selection and live total work in tested paths. “Types” and actual generated draft counts still diverge for sparse recipient histories. | Show recipients × selected messages, existing drafts skipped and exact incremental cost. Keep selection, total and confirmation visually connected. |
| Generating | Existing review context remains useful; per-message loading appears. | Current flow uses a timed modal and has no partial-failure model. | Preserve the owning surface; honest queued/generating/ready/failed states per message. Retry failures without replacing successful drafts. Never fabricate progress percentages. |
| Review layout | Rich context is available, but long biographies and repeated reasoning make scanning slow. | Cleaner reading surface, but some reference context is absent and repeated headings dilute hierarchy. | Stable recipient rail, a dominant readable message column, optional assistant. Compact context summaries with expandable details; preserve all available reference information. |
| Message editing | Rich-text tools and structured call-script sections are visible. | Textarea-only editor; call copy omits proper objection handling. | Restore a compact formatting toolbar and Opener, Key talking points, Objection handling, Closing and Voicemail structure. Preserve edits on navigation. |
| Missing messages | An ungenerated message offers Generate. | Missing content is silently synthesized during rendering and labelled Draft. | Explicit Not generated state and a scoped Generate action. Rendering must never create content. |
| Personalization evidence | Reasoning explains intent, but large repeated blocks compete with message copy. | “Why this message?” lists selected context, not necessarily evidence actually used. | A short hook/relevance explanation; expandable source context. Distinguish selected inputs from used evidence and label unavailable provenance honestly. |
| Assistant | Broad context and prompt controls are valuable; long forms create repeated scrolling. | Better pickers, but generic Regenerate applies across selected recipients while only one is visible. | Explicit affected recipient/message scope beside the action and cost. Preserve unrelated messages, drafts and disclosure state. |
| Prompt authoring | Library, dynamic fields, model and improvement controls are visible. | Only one saved-prompt slot; switching templates overwrites instructions without a guard. Save errors can be swallowed. | Protect modified instructions, accurately acknowledge saves, and keep the prompt editor central. Named multi-prompt management is a separate product addition, not presumed parity. |
| Handoff | Review leads into Campaign Manager. | Current draft counts can overstate content; a single storage slot overwrites prior handoffs; unchosen Day 1/4/7 timing appears. | Count actual drafts; distinguish handoff from sending; preserve separate drafts; leave timing unset unless explicitly configured. |

## Priority findings

### P0 — trust and data integrity

- **MG-01: Honest message states.** Remove render-time fallback generation; track existence per recipient and message, restore the reference's single-message Generate affordance, and compute counts from actual content. Test mixed histories, changing recipients and selective generation.
- **MG-02: Draft continuity.** Saved edits before handoff currently live only in memory; opening a new flow resets them. Introduce resumable local drafts with explicit saved/unsaved/failure feedback and a close guard where needed. Preserve separate handoffs rather than replacing the single storage slot. This is local durability, not an assertion of server sync.
- **MG-03: Explicit regeneration scope.** Show precisely which recipients and message types will change before confirmation. Existing edits outside that scope must remain byte-for-byte unchanged. A current-recipient/all-recipients selector and undo are proposed additions requiring approval.
- **MG-04: Truthful handoff.** Remove unconfigured cadence, count only existing drafts and identify unresolved placeholders before handoff. Storage failure cannot end in an unqualified success state.

### P1 — reference capability and review quality

- **MG-05: Editor parity.** Restore formatting and complete call-script structure; test formatting survives edit, cancel, save, recipient switching and reload.
- **MG-06: Complete audience/context.** Remove the five-recipient visibility cap. Restore available company/contact context without fabricated enrichment. Provide access to the context rail at narrow widths rather than simply hiding it.
- **MG-07: Review composition.** Reduce repeated headings and excessive weight, keep one primary action per stage, and preserve message reading width when the assistant opens. Keep the established font and control geometry. No full-screen gradient or additional decorative icons.
- **MG-08: Prompt safety.** Protect modified instructions when changing templates; show real local save outcomes; distinguish deterministic demo improvement from genuine AI improvement.

### P2 — resilience and finish

- **MG-09: Recovery states.** Design and simulate empty input, no context, partial generation failure, retry and cancellation; preserve successful work. Backend contracts remain separate implementation work.
- **MG-10: Interaction continuity.** Preserve focus, scroll and expanded context sections across local updates. Audit keyboard tab semantics, picker dismissal, reduced motion, contrast, long content and small viewports.
- **MG-11: Evidence clarity.** Separate selected inputs from actual attribution. Do not invent source citations or label generic sample prose as verified personalization.

## First bounded checkpoint proposed for approval: MG-01

**Exact surfaces:** message cards in preview; credit counts for individual generation; preview and handoff draft totals.

**Before:** missing recipient/message content can appear as a ready Draft. Reference offers Generate for missing content.

**After:** an ungenerated card uses the existing neutral card shell, channel icon and typography, with “Not generated” status and a compact Generate action. No placeholder body is presented as real copy. Generation uses the existing credit confirmation and loading treatment, scoped to that one message. Draft totals reflect stored content only.

**Retained:** channel grouping, accordion behavior, two generation methods, existing editing, assistant settings, bulk generation and handoff sequence. No new navigation or visual language.

**Semantics changed:** absent content is now visibly absent; per-message generation is restored. No automatic generation or charge on view. This prototype continues to charge nothing.

**Acceptance:** generate Email for recipient A, add B and generate LinkedIn only; B's Email remains Not generated, totals exclude it, and Generate targets only B's Email. Cancelling changes nothing. Confirming creates only that draft. A's edited Email survives. Verify rendered cards, keyboard focus, counts, narrow layout and local handoff.

**Rollback boundary:** message rendering, scoped-generation handling and related count helpers in `message-generation-v2.js`, plus only any necessary scoped card CSS and tests. No shared tables, drawers, navigation or frozen baseline edits.

Follow with MG-02, then MG-05/MG-07 as separately approved checkpoints. The review workspace should become the strongest part of the experience, not just the illustrated entrance.

## Release bar

Do not call this flow complete based on the six passing unit tests. Required coverage includes both generation methods, multiple recipients with mixed message histories, all seven message types, rich-text edits, cancellation, selective regeneration, save failures, reload/resume, keyboard operation, narrow layouts, reduced motion and a truthful handoff. Record implemented, rendered, functionally tested and user-approved independently for each checkpoint.
