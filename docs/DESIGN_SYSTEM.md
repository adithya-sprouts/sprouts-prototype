# Sprouts Discover V2 — design system and developer handoff

## Quick start

1. Open the deployed design-system route: `/design-system`.
2. Open the approved product: `/?skipAuth=1`.
3. Open the default split login story: `/?auth=login`.
4. Read [`SYSTEM_AUDIT.md`](./SYSTEM_AUDIT.md) before extracting components.
5. Treat [`../index.html`](../index.html) as the visual and behavior source of truth in this delivery repository.
6. Use the existing React component source under [`../reference/react/src/`](../reference/react/src/) as extraction material, then prove rendered parity against the standalone V2.
7. The frozen V1 is historical and is intentionally not included in this delivery repository.

Local fallback while using a static server that does not support rewrites:

```text
http://127.0.0.1:4174/?handoff=1
```

Production route after deployment:

```text
https://sprouts-discover-prototype.vercel.app/design-system
```

## Authority and scope

The system in this document is derived from the V2 Vercel prototype. It does not redesign the product or substitute a cleaner-looking component library for the approved UI.

Authority order:

1. The newest explicit product instruction.
2. The rendered V2 Vercel prototype for current visual and interaction parity.
3. `CYAN-INDIGO-DESIGN-SYSTEM.md` for Sprouts brand, semantic roles, icons, and quality gates.
4. `SOAR-UI-STYLE-CONTRACT.md` for restraint, hierarchy, and semantic theme transformation.
5. `SPROUTS-MOTION-SYSTEM.md` for interaction motion.
6. `BEAUTIFUL-UI-AI-PATTERNS.md` for Savant ownership and lifecycle.

When the prototype and written contracts differ, record the mismatch and ask product/design to resolve it before altering the rendered V2. Current known differences are listed in `SYSTEM_AUDIT.md`.

## Source ownership

| Artifact | Status | Rule |
| --- | --- | --- |
| `index.html` | Canonical delivered V2 | Current deployed visual and behavior source of truth |
| `vercel.json` | Hosting configuration | Serves the SPA and `/design-system` route |
| `reference/react/src/components/ui/primitives.jsx` | Existing React primitive layer | Imported by the original demo shell; extraction target only |
| `reference/react/src/shadcn/ui.jsx` | Existing broader shadcn-style layer | Reconcile with the primitive layer before production use |
| `reference/react/src/components/identity.jsx` | React identity components | Reuse for company logos and people avatars |
| `reference/react/src/components/SavantOrb.jsx` | React Savant identity | Reuse for the orb; preserve state and theme semantics |
| `reference/react/src/beautiful-ui/Savant.jsx` | React Savant compositions | Reuse lifecycle patterns; do not duplicate work-product payloads |

The live standalone runtime has no module imports. It uses shared CSS classes, JavaScript registries, render functions, and global state in one file. The React files are not currently what Vercel renders.

## Foundations

### Semantic tokens in the V2 runtime

The design-system route renders these variables directly from the current theme.

| Family | Tokens | Use |
| --- | --- | --- |
| Canvas/surface | `--canvas`, `--surface`, `--soft`, `--softer` | App canvas, primary work surface, controls, subtle groups |
| Boundaries | `--border`, `--border-strong`, `--hair` | Default control edge, emphasized edge, quiet separator |
| Content | `--ink`, `--text2`, `--text3`, `--text4` | Primary, secondary, tertiary, disabled/quiet content |
| Action/selection | `--accent`, `--accent-hov`, `--accent-soft`, `--accent-line`, `--accent-ink`, `--sel`, `--sel-line` | Action, focus, selected states, active AI progress |
| Positive | `--pos`, `--pos-soft`, `--pos-line` | Heating, success, verified, positive outcomes |
| Watch | `--warn`, `--warn-soft`, `--warn-line` | Watch and warning only |
| Negative | `--neg`, `--neg-soft`, `--neg-line` | Error, cooling, destructive or negative states |
| Elevation | `--shadow-card`, `--shadow-pop`, `--shadow-float`, `--overlay` | Inline surface, anchored overlay, dialog/drawer, scrim |
| Geometry | `--r-card`, `--r-ctl`, `--r-chip`, `--nav-w`, `--rail-w`, `--pane-w`, `--fil-w` | Shared radius and shell dimensions |
| Savant | `--orb-a`, `--orb-b`, `--orb-c`, `--ctx-*` | Orb identity and compact context categories |
| Motion | `--m-instant`, `--m-fast`, `--m-standard`, `--m-spatial`, `--ease-out`, `--ease-std` | State and spatial transitions |
| Authentication | `--auth-*` | Scoped split-login/card semantics |

