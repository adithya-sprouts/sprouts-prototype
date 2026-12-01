# Cyan Indigo design system

## 0. Authority and scope

**Cyan Indigo is the sole source of truth for Sprouts product UI.** Its visual reference is the approved final Accounts screen in Paper: `01M1JGRF2S4PCA9W5Q9FA7968M / 1-0 / TM8-0`.

Use this document for every Sprouts product, Paper, prototype, and design-system change. The newest explicit user instruction always wins. Apply a request only to the named screen or artifact; do not propagate changes across screens unless the user explicitly asks.

## 1. Non-negotiable operating rules

1. Inspect the exact requested node, its parent, its siblings, and repeated variants before editing.
2. Reuse the system; never introduce a one-off font size, radius, spacing value, icon family, or color without adding an approved token first.
3. A reported inconsistency is a system audit trigger. Check all relevant instances in the named screen.
4. Never say or imply that something is fixed, resolved, updated, or complete until both conditions are true:
   - the exact user-referenced layer has been inspected after the edit; and
   - the rendered screen has been reviewed at actual size.
5. If an edit was made to a related layer rather than the reported layer, state that plainly. An unverified change is **in progress**, never complete.
6. Preserve real product logic, content, fields, actions, states, and data. Do not invent decorative UI or unsupported behavior.
7. Do not alter another screen, page, or artboard without explicit authorization.

## 2. Design intent

Cyan Indigo is a compact, dark, operational desktop UI. It is calm, tactile, sharply legible, and data-dense without feeling cramped.

- Indigo/blue is the product’s energetic action accent.
- Cyan is used only as a controlled luminous highlight within indigo action treatments and the Sprouts mark.
- Green, amber, red, and lavender are semantic status colors—not general decoration.
- Surfaces are nearly black, with separation achieved through restrained borders, inset highlights, and subtle elevation rather than stacked cards.
- Controls should hug their content, preserve clear lanes, and be fully rounded by default.

## 3. Foundations

### 3.1 Typography

Use **Geist** only. Use the official Google Fonts static files at 400, 500, and 600; do not simulate a weight. The product adopts the AlignUI v1.2 typography scale exactly:

| Family | Styles: size / line height / tracking | Weight |
| --- | --- | --- |
| Title | H1 56/64/−1%; H2 48/56/−1%; H3 40/48/−1%; H4 32/40/−0.5%; H5 24/32/0; H6 20/28/0 | 500 |
| Label | XL 24/32/−1.5%; L 18/24/−1.5%; M 16/24/−1.1%; S 14/20/−0.6%; XS 12/16/0 | 500 |
| Paragraph | XL 24/32/−1.5%; L 18/24/−1.5%; M 16/24/−1.1%; S 14/20/−0.6%; XS 12/16/0 | 400 |
| Subheading | M 16/24/+6%; S 14/20/+6%; XS 12/16/+4%; 2XS 11/12/+2% | 500 |
| Document | Label 18/32/−1.5%; Paragraph 18/32/−1.5% | 500 / 400 |

Rules:

- Primary navigation, tabs, controls, Signals, Columns, and search use Label/Small.
- Dense table cells and metadata use Paragraph/X-Small; table headers use Subheading/2X-Small.
- Numbers must use tabular figures where available and `white-space: nowrap`; they never wrap to a second line.
- Use 400 for ordinary copy, 500 for controls and active values, and 600 for titles/strong anchors. Do not introduce arbitrary decimal font sizes or line heights.

### 3.2 Spacing

Use a **4px base grid** only: 4, 8, 12, 16, 20, 24, 32, 40, 48.

- Icon-to-label: 6px in table headers; 8px in filters and standard controls.
- Group-to-group: 12px in toolbars unless a separator establishes the boundary.
- Standard compact control padding: 12px inline; icon-only controls are 36px square.
- Filter clusters: 16px outer inline padding; 8px between icon, label, value, and chevron; 20px separator height.
- Never use margin as a layout repair. Use parent padding, gap, fixed lanes, or an explicit separator.
- Validate spacing close-up and at full-screen scale. Tight does not mean touching; density must retain a clear visual rhythm.

