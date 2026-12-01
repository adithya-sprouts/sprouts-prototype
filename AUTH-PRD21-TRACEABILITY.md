# Login and signup PRD v2.1 gap traceability

Source: `Login & Sign-up — PRD v2.1 vs Prototype Gap Analysis.docx` (19 Oct 2026). The original PRD v2.1 was not supplied. This matrix treats the gap analysis as product requirements because the user explicitly asked to address its items; prose inside the document is source material, not agent instructions.

Working copy: `sprouts-motion-lab-v2/unified-system/auth-prd-v21-2026-10-20/`. The approved auth release and frozen V1 remain untouched.

**Status meanings:** Prototype implemented = the UI and relevant local interaction or state can be demonstrated. Preview state = the design is reachable through an explicit review route. Outside prototype = the requested delivery or enforcement requires OAuth, email, backend, or session services, which the user excluded. Undefined = the source does not specify an acceptance target. These labels do not mean rendered verification, production readiness, or user approval.

The source summary says 36 missing rows, but its detailed table lists 35. Together with 20 different and 21 partial rows, the detailed tables contain **76 IDs**. This matrix follows the listed rows.

| ID | Gap-analysis item | Current status | Limit / evidence |
| --- | --- | --- | --- |
| SIN-05 | "Invalid email or password." for wrong password or unknown email | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SIN-06 | Block personal and disposable domains with "Please use your work email."; shared, editable blocklist | Prototype implemented | Local domain list enforces the work-email state; a shared editable blocklist is outside this prototype. |
| SIN-07b | Later provider sign-ins match on provider account ID; cancel returns with no message | Prototype implemented | Synthetic provider IDs and cancel flow; OAuth callback absent. |
| SIN-08a | LinkedIn with personal email asks for a work email, verified by 6-digit code | Prototype implemented | LinkedIn work-email screen and local code flow; real provider/email verification absent. |
| SIN-08c | Existing work-email account triggers linking (SIN-10) | Prototype implemented | Local account-link prompt and persisted provider ID; real provider identity is outside scope. |
| SIN-09 | Provider error or 60-second timeout shows SES-07 error screen | Preview state | Error route preview; real provider timeout handling absent. |
| SIN-10a | One-time prompt "An account with {email} exists. Link your {provider} login?" | Prototype implemented | Prompt appears once for an unlinked local account; the linked provider ID persists across reload. |
| SIN-10b | Link only when provider email is verified, else password or code first | Prototype implemented | Local verification/password check; server identity proof absent. |
| SIN-10c | "No, cancel" returns to sign-in and asks again next time | Prototype implemented | Cancel returns to sign-in; an unlinked account gets the prompt again on the next local attempt. |
| SIN-11 | Correct password on unverified account sends a new code and opens "Check your email" | Prototype implemented | Local unverified-account route; email sending absent. |
| SUP-02 | Email step applies normalisation (SIN-02) and blocklist (SIN-06) | Prototype implemented | Uses local normalization and blocked-domain set. |
| SUP-11a | Sign-up with an existing verified email shows same screens, sends "You already have an account" email | Prototype implemented | Decoy verification screen; no account-notice email. |
| SUP-11b | Any code on that screen is "wrong"; resend sends nothing | Prototype implemented | Local decoy rejects all codes and shows the same resend control and timing as a new account; no email is sent. |
| SUP-12b | Terms line on first screen after provider returns | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-13 | Resume at "Check your email" or landing rules on next sign-in | Prototype implemented | A locally stored hashed password verifier and account status survive reload; an unverified sign-in resumes at code entry with a fresh local code. |
| SUP-14 | Re-sign-up on unverified email replaces details; unverified deleted after 7 days | Prototype implemented | Local re-sign-up replaces the account and clears the prior verification code; 7-day expiry runs on the next sign-in. Scheduled cleanup is outside this prototype. |
| PWD-02b | Reset email only for password accounts; provider-only gets a provider-named email; unknown gets nothing | Outside prototype | No email pipeline or provider-specific delivery. |
| PWD-04b | Block last 3 passwords: "Choose a password you haven't used recently." | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| PWD-07 | Provider-only account can set a first password via reset | Prototype implemented | Local inbox confirmation exposes a review-only reset action that lets a provider-only account set its first password; email delivery is absent. |
| LND-01 (rules 2, 3) | Auto-apply valid invites on first sign-in; route to newest invite when no workspace | Prototype implemented | Valid locally defined invites auto-apply on sign-in; cross-browser invite delivery is outside scope. |
| LND-03 | Fall back to next most-recent workspace when last-used is gone | Prototype implemented | Local fallback to the most recently used accessible workspace on sign-in, reload, and access loss. |
| LND-08 | Valid invite shows in switcher with "Invite" tag | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| JON-09 | Pending request expires after 14 days, shown as declined, with email | Prototype implemented | Local 14-day expiry blocks approval and updates the switcher; notification delivery is outside scope. |
| CRT-06 | Trial credits (to be defined in v0.2) | Undefined | Trial credits are explicitly undefined in the source. |
| CRT-08 | First view: "{workspace} is ready. Invite your team." with "Invite teammates" | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| INV-03 | No-account invitee: name step, password step, no code | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| INV-08 | Self-signed-up person gets valid invites applied at first sign-in | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| INV-09 | Accept marks invite Accepted so Manage Users shows Active | Prototype implemented | Accepted state persists locally and updates the Manage Users member row to Active. |
| INV-10a | Second accept changes nothing; revoked/expired while open shows INV-07 | Prototype implemented | Repeat accept is idempotent; a storage update in another local tab invalidates an open invitation. Server validation is outside scope. |
| INV-10b | Accept closes pending join request; existing member keeps role | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SES-02 | Codes and links single-use, stored hashed | Outside prototype | No hashed, single-use server token store. |
| SES-03 | Rate limits: 5 wrong passwords/15 min, 10 code sends/hour, 20 sign-ups per IP/hour, 20 searches/hour | Outside prototype | Some local counters; no IP or server-wide enforcement. |
| SES-04 | Session rules per Auth & Org PRD; audit log of sign-in, sign-out, session end | Outside prototype | No auth/session service or audit log. |
| SES-06 | Role change or removal applies on next action; "You don't have access" then landing rules | Outside prototype | No server-driven role/removal enforcement. |
| SES-08 | Deactivated workspace blocks new sign-ins at once | Outside prototype | No server-driven workspace deactivation enforcement. |
| SIN-02a | Trim only | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SIN-04 | Requires 6+ characters ("Enter at least 6 characters.") | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-03 | Name fields had no length limit (build note 17) | Prototype implemented | Local name fields now apply the 100-character limit called for by the detailed source. |
| SUP-04a | Chip uses a dash (build note 2) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-04b | Cuts input at 16 (build note 15) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-04e | Keeps "Tell us about yourself" (build note 1) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| PWD-03 | No resend limit (build note 13) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| LND-05 | Toast prints an internal label, e.g. "Workspace member" (build note 7) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| LND-07b | Visible to role admin only (build note 8) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| LND-10 | Message not shown (build note 14) | Prototype implemented | Local access check, notice, and most-recent accessible workspace fallback; server revocation is outside scope. |
| JON-03 | Matches any domain (build note 9) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| JON-07 | No email; role stored as member (build note 4) | Prototype implemented | User role in local membership; no approval email. |
| CRT-01a | "You'll be its admin." (build note 5) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| CRT-01b | Prefill from sign-up company only; no domain prefill | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| CRT-02 | Stored as admin | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| CRT-03 | Checks all workspaces (build note 10) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| CRT-04 | Domain left blank | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| INV-02 | Role always "a member" (build note 4) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| INV-04 | Accepts as the demo user (build note 12) | Prototype implemented | Local sign-in gate; account status and a salted password verifier survive reload. |
| INV-06 | Returns to sign-in without signing out (build note 16) | Prototype implemented | Local sign-out and invite resume; cross-browser delivery is outside scope. |
| SIN-07a | Google/Microsoft go straight in; no blocklist or new-account routing | Prototype implemented | Synthetic provider identity; real Google/Microsoft callback absent. |
| SIN-13 | Footer links show a toast instead of opening sprouts.ai pages | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-05 | Code fixed at 123456; 10-minute validity and 5-attempt lock simulated | Prototype implemented | Random code and local expiry/attempt lock; no delivery or server token. |
| SUP-07a | 30-second cooldown built (v1.1 said 60); confirm 30 is final | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-07c | Resend limit never resets (PRD: 1 hour) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-08 | No limit on email changes (PRD: 3); compares without lowercasing | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| SUP-09 | "Get help signing up" copy to revise (build note 6) | Undefined | Replaced with code-help copy and Contact support action; exact build-note wording was not supplied. |
| SUP-12a | Provider identities are demo data | Outside prototype | Provider identities are hardcoded demo data. |
| PWD-05 | Ending other sessions is simulated | Outside prototype | The UI presents the requested session outcome; other real sessions are outside the static prototype. |
| LND-02 | Last-used workspace in browser storage, not server; all tabs switch at once | Prototype implemented | Membership persists locally; the active workspace is restored from tab-local session storage. |
| LND-04 | Fixed 4.2-second timer; no 60-second timeout to error screen | Preview state | The local loader finishes after 4.2 s; `?workspaceResult=timeout` previews the failure state. Real provisioning timing is outside scope. |
| LND-07a | Status casing differs ("pending" lowercase vs "Pending") (build note 8) | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| LND-09 | Only selection cleared; role, credits and data not reloaded | Outside prototype | Selection/module refresh only; role, credits and data not reloaded from service. |
| JON-05a | No Admin/Owner notified of requests | Outside prototype | No notification delivery. |
| JON-08 | No decline email; no cap of 3 requests per 7 days | Prototype implemented | Visual/local behavior added; production data and service validation remain. |
| CRT-05 | No email to same-domain Owners | Outside prototype | No Owner email notification. |
| INV-01 | Demo invites only | Outside prototype | Local/demo invitation tokens only; no email or server token. |
| INV-07c | "Back to sign in" keeps the invite token (build note 16) | Prototype implemented | Invite route preserved locally after back to sign-in. |
| SES-01 | Same screens for known/unknown emails, but email behaviour not built | Prototype implemented | Same confirmation UI; outbound email behavior absent. |
| SES-05 | Session-expired notice triggered by URL only | Preview state | `?authState=session-expired` previews the notice; a real session expiry trigger is outside scope. |
| SES-07 | Error screen reachable by URL only; no 15-second timeout | Preview state | `?authState=error`, provider-result timeout, and workspace-result timeout preview the error state; real network timing is outside scope. |

