# Sprouts motion system

Use this contract with `CYAN-INDIGO-DESIGN-SYSTEM.md` and `SOAR-UI-STYLE-CONTRACT.md`.

## Intent

Motion communicates feedback, continuity, origin, and progress. It should feel responsive and calm—not decorative.

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| `motion-instant` | 100ms | Press/focus feedback |
| `motion-fast` | 160ms | Checkbox, hover, color, compact state |
| `motion-standard` | 240ms | Dropdown and content transition |
| `motion-spatial` | 360ms | Modal, drawer, substantial layout movement |
| `ease-standard` | `cubic-bezier(.4, 0, .2, 1)` | Opacity and color |
| `ease-out` | `cubic-bezier(.16, 1, .3, 1)` | Entrance and spatial settling |
| `spring-control` | stiffness 500, damping 34, mass 0.7 | Checkbox, button, compact selection |
| `spring-panel` | stiffness 340, damping 32, mass 0.9 | Dialog, drawer, expanded panel |

## Component recipes

- Checkbox: fill and check draw in 160–180ms; press scale 0.90–0.94; no bounce after settling.
- Button: press to 0.97–0.98; loading and success replace the label inside the same dimensions.
- Dropdown: originate at trigger; fade plus 6px translation and 0.975–0.98 scale; 180–240ms.
- Modal: backdrop fades in 220ms; panel rises 12px and scales from 0.975; settle within 300–360ms.
- Tabs: one shared indicator moves between tab positions; labels do not jump.
- Filter chip: enter/exit with opacity and scale while the parent layout interpolates.
- Table selection: row tint and checkbox change together; bulk action bar enters without pushing the table unexpectedly.
- Savant trace: animate only the active step; completed steps settle and pending steps remain quiet. Keep detailed traces collapsed by default.
- Savant work: update durable output in the main work surface; use the companion panel for concise progress, questions, approvals, sources, and recovery.
- Savant recovery: preserve completed output and retry only the failed task or record scope.

## Rules

1. Every transition must be interruptible.
2. Animate opacity and transforms by default; avoid sustained layout, blur, and shadow animation.
3. Preserve dimensions through loading and success transitions.
4. Opening motion reveals origin; closing motion returns toward it.
5. Do not stagger ordinary table rows or controls.
6. Do not animate content merely because it entered the viewport.
7. Respect `prefers-reduced-motion`; retain state feedback without spatial movement.
8. Use Base UI for accessible behavior and Motion for React for layout, presence, gestures, and orchestrated transitions.

## QA

1. Reverse every overlay before its opening animation finishes; it must close smoothly.
2. Rapidly toggle checkboxes and tabs; no state may lag behind the visual.
3. Confirm focus return, Escape behavior, keyboard navigation, and visible focus rings.
4. Test dark, light, hover, selected, disabled, loading, and reduced-motion modes.
5. Verify that animation does not change the target's hit area or cause layout shift.
