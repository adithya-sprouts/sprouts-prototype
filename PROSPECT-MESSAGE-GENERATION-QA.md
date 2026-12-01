# Prospects message generation — 12 October 2026

Implemented in the authorized unified-system release checkout. Not deployed or user-approved.

Reference: abm-message-generation_EagaVAOq.mp4 (2m43s); sampled full-recording contact sheet and detailed frame. Reused existing message-generation behavior with a Prospects-specific entry and page presentation.

- Selected-contact mail action opens Generate messages; enrichment remains a separate sparkle action.
- Shared S04 / Add to Segment modal offers AI and manual paths.
- Subsequent setup, credits, processing, regeneration and handoff use page stages, not modal overlays.
- Selected contacts across accounts stay scoped; returning retains Prospects selection and filters.
- Manual message editing with formatting; browser-local audience draft restoration.
- Blank drafts are not counted as generated messages or charged as existing drafts.
- Existing context, prompt, tone, channel and campaign controls retained.

Verified: AI generation for Alan Prescott (Ramp) and Daniel Cohen (Gusto), manual edit/save, recipient isolation, return selection, reopen persistence, bold formatting, keyboard assistant tabs, regeneration credit review. Desktop and 760px layout inspected; header compression corrected. No captured browser console errors.

Checks: 40 message-generation tests pass; node syntax checks pass for both edited JS modules; git diff --check passes; HTML entrypoints identical. Static app needs no compilation. Full repository regression suite and backend/model integration not run. Generation and credit usage remain simulated; no outreach sent.

## Inbox reference refinement

Implemented the user-approved inbox direction within the Prospects message workspace: channel rail; searchable contact rows with avatars, subjects and draft snippets; recipient toolbar; message tabs; focused reader; contained formatting composer; contact and Savant companion panels. Existing shared controls, selection scope, drafts and campaign handoff retained.

Visually verified in the running local app: default desktop (1486 × 984), 820 × 900, 390 × 844, light and dark appearance; reader, composer, contact panel, Savant panel. Corrected the contact profile styling, mobile header spacing and mobile companion presentation during verification. Viewport restored afterward.

Functionally verified: contact/company search; recipient pager and row selection; Email/LinkedIn channel switching; keyboard message tabs; save/cancel; switching blocked while editing; returning to Prospects retains selected contacts; saved audience drafts restored on reopening. No captured browser console errors. Regeneration estimate now counts replacement drafts correctly (covered by regression test). All 40 message-generation tests pass; JS syntax and whitespace checks pass. HTML entrypoints remain identical. There is no build/lint script for this static release; the unrelated repository-wide suite was not rerun.

Status: implemented, visually verified, functionally verified. Final result awaits user review. Not deployed. Generation remains simulated; no outreach sent.

Preview: /private/tmp/abm-review/message-inbox-refined.png

## Rail correction after user review

Removed the extra channel rail after the user rejected it. Channel navigation now uses only the existing message tabs. Contact details moved into a labeled button beside the recipient; Ask Savant stays in the page header at desktop and mobile sizes. Removed unused rail styles and retained reduced-motion behavior.

Verified desktop and 390px layouts; contact panel open/close; Savant open/close; Email and Call script tab navigation. 40 message-generation tests passed; syntax and diff checks passed. No additional deployment or repository-wide checks. Screenshot: /private/tmp/abm-review/message-inbox-no-rail.png. Result awaits user review.

## Message enrichment panel

User clarified that enrichment means message context and generation inputs. Added a dedicated Message enrichment panel in the Prospects workspace, visible by default on wide desktop and accessible through the labeled Enrichment header control. Reused the existing context selectors, custom-prompt editor, tone, channel selection and model controls. Context and Offerings are expanded initially. Scope explicitly covers the selected contacts. Existing regeneration review remains required before replacing drafts. The former account-entry Savant surface is unchanged.

