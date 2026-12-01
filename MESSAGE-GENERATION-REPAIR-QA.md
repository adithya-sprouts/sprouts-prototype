# Message-generation repair — 22 September 2026

## Scope

Rechecked the supplied message-generation recording (full contact sheets and native-resolution frames) against the reported screenshots. Changes are confined to this unified-system candidate and its message-generation entry-point assets. Frozen V1 is untouched.

## Implemented

- Separate Smart generation and Write your own cards, each with its own action.
- Editable, grouped credit review with live totals, empty-selection validation, existing-draft credit exclusions, and explicit replacement warnings for regeneration.
- Compact processing overlay; independently scrolling contact context, preview, and Assistant with a pinned action footer.
- Shared Base UI searchable pickers for prompt library, model, dynamic fields, and context selections; no native select menus in this flow.
- Smart context categories expose item selections and counts; prompt creation supports field insertion, improvement review, saving, and reuse.
- Unsaved-edit guards, selected-step regeneration, persistent edited campaign drafts, modal focus containment/return, and keyboard tab/picker navigation.

## Verified in the browser

- Smart entry, custom prompt entry, and credit review.
- Credit totals update when message types change; zero selection disables generation.
- Prompt library selection, dynamic field insertion, prompt improvement, and saving.
- Searchable context selection, no-result state, keyboard Space selection, Escape, and focus return.
- Assistant keyboard tab switching and viewport-contained action footer.
- Editing/saving a message; unsaved edits block navigation.
- Regenerating LinkedIn alone preserves the manually edited email.
- Local Campaign Manager handoff and draft restoration after reload.
- Default viewport and narrower viewport: no horizontal overflow; viewport override reset.
- Final test browser console: no captured errors.

Six automated state/render regression tests pass (`node --test message-generation-v2.test.mjs`).

## Boundaries

This remains a local interactive prototype: deterministic draft generation and prompt improvement, sample context catalog, browser-local persistence, no charged credits, and no live campaign send or LLM integration. The only model option is the model observed in the recording. QA exercised one recipient in the browser and multiple recipients in state tests; it is not a production/backend or exhaustive cross-browser certification. User approval is pending.
