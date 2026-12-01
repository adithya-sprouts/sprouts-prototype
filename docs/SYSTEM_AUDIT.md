# Sprouts Discover V2 — system audit

Audit date: 10 September 2026
Scope: the approved V2 runtime only. Frozen V1 and later V3/V4 explorations were not audited as implementation sources.

## Executive finding

The V2 that ships on Vercel is the single, hand-authored HTML application delivered as `index.html`. It is visually complete and interaction-rich, but it is not composed from the React/shadcn extraction source included under `reference/react/src/`.

This distinction is the most important handoff fact:

| Layer | Status | What it is for |
| --- | --- | --- |
| `index.html` | **Canonical shipped V2** | Approved product behavior and current visual source of truth |
| `reference/react/src/components/ui/primitives.jsx` | Reusable React implementation | Existing component extraction target; not the current Vercel runtime |
| `reference/react/src/shadcn/ui.jsx` | shadcn-style React implementation | Broader migration layer; not the current Vercel runtime |
| `sprouts-ui-system/*` | Contract/reference layer | Intended production rules; several measurements differ from shipped V2 |

Developers should treat the standalone V2 as the visual and behavior reference, and the React files as extraction material—not as proof that the live prototype already uses those components.

## Audit method

- Inspected the canonical source, published artifact, deployment artifact, Vite/React source, assets, package metadata, and existing handoff documents.
- Enumerated CSS variables, hard-coded colors, component selectors, JavaScript render functions, column registries, media queries, keyframes, and accessibility hooks.
- Checked for Storybook, Playwright, Vitest, Jest, or an equivalent visual-regression harness. None is configured for V2.
- Kept the locked V1 baseline out of scope and unchanged.

Measured baseline for the canonical standalone file:

- 6,304 lines in the measured product baseline. The subsequently added `/design-system` documentation route is isolated from product routes and is excluded from these baseline counts.
- 82 unique CSS custom properties.
- 170 unique hex values (297 occurrences, including brand/provider colors and illustration-specific values).
- Approximately 950 distinct class names across product, login, intelligence, and generated work surfaces.
- 462 named JavaScript functions.
- 35 keyframe blocks and 16 media-query blocks.
- 20+ distinct radius values or radius anatomies.
- No module imports in the shipped runtime; all state and rendering live in one script.

## Canonical foundations in the shipped V2

### Tokens

The live runtime's canonical semantic variables are declared at the top of the standalone file:

- Surfaces: `--canvas`, `--surface`, `--soft`, `--softer`.
- Boundaries: `--border`, `--border-strong`, `--hair`.
- Content: `--ink`, `--text2`, `--text3`, `--text4`.
- Interaction: `--accent`, `--accent-hov`, `--accent-soft`, `--accent-line`, `--accent-ink`, `--sel`, `--sel-line`.
- Status: `--pos*`, `--warn*`, `--neg*`.
- Elevation: `--shadow-card`, `--shadow-pop`, `--shadow-float`, `--overlay`.
- Geometry: `--r-card`, `--r-ctl`, `--r-chip`, `--nav-w`, `--rail-w`, `--pane-w`, `--fil-w`.
- AI/identity: `--orb-a`, `--orb-b`, `--orb-c`, `--ctx-*`.
- Motion: `--m-instant`, `--m-fast`, `--m-standard`, `--m-spatial`, `--ease-out`, `--ease-std`.
- Authentication has a separate `--auth-*` semantic group because it is a deliberately different entry surface.

The dark theme correctly remaps the major semantic roles rather than applying a filter or literal inversion.

### Typography

The shipped V2 uses Manrope at weights 400–800, loaded from Google Fonts, with system fallbacks. This is a documented mismatch with the current Cyan Indigo contract, which specifies Geist. Geist and TWK Lausanne files exist in `/assets/fonts`, but neither is the active font in the standalone V2.

Do not silently change the font during handoff: it would alter line breaks, table widths, and the approved login composition. Production must resolve the typeface decision explicitly, then rerun the full visual and table-overflow QA gate.

### Spacing, radius, and sizing