Verified: default desktop and 390px panel; context picker selection/removal; regeneration review and cancel without changing draft copy; switching to custom instructions; empty-instruction validation; close/reopen on mobile and desktop. No captured console errors. All 40 existing message-generation tests, JS syntax and diff checks pass. Backend generation remains simulated; no deployment. User review pending. Preview: /private/tmp/abm-review/message-enrichment-panel.png.

## Continuous message sequence — October 12

Implemented in the Prospects message workspace only:
- Every message for the current recipient stays expanded in one vertical reader, in sequence order, including the full call script.
- The fixed top message controls scroll to their sections. The active control and footer position follow scrolling; Left/Right/Home/End support keyboard navigation.
- Inline editing remains attached to its message while scrolling or jumping to another anchor. Save/cancel and the existing recipient-change guard preserve draft ownership.
- Enrichment rerenders retain the reading offset within the current message. Contact switches start the new contact at the first message.
- Each Read/Edit control has its own motion identity and positioned container, preventing shared indicator geometry from creating horizontal overflow or excess vertical space.

Verification:
- `node --test message-generation-v2.test.mjs`: 41 passed, including complete sequence order, recipient isolation, and an unsaved edit with another active anchor.
- JavaScript syntax checks for message-generation-v2.js and prospect-message-entry.js passed. `git diff --check` passed. Both HTML entry files match.
- Exact local screen checked at the normal 1507px desktop viewport and at 390 × 844. Confirmed all seven sections, anchor alignment, natural-scroll tracking, keyboard End, no reader/nav horizontal overflow at 390px, recipient reset, and Message enrichment position preservation.
- Entered temporary text in the second message, navigated to the fourth, changed an enrichment disclosure, returned and canceled. Original draft restored. Saved the unchanged draft to exercise the save path; all seven sections remained present.
- Browser error log checked: no errors returned. Responsive viewport override reset.
- Proof: `/private/tmp/abm-review/message-scroll-sequence.png`.

Status: implemented, visually verified, and functionally verified locally. Awaiting user review. No deployment in this iteration. No build/lint script is configured for this standalone static checkout; no unrelated regression suites rerun.

### Connected timeline refinement

Applied the user's connected-sequence reference: a continuous vertical rail joins channel nodes, with full message text in soft preview surfaces. Removed dividers between separate letters and duplicate channel titles. Email subjects remain visible and editable; the contact header identifies the recipient for the full sequence. The end marker closes the same rail.

Verified the exact desktop and 390px layouts, node alignment, preview wrapping without horizontal reader overflow, anchor navigation, and editing/cancel within a middle step. The 41 message-generation tests and JavaScript syntax/diff checks still pass. Screenshot: `/private/tmp/abm-review/message-connected-sequence.png`. Implemented and verified locally; user review pending.

## Illustrated choice and grouped channel anchors

- Removed the visible Generate messages label from the selection bar; retained its accessible name and tooltip.
- Added two side-by-side AI/manual cards inside the shared Add to Segment modal anatomy. Matching transparent illustrations were produced with built-in imagegen; assets and exact prompts are saved in `assets/message-generation/prospect-choice-v2-prompts.md`.
- Grouped top sequence anchors by channel with counts for the currently previewed contact: Email 3, LinkedIn 3, Call 1. All seven message sections remain visible in the connected vertical sequence. Channel anchors scroll to the first corresponding message, and their active state follows reading position. Footer navigation still moves through individual messages.

Verified on desktop: illustrated chooser and image loading; icon-only entry; AI and manual paths; grouped anchor alignment; natural-scroll tracking; keyboard Home/End; Escape dismissal and focus restoration; light and dark appearance. Original selected audience (Alan Prescott and Daniel Cohen) and light appearance restored. No extra drafts generated. Screenshots: `/private/tmp/abm-review/message-choice-illustrated.png` and `/private/tmp/abm-review/message-channel-anchors.png`.

Checks: 42 message-generation tests passed; both JavaScript syntax checks and `git diff --check` passed; HTML entrypoints match. No build/lint script exists for this static checkout. Implemented, visually verified, and functionally verified locally; user approval pending. Not deployed.

