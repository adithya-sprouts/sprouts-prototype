# Instructions for implementation agents

Read START-HERE.md, INTEGRATION.md and BOUNDARIES.md before changing the integration.

1. Treat the supplied Savant source and component contracts as the visual reference. Reuse it; do not redraw the UI from screenshots.
2. Keep one conversation owner. Do not reintroduce hidden legacy chat DOM, a second composer or a DOM-observer message bridge.
3. Keep records and durable output in the main workspace. Savant owns messages, progress, questions, approval and recovery.
4. Implement the provider against the application's real APIs. Do not invent endpoints or report a fixture as a live result.
5. Scope events to workspace, page, chat and task. Abort work on Stop, New chat, route change or unmount; ignore late events.
6. Preserve stable IDs and revisions for messages, plans, files, lists and memory. Do not use display text as identity.
7. Never weaken frame source/origin/version validation to make an integration work.
8. Keep Manrope, the supplied Lucide icons, tokens and CSS load order. Do not add stacked-layers or stacked-diamonds icons.
9. Preserve voice/Type, reply, attachments, Plan editing, keyboard behavior and reduced motion. An implementation shortcut is not permission to remove a capability.
10. After a change, run the affected unit and browser checks. Inspect the exact rendered state at its intended width and theme. Fix the failed interaction before broadening the task.

When reporting work, separate implemented, tested, visually reviewed and approved. Name any backend capability that is still missing. Link the relevant state and changed source. Do not claim production readiness from a successful build or a screenshot alone.