The dominant spacing values are 4, 6, 8, 10, 12, 14, 16, 20, and 24px. The prototype generally follows a compact rhythm, but also contains fractional and one-off values for optical tuning.

Canonical shared radii exist through `--r-card`, `--r-ctl`, and `--r-chip`; however, many local selectors use literal 4–24px radii, `50%`, `99px`, and `999px`. These are visually intentional in the approved V2 but are not yet a clean token API.

### Icons

The standalone runtime uses a shared `IC` path registry and the `ic(name, className)` helper. It is canonical within the shipped file, but its paths are embedded and are not imported from the Central Icons asset folder. The React migration layer uses `/assets/central-icons/*.svg`; `components.json` still declares Lucide even though the local shadcn file renders Central Icon assets.

Emoji are used only for generated search-history labels. They are content markers, not control icons.

## Component inventory and classification

### A. Canonical shared implementations in the standalone V2

These classes/helpers are reused across multiple screens and should be treated as the current prototype primitives:

| Family | Current implementation | Coverage |
| --- | --- | --- |
| Button | `.btn`, `.ghost`, `.primary`, `.accent`, `.sm` | Toolbars, dialogs, table actions, Savant follow-ups |
| Icon action | `.sv-hbtn`, `.act-ic`, `.pgbtn` | Savant, rows, pagination |
| Badge/status | `.badge`, `.pill` with semantic modifiers | Counts, status, stage, priority |
| Filter chip | `.fchip`, `.inferred`, `.meta`, `.chip-more` | Discover and Prospects filters |
| Segmented control | `.seg > button` | Entity, scope, and view switching |
| Checkbox | `.cbox`, `.on`, `.part` | Tables and selection |
| Switch | `.sw`, `.on` | Column visibility and toggles |
| Search | `.psearch` | Discover and Prospects toolbars |
| Table | `.tablecard`, `.tscroll`, `table.grid`, `.tfoot` | Account, contact, prospect, and segment data |
| Menu | `.pop`, `.pop-item`, `.pop-head`, `.pop-sep` | Columns, sorting, profile, filters |
| Drawer/sheet | `.scrim`, `.drawer` | Search history and record detail |
| Dialog | `.modal`, `.card`, `.mo-*`, `.field` | Add, share, upload, source, segment, confirmation |
| Toast | `.toast`, `toast()` | Local completion feedback |
| Loading | `.skel`, `.bone`, `.dotpulse`, `.enr-run` | Tables, async rows, enrichment |
| Savant | `.sv-*`, `renderSvContext()`, `routeSavant()` | Composer, trace, sources, follow-ups, approvals/retry |
| Orb | `.orb`, `savantOrbMarkup()` | Rail, pane, Discover hero, login story |
| Identity | `acctAva()`, `contactAva()` | Company marks and people avatars |

### B. Visually similar but separately implemented

These are not necessarily visual bugs; they are production extraction risks:

- `.sv-hbtn`, `.act-ic`, `.pgbtn`, `.search-history-close`, `.bulk-act`, and several feature-specific icon buttons share behavior but separate sizing/radius rules.
- `.btn`, `.enr-btn`, `.simbtn`, `.auth-social`, `.auth-continue`, `.sv-act`, and `.sv-chip` are separate button anatomies.
- `.psearch`, `.pop-search`, `.fr-search`, `.field input`, `.auth-field input`, and the Savant composer separately implement input behavior.
- `.pill`, `.badge`, `.fchip`, `.gp-hq`, `.stpill`, `.ownchip`, and feature-specific tags overlap conceptually.
- Modal cards, record drawers, search-history drawers, and intelligence workbench panels use related but separate surface rules.
- Discover account/contact tables and Prospects account/contact tables share `.grid` but maintain separate registries and cell render paths.

### C. One-offs and arbitrary values

- Deep Intelligence (`.dai-*`, `.ai3-*`, `.bc3-*`) contains many local radii, grids, gradients, and typography values.
- Authentication (`.auth-*`) has its own foundation token group, component sizes, and motion grammar.
- Login story cards intentionally use fixed state dimensions and explicit pixel measurements.
- Feature-specific inline `style` attributes remain in account intelligence, prospect rows, and seeded content.
- 170 unique hex values is too broad for a production token layer, even after accounting for provider and content-asset colors.