Latest user direction: desktop is the current target. Stop further mobile optimization and repeated mobile checks. Desktop proof was saved and the temporary browser viewport override cleared.

## PM-ENRICH-02 — Desktop enrichment workflow and external handoff

The user requested a thorough visual and UX revision of the Prospects message enrichment panel, then clarified that these messages are taken outside Sprouts. This authorizes the panel and its export handoff. Other message-entry workflows retain their existing behavior.

### Scenarios and decisions

| User job | Previous friction | Implemented interaction |
| --- | --- | --- |
| Focus messages on an offering or pain point | Accordion inside accordion, then dropdown; selections hidden behind counts | Context tab shows selected summaries; one click opens a direct selection list with Back/Done. Only the longer offerings catalog has search. |
| Refine writing or use a reusable prompt | Mode, tone, and model mixed with source configuration | Writing tab preserves context-led generation, custom prompt library, insert field, improve/save prompt, and tone. The single available model is a read-only value. |
| Refine one contact or a whole audience | Always regenerated every selected contact | Explicit current-contact/all-contact scope above the settings. |
| Change one touch or channel | Repeated blue checkbox chips | Messages tab with channel selection, mixed state, and disclosed individual touches. Unselected drafts remain in the sequence. |
| Preserve manually written work | Regeneration could replace selected edits | Keep manual edits is enabled by default; skipped drafts are named in the estimate and review. It can be switched off explicitly. |
| Review cost and consequence | Repeated selections on another page, away from the drafts | In-panel review gives exact channel counts, replacement/new draft counts, edit protection, and credits while keeping messages visible. Progress and cancellation remain in the panel. |
| Take finished copy outside Sprouts | Campaign Manager handoff | Export messages offers CSV download and formatted copy of all saved drafts. Blank drafts are omitted. Prospects drafts persist only under the audience-specific key; they no longer write to the campaign-draft key. |

Source of truth: live Global Search/Prospects Manrope, compact controls, shared icons, tokens, selection states, and the existing Base UI picker. Existing Add to Segment entry modal, connected reader, contact queue, recipient data, and manual editing are retained. This is a bounded local replacement of the enrichment panel and Prospects handoff, not a wider component migration.

### Verification

- 50 message-generation tests passed. Added coverage for current-contact isolation, protected/manual edit replacement, exact credit scope, reset without draft mutation, empty/invalid input, direct context selection, external export payload, CSV escaping, and audience-only persistence.
- `node --check message-generation-v2.js` and `git diff --check` passed. HTML entrypoints match.
- Rebuilt the edited `message-generation-controls.jsx` bundle with the existing esbuild dependency. No package installation. No separate lint script exists for this static checkout; unrelated repository suites were not rerun.
- Desktop at 1507 × 984: Context, Writing, custom prompt, Messages, direct picker, empty search, partial channel state, inline review, progress/cancel. Light and dark appearances inspected. No mobile work in this iteration.
- Keyboard tab navigation, Escape from context selection, focus return, prompt validation, zero-message blocking, clear/reset, and preserved reader content checked. Fixed the mixed checkbox visual and accessible state found during QA.
- Actual CSV download verified: 14 rows, 2 contacts, 6 email messages, 6 LinkedIn messages, 2 call scripts, no empty bodies. Copy action reported 14 drafts copied.
- Canceled a running regeneration and compared the rendered sequence: draft text remained unchanged. Existing saved drafts were not regenerated during browser QA. Mutation behavior is covered by the scoped tests.
- No horizontal overflow in the desktop reader, panel, tabs, or footer. Seven reader sections remain present.

Evidence: `/private/tmp/abm-review/enrichment-before.png`, `enrichment-redesigned.png`, `enrichment-context-picker.png`, `enrichment-messages.png`, `enrichment-review.png`, and `enrichment-dark.png` in the same folder.

Status: implemented, visually verified, functionally verified locally; final design awaits user review. No deployment. AI generation remains simulated; export/download and copy work locally.

## PM-ENRICH-03 — Agents colored context icons