### 3.3 Shape and radii

Fully rounded is the default for interactive controls.

| Element | Radius | Height / size |
| --- | --- | --- |
| Buttons, filters, search, inputs, tabs, count badges, status tags, pagination controls | `999px` | 36px standard; 24px compact tags/badges; 56px Savant composer |
| Icon-only controls | `999px` | 36px desktop toolbar; 32px in composer |
| App shell | 24px | Outer desktop canvas |
| Logo/identity tile | 12px | 38px tile |
| Logo/avatar content mask | 10px / circle | By asset anatomy |

No near-identical radii. Do not use 14px, 16px, 18px, or arbitrary rounding for controls where the fully rounded token applies.

### 3.4 Color roles

Do not create “almost the same” colors. Use the strongest approved color in each semantic family consistently.

| Role | Token/value | Usage |
| --- | --- | --- |
| App canvas | `#08080C` | Main background |
| Main content surface | `#080C14` | Table and application body |
| Raised/inset control surface | `#11161E` / `#0B0F15E6` | Filters, search, Savant composer |
| Strong border | `#303744` | Control and input boundary |
| Quiet separator | `#FFFFFF14` / `#FFFFFF1F` | Structural division only |
| Primary text | `#E7EBF4` | Titles, values, active labels |
| Secondary/icon text | `#C9D1DE` | Control icons and secondary labels |
| Subdued text/icon | `#737E90` | Metadata, header labels, inactive navigation |
| Muted placeholder | `#606978` | Empty input text |
| Energetic blue | `#5C85FF` | Active tabs, blue badges, blue text accent, focus/selected states |
| Indigo action base | `#1A2F9E` | Filled action control base |
| Indigo action glow | `#2F68FF` | Controlled inner/action glow only |
| Cyan highlight | `#7FA4FF` / `#5AC6FF` | Indigo button highlight and brand tile only; not general text color |
| Positive | `#74D3AA` | Heating, Act now, positive trend and success |
| Watch | `#E7C55B` | Watch/attention |
| Negative | `#FF7F9B` | Cooling, Deprioritize, negative trend/error |
| Nurture | `#B6A1FF` | Nurture only; never blue or green |

Semantic application:

- Green is exclusively positive/active status, never a decorative accent.
- Nurture is lavender. Watch is amber. Act now is green. Deprioritize/negative trends are red/pink.
- Positive/negative percentage chips use the same semantic fill and stroke family as Act now/Deprioritize: tinted fill, low-contrast semantic border, saturated semantic text. No separate “trend palette.”
- Do not place trend values in oversized boxes; use a compact 24px content-hugging chip. Do not duplicate plus/minus direction when the value is already semantically coded.
- Use the energetic blue for selected navigation, active tabs, counts, filled action controls, focus, and product action affordances. Keep it consistent across the page.

### 3.5 Depth, borders, and gradients

Controls are tactile, not floating cards.

- De-elevated search and composer: 1px `#303744` border, subtle white inset highlight, restrained dark inset shadow.
- Standard outlined controls: 1px `#303744`, 1px low-opacity white inset highlight, restrained black drop shadow.
- Filled indigo actions: `#1A2F9E` base with the approved indigo-to-blue vertical gradient, white 15% border, cyan upper inset highlight, blue inner glow, and a short black outer shadow.
- Do not create new gradients. Use the approved indigo action gradient only for filled actions/toggles and the reserved Sprouts/Savant identity treatment.
- One visual boundary per relationship. Do not stack duplicate separator lines, scroll tracks, outlines, or shadows.

## 4. Icon system

All UI icons are **Sprouts Central Icons** as native SVG vectors.