Rules:

- Components consume semantic roles. New raw palette values require an approved token role.
- Light and dark preserve anatomy and remap semantic roles.
- Status families are semantic, never decorative.
- Indigo/blue is reserved for action, focus, selection, and active progress.
- Cyan remains localized to brand/Savant identity and controlled luminous edges.

### Typography

The approved deployed V2 currently uses Manrope with weights 400–800. The product contracts specify Geist, and TWK Lausanne files also exist in the assets folder. This is an unresolved source mismatch, not permission to change the live prototype.

Production decision required:

- If parity with the current Vercel prototype is the priority, begin with Manrope.
- If the team standardizes on Geist, treat it as a visual migration: check every login line break, control label, table header, fixed column, overflow boundary, and responsive breakpoint before approval.

Numeric table content must use tabular figures and must not wrap.

### Spacing, radius, borders, and shadows

- Dominant layout rhythm: 4, 8, 12, 16, 20, 24, 32, 40, 48px.
- The standalone V2 also contains 6, 10, and 14px increments and fractional values for dense optical alignment.
- Shared radius variables are `--r-card`, `--r-ctl`, and `--r-chip`.
- Complex login, Deep Intelligence, and workbench compositions contain approved local geometry. Do not bulk-normalize it.
- Use one boundary per relationship. Avoid stacked border + separator + shadow on the same edge.
- Shadows indicate real elevation only: popover, dialog, drawer, floating selection/feedback.

## Component catalog

The `/design-system` route provides live specimens. This table is the implementation index.

| Family | Standalone V2 source | Existing React path | Required states |
| --- | --- | --- | --- |
| Button | `.btn` with `.ghost`, `.primary`, `.accent`, `.sm` | `components/ui/primitives.jsx` and `shadcn/ui.jsx` | default, hover, pressed, focus, disabled, loading, success |
| Icon button | `.sv-hbtn`, `.act-ic`, `.pgbtn`, feature variants | `Button size="icon"` / `IconButton` | default, hover, focus, selected, disabled, loading |
| Input/search | `.psearch`, `.field`, `.fr-search`, `.pop-search` | `Input`, `Textarea` | empty, populated, hover, focus, error, disabled |
| Badge/status | `.badge`, `.pill`, `.fchip`, feature tags | `Badge` | neutral, accent, positive, watch, negative, disabled |
| Filter chip | `.fchip`, `.inferred`, `.meta`, `.chip-more` | `Badge` or product-level chip composition | default, hover, focus, selected, removable, overflow |
| Checkbox | `.cbox`, `.on`, `.part` | `Checkbox` | unchecked, checked, indeterminate, hover, focus, disabled, error |
| Switch | `.sw`, `.on` | `Switch` | off, on, hover, focus, disabled |
| Tabs/segments | `.seg > button`, feature tabs | `Tabs` | default, hover, active, focus, disabled |
| Menu/popover | `.pop`, `.pop-item`, `.pop-head`, `.pop-sep` | `DropdownMenu`, `Popover`, `Select`, `Command` | closed, opening, open, focused, selected, disabled, empty |
| Dialog | `.modal`, `.card`, `.mo-*` | `Dialog`, `AlertDialog` composition | closed, opening, open, loading, error, success |
| Drawer/sheet | `.scrim`, `.drawer` | `Sheet` | closed, opening, open, full, loading, empty, error |
| Toast/alert | `.toast`, `toast()` | `Toast`, `Alert` | info, success, warning, danger, dismissing |
| Table | `.tablecard`, `.tscroll`, `.grid`, `.tfoot` | `Table`, `ScrollArea` | default, loading, empty, populated, selected, error |
| Identity | `acctAva()`, `contactAva()` | `CompanyLogo`, `PersonAvatar` | image, deterministic fallback, loading/error fallback |
| Savant orb | `.orb`, `savantOrbMarkup()` | `SavantOrb` | idle, thinking, researching, resolving, complete, light/dark, reduced motion |
| Savant | `.sv-*`, `renderSvContext()`, `routeSavant()` | `beautiful-ui/Savant.jsx` | ready, thinking, working, needs input, approval, complete, stopped, failed/retry |

### Button API

Existing React implementation:

```jsx
import { Button, Icon } from "./components/ui/primitives";

<Button variant="primary" size="md">
  <Icon name="search" />
  Search
</Button>
```

Guidance:

- One dominant action per region.
- Labels describe the immediate consequence.
- Loading and success replace content within the same dimensions.
- Do not create screen-local button padding, radius, icon lane, or shadow.

### Filter/meta chip contract

```html
<span class="fchip"><b>Industry</b> FinTech</span>
<span class="fchip inferred"><b>Hiring</b> RevOps</span>
<span class="fchip meta"><b>Warm path</b> ≤ 2 hops</span>
```

- Standard chip: user-visible reusable filter.
- Inferred chip: normal filter inferred from natural language.
- Meta chip: temporary query condition that does not exist in the standard filter library.
- Meta chips appear before standard chips and cannot be hidden behind overflow.
- Removing a chip updates results without changing the chip’s geometry.

### Identity contract

- Company logos are content assets inside a shared neutral keyline container.
- People avatars are circular and do not receive the company-logo keyline.
- Missing assets use deterministic initials/fallbacks.
- Product/UI icons are not logos and must come from Central Icons in production.
- The Savant orb is a brand/AI identity asset, not a generic icon.

## Table architecture

### Current runtime

- `COLS`: Discover account columns; each entry owns label, icon, and formatter.
- `CCOLS`: Discover contact columns.
- `P_ACCOUNT_COLS`: Prospects account order and labels.
- `P_CONTACT_COLS`: Prospects contact order and labels.
- `P_COL_ICONS`: Prospects icon mapping.
- `.grid`: shared table anatomy.
- `.col-check` and `.col-company`: sticky fixed lanes.
- `.tfoot`: result count, rows selector, and pager.

The live registry is rendered on `/design-system`; do not duplicate the complete list by hand in feature code.

### Production column definition

```ts
type ColumnDefinition<Row> = {
  key: string;
  label: string;
  icon?: CentralIconName;
  entity: "account" | "contact" | "segment" | "visit";
  dataType: "text" | "number" | "money" | "date" | "status" | "identity" | "action";
  width?: number;
  minWidth?: number;
  align?: "start" | "center" | "end";
  defaultVisible: boolean;
  permission?: string;
  sort?: (a: Row, b: Row) => number;
  render: (row: Row) => React.ReactNode;
};
```

Table invariants:

- One registry owns label, icon, lane, formatter, sorting, visibility, and permission.
- Header and cell lanes share the same width contract.
- Numeric content uses tabular figures and `white-space: nowrap`.
- Selection preserves row geometry.
- Bulk actions appear only after selection.
- Horizontal scroll has one contained track/boundary.
- Loading preserves the table shell; empty explains the absence and offers one useful action.
- After the production font loads, assert every visible header has `scrollWidth <= clientWidth`.

Deep Intelligence is intentionally absent from current Global Search and Prospects table registries. It remains in the login story and basic account intelligence/overview story.

## Product patterns

### Discover state machine

```text
landing
  ├─ natural-language query → interpreting → results
  ├─ filter-first → configured results
  └─ upload → validating → imported results

results
  ├─ account/contact scope
  ├─ filters + column visibility + sorting + pagination
  ├─ row → record drawer/basic overview
  ├─ selection → bulk actions
  └─ selection/context → Savant handoff → durable table update
```

Primary functions in the standalone V2: `renderLanding`, `runQuery`, `renderResults`, `renderToolbar`, `renderChips`, `renderTable`, `renderAcctTable`, `renderContactTable`, `renderBulkBar`, `renderDrawer`, `openUpload`, and `renderUpload`.

Search interpretation, counts, and upload outcomes are prototype simulations. Product engineering must keep the same intermediate, empty, error, retry, and completion states while replacing local fixtures.

### Prospects

- Views: Accounts, Contacts, Segments.
- Shared grammar: search, facets, filter rail, column chooser, sorting, 20-row pagination, row selection, bulk actions.
- Account drawer keeps a basic overview.
- Deep Intelligence actions/columns are not exposed in the current Prospects tabs.
- Enrichment is local/timer-driven and requires real task APIs, cancellation, partial success, retry, permissions, and audit history.

### Authentication and login story

- `?auth=login` is the default split experience.
- Four persistent story states: `question`, `understanding`, `deep_intelligence`, `action`.
- Card geometry is stable per state and preserves a bottom safe area.
- The DI progress animation uses `requestAnimationFrame`, a fixed numeric slot, throttled digit flips, synchronized source copy, and cancellation on state exit.
- The left product panel is inset, fully rounded, and has no center divider.
- The login product orb uses its approved dark rendering in both product themes.
- Authentication buttons simulate success; SSO and session APIs are backend work.

