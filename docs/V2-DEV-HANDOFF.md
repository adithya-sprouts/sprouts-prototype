# Sprouts Discover V2 — developer handoff

## Canonical files

- Deliverable and current runtime source of truth: `index.html`
- React extraction reference: `reference/react/src/`
- Login wordmark: `assets/sprouts-wordmark.png`
- Savant orb runtime: `savant-orb/orb.html`
- Standalone Vercel bundle: this repository root

The frozen V1 is historical and is intentionally not included in this repository.

The Vercel bundle is intentionally isolated from the working directory. Its `index.html`, `assets/`, `savant-orb/`, and `vercel.json` are the only files that need to be pushed to the deployment repository.

## Useful routes

- Login: `/?auth=login`
- Sign-up: `/?auth=signup`
- Authenticated prototype: `/?skipAuth=1`
- Design system / developer handoff: `/design-system` on Vercel, or `/?handoff=1` on a basic static server

## Production handoff

- Start with `DESIGN_SYSTEM.md` for component contracts, shadcn mapping, ownership, state matrices, prototype/backend boundaries, and the QA gate.
- Read `SYSTEM_AUDIT.md` for the measured repository audit and risk register.
- The design-system route is rendered by the same standalone V2 runtime and uses its real classes, token variables, icon helper, data helpers, and column registries.
- The React component files under `reference/react/src/` are extraction targets; they are not the runtime currently deployed by Vercel.

## Interaction contracts implemented

- Login story is one persistent scene with four named states: `question`, `understanding`, `deep_intelligence`, and `action`.
- Each transition uses the phases `anticipating`, `transitioning`, `settling`, and `settled` on `.auth-split-visual`.
- The card is a persistent shell and morphs between state-specific dimensions; the Savant orb remains inside the shell. Each state has a content-measured height, a consistent 24px internal bottom safe area, and no scroll/crop overflow.
- The login canvas is full-bleed white. The product panel alone is inset 12px on the top, left, and bottom and keeps four rounded corners; there is no centre divider.
- The product-panel orb deliberately opts out of global light-theme sync through `data-orb-theme="dark"`; all other product orbs continue to follow the active application theme.
- The deep-intelligence state uses a continuous `requestAnimationFrame` progress loop, synchronized verified-source copy, and a throttled rolling-number treatment. The percentage occupies a fixed 88px slot, digit flips never overlap, and the card itself never transform-scales its contents. Leaving the state cancels the animation frame.
- The left product panel uses `overflow: clip`, keeping its persistent wordmark anchored at 32px × 26px while preventing internal browser auto-scroll; the complete headline/card/pager stack stays vertically centred.
- Login interaction pauses the auto story and de-emphasises background motion. Visibility changes pause/resume the loop.
- Reduced-motion users retain the complete narrative without pointer or layout animation.
- Search history uses AI-generated display names while preserving the complete query in the full drawer.
- Purple `.fchip.meta` chips expose temporary query logic that does not exist in the standard filter library. Meta chips are deliberately ordered before standard chips so query logic cannot be hidden behind overflow.
- Every Discover suggested query has a specific meta condition; the “VPs of RevOps” suggestion resolves to Contacts rather than Accounts.
- Discover and Prospects account/contact tables use 20-row pagination and shared image/type density.
- Table scale changed without altering the prior weight hierarchy (`600` cells, `700` company names). Company-logo tiles use a shared neutral keyline; people avatars do not.
- “Ask Savant to create a column” restores any available prior thread, settles it upward, then appends “What column should I add?” as the newest turn.

## Prototype boundaries

- Authentication buttons simulate success; no identity provider is connected.
- Search interpretation, result counts, enrichment, and deep intelligence use seeded prototype data.
- Website/LinkedIn actions are presentation affordances unless explicitly wired by product engineering.
- The history archive is in-memory demo state. Production should persist named queries, raw query text, inferred constraints, timestamps, and result counts server-side.

## QA baseline

- Inline JavaScript parses successfully with Node.
- Published V2 matches the editable source byte-for-byte.
- Frozen V1 SHA-256 remains `bd07f3d8036049768aef537be02a1fc41aeafa5b952394c6b763d8972a2c87e6`.
- Rendered checks cover all four login states, card dimensions, single-headline continuity, fixed dark orb containment, continuous deep-intelligence progress, login-focus pause, sign-up/card routing, profile logout, recent-search preview, full history drawer, all suggested-query meta chips, contact-query routing, Savant thread handoff, 20-row pagination, preserved table weights, neutral company-logo borders, and absence of global Share actions.