User requested the existing Agents colored icon treatment with relevant Lucide glyphs. Applied only to the eight Context identity/category rows. Uses the shared `ag-colored-glyph enrichment-icon` classes and existing palette, with compact 32px tiles and 16px vectors rendered from the installed Lucide package.

Mapping: Contact & company → ContactRound; Offerings → Tag; Insights → Lightbulb; Pain points → CircleAlert; Features → Puzzle; Outcomes → Goal; Testimonials → MessageSquareQuote; Active customers → Handshake.

Implemented and visually verified in the exact local desktop Context panel. All eight tiles resolve their shared color tokens. Insights opens the selection view; Escape returns focus to its row. Existing selection counts and drafts retained. JavaScript syntax, diff whitespace and matching HTML entrypoints pass; existing 50 message-generation tests pass. No new bundle, mobile QA or deployment required for this static icon-only refinement. Dark mode was not rechecked in this iteration; the existing shared Agents styles supply theme colors. Final visual approval remains with the user.

Proof: `/private/tmp/abm-review/enrichment-colored-icons.png`.

## PM-ENRICH-04 — Context picker UI repair

The reported Offerings search showed nested focus outlines, cramped input geometry and an ambiguous Clear action alongside empty search results. The picker now uses one 36px search field with one focus treatment, a separate clear-search icon, an explicit Clear selection action and a no-results state with a Clear search recovery button. Search trims surrounding whitespace. Selection toolbar is hidden when no results exist; selected totals remain visible in the footer.

Checkbox changes and selection clearing now update the existing picker and footer in place. This keeps checkbox focus, search text, scroll position and the adjacent draft editor intact.

Verified at desktop size in a separate local browser tab because the user's original tab contained an open draft edit: populated Offerings, zero results, clear-search recovery retaining two selections, whitespace-insensitive filtering, mouse and keyboard selection retaining focus, Clear selection producing zero checked options and disabling itself, and the short Insights picker. Input has 0px inner border/outline; field is 36px with no overflow. Existing 50 tests pass; syntax, diff whitespace and matching entrypoints pass. No new bundle needed for static JS/CSS. Mobile and dark-mode passes were not repeated for this bounded picker repair. No deployment. User approval of the rendered refinement remains pending.

Proof: `/private/tmp/abm-review/context-picker-empty-fixed.png`, `/private/tmp/abm-review/context-picker-list-fixed.png`.

## PM-COPY-01 — Message-generation copy audit

User requested a workspace-wide reduction of filler copy. Scoped to the Prospects message-generation entry, reader, enrichment panel, and its first-generation/review states. Generated outreach bodies and the other message-flow entry points remain outside this copy edit.

| Area | Change |
| --- | --- |
| Enrichment footer | One row: message count, credit cost, Reset when changed, Review. Removed Changes ready, repeated audience count, always-on reassurance, and the repeated protected-edit note. |
| Context | Kept category labels, selected inputs and Included. Removed personalized-for-each-recipient explanation, repeated Add-category labels, obvious picker instructions and empty-state prose already covered by Clear search. |
| Writing / Messages | Kept actionable labels and controls; removed introductory headings, tone definitions and explanations of ordinary selection behavior. Model label shortened. |
| Review | Exact channel/step scope, credits, replacement count and manual-edit protection remain at the decision point. Removed input-count trivia and repeated nothing-sent / unchanged statements. |
| Reader / queue | A single workspace save/edit status. Removed repeated saved-draft notices, read-mode word counts, extra editing headings, selected-contact headings and queue/footer count duplication. Queue title now correctly describes Contacts. |
| Entry / first generation | Shortened card descriptions and audience copy. Prospects generation page says Choose messages and Generate. |

Implemented and desktop verified: chooser, full reader/context with dirty footer, Writing, Custom prompt/empty-prompt blocking, Messages, Offerings picker, Review with 12 replacements and 2 edited drafts kept, Reset, editing/cancel, and the first-time generation page. Footer has no horizontal overflow. Existing 50 tests pass after updating assertions for the requested copy; behavior assertions retained. Syntax, matching entrypoints and diff whitespace pass. No standalone compile needed for static JS/CSS. No mobile or dark-theme pass for this text-focused change. No deployment; user visual approval remains pending. Verification used a separate tab to preserve the original open draft editor.

