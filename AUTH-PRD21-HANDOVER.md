# Login and signup PRD v2.1 prototype handover

## Deliverable

Open `discover-prototype-v2.html` in this directory. `index.html` is byte-identical. This is an interactive local prototype; OAuth, email delivery, backend persistence, and production session enforcement are outside the requested design scope. The frozen V1 was not changed.

The [76-row traceability matrix](AUTH-PRD21-TRACEABILITY.md) follows every detailed item in the supplied gap-analysis document: **58 prototype-implemented**, **4 explicit preview states**, **12 outside the user-defined prototype scope**, and **2 with no defined acceptance target**. No actionable UI item in the supplied feedback remains unimplemented at the source level.

## Design and interaction work

- Sign-in, sign-up, verification, provider linking, password reset, workspace choice/create/join, invite acceptance, and Manage Users now have local interactive paths aligned to the gap analysis.
- A repeat sign-up replaces an unverified account and its prior code. Changing the verification email moves the local account. A provider-only account can set its first password through the local reset review action. An invitation revoked in another local tab updates while its acceptance screen is open.
- Auth uses the existing split composition and Global Search's Manrope typography, semantic light/dark tokens, compact controls, Central iconography, and button hierarchy. Narrow auth panels scroll vertically instead of clipping tall states. Workspace dialogs use the approved Add to Segment header/footer anatomy, context icons, and contained keyboard focus.
- The local reset review action appears when opened as a `file:` page or with `?authDemo=1`. Review routes include `?invite=demo`, `?invite=expired`, `?invite=revoked`, `?authState=session-expired`, `?authState=error`, and `?workspaceResult=timeout`.

## Verification

- **Functional:** 128/128 focused Node tests pass in the publication merge, including auth, workspace, Settings, navigation, and current Connectors checks. Independent requirements agents reviewed the 76 detailed IDs twice and reported no further confirmed prototype gap after the final repairs.
- **Source-level design:** Independent design agents checked Global Search styling and the changed auth/workspace source twice, then rechecked the final modal icons and focus trap. They reported no further confirmed source-level drift.
- **Syntax/integrity:** Three changed external scripts and all nine inline scripts pass `node --check`; both HTML entrypoints match byte for byte; the frozen V1 SHA-256 still matches `bd07f3d8036049768aef537be02a1fc41aeafa5b952394c6b763d8972a2c87e6`.
- **Broad regression:** 917/924 tests pass in the publication merge. The seven failures are the same seven reproduced before the auth merge, in unrelated enrichment, company/financial, owner-assignment, and segment-navigation tests.
- **Rendered visual acceptance:** On 21 October, the public Vercel prototype and an isolated staged deployment were inspected in the in-app browser at 390 px and desktop widths, in light and dark themes. The review covered sign-in/sign-up entry and details, password and verification states, reset and session/error recovery, workspace choice/create/join, invite states, the Google callback pending/error screens, and Settings Team members with its invite dialog and role menu. The staged Team members page initially clipped at 390 px; a scoped responsive fix was applied and rechecked, including Activity log. A default outline on programmatically focused recovery headings was also corrected and rechecked. The final staged screens showed no page-level horizontal overflow in the reviewed auth and Team members states.

## Source decisions

- The supplied gap analysis, rather than the unavailable original PRD/build notes, is the acceptance source. Its summary count differs from its detailed table; this handover follows all 76 detailed IDs.
- The source conflicts on verification resend cooldown (30 versus 60 seconds). The prototype adopts 30 seconds from the detailed row.
- The source prose and detailed LND-10 row disagree about showing an access-loss message. The prototype follows the detailed row and shows a notice before falling back to an accessible workspace.
- Trial credits (CRT-06) and exact replacement support copy (SUP-09) are unspecified. The prototype does not invent a credit amount and uses concise code-help text with a Contact support action.

**Status:** Prototype source, local interactions, and the reviewed light/dark desktop and 390 px screens are ready to hand over. Backend, OAuth, and email delivery remain outside this design prototype.

## 21 October addendum · Google callback screen

The later product-team screenshot adds a design request for the Sprouts-owned `/auth/callback/google` waiting page. The [Google callback design handoff](GOOGLE-CALLBACK-DESIGN.md) records the exact pending/error states and implementation boundary. Both Google sign-in and sign-up now pass through the redesigned local callback state before the existing provider flow. The stable review routes are `?authState=google-callback` and `?authState=google-callback-error` (add `&auth=signup` for the sign-up variant).

This addendum is separate from the original 76-row gap matrix. Two independent agents audited the callback source and flow twice; their reported contrast, copy, focus, and abandoned-timer issues were fixed. The focused auth/workspace/Settings/Connectors tests pass in this publication copy, including callback tests, and all inline scripts parse. The public callback was visually inspected at desktop and 390 px widths in light and dark themes; the three linking dots were checked after the first cycle and continue to animate without overlap.