Do not bulk-normalize these values. Extraction should happen component-by-component with screenshot parity.

## Tables and canonical column registries

There are three active registries and one icon map:

| Registry | Scope | Current keys |
| --- | --- | --- |
| `COLS` | Discover accounts | `industry`, `sub`, `revenue`, `empRange`, `empCount`, `fit`, `eng`, `presence`, `fundDate`, `totalF`, `latestF`, `stage`, `hq`, `founded` |
| `CCOLS` | Discover contacts | `title`, `seniority`, `dept`, `subdept`, `city`, `state`, `country`, `primaryIndustry`, `subIndustry`, plus contact-specific values in the source |
| `P_ACCOUNT_COLS` | Prospects accounts | `owner`, `fit`, `eng`, `priority`, `source`, `partner`, `pindustry`, `psub`, `prevenue`, `pemployees`, `pstage`, `phq`, `stage`, `contacts`, `lastTouch`, `next` |
| `P_CONTACT_COLS` | Prospects contacts | `account`, `persona`, `seniority`, `email`, `phone`, `dept`, `location`, `personafit`, `changedjobs`, `linkedin`, `lastactivity`, `owner` |

The shared `P_COL_ICONS` registry maps Prospects keys to icon names. Discover columns carry their label, icon, and cell renderer together.

Production recommendation: one typed `ColumnDefinition` registry should own key, label, icon, data type, width/min-width, alignment, sorter, formatter, permission, visibility, and applicable entity. The current arrays/functions are the source data for that extraction. Do not copy column labels into screen files.

Deep Intelligence is intentionally absent from the current Global Search and Prospects table registries. Deep Intelligence remains part of the login story and account overview/detail story. Vestigial `openDeepPeek`, `runDeepIntel`, and related helpers are currently unreachable from those table columns; remove them only during a tested production extraction.

## Navigation and route coverage

The standalone navigation shows Global Search, Website Visitors, Prospects, Partners, Campaigns, Opportunities, Agents, Personalization, and Connectors. Only Global Search (`discover`) and Prospects are wired as full standalone modules. Other destinations show a “not connected yet” toast.

Authentication routes:

- `?auth=login`: split login and four-state product story.
- `?auth=signup`: card sign-up.
- `?skipAuth=1`: authenticated prototype.

Login product-story states are `question`, `understanding`, `deep_intelligence`, and `action`. The progress state uses `requestAnimationFrame`, a fixed numeric slot, and reduced-motion handling.

## Savant state audit

Implemented patterns include:

- Ready composer and contextual suggestions.
- Thinking indicator and streamed text.
- Compact task/work events and source trails.
- User messages and assistant answer states.
- Needs-input and approval-style flows inside task-specific handlers.
- Complete, stopped, failed/retry, and follow-up actions.
- Open, collapsed, and user-resizable panel states.
- Context handoff from Discover and Prospects selections.

Ownership generally follows the AI contract: durable rows and selections remain in the main table; Savant carries request, progress, summary, sources, and next steps. Some Deep Intelligence workbench content is large and bespoke, but it is in the owned record surface rather than duplicated inside chat.

## Interaction, responsive, and accessibility audit

### Present

- Global `:focus-visible` treatment.
- Keyboard activation enhancement for role-based and click-bound elements.
- Modal focus trap and focus return.
- Escape handling for popovers, modals, drawers, and panels.
- `aria-live` for authentication and toasts.
- `aria-label`, `role="dialog"`, `role="tablist"`, and checkbox roles across key surfaces.
- `prefers-reduced-motion` rules for global and authentication motion.
- Responsive breakpoints for narrow product workspaces, intelligence layouts, short login heights, and mobile authentication.

### Gaps