- Approved variant: outline, 2px stroke, no fill, round caps, round joins.
- Do not use image-backed SVGs, raster icons, Heroicons, Lucide, emoji, or a second icon family for interface glyphs.
- SVG assets may be used only for content imagery such as company logos, portraits, and explicitly approved Sprouts/Savant brand imagery.
- Standard toolbar/action icons: 16px. Table headers and compact trailing icons: 14px. Savant composer action icon: 18px inside its 32px slot.
- Every icon’s color must match its paired text role. Do not mix a subdued icon with a primary-text label or vice versa.
- Use the identical Central icon for the identical concept everywhere. Filter labels repeat the corresponding table-header icons: Priority, ICP fit, Trend, and Deep intelligence.
- Table header icons are exactly 2px at 14px, paired with the `label-11` text token.
- Icon-only controls retain a fixed slot and optical centering; do not size controls to the glyph alone.

## 5. Shell and navigation

### 5.1 App shell

- Use a 24px rounded outer shell on the dark canvas.
- Left global rail: 72px wide, `#080C14`, a single 1px blue-tinted right border, 16px vertical and 10px horizontal padding.
- Navigation targets use 40px circular hit areas, 6px vertical gap, 15–16px outline icons.
- Selected rail item: indigo-tinted fill, blue border, energetic-blue icon, tactile shadow. Unselected icons remain `#737E90`.
- The Sprouts identity tile is a 38px rounded-square cyan/indigo brand treatment with controlled glow; no arbitrary green logo treatment or excessive shadow.
- Keep one divider between rail groups. Do not introduce multiple competing separators.

### 5.2 Savant panel

- Savant is a seamless part of the app, not a separate alternate-color window. Its main surface blends into the shell and is separated from the data area by one deliberate vertical boundary.
- Header is integrated: no detached top strip, duplicate separator, or different background block.
- Persistent Savant identity appears once in the panel header. Use orb imagery only for approved Savant identity/active cognition—not as repeated decoration.
- Composer is pinned to the bottom: 56px high, 404px wide in this reference, fully rounded, dark inset surface, `12px` inline padding, 12px gap.
- Composer leading add action: 32px fixed slot with native 18px Central plus. Empty state has the microphone action; typed state has send, never both.
- Collapse control is a 32px circular control with native Central panel/collapse SVG. No image-backed glyphs.

## 6. Header, tabs, search, filters, and actions

### 6.1 Top navigation and search

- Header has one clear 80px row. Tabs align to its baseline; active state uses energetic-blue text/icon and a single 3px blue underline.
- Tab count badges are compact, fully rounded neutral or blue-tinted counts; Accounts/Contacts counts share one anatomy and text color family.
- Search is 36px high, fully rounded, de-elevated, narrower than a full header column, and uses `control-14`.
- Include a `Cmd+K` compact shortcut pill inside the search field when search supports it.

### 6.2 Filters

- Filter group is a single fully rounded 40px surface, content-hugging rather than stretched.
- Every filter section contains, in order: matching 14px table-header icon, label, value, Central chevron. Use 8px internal gaps and 16px outer inline padding.
- Use a single 1px, 20px-high separator between sections. No duplicate borders or nested pills.
- Keep all label/value/chevron baselines aligned. Values should not push chevrons against the edge.

### 6.3 Toolbar actions

- Signals and Columns are 36px fully rounded tactile outlined buttons, with a 16px leading Central icon, `control-14` label, and an Accounts-style energetic-blue count badge.
- Add is a 36px icon-only plus action; do not include the word “Add.”
- Filter is the final control in the action row and is a 36px fully rounded filled indigo button with a native 16px Central filter icon.
- Remove Add smart column unless explicitly required.

## 7. Data table

### 7.1 Header and lanes

- Header uses one 48px row with a single bottom border. Do not make header icons thin or image-backed.
- Header lane widths are fixed and match cells. Never use loose gaps to align a column.
- Header icon/text use the same `#737E90`; Signals may use primary text only when its column state requires it.
- Horizontal scroll is contained by exactly one track and one thumb. It must not overflow the table, pagination footer, or shell. Never duplicate the scroll border.

### 7.2 Rows and content

- Rows are consistently 52px and vertically centered. Use a single 1px divider, no zebra striping.
- Company logo: 32px container, 24px logo, 8px gap to company text. Logos are content assets and remain exempt from the native-UI-icon rule.
- Company name is primary; domain/subtext is subdued. Owners use a real avatar/initials plus name; empty ownership uses the approved Central assignment affordance.
- Trends use clear saturated semantic bar/icon and percent. Trend number and percent never wrap. Missing values use the same subdued dash and text treatment across the table.
- Signals use the native Central activity icon; no-signal dash icon and text use the same subdued color.
- Status, priority, deep-intel toggle, and enrichment states must be repeated identically for the same meaning.

