# QA, staging and production

Promote the same versioned UI package between environments. Change provider configuration and credentials, not component CSS. Record the package version and source manifest with each release.

## Before QA integration is complete

- Text submit produces one user message and one assistant response stream. Double-click and Enter-repeat do not duplicate the request.
- Stop aborts work and preserves partial output. A late completion cannot change the current conversation or workspace.
- Page switching preserves per-page draft/history. Assistant-owned navigation keeps the originating conversation.
- Plan approval sends the edited revision and ordered step IDs. Stale scope and duplicate approval are rejected.
- Attachments upload actual bytes. A failed upload stays visibly failed and leaves the draft intact.
- Voice mute stops capture. Type preserves the session. End, New chat and route exit release audio resources and reject late transcripts.
- Memory uses server permissions and revisions. Organisation policy cannot be changed by a member who lacks access.
- Save receipts use the actual saved IDs/count and disclose exclusions. A retried save cannot create a duplicate list.
- Computer-use Stop/Escape cancels pending actions and releases the workspace. No delayed click lands after Stop.
- Errors preserve completed output and retry only the failed scope.

Run the sequences in `behavior-contracts.json`; keep their assertions in the application's browser tests.

## Visual acceptance

Compare against the same named library states at 384px and 280px panel widths, plus the full dialog/workspace surfaces. Load Manrope before measuring. Check light mode, hover, focus, disabled, loading, long text and no-results states. Check the authored dark variants for Memory. The complete panel is not dark-ready; keep live integration light until each remaining component has an approved, contrast-checked dark variant.

Use keyboard only through menus, history, Plan editing/reordering, file viewers and Memory. Check Escape order and focus return. Enable reduced motion before load and during an active transition. Confirm there is no horizontal chat overflow or clipped Stop control.

Store screenshots and browser results with the release. Record any intentional difference and obtain review for it; do not hide it in a CSS override.

## Before staging

- Use the real QA provider and storage. Remove demo fixtures from the live entry path.
- Exercise provider failures, expired sessions, revoked permissions, missing files and slow responses.
- Verify same-origin frame policy, message validation, asset paths, fonts and Content Security Policy in the deployed environment.
- Test fresh sessions and existing conversations after upgrading the UI package.
- Check that request/task IDs reach logs without logging full prompts, files or memory content by default.
- Confirm that a feature flag can disable the new entry point without losing saved server data.

## Before production

- Backend, frontend and design owners sign off on the tested version and known limitations.
- Run staging checks with production-equivalent authorization and rate/credit limits.
- Start with a bounded cohort. Watch duplicate requests, cancellation latency, failed uploads, voice cleanup, stale approvals and unexpected route changes.
- Keep the prior compatible package available for rollback. Rollback must not require deleting conversation or list data.
- Expand only after the actual error and completion signals are acceptable to the team.

This handoff does not authorize a deployment. Deployment, production credentials and release approval remain with the product team.