### Savant ownership and lifecycle

| State | Savant panel owns | Main surface owns |
| --- | --- | --- |
| Ready | Composer, contextual suggestions | Current records and direct controls |
| Thinking | Short summary and optional collapsed trace | Existing context, unchanged |
| Working | Meaningful tasks and source/tool status | Incremental durable output |
| Needs input | One precise question and small choices | Completed work, preserved |
| Approval | Consequence, scope, reversibility, CTA | Reviewable pending output |
| Complete | Short summary, sources, next actions | Final records/filter/column changes |
| Failed/retry | Failed step and scoped recovery | Successful prior output |

Rules:

- Do not render a duplicate table, large preview, or configuration dashboard inside chat.
- Animate only the active step.
- Keep work traces collapsed by default.
- Update the owned work surface before the completion message.
- Ask only when missing input materially changes the outcome.
- Require approval for exports, outreach, record mutation, and other consequential boundaries—not reversible analysis.

## Navigation and responsive behavior

Standalone V2 fully wires Global Search and Prospects. Other visible navigation destinations are prototype placeholders that produce a “not connected yet” toast. They require real route ownership before production.

Responsive contracts currently implemented:

- Dense content adapts around 1180, 1100, 980, and 900px.
- Login switches from split to form-only below 900px.
- Short login viewports reduce card sizes and spacing below 760px height.
- Discover suggestions collapse to one column below 780px.
- Auth card spacing reduces below 560px.
- The authenticated product shell retains a desktop minimum width and is not a production-ready mobile navigation system.

Production should define container-level ownership rather than accumulate viewport-only patches.

## Accessibility and interaction behavior

Already represented:

- Visible focus styles.
- Keyboard activation for custom role-based controls.
- Modal focus trap and focus return.
- Escape handling for menus, dialogs, drawers, and panels.
- Live regions for authentication feedback and toasts.
- Reduced-motion handling.
- Labels and dialog/tab/checkbox roles on major interactions.

Production requirements:

- Prefer native elements or Base UI/shadcn behavior over post-render keyboard enhancement.
- Every checkbox exposes `aria-checked`, including `mixed`.
- Menus support arrow keys, Home/End, typeahead where appropriate, Escape, and focus return.
- Dialog and sheet titles/descriptions are programmatically associated.
- Icon-only controls have accessible names and fixed hit areas.
- Color is not the only status indicator.
- Validate body text at WCAG AA and meaningful boundaries/focus indicators at 3:1 or better.

## shadcn mapping

| Approved V2 pattern | shadcn/Base primitive | Custom Sprouts ownership |
| --- | --- | --- |
| `.btn`, icon actions | Button | Tokens, variants, icon slots, loading/success |
| `.psearch`, `.field`, composer | Input, Textarea | Shell anatomy, context slots, validation |
| `.cbox`, `.sw`, `.seg` | Checkbox, Switch, Tabs/Toggle Group | Exact geometry and semantic states |
| `.pop` | Dropdown Menu, Popover, Select, Command/Combobox | Density, fixed lanes, labels/icons |
| `.modal` | Dialog or Alert Dialog | Surface geometry and action hierarchy |
| `.drawer` | Sheet | Width, record anatomy, ownership |
| `.grid` | Table + ScrollArea | Typed registry, sticky lanes, cells, footer |
| `.toast` | Sonner/Toast; Alert where persistent | Copy, placement, semantic tone |
| Savant trace/composer | Product composition from primitives | AI lifecycle and work-surface ownership |
| Login story | Product composition | Narrative states, orb, progress, responsive behavior |

shadcn is the accessible component anatomy and source-ownership model. It does not supply Sprouts colors, spacing, radii, typography, icons, product states, or copy.

`components.json` currently names Lucide, but production UI icons must use Sprouts Central Icons. Resolve that configuration before generating components.

## Component ownership hierarchy