### 7.3 Footer and pagination

- Footer has one top divider and one contained horizontal scroll track above it—not two lines masquerading as a scrollbar.
- Result count is concise: `1–16 of 1,884`; avoid repeating “accounts” when the context already provides it.
- Rows selector is 36px, fully rounded, content-hugging. Do not stretch its pill.
- Pager arrows are 32–36px circular tactile controls; count sits between them. Maintain a compact, even gap.

## 8. Component states

Every repeated component must support and visually align these applicable states: default, hover, focus, selected, disabled, loading, empty, error, and success.

- Selection/focus uses the energetic-blue system, never an unrelated blue.
- State changes preserve the component's exact geometry, radius, padding, and border model. A focus, open, selected, or populated state must never introduce a new container or cause layout shift.
- Focus is rendered on the complete interactive shell. A nested input does not draw a second outline inside a rounded field.
- Hover is a restrained surface or border change, not a new component anatomy.
- Disabled remains readable, quiet, and non-interactive.
- Loading/progress uses energetic blue—not periwinkle or an old accent—and stays within the owning component bounds.
- Count badges, tags, toggles, and inputs preserve their established size, radius, border, and typography through every state.

## 9. Quality gate

Before presenting a Cyan Indigo change:

1. Verify scope: only requested artboard(s) changed.
2. Inspect exact target, parent, siblings, and all repeated instances in scope.
3. Audit typography against the discrete scale; remove random decimals and 13px toolbar/search exceptions.
4. Audit all colors against the role table; select the more saturated/high-contrast approved value where variants compete.
5. Audit 4px spacing, padding, margin, fixed lanes, control heights, fully rounded control radii, and baseline alignment.
6. Audit every UI icon: native Central SVG, outline, 2px, round cap/join, matching paired-text color. No image-backed interface glyph remains.
7. Inspect table width, scroll containment, row overflow, number wrapping, and pagination.
   - After the real production font loads, assert every visible table header has `scrollWidth <= clientWidth`. A full-screen screenshot alone is not sufficient; inspect the header strip at actual size.
   - Assert icon-bearing and plain header labels share the same vertical center. Header icons use one fixed 14px lane and 6px gap; icon presence must not move the text baseline.
8. Render the exact requested screen at actual scale. Correct clipping, overlap, duplicate separators, loose pills, color mismatches, and optical misalignment before reporting.
9. Report only verified outcomes. If anything remains unverified, identify it as in progress.

## 10. Prohibited patterns

- Legacy style directions, palettes, fonts, or component documentation.
- Manrope, Pliant, or ad hoc type styles in Cyan Indigo UI.
- Image-backed UI icons or icons from any library other than Sprouts Central Icons.
- Green/blue semantic drift; blue Nurture; green decoration; stale periwinkle progress.
- 40px toolbar/search controls when the family is 36px.
- Oversized, stretched, or non-content-hugging pills.
- Duplicate borders, scroll tracks, separators, or nested card chrome.
- Arbitrary shadows, gradients, radii, decimal typography, or spacing values.
- Claiming a design issue is resolved without target-level and rendered-screen verification.

## 11. Foundation token architecture (v2)

Use three layers. Components may consume semantic or component tokens only; raw palette values never appear in component CSS.

1. **Primitive palette:** neutral, indigo, cyan, green, amber, red, and lavender scales. These are ingredients, not UI decisions.
2. **Semantic roles:** paired surface/foreground roles plus border, input, focus, selection, status, data, and AI roles. Light and dark themes redefine these aliases rather than inverting literal colors.
3. **Component roles:** component-specific tokens may alias semantic roles when a repeated pattern needs a stable contract. They must not introduce a new color.

### 11.1 Required shadcn-compatible semantic pairs

