# Shadcn UI migration map

## Protected baseline

- Recovery checkpoint: `versions/v2-pre-shadcn-migration-2026-09-07`
- Migration workspace: `migration/shadcn-ui-cleanup`
- Frozen V1 files and folders are out of scope and remain untouched.

## Scope

This batch migrates and audits the active `?variant=shadcn` Sprouts product surface. The inactive legacy `App` path is intentionally retained unchanged: it is a parallel historical implementation, and refactoring it would expand the requested migration into unrelated screens and increase regression risk.

## Component map

| Area | Before | Shared Shadcn/UI target | Preserved behavior |
| --- | --- | --- | --- |
| Global rail | Raw brand `button` | Shared `Button` (`ghost`, `icon`) | Navigation position, focus, and 40px brand target |
| Savant composer | Raw `textarea` | Shared `Textarea` | Message editing, submit, attach, and voice/send state |
| Page completion feedback | Custom notice pill | Shared `Alert` with semantic variants | Dismissal, status announcement, light/dark styling |
| Add to Segments | Bespoke overlay structure | Product composition using shared `Dialog`, `Checkbox`, `Input`, `Badge`, `Separator`, `Button`, and `Alert` | Existing segments, multiple selection, new segment, combined submit, completion feedback |
| Tables, filters, sheets, menus | Feature compositions | Existing shared `Table`, `ScrollArea`, `Sheet`, `DropdownMenu`, `Tabs`, `Switch`, `Slider`, and `Tooltip` | All current Discover and Prospects interactions |

## Audit classification

- A — already shared: buttons, badges, inputs, tables, checkboxes, switches, tabs, separators, menus, sliders, scroll areas, dialogs, sheets, tooltips, icons.
- B — official primitive missing: `Textarea`; added once to `ui.jsx` and reused by Savant.
- C — valid product composition: Add-to-Segments, Similar Companies, filter pane, data tables, signal cells, and segment rows.
- D — unnecessary duplication: raw brand button and raw Savant textarea; removed from active Shadcn feature code.

No custom low-level primitive remains in the active Shadcn feature implementation.

Visual QA also found and fixed stale page feedback layering above an opened dialog: opening Add-to-Segments now clears the prior notice, and page alerts remain below modal layers.