1. **Foundation:** semantic tokens, type roles, spacing, radii, borders, shadows, motion, Central Icons.
2. **Primitive:** Button, Input, Textarea, Checkbox, Radio, Switch, Tabs, Badge, Separator, Tooltip, Toast.
3. **Anchored/layered primitive:** Dropdown Menu, Popover, Select/Combobox, Dialog, Alert Dialog, Sheet.
4. **Data composition:** DataTable, column registry, table toolbar, filter group/rail, selection bar, record detail.
5. **Agentic composition:** Savant panel, composer, task trace, sources, needs-input, approval, recovery.
6. **Product surface:** Login story, Discover, Prospects, record intelligence, and future routes.
7. **Screen:** data fetching, URL state, permissions, analytics, and service integration only.

If a new visual variant is needed twice, extend the owning primitive/composition before using it on a second screen.

## Do / do not

Do:

- Reuse the smallest compatible local primitive.
- Preserve the approved V2 geometry while extracting.
- Bind visual decisions to semantic roles.
- Keep company marks/avatars separate from interface icons.
- Label seeded, simulated, prototype-only, and backend-required behavior.
- Verify the exact changed target at actual size in light and dark.

Do not:

- Redesign while componentizing.
- Copy standalone markup into every production screen.
- Add a third React primitive layer.
- Bulk-replace arbitrary values without rendered parity.
- use Lucide/Heroicons/emoji as interface controls.
- Put large tables or duplicate output inside Savant.
- Claim a navigation destination, SSO provider, enrichment job, export, or AI result is production-backed when it is simulated.

## Prototype-only and backend-required inventory

| Area | Current state | Production dependency |
| --- | --- | --- |
| SSO/login | Simulated UI | Identity provider, sessions, errors, logout/revocation |
| Search interpretation | Seeded regex/fixtures | Query service, schema validation, explainability, telemetry |
| Accounts/contacts | In-memory fixture data | API, caching, permissions, pagination, freshness |
| Saved searches | In-memory | Persistence, ownership, rename/delete, sharing |
| Upload | Simulated | Storage, parsing, validation, mapping, partial failure |
| Enrichment | Timed local tasks | Job API, progress events, cancellation, retry, audit log |
| Savant | Scripted response routing | Agent runtime, tools, sources, approvals, resumability |
| Deep Intelligence | Seeded/timed | Evidence retrieval, freshness, credits, permissions, partial results |
| Export/campaign actions | Presentation affordances | Consequential action APIs and approval records |
| Non-Discover/Prospects nav | Placeholder toast | Product routes, data contracts, ownership |

## QA checklist

Run all applicable checks before a production extraction is accepted.

### Structural

- Exact screen and state match the approved V2.
- Fixed lanes, alignment, clipping, scroll ownership, drawer/dialog anchoring, and responsive transitions are correct.
- No nested card chrome or duplicate separators were introduced.

### System

- Semantic tokens own product color and theme transformation.
- Type sizes, weights, line height, spacing, radii, borders, shadows, and icon slots match the reference.
- Central Icons are used for interface actions.
- Company/people/orb assets preserve their distinct identity rules.

### States

- Default, hover, focus, selected/checked, disabled, loading, empty, error, success, and reduced motion are present where applicable.
- State changes do not alter component geometry.
- Partial success and retry preserve completed work.

### Tables

- Header and body widths match.
- After the final font loads, every visible header satisfies `scrollWidth <= clientWidth`.
- Numeric cells use tabular figures and do not wrap.
- Selection and bulk actions are keyboard accessible.
- One horizontal scroll boundary and one footer boundary are visible.

### Savant

- Chat and work surface do not repeat the same large payload.
- Only the active task animates.
- Questions and approvals are concise and preserve prior output.
- Sources remain reachable from the affected output.
- Stop, failure, retry, and cancellation retain successful work.

### Accessibility

- Keyboard navigation, Escape, focus trap, and focus return pass.
- Labels, roles, checked states, live regions, and dialog associations are correct.
- Light/dark contrast is legible and color is not the only indicator.

### Rendered verification

- Inspect the exact changed target at actual scale in light and dark.
- Check narrow width, short height, and reduced motion.
- Compare against Vercel V2, not an inactive React variant or an older screenshot.

## Known risks

The full risk register and measured audit live in [`SYSTEM_AUDIT.md`](./SYSTEM_AUDIT.md). The highest priorities are:

1. Standalone-vs-React runtime ambiguity.
2. Monolithic global state and render functions.
3. Manrope-vs-Geist/TWK typography mismatch.
4. Broad raw color and radius inventory.
5. Two overlapping React primitive layers.
6. Prototype-only navigation and simulated service behavior.
7. No automated visual/a11y regression harness.

Do not treat this list as a request to refactor the approved prototype. It is the production extraction plan.
