# Verification record — 4 November 2026

This records what ran for the developer handoff. It does not stand in for tests against the QA backend.

## Implemented

- Searchable portal with 31 component families and 165 named states. Previews load the approved runtime; they do not redraw components.
- Eight integration guides, source viewer with Copy/Download, behavior and motion contracts, keyboard instructions and state links.
- JavaScript SDK, TypeScript declarations, React wrapper and provider-driven live entry.
- Live adapters for streaming, Plan edits/approval, questions, uploads, voice controls/turn context and server-owned Memory.
- Host computer-use visual adapter. It shows real automation events but never clicks product controls.
- Self-contained ZIP with local Manrope, icons/assets, licenses, source hashes, generated-code provenance and an integrity command.

## Verified in this pass

| Check | Result |
| --- | --- |
| Unit tests | 33 passed: lifecycle, message transport, Plan revisions, uploads, voice, Memory, reduced motion and source contracts |
| Offline package | Packaged portal, SDK example link and local preview passed with zero external requests |
| Package integrity | All packaged files matched their hashes; copied component CSS retained source hashes |
| React source | Strict TypeScript check passed |
| Portal | All 31 initial family states and 11 navigation/source/responsive/motion checks passed |
| Source reader | Served bytes match copied/downloaded source |
| Live text | Stream, Stop, late chunks, error/retry, exact iframe width and composer spacing passed |
| Live Plan | Edit, keyboard reorder and execution of the edited order passed |
| Live voice | Mute, Type, resume, End and a final spoken turn with uploaded context passed |
| Live Memory | Server-backed empty/list/add/detail/pause/resume passed against the explicit example provider |
| Page changes | Cancels old work, rejects late results, restores the original page conversation |
| Computer use | Exact approved visual source; Stop, Escape, reduced motion, disposal and no synthesized product clicks passed |

The complete 165-state fixture matrix was exercised in the earlier library pass. This pass reran every family's initial state, the updated portal controls and the new live-integration flows. These are separate checks, not a claim that every cross-component combination was retested.

Visual reviews covered the desktop portal, 390px mobile navigation/guides, 280px component framing, composer, voice, Plan editing, Memory dark states, the live panel and computer-use overlay. Browser runs reported no page errors. The portal run also checked HTTP errors.

## Still needs the QA application

Connect and test the real model/tool endpoint, authentication, permission checks, record operations, durable chat storage, file service, microphone capture/playback and Memory store. The included example provider is deliberately local. It neither queries your records nor accesses a microphone.

The live starter supports the light panel. Memory has authored dark variants; the complete panel does not. Dictation remains available as a reference story and is disabled in the live starter until a speech adapter is supplied. Skills, persistent history, workspace placement, and application-specific result/permission/save widgets need their QA owners wired as described in the integration and ownership guides.

No QA, staging or production deployment was performed. The existing approved visual direction is preserved; acceptance of this developer-library presentation remains with the user.

## Re-run

From the unpacked package: `npm test` and `npm run verify`. Serve it with `npm run serve` to inspect it in a browser. Browser checks in `developer/tests/` accept a locally installed Playwright package and an optional Chrome executable; their headers describe the environment variables. Use the same built package for comparisons.

## Voice Plan update

The shared Plan toggle and banner now stay available in voice mode. `tests/voice-plan.browser.cjs` checks the 384px and 280px layouts, keyboard toggle, banner-dismiss focus, Type/return/End continuity, spoken Plan context, approval gating, edited-step execution and reduced motion. The browser check passed with no page errors; all 33 unit tests passed.

## Compact history and composer continuity

`tests/history-transition.browser.cjs` passed search reveal/filter/clear, row keyboard navigation, Escape, compact overflow scrolling and removal of history rename/position controls. Frame-by-frame checks kept the composer bounds and Add button within 1px across voice, Type, resume and End; the supplementary return row animated through intermediate heights. Multiline drafts and reduced motion passed. The voice Plan regression also passed at 384px and 280px. Both runs reported zero page errors.

The merged prototype separately passed header collapse/sidebar reopen, the keyboard entry, and a Daily Brief prompt with a real local File reaching the shared conversation. The deleted Daily Brief drawer is absent from its rebuilt bundle. These checks do not connect a speech or model backend.

## Search, details, typography and motion refinement

The current source uses 600 for interface text that previously used 400/500. Recent-chat search reveals smoothly with neutral focus styling; chat details and the attached Plan band are compact. Voice/text switching crossfades changing controls while Add and Plan remain fully visible. The merged-host check samples these transitions frame by frame and keeps the iframe at its reading width while the host panel collapses.

The final portal rerun passed all 31 initial component states and all 11 navigation/source/responsive checks with no browser or HTTP errors. The standalone package check made zero external requests. Rendered text audits of question, answered, header-options and composer states found no visible text below 600. The downloadable source and integrity manifest were rebuilt after these checks.