Proof: `/private/tmp/abm-review/copy-audit-workspace.png`, `/private/tmp/abm-review/copy-audit-review.png`.

## PM-NAV-02 — Move message navigation to the top

Moved the message count/name and previous/next message controls into the reader's top bar. Removed its former contact pager and the duplicate bottom bar. Contacts continue to switch through the left list. Rendered desktop verification confirms Next advances to 2/7, selecting Daniel updates the name and resets to 1/7 with Previous disabled, and neither old navigator remains. Existing 50 tests pass (updated navigation-region lookup to allow both top navigation and channel anchors). Syntax, entrypoint equality and diff checks pass. No mobile, theme or unrelated-page checks for this scoped move. User's open draft editor preserved in the original tab. Local only; no deployment.

Proof: `/private/tmp/abm-review/top-message-navigation.png`.

## PM-EDIT-03 — Direct message editing (2026-10-12)

**Implemented:** Removed the Read/Edit segmented control from the Prospects message sequence. Click the subject, message, or a call-script section to edit that text in place. A pencil appears on hover or keyboard focus. Only the active message shows formatting and Save/Cancel. Existing text nodes are upgraded without rerendering the message, preserving the clicked caret and text geometry. The Account Intelligence editor retains its existing entry behavior.

**Visually verified:** Desktop browser, continuous sequence with enrichment open. Email body and subject bounds were identical before/after entry (body 449 × 336 at x366/y409; subject 491 × 28 at x345/y346 in the 1280 × 720 view). Final full workspace also inspected at the browser's current desktop size. Proof: `/private/tmp/abm-review/inline-message-edit.png`. No mobile checks performed, per user direction.

**Functionally verified:** Direct body click placed the caret within the clicked sentence; subject click opened that field; subject save survived contact switching and the QA change was restored. Outside clicks retained edits; trying to change contact kept the unsaved draft with a Save/Cancel reminder. Cancel restored original copy. Keyboard Enter on the LinkedIn pencil opened the message; selected text could be bolded and Cancel restored it. A call-script click focused Section 3, and Cancel restored the original section. Browser reported no console errors. All temporary QA edits were canceled or restored.

**Checks:** 50 existing tests pass (including strengthened active-message editor assertions), JavaScript syntax check, whitespace diff check, and identical HTML entrypoints. This static JS/CSS change has no separate compilation step.

**Approval:** User approved click-to-edit direction with “yes pls fix.” Implemented and verified locally; no deployment performed and final visual approval remains with the user.

## PM-ENRICH-05 — Shared controls, model picker, and panel overlay (2026-10-12)

**Approved scope:** User requested repair of the Prospects message-generation subject focus appearance, model control, segmented controls, dropdowns, and Contact details layering. This is a refinement of the active message workspace.

**Reference comparison:** The live Global Search component rules in `index.html` use `.seg` for mutually exclusive controls and `.selectbox` / `.pop` anatomy for dropdowns. The prior enrichment UI used bespoke `.mg-tone` and `.mg-assistant-tabs` segments, a read-only model note, and the older `.mg-picker` visual styling. Custom column creation in `enrichment-studio.js` owns the model catalog and provider logo mapping. The message workspace now uses those reference classes, source values, and marks; the Base UI popover still handles keyboard focus and dismissal.

**Implemented:** Writing mode, tone, and contact scope use the live `.seg` anatomy; scope now hugs its contents. The model control is an interactive `.selectbox` with provider identity, a provider-logo model menu sourced from Enrichment Studio, and a selected-state check. Prompt library and common picker styling follow Global Search dropdown geometry. Model changes enter the existing generation state, Reset restores the prior model, and Review shows the chosen model. The subject's focused underline was removed. Contact details renders over an inert enrichment panel and closing it restores the same enrichment tab and settings.

