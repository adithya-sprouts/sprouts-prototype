# Savant blue orb · QA implementation handoff

**Scope:** Replace the Savant orb visual only. Keep the QA chat panel, navigation, response cards, composer, data flow, and layout under their existing owners. The standalone [state gallery](./orb-states.html) shows the six states in both themes.

## Source of truth and comparison

- **Existing public build:** the 2026-10-26 Opportunity R49 release uses `assets/savant-orb-paused.png` inside `.handoff-orb`. CSS rotates and pulses that image for some states.
- **Approved blue direction:** the V2 Voice Membrane orb in `three-flow-merge-2026-09-17/assets/voice-membrane/`. It renders a refractive blue wave, with separate light and dark palettes.
- **This delivery:** the blue renderer and state wiring applied to an isolated copy of that public build. No existing file was removed. Only `index.html` and `discover-prototype-v2.html` changed; the renderer assets, state gallery, and this handoff were added.

The orb is decorative (`aria-hidden="true"`). Keep the surrounding Savant control's existing accessible name, focus behavior, and keyboard shortcut. State is communicated by the chat UI as well as motion, especially for reduced-motion users.

## Files to bring into QA

| File | Purpose |
| --- | --- |
| `assets/voice-membrane/savant-membrane.js` | Finds current and newly inserted `.handoff-orb` elements, reads state and theme, draws the orb, and cleans up on page exit. |
| `assets/voice-membrane/savant-membrane.css` | Puts the canvas in the existing orb slot and hides the old image only after the canvas is ready. |
| `assets/voice-membrane/renderer.js`, `voice-membrane.wgsl` | WebGPU shader and explicit Canvas 2D fallback. |
| `assets/voice-membrane/audio.js`, `motion.js` | Voice envelope and separate ambient, voice, and thinking clocks. |
| `assets/voice-membrane/vendor/*`, `LICENSE` | Required rendering helpers and the upstream MIT license. Keep the license with the renderer. |
| `orb-states.html` | Optional QA review page; it is not part of the product navigation. |

Include the full `assets/voice-membrane/` directory. The renderer does not need a build step in this standalone prototype; its imports are relative ES modules.

## Mounting contract

1. Keep the existing `.handoff-orb` element and its wrapper dimensions. The renderer appends one `canvas.savant-membrane-canvas` per orb. It works for the rail, Savant header, Discover hero, suggestions, and later DOM insertions.
2. Load `assets/voice-membrane/savant-membrane.css` in the page head and `assets/voice-membrane/savant-membrane.js` as a module near the closing body tag. The prototype's two entry HTML files show the exact integration.
3. Set `data-state` on the orb to one of the values below. Use the existing chat lifecycle as the source; do not infer work from a timer. On the current prototype, `setSavantOrbState(...)` updates all `.handoff-orb` elements. The generic thinking trace now calls it while work is visible.
4. Set `data-theme="light"` or `data-theme="dark"` on each orb when the app theme changes. A containing `data-orb-theme="dark"` fixes a specific orb on a dark surface. If neither is set, the renderer reads the document theme.
5. Keep the original image markup as a fallback. It is hidden only when the canvas has rendered successfully (`.membrane-ready`).

## State contract

| `data-state` | Visual behavior | Typical transition |
| --- | --- | --- |
| `idle` | Slow ambient wave | Ready or after a response settles. |
| `listening` | Voice-reactive wave | An input source is listening. |
| `speaking` | Stronger, faster voice wave | The current prototype's voice capture state. |
| `thinking` | Faster traveling highlight | A visible thinking trace, transcription, or other active work. |
| `success` | Brief brighter profile and completion halo | Completed action; the prototype returns to idle after 1.45 seconds. |
| `paused` | Freezes the current frame | Paused or suspended interaction. |

The prototype uses a deterministic voice signal for `listening` and `speaking`. It does **not** claim to transcribe audio or request a microphone. The renderer has an optional local `window.__savantMembraneInput` hook for an explicitly started audio source; QA should connect it only to an actual permissioned voice flow. Keep the user-facing listening status in the existing composer.

## Theme, performance, and fallback

- Light and dark use distinct blue palettes with the same geometry and state semantics. The dark palette is designed for `#13161C` surfaces; the light palette for white surfaces.
- The renderer tries WebGPU, then uses an explicitly simplified Canvas 2D approximation if WebGPU or the shader is unavailable. The static image remains if neither canvas path can initialize.
- Offscreen orb instances are skipped by the animation loop. The renderer targets about 30 frames per second and keeps one shared rendering source.
- `prefers-reduced-motion: reduce` stops spatial motion. For QA, append `?savantMotion=reduce`; append `?savantRenderer=2d` to exercise the fallback.
- Success is a short-lived signal. The gallery's **Replay completion glow** button retriggers it in both themes.

## QA checklist

1. Open the Savant panel with its rail button and keyboard shortcut; verify the header and rail orbs are aligned and the panel retains focus behavior.
2. Switch light/dark themes and confirm every visible orb changes palette without changing its slot size or moving adjacent text.
3. Trigger voice input, stop/transcribe, and send a query that shows the thinking trace. Verify `speaking → thinking → idle` and that the orb does not claim active work once the trace ends.
4. Open `orb-states.html` to inspect all six states in both themes. Replay completion glow. Inspect at desktop and narrow widths.
5. Test `?savantMotion=reduce` and `?savantRenderer=2d`. Check an environment without WebGPU if available.
6. Confirm dynamic orb instances created after page load also render. Confirm no console errors or missing asset requests.

## Verification on this prototype

- Rendered the integrated orb in Discover and the Savant rail/header in light and dark themes. Browser reported `WebGPU` and all visible orb canvases ready.
- Triggered voice capture and observed `speaking`, then `thinking` during transcription, then `idle`.
- Triggered a Savant thinking trace and observed `thinking` while the trace was visible, then `idle` after it settled.
- Rendered the state gallery in WebGPU and forced 2D modes; reduced-motion mode reported `reduced` for visible states.
- Ran the standalone root test suite: **713 passed, 6 failed**. The untouched 2026-10-26 baseline reports the same 713/6 results and the same six failing tests. The failures concern unrelated enrichment, opportunity, account-data, ICP, and inbox assertions.

**Integration boundary:** apply the orb assets and hooks to the QA team's current panel. Do not replace that panel with this prototype's panel implementation.
