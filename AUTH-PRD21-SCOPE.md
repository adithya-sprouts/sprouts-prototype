# AUTH-PRD21 bounded design direction

Approved by the user's 2026-10-20 request to address the login and sign-up gap analysis and preserve current Login/Sign-up and Global Search UI.

## Exact working copy and reference

- Working copy: this directory, built to `discover-prototype-v2.html` (with `index.html` kept equivalent for local serving).
- Baseline: `../sprouts-account-release-2026-10-15/`, copied without editing that release snapshot.
- Visual source of truth: the baseline auth split composition and the live Global Search control typography, semantic colors, inputs, buttons, chips, menus, and focus states. Preserve the live Manrope/compact control exception recorded in `../../../UI-CHANGE-CONTROL.md`.

## Scope

- Auth entry, sign-in, sign-up, verification, reset, provider callback/linking and error states.
- Landing, workspace choice/create/join/switcher, invite acceptance and access states that immediately follow auth.
- Existing Global Search is a visual comparator only. Its behavior and layout are out of scope.
- Preserve all existing prototype features and the frozen V1 and root V2 references.

## Behavior standard and limits

- Implement exact PRD wording and state transitions where the supplied gap analysis is sufficient. Keep step geometry and controls consistent with the existing auth UI.
- The user confirmed this deliverable is the static interactive prototype. OAuth, email delivery, server tokens and rate limits, audit logs, durable production sessions, and real workspace permissions are outside this task. The local account verifier and workspace data exist only to make prototype routes reviewable across reloads.
- Do not invent trial-credit quantities or unspecified provider/email contracts. The gap analysis lists 35 missing IDs despite a summary count of 36.

## Acceptance and rollback

- Every listed gap gets a separate status: implemented, visually verified, functionally verified, or blocked on source/service/decision. These statuses do not imply user approval.
- Run available tests and inspect exact changed screens at desktop and narrow viewport, light and dark, with keyboard and error states. Compare against the baseline auth and Global Search references.
- Rollback boundary is this directory; no release, archive, or sibling working copy is modified.
