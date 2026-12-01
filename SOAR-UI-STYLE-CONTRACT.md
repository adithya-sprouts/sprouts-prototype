# Soar UI style contract for Sprouts

## 0. Purpose, authority, and provenance

This document is the durable visual-behavior reference for making Sprouts feel like Soar without copying Soar's product model. Use it with [`CYAN-INDIGO-DESIGN-SYSTEM.md`](./CYAN-INDIGO-DESIGN-SYSTEM.md) for every Sprouts UI, UX, Paper, Figma, prototype, Savant, and design-system task.

Authority order:

1. The newest explicit user instruction.
2. Cyan Indigo for Sprouts brand, semantic tokens, Central Icons, component requirements, and product behavior.
3. This contract for Soar's composition, restraint, surface hierarchy, interaction grammar, and light/dark transformation.

Sources:

- Live product audit of [soar.flights](https://soar.flights/) on 2026-09-05, covering light and dark home/search, results, filters, date picker, passenger flow, onboarding, account/settings, loading, disabled, and empty states.
- Existing Paper teardown: `01M1FYSAMSXV9DEHFYCT2NZCJ1 / 9-0`, covering 11 boards: tokens/layers, authenticated search, onboarding, menus/date picker, booking/payment, account/support, public site, profile/payment fields, booking templates, settings, and modal templates.

Exact numeric values below come from the Paper teardown. Live observations are described semantically unless independently measured. Do not invent precision.

## 1. The Soar character

Soar feels cinematic, quiet, direct, and meticulously resolved. The atmosphere is expressive; the UI itself is restrained.

- Let one immersive canvas carry the mood. Controls float above it as a small number of deliberate objects.
- Make the primary job obvious within one glance. Secondary configuration remains compact and close to the initiating control.
- Use generous negative space around dense, content-hugging controls.
- Prefer one strong hierarchy over many titled cards.
- Use dark neutrals, thin boundaries, inset highlights, and controlled blur instead of heavy shadows or nested chrome.
- Reserve luminous blue for action, focus, selection, and progress.
- Use semantic colors only when the data meaning requires them.
- Keep complex reasoning inline and progressive. Do not turn chat into a dashboard of large widgets.
- Preserve context during loading; update in place instead of replacing the screen with a blank state.

## 2. Foundations measured in the Paper teardown

### 2.1 Dark color roles

| Role | Reference value | Use |
| --- | --- | --- |
| Canvas | `#08080C` | Deepest app/background layer |
| Raised surface | `#0D1016` | Dialogs, cards, elevated shells |
| Control surface | `#141821` | Inputs, segmented controls, toolbar controls |
| Popup surface | `#17181C` | Menus, dropdowns, compact overlays |
| Primary text | `#FFFFFF` | Titles, strong values, active labels |
| Secondary text | `#FFFFFFB8` | Supporting copy, ordinary labels |
| Tertiary text | `#FFFFFF75` | Metadata, disabled/inactive content |
| Quiet border | `#FFFFFF1F` | Standard structural boundary |
| Strong border | `#FFFFFF3D` | Focused/emphasized boundary |
| Accent | `#7FA4FF` | Soft accent and focus halo |
| Selected/action | `#0A84FF` | Selection and energetic action |
| Success | `#72C49E` | Positive semantic status |
| Danger | `#FF7F9B` | Destructive/error state |

For Sprouts, map these roles to the closest Cyan Indigo tokens instead of introducing a second palette. Use Cyan Indigo's indigo action treatment and semantic families.

### 2.2 Typography

The audited reference uses TWK Lausanne. Sprouts uses Geist per the current product requirement while preserving the reference's hierarchy and rhythm.

| Role | Reference | Guidance |
| --- | --- | --- |
| Hero | 40 / 43 | Rare cinematic headline only |
| Action | 16 / 24 | Primary CTA and high-value action |
| Control | 14 / 20 | Inputs, filters, menus, tabs |
| Label | 12 / 12 | Compact metadata and overlines |

Use Sprouts' approved type tokens where they differ. Ordinary copy is regular, controls medium, and titles semibold. Avoid arbitrary sizes and overuse of bold.

### 2.3 Geometry

- Base spacing rhythm: 4px increments.
- Pill: `999px` radius.
- Outer frame: `24px` radius.
- Nested frame: `20px` radius.
- Large field/container: `14px` radius.
- Medium control: `10px` radius.
- Keep related radii nested and decreasing; do not scatter near-identical values.
- Controls hug content. Empty space belongs to the canvas, not padded buttons.

### 2.4 Depth and material

- Dark surfaces use a near-black base with a quiet outline and subtle upper inset highlight.
- Popup and dialog elevation comes from a restrained shadow plus backdrop dimming, not bright borders.
- Frosted rails use blur around 16px with moderately increased saturation; text remains crisp.
- A selected or focused item may gain a blue outline/glow, but the glow remains tight to the control.
- One boundary should explain one relationship. Never stack border, separator, and shadow for the same edge.

### 2.5 Motion

- Spring: `cubic-bezier(.16, 1, .3, 1)` for spatial entrance and modal settling.
- Smooth: `cubic-bezier(.4, 0, .2, 1)` for color, opacity, and small geometry changes.
- Compact menu transitions: approximately 220–420ms.
- Small control feedback: approximately 120–320ms.
- Preserve object continuity. Menus emerge from triggers, modals settle into the existing scene, and loading stays inside the owning region.

## 3. Theme transformation

Light and dark modes share component anatomy, spacing, radii, hierarchy, and state logic. They do not share literal colors.

| Layer | Dark treatment | Light treatment |
| --- | --- | --- |
| Ambient canvas | Black night sky, stars, moon, monochrome clouds | Bright blue/white sky photography and clouds |
| Main surface | Near-black, slightly translucent | White or near-white |
| Raised surface | Darker layered panel with quiet white outline | White panel with pale gray outline and soft neutral shadow |
| Control | Black/charcoal inset surface | White or pale gray inset surface |
| Primary text | White | Near-black/navy |
| Secondary text | Translucent white | Cool medium gray |
| Tertiary text | Lower-opacity white | Pale cool gray with sufficient contrast |
| Overlay | Black dim layer, preserves atmosphere | Neutral dim/desaturation, preserves page recognition |
| Accent | Luminous blue with cyan edge/highlight | Saturated blue with controlled glow |
| Available date | Warm brown tint | Very pale warm beige tint |

Light mode rules:

- Do not produce light mode by swapping black for white while preserving opacity values.
- Replace translucent white text with opaque cool grays chosen for equivalent hierarchy and accessible contrast.
- Shadows become softer and more neutral; outlines become pale gray, not translucent white.
- Selected controls remain energetic blue. Large surfaces remain white; secondary groups use a very light neutral fill.
- The photographic sky may remain expressive, but content surfaces must be consistently readable.

Dark mode rules:

- Do not lift every surface into a card. Use only a few steps between canvas, raised, control, and popup.
- White is reserved for strong content; most supporting text uses controlled opacity.
- Keep the accent glow localized. Large blue washes weaken the calm, cinematic quality.

## 4. Shell and global navigation

- Identity sits at the top-left; account/avatar at the top-right.
- Global navigation is sparse. Do not add a persistent sidebar unless Sprouts' information architecture requires it.
- The app shell should feel like one environment. Sidebars, Savant, and data views are separated by deliberate boundaries, not alternate visual themes.
- Footer/utility links stay quiet and peripheral.
- Global overlays dim the whole background but keep enough scene recognition to preserve orientation.

For Sprouts, retain the approved left rail and Savant panel from Cyan Indigo. Apply Soar's restraint, surface layering, and motion—not Soar's exact navigation model.

## 5. Home and search composition

### 5.1 Primary composition

- One large, centered promise/headline above the search control.
- Main search is a wide pill with grouped fields and one attached or adjacent luminous primary action.
- Secondary configuration sits in a smaller frosted pill below the primary shell.
- The scene has abundant breathing room; the search object is the clear center of gravity.

### 5.2 Search shell measured reference

- Outer shell: approximately `780 × 70`, `4px` padding, pill radius.
- Inner row: approximately `639 × 60`, `8px` horizontal and `6px` vertical padding.
- Search action: approximately `121 × 48`, `20px` horizontal padding, semibold label.
- Field groups use small top labels and stronger values.
- Separators are short, quiet, and internal; the shell does not become a grid of bordered inputs.
- Swap action is a fixed circular control between origin and destination.

### 5.3 Compact results header

- Preserve the same search anatomy but reduce density and vertical footprint.
- Keep origin, destination, date, and qualifier readable without expanding into separate form cards.
- Search remains the only dominant filled action in this cluster.

## 6. Buttons and action hierarchy

- Primary page action: around `48px` high, pill-shaped, luminous blue/indigo, 16/24 semibold.
- Primary modal action: around `44px` high.
- Compact CTA: around `38px` high, 14/20 semibold.
- Icon-only action: typically `38px`; smaller utility actions may be `32px`.
- Disabled controls retain the same geometry at about 45% visual emphasis and never masquerade as enabled.
- Secondary actions use an outline or quiet neutral fill; tertiary actions are plain text only when discoverability remains strong.
- A row or footer gets one dominant CTA. Do not let multiple filled blue buttons compete.
- Button labels describe the immediate consequence: `Apply`, `Book`, `Add passenger`, `Save`.

Sprouts filled actions use Cyan Indigo's approved indigo-to-blue treatment. Do not copy an unrelated blue gradient.

## 7. Menus, dropdowns, and popovers

- Anchor menus directly to their trigger and align them to the trigger edge.
- Popup width hugs its content or the governing field; it does not default to a large panel.
- Surface uses the popup layer, rounded corners, quiet outline, and restrained shadow.
- Rows use a fixed leading icon/logo lane, label/meta lane, and fixed trailing selection/action lane.
- Selected state is indicated by a check, subtle row fill, or both—never an entirely different anatomy.
- Section labels are uppercase or clearly tertiary; separators appear only between distinct groups.
- Keep controls 32–40px high depending on information density.

Observed patterns:

- Trip type: leading icon, label, selected trailing check.
- Cabin: simple option list with trailing check.
- Stops: label plus 20px trailing checkbox.
- Airlines: airline logo, label, trailing checkbox; alliance separated into its own labeled group.
- Sort: semantic leading icon, primary label, compact price/duration metadata, selected trailing check.
- Times: wider panel with Depart and Arrival sections, each showing the full range and a double-ended blue slider.

## 8. Date picker

- Use a centered modal rather than an oversized dropdown when two months and flexibility controls are needed.
- Header contains selection summary, one-way/round-trip segmented control, and date-search mode.
- Two months display horizontally on desktop.
- Past dates are visibly disabled, current day is indicated quietly, chosen date is a solid blue rounded square.
- Available dates may carry a subtle warm tint, distinct from blue selection.
- Footer is separated by one divider and contains exact/flexible date options plus one Apply CTA.
- Dark and light versions preserve identical layout and state semantics.

Reference details:

- Date cells: 14/20 with `10px` radius.
- Flexibility chips/options: 13/20 with `6px` radius when boxed.
- Selected date reference: `#2F68FF`; use the equivalent Cyan Indigo selection token in Sprouts.

## 9. Results experience

- Results use a single vertical feed of wide, calm rows/cards—not a masonry dashboard.
- Toolbar stays compact above the feed: count and passenger context on the left; filters/sort on the right.
- No persistent filter sidebar unless the task demands one. Complexity lives inside anchored menus or a dedicated modal.
- Card anatomy is stable: identity, primary itinerary/data, explanatory metadata, price/value, primary action.
- The best result gets a tiny label and a restrained selected outline; it does not become a different card type.
- Borders are low contrast with a subtle inset/double-line effect. Avoid heavy gray boxes.
- The ambient canvas can remain visible between rows, but card readability takes priority.
- Progressive loading keeps existing results in place and appends a compact `Finding more…` state.
- Use `Load more` rather than unexpectedly replacing the list.

For Sprouts data tables, translate this into calm, stable rows, fixed lanes, compact controls, preserved context, and restrained selection—not literal flight-card layouts.

## 10. Forms and fields

### 10.1 Standard field

- Label: approximately 13/20.
- Standard desktop field: approximately `376 × 42`, `14px` outer radius.
- Field body: around 38px high with 14px horizontal and 8px vertical padding.
- Default border is quiet; focus gains a controlled blue outline/halo.
- Success uses a restrained semantic green; error uses semantic pink/red.
- Helper text explains why data is needed when a request is sensitive or unexpected.

### 10.2 Form composition

- Put related fields inside one subtly tinted inset group rather than separate cards.
- Pair short fields in two columns; let long or optional fields span the width.
- Optional advanced data appears as compact addable pills or progressively disclosed sections.
- Footer actions remain fixed and predictable: secondary left, primary right.
- Never enable a final action until required inputs are complete.

### 10.3 Profile and payment rows

- Profile row reference: 64px high, roughly 12px horizontal and 10px vertical padding, fixed icon and action lanes.
- Compact inputs: 32px high, `10px` radius.
- Payment field reference: 38px inner field in a `22px` radius shell with a controlled blue focus border.
- Card/payment imagery is content, not a substitute for UI icons.

## 11. Selection controls

### 11.1 Checkbox

- Reference size: `20px`, `6px` radius, 2px neutral border, 14px check.
- Checked state must be visibly filled; the checkmark has strong contrast against the fill.
- Use a fixed trailing lane in menus and a fixed leading lane in tables/forms.
- Hover, focus, checked, indeterminate, disabled, error, and unchecked states keep the same geometry.
- In light mode, avoid pale-blue fill on pale-blue row hover; adjust the fill or the row tint so the control remains distinct.

### 11.2 Radio and segmented control

- Radios use the same size and state hierarchy as checkboxes but retain a circular shape and clear inner dot.
- Use segmented controls for mutually exclusive modes such as Light/Dark/System or One way/Round trip.
- The selected segment should feel inset or surfaced, not like a second primary CTA.

### 11.3 Toggle

- Use toggles for immediate binary settings, checkboxes for selection/filtering, and radios/segments for one-of-many choice.
- Off is neutral and readable; on uses energetic blue. The thumb remains high contrast in both themes.

## 12. Modals, dialogs, and sheets

- Default desktop modal is centered, roughly 448px wide for focused tasks, with `24px` outer radius and `20px` inner grouped radius.
- Large settings uses a wider two-column modal, not a full-screen takeover.
- Overlay padding reference: 16px.
- Place close action at the upper right; use back only for a true internal step.
- Title, one short explanatory line, task content, and footer actions form the default hierarchy.
- Large empty areas are acceptable when they preserve calm and focus; do not fill them with decorative cards.
- Nested groups use the canvas/control surface, not another raised card with a heavy shadow.
- Destructive confirmation uses explicit consequence copy and semantic danger styling.

Observed focused flows:

- Passenger sheet: selected traveler near top, calm body, bottom action dock for copy/share/add.
- Add passenger: inset grouped form with optional data pills and disabled completion until valid.
- Booking onboarding: small illustration, concise value explanation, three assurance rows, one full-width Next CTA.
- Data question step: title, reason, focused field/select, Back plus disabled Next.
- Confirmation and exception dialogs: one consequence, one primary next step, one safe escape.

## 13. Settings, account, and support

- Settings is a centered two-column modal with a narrow icon/label sidebar and a flexible content pane.
- Selected sidebar row uses one quiet, full-width rounded fill; inactive rows remain flat.
- Keep support and session actions at the bottom; destructive logout is danger-colored.
- Content is grouped by subtle panel surfaces and dividers, not independent cards for every row.
- Fixed trailing lanes hold Edit, switch, value, or overflow actions.
- Subpages preserve the same shell and replace only the content pane.

Audited sections and expected states:

- Account: profile summary, spend/globe summary, setup progress, referrals, contact details, promo.
- Details: legal name, date of birth, gender, passport, nationality, expiry, known traveler number, fixed Edit action.
- Loyalty: explanatory empty state and Add programme.
- Friends: quick share, disabled referral credit, empty state, Add friend.
- Notifications: channel groups with descriptions and right-aligned switches.
- Billing: saved cards with brand content and trailing options; Add new card.
- Receipts: minimal/empty content state.
- Beta: feature rows with Beta badge, explanation, and switch.
- Settings: appearance, sky, currency, preferences, account identifier, app version, delete account.
- Help: preserves title/back/more actions while content loads; centered spinner on the calm content canvas.

Do not put private account values from a reference product into Sprouts mockups.

## 14. Booking and transactional lifecycle patterns

The Paper teardown includes these reusable patterns:

- Review and confirm booking.
- Missing passport or traveler data.
- Add/select payment card.
- Code/identity confirmation.
- Price or itinerary exception.
- Change flight.
- Watch flight on/off.
- Passenger selection and manual add.
- Legal name, passport, and final review steps.
- Logout confirmation, seat-selection empty, flights empty, invite, promo, app download, phone verification.

Lifecycle rules:

- Explain what will happen before an irreversible or monetary action.
- Ask only for data needed at the current step and explain surprising requests.
- Preserve the user's prior choices through modal steps.
- Keep one dominant action and one clear escape.
- Show progress as a concise sequence or inline status—not a large dashboard inside the flow.
- Errors state what changed, what remains safe, and the next recovery action.

## 15. State system

Every component family must specify: default, hover, focus, selected/checked, disabled, loading, empty, error, and success where applicable.

- Hover: restrained surface or border change; anatomy does not change.
- Focus: visible blue ring/outline with enough contrast in both themes.
- Selected: stable blue accent plus an explicit mark when ambiguity is possible.
- Disabled: readable tertiary treatment, no glow, pointer/action removed.
- Loading: localized spinner/progress; preserve content and layout.
- Empty: explain the absence and give one useful next step.
- Error: semantic danger plus recovery instruction; avoid generic failure banners.
- Success: concise confirmation near the initiating control, not celebratory chrome.

## 16. Savant and agentic UI translation

Soar's strongest lesson for Savant is progressive, inline work.

- Savant acknowledges the request in one short line.
- It shows a compact vertical trace of meaningful stages, each with a title and one supporting fact.
- Active work animates only the current stage; completed steps become quiet.
- Results appear in the product surface where they belong. Chat summarizes and offers the next action.
- Expandable detail may reveal evidence, criteria, or exceptions, but the default trace stays compact.
- Approval is requested only at a consequential boundary.
- Avoid large preview cards, miniature dashboards, full forms, or duplicated tables inside chat.
- Do not repeat information simultaneously in the left task history and right Savant panel. One side owns the work trace; the other owns context/navigation.

## 17. Sprouts adoption boundaries

Copy the visual grammar, not the product identity.

- Keep Sprouts' Cyan Indigo palette, semantic status colors, table density, left rail, Savant model, and business data.
- Use Geist and the discrete Cyan Indigo type scale.
- Use Sprouts Central Icons exclusively for interface icons. Do not copy Soar's icon library or use Heroicons/Lucide substitutes.
- Use the same icon for the same concept across tables, filters, menus, and modals.
- Keep Sprouts' indigo/cyan action treatment, but apply it with Soar's restraint and hierarchy.
- Translate Soar's sky/atmosphere principle only where a hero or empty canvas benefits; operational tables should remain calm and legible.
- Do not introduce flight-specific metaphors, branding, copy, or decorative aviation motifs.

## 18. Prohibited drift

- No stacked card-on-card-on-card layouts.
- No oversized widgets inside chat.
- No persistent filter panel when a compact popover plus All Filters modal solves the task.
- No random gradients, glow, blur, or glass effects.
- No heavy black connector lines in light mode or bright white lines in dark mode.
- No low-opacity icons that become illegible.
- No mismatched icon/text colors within one control.
- No unfilled checked checkbox, weak checkmark, or checked control blending into row hover.
- No literal dark-to-light inversion.
- No oversized pills, stretched controls, inconsistent radii, or duplicate separators.
- No invented personal data copied from the Soar audit.
- No claims of parity without inspecting the exact target and its rendered result.

## 19. Build and QA checklist

Before building:

1. Identify the exact Sprouts screen, user job, theme, and state.
2. Inspect the relevant Soar pattern in this contract and the exact Cyan Indigo component rules.
3. Reuse existing Sprouts components and Central Icons before creating anything new.
4. Decide what owns each piece of information; eliminate duplication between Savant, sidebar, header, and data surface.

During building:

1. Establish canvas, shell, and surface levels first.
2. Lock type, spacing, and geometry tokens.
3. Build the default state, then all applicable interaction states.
4. Keep primary action count and visual emphasis under control.
5. Transform the second theme semantically while preserving anatomy.

Three-pass QA before reporting completion:

1. Structural pass: hierarchy, fixed lanes, alignment, clipping, scroll containment, responsive behavior, modal anchoring.
2. System pass: token binding, type styles, colors, opacity, radii, shadows, icons, state completeness, semantic consistency.
3. Rendered pass: inspect the exact target at actual size in both themes; check contrast, optical centering, hover/selection separation, and that nothing feels heavier or louder than the Soar reference.

If any pass is incomplete, the work is still in progress.
