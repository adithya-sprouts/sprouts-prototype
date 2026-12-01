# Motion

Keep motion in the shared source. It explains what changed, where content came from and whether Savant is still working. It must not delay a finished task or hide a control that is ready to use.

`motion-contracts.json` records 15 curated recipes with source lines. `motion-source-index.json` lists the raw CSS declarations for audit. The raw index is not computed CSS: later rules can override earlier ones.

## Timing reference

| Interaction | Approved timing |
| --- | --- |
| Composer layout / text-to-voice transition | 240ms |
| Attachment removal | 160ms |
| Thinking header tiles | 800ms loop |
| Active-step arc | 1s loop |
| Activity text shimmer | 2.4s loop |
| New activity row | 280ms |
| Trace disclosure | 320ms controller transition |
| Interactive response/widget entry | 520ms |
| Decision-state change | 360ms |
| Computer-use cursor | 220ms travel + 180ms arrival swivel + 120ms dwell |
| Cursor press / feedback | 100ms press + 520ms feedback |
| Click ripple | 620ms |
| Workspace edge pulse | 2s loop |
| Cursor dark fill / inner sheen | 2.8s / 1.4s loops |
| Computer-use dock entry | 360ms |

The common spatial easing is `cubic-bezier(.16,1,.3,1)`. The cursor uses cubic ease-out travel and a damped sinusoidal arrival swivel. Do not replace both with a generic slow transition.

The standalone computer-use story has 9 phases at 4 seconds each. The main prototype uses 10 native workspace steps. Those 36/40-second schedules let reviewers observe the demo; they are not production execution timings. A real executor must emit real progress.

## Interruption

Reverse from the current rendered state. A mode change should not snap back to the beginning of its previous animation. Cancel old frame loops, layout transitions and temporary ghosts when the user stops, changes page or hides the surface.

A streaming answer may reveal a decision widget after its text settles. Keep controls inert during that handoff, then return keyboard access and focus. Never allow a click to fall through to a moving control.

## Reduced motion

Retain readable labels, hierarchy and state feedback. Remove cursor travel, spatial entry, animated text fill and looping atmosphere. The composer controller also checks the media preference before starting Web Animations API transitions and cancels them when reduced motion is enabled.

Test the preference both before loading the page and while an animation is running. CSS media rules alone do not disable JavaScript animations.

## Scroll

Auto-follow only when the user is already near the bottom. A user who scrolls upward owns the viewport. New tokens, attachments and response controls must not pull them back down.

## Do not retune in isolation

The text shimmer, header loader and active-step arc have different jobs. Keep their identities distinct. The computer-use border pulses in place; it does not travel around the screen. The cursor stays black with a white outline and blue spot, so active surfaces do not all become blue.

## Connected shell and mode changes

Recent-chat search uses a 240ms grid reveal. Focus enters after the field becomes visible; Escape clears and collapses search, then returns to the magnifying glass. The border stays neutral.

Keep the composer surface, Add and Plan visible when changing between voice and typing. Fade only outgoing controls (140ms) and their replacements (200ms). The return-to-voice row expands over 240ms. Transient visual copies are inert, have no IDs and are removed on completion or interruption.

In the merged application shell, animate the Savant slot width over 340ms with cubic-bezier(.22,1,.36,1). Keep the iframe at its reading width and clip the slot, so text does not rewrap during collapse. Disable interaction immediately when closed; finish the visual transition before hiding the frame. Reduced motion removes these transitions.