**Visually verified:** Desktop local preview at 1280 × 720; inspected default Writing state, model menu with source logos, custom prompt library, Contact details overlay, returned Writing panel, email subject focus, and review with changed model. Proof: `/private/tmp/abm-review/enrichment-controls-final.png`, `/private/tmp/abm-review/model-picker-final.png`, `/private/tmp/abm-review/contact-overlay-final.png`, `/private/tmp/abm-review/model-review-final.png`. No mobile work was performed, per user direction.

**Functionally verified:** Selected Claude 4.5 Sonnet and GPT-6 Luna; selection updated the trigger and showed Reset. Reset returned to Claude 4.5 Haiku. Review displayed the chosen model. Contact details covered enrichment while retaining the Writing tab in the background; close restored Writing and keyboard focus to Contact details. Subject remained editable with computed border, outline, and shadow all absent. Browser console had no errors.

**Checks:** 51 message-generation tests pass; esbuild controls bundle, JS syntax checks, `git diff --check`, and identical HTML entrypoints pass. Implemented, visually verified, and functionally verified locally; final visual approval is the user's decision. No deployment was performed.

## PM-GS-01 — Global Search typography and control audit (2026-10-12)

**Reference:** Compared the rendered Global Search results and approved Add to segments modal with the Prospects message flow at the same 1280 × 720 desktop viewport. Computed styles confirmed Manrope in both screens. The Add to segments and Generate messages modal titles already share 15.5px/800 typography, so the choice modal title was retained.

**Corrections:** Enrichment scope, writing mode, and tone segments now match Global Search's 11.5px/700 button typography and 8px control radius; they previously inherited 13px/500. The model and prompt dropdown triggers use 12.5px/700, matching the Global Search selectbox instead of 12px/750. Contact names now use the Global Search table-name metric, 12.75px/700. The oversized Contacts heading is 16px/700, with normal letter spacing; message subject tracking is normal and its weight reduced to 600, matching the Global Search detail-title treatment. Sequence labels, channel anchors, enrichment category names, tabs, context options, and export menu text follow the same compact scale. Checked context options now use the quiet selected surface and border seen in Add to segments instead of a strong blue fill.

**Visual and functional verification:** Inspected the choice modal, multi-contact workspace, sequence anchors and scroll, inline edit/Cancel, Context picker including zero results and recovery, Writing and custom prompt menus, model logo selection/reset, Messages controls, Review, export menu, and Contact details overlay/return. Switched between Alan and Daniel and confirmed the recipient, draft sequence, and counts changed together. Checked light and dark desktop themes; restored light. The local preview reported no browser console errors. Existing drafts were retained; no regeneration or export was executed during this audit. Mobile was excluded per the user's direction.

**Checks:** 51 scoped tests pass; JavaScript syntax checks, `git diff --check`, and byte-identical HTML entrypoints pass. This static prototype has no separate package build in the authorized checkout. Implemented, visually verified, and functionally verified locally. User approval of the revised look remains pending; no deployment was performed.

## PM-REVIEW-06 — Post-Review modal flow (2026-10-12)

**Approved scope:** User requested that the flow after the enrichment panel's Review button use modals. The enrichment controls remain in the sidebar; Review, generation progress, and completion now appear as centered dialogs over the message workspace.

**Reference and implementation:** The dialogs use the approved Add to Segment anatomy: a compact Manrope title and subtitle, colorful contextual icon, restrained border and shadow, clear close and footer actions, semantic light/dark tokens, and a stable 480px desktop width. Review summarizes selected channels, model, credits, replacements, and protected edits. Generation has a cancel action. Completion returns to the saved messages and export workspace. The Prospects renderer now preserves these three overlays as dialogs instead of converting them to page sections. The original initial generation page flow is unchanged.

**Visual verification:** Inspected the exact Review dialog in the 1275px desktop preview in light and dark modes; restored light. The message workspace and enrichment panel remain visible behind the scrim. Light preview: `/private/tmp/sprouts-review-modal-2026-10-12.png`. No mobile work was performed, per user direction.