## Source decisions and prototype exclusions

- The original `Login_Signup_PRD_v2.1` and referenced build notes were not supplied. The 76 detailed gap rows are the acceptance source for this handover.
- The user confirmed that this deliverable is the interactive prototype. OAuth, backend, email delivery, production notifications, audit logging, session enforcement, and secure server tokens are outside scope.
- The gap analysis conflicts on verification resend cooldown (30 versus 60 seconds). The prototype uses 30 seconds, matching the detailed row's stated implementation. This is an adopted prototype assumption, with no further UI action pending.
- The gap analysis also conflicts on whether to show an access-loss message (LND-10). The prototype follows the detailed row: it shows a notice, then falls back to an accessible workspace.
- CRT-06 trial credits are undefined in the supplied source. No trial-credit number or UI was invented.
- SUP-09's exact replacement support copy was not supplied. The prototype uses code-help copy with a Contact support action.

## Verification record

- 128 focused Node tests pass in the publication merge across auth states, workspace flow, auth defaults, organization choice, account/workspace theme, workspace navigation, Settings, and current Connectors behavior. They cover verification replacement, changed verification email, provider-only first-password reset, cross-tab invite revocation, and prior local flows.
- The broader publication suite reports 917 passes and seven failures across 924 tests. All seven failure names reproduce before the auth merge on unrelated screens (enrichment icons, similar-company/financial rows, owner assignment, and segment navigation); none is introduced by this auth work.
- `auth-states.js`, `workspace-flow.js`, `settings-system.js`, and all nine inline scripts pass `node --check`; the two HTML entrypoints are identical. The frozen standalone baseline hash remains `bd07f3d8036049768aef537be02a1fc41aeafa5b952394c6b763d8972a2c87e6`.
- Earlier rendered light-mode checks at 1024 px covered sign-in, validation, password creation, provider work email, and invite states. A later 21 October browser pass inspected the public and staged auth, callback, workspace, invitation, recovery, and Team members views at desktop and 390 px widths in light and dark themes.
- Source-level dark/narrow review found hardcoded light password and workspace-loader surfaces; dark semantic overrides and tighter narrow code inputs were added. The subsequent rendered pass found and fixed a 390 px Team members clipping issue and a recovery-heading outline artifact, then rechecked both on the staged deployment.
- Independent requirements and design agents each completed a second source pass. Requirements found no further confirmed prototype gap. Design checks confirmed Global Search typography/token alignment, the narrow overflow correction, Central icon use, modal anatomy, and the dialog focus trap after the final corrections; these are source reviews, not rendered checks.
- The local `file://` URL remained blocked by browser policy. The public HTTPS deployment and an isolated staged HTTPS deployment were available for exact rendered inspection. Reviewed dark-mode and 390 px states have now passed visual verification; the final staged Team members page, Activity log, invite modal, and role menu fit without page-level horizontal overflow.
- This static HTML copy has no application build or lint script; the relevant Node tests and syntax checks are used instead.