- Several custom clickable spans/rows gain keyboard support after render rather than using native controls.
- Checkbox `aria-checked` is inconsistent between render paths; indeterminate state is mainly visual.
- Table header overflow is not automatically asserted after font load.
- Popover/menu focus management and arrow-key behavior are custom, not a complete accessible primitive implementation.
- The authenticated shell has a desktop minimum width; mobile product navigation is not a production-ready layout.
- No automated accessibility or interaction tests are configured.

## Motion audit

The prototype has shared motion variables and honors reduced motion. Most transitions use opacity/transform and preserve component geometry. Login story motion is the most explicit state machine. Elsewhere, timings range from roughly 120–1,100ms and include 35 keyframe blocks; some local easing values duplicate the shared tokens.

No motion values were normalized in this handoff because even small changes would alter approved behavior. Production extraction should use `SPROUTS-MOTION-SYSTEM.md` tokens and retain current rendered timing as the parity reference.

## Existing React/shadcn implementation map

Actual reusable exports already exist in:

- `reference/react/src/components/ui/primitives.jsx`: `Button`, `Badge`, `Checkbox`, `Tooltip`, `Dropdown`, `Dialog`, `Sheet`, `Tabs`, `Input`, `Separator`, `Skeleton`, `Icon`, and `cn`.
- `reference/react/src/shadcn/ui.jsx`: `Button`, `Alert`, toast primitives, `Badge`, `Input`, `Textarea`, table primitives, `Checkbox`, radio group, `Switch`, tabs, `Separator`, `Tooltip`, `HoverCard`, dropdown-menu primitives, `Slider`, `ScrollArea`, dialog primitives, sheet primitives, `ConfirmationDialog`, `ConfirmationPanel`, and `CentralIcon`.
- `reference/react/src/components/identity.jsx`: `CompanyLogo`, `PersonAvatar`, and asset-resolution helpers.
- `reference/react/src/components/SavantOrb.jsx`: `SavantOrb`.
- `reference/react/src/beautiful-ui/Savant.jsx`: prompt bar, thinking, user message, suggestions, follow-ups, proactive suggestion, streaming response, and empty state.

There are two overlapping React primitive files. They should be reconciled before product engineering builds on them. The larger `src/shadcn/ui.jsx` is closer to the requested shadcn contract; the smaller `components/ui/primitives.jsx` is what the original demo shell imports. That seeded demo shell is intentionally omitted from the delivery repository; the audited reusable layers are included.

## Risk register

| Priority | Risk | Why it matters | Handoff action |
| --- | --- | --- | --- |
| P0 | Runtime/source ambiguity | Developers could implement against React files that do not match the live V2 | Treat standalone V2 as parity reference; select one React primitive layer before extraction |
| P0 | Monolithic state/rendering | 462 functions and global mutable state make isolated change and testing risky | Extract by vertical slice with snapshot parity, not a wholesale rewrite |
| P1 | Typography mismatch | Manrope is live; contracts and assets mention Geist/TWK | Product/design must approve one production font before replacing it |
| P1 | Token drift | 170 unique hex values and many literal radii defeat semantic theming | Classify values during extraction; preserve approved output until each component passes parity |
| P1 | Duplicate primitives | Similar controls have separate implementations and states | Consolidate into one shadcn-owned layer with explicit variants |
| P1 | Partial navigation | Most visible nav destinations are prototype-only | Label as prototype-only; require real route/API contracts before production |
| P1 | Seeded intelligence and enrichment | UI can appear production-real while using deterministic local data/timers | Keep prototype/backend labels visible in docs and acceptance criteria |
| P2 | Custom accessibility behavior | Menus/tables rely on post-render enhancement | Move behavior to Base UI/shadcn primitives during extraction |
| P2 | No regression harness | Dense table and login changes can drift without detection | Add focused Playwright visual tests only when the production app test stack exists |
| P2 | Dead Deep Intelligence helpers | Scoped feature removal leaves unreachable functions | Remove after route-coverage tests, not as an unverified cleanup |

## Audit disposition

No visual inconsistency was “fixed” during this audit. The dedicated handoff route and documentation added after this report use the approved runtime classes and tokens and do not alter existing product screens.