**Functional verification:** Review opens with focus in the dialog; Shift+Tab wraps to its last action; Escape dismisses and returns focus to Review. Regenerate shows a modal progress state, then a modal completion state; View messages closes it and leaves the enrichment sidebar and 14 saved drafts in place. The test pass includes the modal states and ensures no Campaign Manager handoff appears in this Prospects result.

**Checks:** 52 message-generation tests pass; JavaScript syntax, `git diff --check`, and identical HTML entrypoints pass. This static prototype has no separate package build. Implemented, visually verified, and functionally verified locally. Final visual approval remains with the user; no deployment was performed.

## PM-LOGO-07 — Contact photo and account identity in the queue (2026-10-12)

**Approved scope and correction:** The user clarified that the contact photo must lead each message workspace row, with a small company logo immediately before the contact name. Only the selected-contact queue changed; the message reader continues to show the person's photo.

**Implementation:** Queue rows use the existing 32px contact photo as their leading image. An 18px account logo sits inline before each contact name. Logos resolve the existing product mapping, then an account record logo, then the Philips asset where applicable. Accounts without an image use initials; a failed image also falls back to initials. Ramp and Gusto use their existing PNG assets.

**Visual and functional verification:** Inspected the exact two contact rows at desktop size in light and dark modes, restoring light afterward. Alan and Daniel photos lead their rows; Ramp and Gusto logo images both loaded at 512px intrinsic resolution into 18px inline tiles beside the names. Switching Alan to Daniel changed the reader's name, account, and message sequence. Corrected light proof: `/private/tmp/sprouts-contact-photo-inline-logo-2026-10-12.png`. No mobile work was performed, per user direction.

**Checks:** 53 message-generation tests pass; JavaScript syntax, `git diff --check`, and identical HTML entrypoints pass. Implemented, visually verified, and functionally verified locally. Final visual approval remains with the user; no deployment was performed.

## PM-INSIGHT-08 — Draft insight and context hierarchy (2026-10-12)

**Correction:** The expanded Draft context is now a compact message insight with a concise rationale and up to three inputs that actually occur in the saved draft. It omits unused selected context and the former raw category dump. Contact & company in the enrichment panel is an unboxed informational line above the editable sources, so it no longer appears selected. The contact queue keeps the person's photo beside their name and places a 16px account logo beside the company name, superseding the logo placement described in PM-LOGO-07.

**Verification:** Inspected Alan's expanded insight and the side panel in light and dark desktop themes, restored light, and switched to Daniel to confirm recipient-specific context. The Ramp logo loaded in the rendered queue; the insight, baseline line, and company line use the existing Manrope UI font without horizontal overflow. Light proof: `/private/tmp/sprouts-message-insight-final.png`; dark proof: `/private/tmp/sprouts-message-insight-and-company-logo-dark.png`. No mobile work was performed, per user direction.

**Checks:** 54 scoped message-generation tests pass; JavaScript syntax, `git diff --check`, and identical HTML entrypoints pass. The authorized static prototype has no separate package build. Implemented, visually verified, and functionally verified locally. User visual approval remains pending; no deployment was performed.

## PM-REVIEW-09 — Review modal spacing and icons (2026-10-12)

**Correction:** Removed the inherited 13px top margin from Review's channel descriptions, so each description sits directly below its channel name. The replacement and protected-edit counts are separate phrases with an explicit gap. Review, progress, and completion headers use the existing colored Agents glyph treatment. Review credits use the shared credits icon as a leading glyph.

**Verification:** Inspected the exact Review modal in light and dark desktop themes, then restored light. Confirmed the description margin is 0px, the impact gap is 12px, the credit SVG is present, and the modal has no horizontal overflow. Escape dismisses Review and returns focus to the Review button. Light proof: `/private/tmp/sprouts-review-modal-spacing-final.png`. No mobile work was performed, per user direction.

**Checks:** 55 scoped message-generation tests pass; JavaScript syntax, `git diff --check`, and identical HTML entrypoints pass. The authorized static prototype has no separate package build. Implemented, visually verified, and functionally verified locally. User visual approval remains pending; no deployment was performed.