`background/foreground`, `card/card-foreground`, `popover/popover-foreground`, `primary/primary-foreground`, `secondary/secondary-foreground`, `muted/muted-foreground`, `accent/accent-foreground`, `destructive/destructive-foreground`, `input`, `ring`, and the equivalent `sidebar-*` roles are required. `muted` is always a surface role; subdued text must use `muted-foreground`.

### 11.2 Sprouts extensions

- Surface: `color-canvas`, `color-surface`, `color-surface-raised`, `color-surface-subtle`, `color-surface-sunken`, `color-surface-overlay`.
- Content: `color-text-primary`, `color-text-secondary`, `color-text-tertiary`, `color-text-disabled`, `color-text-inverse`.
- Boundary: `color-border-subtle`, `color-border-default`, `color-border-strong`.
- Interaction: `color-interactive-hover`, `color-interactive-pressed`, `color-selection-bg`, `color-selection-border`, `color-focus-ring`, `color-scrim`.
- Status: foreground and subtle-surface roles for success, warning, danger, info, and nurture. Status color conveys meaning only.
- Savant: `color-ai-primary`, `color-ai-secondary`, `color-ai-surface`, `color-ai-border`, `color-ai-glow`. Cyan remains localized to identity, active AI progress, and controlled luminous edges.
- Data visualization: `chart-1` through `chart-5`. Chart series colors are categorical and must not imply status unless the legend explicitly says so.

### 11.3 Theme transformation

- Light mode uses opaque cool-gray text and pale neutral boundaries; it does not reuse dark-mode white opacities.
- Dark mode uses a small number of near-black surface steps and quiet translucent boundaries; it does not turn every region into a raised card.
- Neutrals occupy most of the interface. Indigo is reserved for action, focus, selection, and progress. Cyan is a supporting AI/brand highlight.
- Body text targets WCAG AA 4.5:1. Large text and meaningful control boundaries target at least 3:1. Color is never the only state indicator.

### 11.4 Typography tokens

Geist remains the only product typeface. Define font family, weight, size, leading, and tracking as tokens. Use the approved scale in section 3.1; do not introduce intermediate sizes.

- Product UI uses AlignUI Label/Small for controls, Paragraph/X-Small for dense data, and Subheading/2X-Small for table headers.
- Savant prose uses a container preset: body size, leading, and vertical flow. Default is 14px, 1.6 leading, and 1em flow; dark mode may loosen leading without changing the hierarchy.
- Headings use negative tracking only at title and display sizes. Uppercase labels use positive tracking. Body and control copy use normal tracking.
- Numeric table content uses tabular figures and never wraps.

### 11.5 Restraint and cleanliness

- The default composition is one neutral canvas, one primary surface, and hairline boundaries. Do not add a tint merely to make a region visible.
- Shadows indicate actual elevation only: popover, dialog, drawer, floating selection bar. Inline controls and table cells do not float.
- Avoid card-inside-card compositions. An expanded filter retains the same header row and reveals options directly beneath it.
- Accent color has four jobs: action, focus, selection, and active AI progress. Ordinary metadata, dividers, and inactive controls remain neutral.
- A state may change color or content, but not its geometry. Close-up QA is required for nested controls, table headers, focus rings, and wrapped chip groups.

### 11.6 Component source and composition

Use shadcn component anatomy exclusively for coded product UI. Sprouts/Soar supplies the tokens, typography, Central Icons, content, and motion; it does not introduce a competing component grammar.

- Standard controls map to Button, Input, Textarea, Checkbox, Radio Group, Switch, Tabs, Badge, Separator, Tooltip, and Toggle Group.
- Anchored choices and search-heavy selection map to Dropdown Menu, Popover, Command, Select, and Combobox patterns.
- Layered work maps to Sheet, Dialog, Alert Dialog, Drawer, and Toast/Sonner patterns according to ownership and consequence.
- Structured data maps to Table with explicit selection, sorting, visibility, empty, loading, and pagination states.
- Compose a missing pattern from the smallest compatible shadcn primitives. Do not import the visual anatomy of another design system.
- AlignUI is a typography-scale reference only. Central Icons remains the sole interface icon source.
