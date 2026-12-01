# Clean Savant integration — 4 November 2026

Release branch: `savant/finalized-handoff-2026-11-04`. See [publication status and release links](SAVANT-RELEASE.md).

Preview: http://127.0.0.1:5236/?skipAuth=1

This is a new working copy. The public prototype, isolated Savant studio on5231, and earlier integration on5234 are unchanged.

## Ownership

- Main workspace copied from `signal-pane-artifact-v1-2026-11-02`.
- `savant-panel/` copied from the finalized `savant-studio-2026-11-02` runtime, including modules, assets, and its component library.
- The old main Savant pane, composer, message renderer, history, voice implementation, streaming renderer and Agent chat DOM were removed from the HTML entry points. No hidden legacy chat DOM, MutationObserver message projection, HTML/control-token bridge, or second chat store runs behind the panel.
- The isolated panel owns chat identity, history, draft/reply/files, Plan review, voice states, memory, skills, followups, activity and streaming.
- `savant-workspace-shell` owns only viewport geometry, docking, resizing and theme transfer. Its `SavantNativeShell` API name is retained for the tested shared spatial adapter; it contains no chat engine.
- `savant-workspace-host` connects structured workspace actions/results. Existing product callbacks have compatibility entrypoints, so filtering, column creation, Agent workflows and sourcing remain available. Prose is normalized to text and actions registered as callbacks; native chat markup is never mounted.
- `savant-host-messages` uses the shared decision/control styles for product-specific questions and progress. Agent canvas work remains in the main workspace through `savant-host-agents`.
- `savant-workspace-takeover` operates on real main prototype rows/drawers with the finalized cursor, glow and Stop controls.
- `savant-workspace-lists` saves approved lists through the existing Segments store. The small public `SproutsSegments.saveList` API is implemented in source and rebuilt in this copy only.

## Lifecycle

Manual page navigation changes the active page conversation and preserves each page's draft/history. Work in the departing conversation is stopped; late callbacks cannot land in the new one. Assistant-owned navigation to results or a saved list retains the originating conversation. New chat and Stop cancel pending workspace and Agent callbacks. The iframe stays mounted across page transitions.

Welcome actions submit directly. Editable suggestions replace the draft. The composer retains the isolated panel's12px bottom inset. The computer-use dock is single-line; its phase remains available to assistive technology. The source panel's Plan, voice, memory, attachment and visual treatments are retained.

## Data boundaries

This remains a local working prototype. Search results come from the main prototype records. Unsupported AI-employer/Bay-Area criteria use its explicitly labelled sample-result contract, rather than silently treating FinTech/US as those criteria. Previous-employer refinement does not claim to evaluate data absent from these records. Voice and other demonstration capabilities retain the isolated prototype's local behavior.

Saved lists use actual contact IDs and existing Segments exclusions. The receipt reports the actual saved count and omitted count; saving does not navigate. Opening the list is a separate action and retains the chat.

## Recent chats and Daily Brief entry

Recent chats uses compact single-line rows. Search opens from the magnifying glass; rename stays in Chat information. Header options no longer expose panel positioning. The direct Collapse Savant action hides the shared panel; the sidebar reopens it without creating a second conversation.

The Daily Brief React Savant drawer, its state and its sidebar interception are removed from this copy. Dashboard Savant prompts and attached files go to the shared panel. Both root HTML entry points load the rebuilt local Daily Brief bundle.

## Verification

See `qa/CLEAN-INTEGRATION-VERIFICATION.md` and the linked detailed reports. Implemented and rendered/functionally verified are separate from user acceptance. This version has been opened for review; it is not deployed or marked user-approved.
