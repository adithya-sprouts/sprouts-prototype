# Release · 15 October 2026

Release branch: `savant/finalized-handoff-2026-11-04`. See [publication status and release links](SAVANT-RELEASE.md).

Adds the Get Started landing page with seven workspace setup steps, a cohesive glass illustration family, saved setup progress and credit rewards, and links into existing setup flows. Step switching preserves panel geometry and keyboard focus, preloads assets, and respects reduced motion. The workspace sidebar follows the approved Discover, Qualify, Outreach, Conversion, and Orchestrator arrangement, including Inbox and Dialer and Connectors under Orchestrator.

Verification: 82 focused checks pass. The full local suite passes 897 of 908 checks; the same 11 failures reproduce on the previous commit under the same module environment. Both HTML entry points match byte-for-byte. All seven setup panels were visually and functionally checked, including narrow layout and rapid keyboard switching. Sidebar destinations, active states, reload, and collapsed navigation were checked in the browser. The static application has no separate build or lint command.

This remains a browser-local prototype; setup connections, credit rewards, outreach and enrichment do not operate live services.

# Release · 14 October 2026

This branch now matches the current V2 prototype staged from `three-flow-merge-2026-09-17`. It includes the Account Activity drawer refresh (a shared, compact facts band across event, score, and audit drawers), the latest Account Intelligence and Competition refinements, and the accumulated prototype updates since the 11 October release. The deployment entry and `discover-prototype-v2.html` are byte-identical.