## PM-SUBJECT-10 — Subject edit outline (2026-10-12)

**Correction:** The editable email subject now has the same blue border, soft focus ring, white surface, and 10px corner radius as the message body editor. The two boxes align at the same left and right edges. Read mode keeps the plain heading.

**Verification:** Inspected the first email in light and dark desktop themes, then restored light. In light mode, subject and body editor both measure 486px wide at x345, and the subject border uses `var(--accent-line)`. The border persists when focus moves to the body, and Cancel returns the unchanged subject to read mode. No browser warnings or errors were reported. Light proof: `/private/tmp/sprouts-subject-edit-border-light.png`. No mobile work was performed, per user direction.

**Checks:** 55 scoped message-generation tests pass, `git diff --check` passes, and both HTML entrypoints remain byte-identical. This static CSS refinement has no separate package build. Implemented, visually verified, and functionally verified locally; user visual approval remains pending. No deployment was performed.

## PM-REVIEW-11 — Remove redundant Review details (2026-10-12)

**Correction:** Removed the tone/model line and draft replacement/edit count line from the Prospects Review modal. Channel selections, credit total, cancellation, and generation behavior remain in place.

**Verification:** Opened Review for Alan's seven saved messages in an isolated desktop browser tab. The rendered dialog shows only the contact, channel summary, credits, and actions. Escape dismisses it and returns focus to Review. The user's existing tab and in-progress edit were left untouched. No mobile check was run, per user direction.

**Checks:** 55 scoped message-generation tests pass; JavaScript syntax and `git diff --check` pass. The prototype is static with no separate build. Implemented, visually verified, and functionally verified locally. User visual approval remains pending; no deployment was performed.

## PM-SAVED-12 — Contact message column and viewer (2026-10-12)

**Requested scope:** Add a Messages column to Prospects Contacts. Its action opens all saved messages for that contact in a modal and offers export for use outside Sprouts.

**Implementation:** The pinned Messages column sits beside Contact and shows a View messages action with the saved count. Existing audience drafts are resolved to their individual contacts; new Prospects saves update that contact's library. The Add to Segment dialog shell presents Email, LinkedIn, and Call script drafts in one vertical sequence, with channel anchors, Copy all, and Download CSV. Contacts without saved drafts show a dash. CSV fields are quoted and spreadsheet formulas are neutralized.

**Visual and functional verification:** In an isolated 1275px desktop browser tab, inspected the table and viewer in light and dark themes and restored light. Alan and Daniel each opened their own seven messages, with their respective Ramp and Gusto copy. The LinkedIn anchor scrolled to its section. CSV export displayed the seven-message success confirmation; closing the dialog returned focus to the corresponding View messages action. No mobile work was performed, per user direction.

**Checks:** 58 scoped tests pass. Both changed JavaScript files pass syntax checks, `git diff --check` passes, and the two HTML entrypoints remain byte-identical. The authorized static prototype has no separate package build. Implemented, visually verified, and functionally verified locally. User visual approval remains pending; no deployment was performed.

## PM-SAVED-13 — Connected message timeline and identity (2026-10-12)

**Correction:** The saved-message modal now uses the same step nodes, connecting rail, draft boxes, and end marker as the message-generation sequence. The modal header leads with the contact photo; the account logo sits beside the company name beneath it. Channel shortcuts, Copy all, and CSV export remain available.

**Verification:** Inspected the exact modal in light and dark desktop views, including Alan/Ramp and Daniel/Gusto identity, channel scrolling, and the final Call script/end marker; restored light mode. An additional 1275px desktop render confirmed the final 20px Ramp logo and contact photo in the header. No mobile check was run, per user direction.

**Checks:** 58 scoped tests pass, including saved timeline markup and export coverage. JavaScript syntax, `git diff --check`, and byte-identical HTML entrypoints pass. The static prototype has no separate package build. Implemented, visually verified, and functionally verified locally; user visual approval remains pending. No deployment was performed.