Vercel production deployment `dpl_61hYZiS8fPD8q6MrBzudX8Sk5Qpg` was promoted on 14 October 2026. The live prototype is [sprouts-discover-prototype.vercel.app](https://sprouts-discover-prototype.vercel.app/). The Activity stylesheet was hash-matched to the deployed file, and the prototype route and Activity assets returned successfully.

Validation: 894 of 902 aggregate Node checks pass. Eight older Account Selection, overview, finance, and Segments assertions fail; they do not cover the Activity drawer change. The five focused Activity checks pass. Email, score, and public-post drawers were visually inspected locally; no audit record was available for a rendered audit-drawer check. This is still a browser-local prototype, not a connected CRM or production service.

# Release · 11 October 2026

Includes Friday’s final Discover and signal-column revision (`e73c68d`) plus the reviewed website enrichment/scanner, guided manual company setup, My Profile, and Connectors/Sources flows. Connector controls reuse Global Search styling and the Discover upload stepper, with authentic provider logos, colored source icons, per-object field mapping, and stable tab/dialog layouts.

Enrichment, connector authorization and sync remain browser-local prototype simulations. Existing Account Intelligence, Agents, Campaigns, Prospects, Settings and Friday’s later column fixes are retained. No live service integration is enabled.

# October 6 combined prototype release

Account Intelligence retains the approved cleanup while News & Mentions returns to the original article and curated-brief drawers. The current Add Column modal keeps With Savant inline. Campaigns includes ownership/type filtering, Inbox/Dialer, grouped Settings, independent email/phone sample enrichment and conditional approval warnings. Agents includes the latest graph interactions, current Global Search form styling, attachments and persistent configuration.

Collapsed Savant now lives in the existing left navigation above Notifications. The separate strip is removed; expanded Savant, conversation context and embedded account routes are preserved, including compact layouts.

Validation: 741 aggregate Node tests plus 3 isolated streaming-source tests; 42 cross-module Savant states; all 52 News drawers and 92 mention disclosures; four custom-column surfaces; 13 enrichment groups; 8 Settings groups; 6 navigation groups; Agents graph/persistence and AI native-form/return-path suites. Responsive light/dark checks and representative rendered screenshots were inspected. Three stale Segment source assertions were reconciled with current contracts; streaming-source tests ran with isolated ai@6.0.116. Repository checks: `node --jitless --test *.test.mjs *.test.cjs unified-system/*.test.mjs`.

Activities redesign, general V1 fixes, unrelated V2 experiments and SpringStreet changes are excluded. Financial drawers remain. This is a browser-local prototype: enrichment outcomes are samples, and live sending, calling, integrations, research and agent execution are not production backend services.

---

# Sprouts Discover V2 prototype

## Release · 4 October 2026

Account Intelligence retains the preferred compact lilac brief and now includes Anita's existing portrait, bounded evidence metrics, a calendar-style meeting card, and account-scoped custom tabs. The Savant-style builder supports intent, review/preview and creation; main and custom tabs support reorder, hide/restore, edit and recoverable deletion. Preferences are browser-local and isolated per account. No external AI generation, calendar invitation or live CRM write is performed.

The release also includes the verified loading/route lifecycle, Profile leakage, typography, People layouts, Financials, Workforce, Signals, opportunity actions and Technologies expansion fixes. All changes are integrated through the main left navigation → Account Intelligence → Philips. Both HTML entries match the reviewed local source byte-for-byte. Refresh persistence accounts for Vercel clean-URL redirects.

Verification: 183 scoped Node tests; 46 existing integrated browser checks across 18 views; 16 custom-tab flow/edge checks; five portrait/calendar checks. Refresh/history, Philips/Stripe isolation, drawer focus, dark mode, narrow layouts and the 390px collapsed-navigation builder were exercised. Final browser checks had no uncaught page errors; two external favicon 404s remain. This is a saved-data prototype, not an exhaustive cross-browser or live-backend certification.

## Release · 2 October 2026

Includes the latest Account Intelligence cleanup, integrated Philips workspace, consistent inspection drawers, opportunity states, and Savant What's New dashboard. The release preserves the current V2 runtime and bundled assets; `index.html` and `discover-prototype-v2.html` are identical. This is still a local-data prototype, not a connected CRM or live research service.

Verification: 157 focused Account Intelligence and integration checks passed in this publishing checkout. The Vercel preview was checked for the new dashboard and the main-shell account-table-to-Philips flow. Exhaustive cross-browser, dark-theme, and all-subflow verification is not claimed. Older release notes below describe their respective checkpoints.

This directory is the standalone deployment bundle for the approved V2 prototype.

- `index.html` is the published V2 build.
- `assets/` contains the images and logos used by the prototype.
- `savant-orb/` contains the embedded WebGL Savant orb.
- `vercel.json` supplies the static-hosting configuration.

## Latest release · 28 September 2026

The published V2 bundle now includes the integrated Philips Account Intelligence detail view, with the Sprouts navigation and Savant remaining visible and usable. It also includes the current People, contact-sourcing, Campaigns and Agents prototype flows. The deployment entry (`index.html`) is byte-identical to `discover-prototype-v2.html` and to the staged Vercel release. The Starfish source PDFs and audit files are not published.

This remains a local-data prototype; the UI does not send outreach or run live enrichment. The focused Agents, contact-sourcing and campaign-model suite passed 52 checks, and the packaged Account Intelligence list-to-detail flow was visually verified with no browser console errors.

## Previous release · 19 September 2026

Matches production Vercel deployment `dpl_8eBiLWptfSNZ6CrBdvWtH8BeUiy9`, live at https://sprouts-discover-prototype.vercel.app/.

- ICP: create/tune flows and active/inactive states.
- Engagement: source weights, decay, score bands and score explanations.
- Intent Topics: searchable prototype library, custom topics and Show more.
- Writing Style: consistent 3D avatars and compact, auto-expanding fields.
- Personalization UI: horizontal navigation and consistent typography, buttons, chips, filters and spacing.
- Segments: People-first detail, enrichment/campaign states, draft generation/regeneration, individual/bulk approval with confirmation, and sequence eligibility checks.
- Earlier account/contact detail views and CRM/Potential buyer committee views are restored.

### Pending

- **Lock / Unlock:** Needs some more work; not included in this deployment.
- **CRM / Potential Opportunities — Buyer Committee Views:** Will pick this up once I receive an update from you.

This is a prototype release, not a connected CRM, enrichment or outreach service. Enterprise-scale opportunity navigation remains deferred. The reverted lock/unlock and new record-drawer modules are not included in this repository update.

The live HTML and key JS/CSS files were SHA-256 matched to the reviewed release, and production login rendering was checked. The full local suite passed 216 checks; all 185 repository checks passed, excluding inactive lock/drawer archive tests. Run the applicable checks with `node --test *.test.mjs unified-system/*.test.mjs`.

The production release was uploaded directly to the existing Vercel project. This GitHub update does not change repository/Vercel connections or trigger a new direct deployment.

## Previous releases · 17 September 2026

### Latest reviewed update · evening

The application matches the reviewed Vercel release `dpl_2fDciXie9NHm15rvd8mcyspRUBPc`, live at https://sprouts-discover-prototype.vercel.app/. It includes today's Account Intelligence and opportunity refinements, editable signal refresh menus, segment owner/default-rule improvements, live segment filtering in Global Search, and Website Visitors empty-state artwork, score explanations and reviewable page classifications. Native Save this set and opportunity buyer-role controls now use the in-app design.

`index.html` is the deployment entry. `discover-prototype-v2.html` is the byte-identical source entry used by the regression tests. Source/model files, compiled JS/CSS, and the updated assets are included. No local environment files or isolated QA fixtures are included in this update.

All 151 source/model/integration checks passed. To run them from the repository root with Node.js:

```sh
node --test *.test.mjs unified-system/*.test.mjs
```

The current live deployment was uploaded directly to Vercel. This organization repository is not yet connected to Vercel automatic deployments: private organization repositories require the Vercel Pro setup, which is deferred. The live site's existing Git connection has not been changed.

Still deferred: Savant-assisted entry rules, personalized prompt library/save-and-reuse, broader Savant PRD/prototype work, campaign-overlap decisions and the compact high-volume opportunities view.

### Earlier merged baseline

The latest Account Intelligence, Segments and Website Visitors are merged into the native prototype shell, preserving authentication, Global Search, Prospects and Savant. `unified-system/` includes the source, model tests and prebuilt bundles; `src/shadcn/` holds their shared source primitives. The static host serves those bundles directly without a build step.

This release matches the reviewed three-flow prototype and the personal repository's `d4eb7a3` application files. All 91 source/model/integration checks passed. Browser smoke checks covered all three entry routes, selected-account and exact selected-person segment additions, unsaved edits, dialogs, and automation review/cancel. Full responsive/theme and exhaustive subflow acceptance remain open.

This is a prototype with origin-scoped local data, not a connected production CRM, visitor tracker, authentication service or outreach backend. No real sending, tracking or paid services are enabled by this update. Existing repository history and authoritative design-system documents are retained.

## Routes

- `/` — default split login.
- `/?auth=login` — split login and four-state product story.
- `/?auth=signup` — sign-up card.
- `/?skipAuth=1` — authenticated Discover prototype.
- `/design-system` — live design system and developer handoff, rendered from the same V2 runtime.

Repository-level implementation guidance ships with this bundle:

- [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) — implementation contracts, state matrices, component APIs, and QA.
- [`docs/SYSTEM_AUDIT.md`](docs/SYSTEM_AUDIT.md) — measured audit and inconsistency register.
- [`docs/V2-DEV-HANDOFF.md`](docs/V2-DEV-HANDOFF.md) — delivery map and prototype routes.

## Product design system

The authoritative Sprouts design-system contracts are included at the repository root so product, design, and engineering share one implementation reference:

- [`CYAN-INDIGO-DESIGN-SYSTEM.md`](CYAN-INDIGO-DESIGN-SYSTEM.md) — brand, tokens, typography, components, icon rules, and quality gates.
- [`SOAR-UI-STYLE-CONTRACT.md`](SOAR-UI-STYLE-CONTRACT.md) — composition, restraint, hierarchy, surfaces, and semantic light/dark transformation.
- [`SPROUTS-MOTION-SYSTEM.md`](SPROUTS-MOTION-SYSTEM.md) — motion tokens, interaction recipes, accessibility, and motion QA.
- [`BEAUTIFUL-UI-AI-PATTERNS.md`](BEAUTIFUL-UI-AI-PATTERNS.md) — Savant ownership, lifecycle states, AI interaction patterns, and recovery behavior.

Apply them in that order, with the newest explicit product instruction taking precedence.

## Vercel

Import the GitHub repository in Vercel as a new project. Leave Framework Preset set to **Other**, Root Directory set to the repository root, Build Command empty, and Output Directory empty. Then deploy.
