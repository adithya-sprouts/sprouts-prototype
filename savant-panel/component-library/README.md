# Savant developer library

Release branch: `savant/finalized-handoff-2026-11-04`. See [publication status and release links](developer/docs/PUBLICATION.md).

31 component families, 170 runnable states, and the code needed to connect the approved interface to QA. The five plan, segment and credit states are included in this handoff branch and on the public Vercel prototype.

Open the local library at [127.0.0.1:5236/savant-panel/component-library/](http://127.0.0.1:5236/savant-panel/component-library/). The server must serve the clean integration directory above `savant-panel/`; this page needs HTTP rather than `file://`.

## Start here

1. Open a component and try its states. The preview uses the same component source as the approved prototype.
2. Read **Behavior & motion** for its interaction rules, keyboard handling, ownership and timings.
3. Use **Source code** to read, copy or download the actual files. **Integration code** contains the SDK, TypeScript types, React wrapper and live adapters.
4. Read [Start here](developer/docs/START-HERE.md) and [Connect QA](developer/docs/INTEGRATION.md) before wiring services.
   For the contact-segment workflow, read [Plan, segment and credit approval](developer/docs/PLAN-APPROVAL.md). In the isolated prototype, send **Open a plan card for me** to open it.
5. Download [the complete handoff](developer/releases/savant-handoff.zip). It includes the runtime, local fonts and assets, SDK, examples, documentation and provenance manifest. It does not include a live backend.

The ZIP is self-contained for serving the component library and its local integration example. Keep its `savant-panel/` directory structure intact. Copying only this source directory without its sibling runtime will not work.

## Preview controls

- Search includes component names, descriptions and state labels. `/` focuses search; Escape clears it.
- **Preview** runs a real component fixture. Controls remain interactive after setup.
- **Behavior & motion** explains the component and its integration boundary.
- **Source code** reads files directly; Copy copies the displayed source, and Download saves that file.
- **States** lists the authored examples and launches the selected state.
- Width controls select 280px, 384px or the available canvas width.
- **Replay** rebuilds only the current fixture. It does not clear application storage.
- **Reduced motion** reaches JavaScript before initialization and suppresses preview CSS transitions. The operating-system preference is still respected when this override is off.
- Dark preview is available for the authored Memory surfaces. The chat, composer and voice controls remain light; their source does not define a complete dark variant.
- **Copy link** preserves the component, state, width, supported theme and motion preference. The external-link control opens that state in a focused preview tab.

Animated states continue through their normal lifecycle. Replay a state to inspect it again. The computer-use story is a local demonstration; the live adapter receives activity and coordinates from the host application.

## What is included

| Area | Components |
| --- | --- |
| Shell | Welcome and suggestions; header, details and rename; compact searchable history; panel placement API examples |
| Identity | The blue membrane orb and its idle, listening, thinking, speaking, success and paused states |
| Input | Composer; Plan mode; Add context; attachments; file viewers; skills; voice, mute and Type; dictation; reply context; usage notice |
| Work | Thinking activity; streamed responses and actions; questions; editable/reorderable plans; permissions; save; search, refine and undo; error recovery; computer use |
| Context | Citations; people and company mentions; selected-text questions; sent attachments and quotes |
| Memory | Personal/shared lists; detail; pause; create, edit and import; failure and delete; organisation policy |

`manifest.json` is the story inventory. `developer/component-contracts.json`, `motion-contracts.json` and `behavior-contracts.json` describe component, motion and cross-component contracts.

## Source and fixture ownership

`preview.html` loads the sibling `savant-components.html` with its original HTML, styles and scripts. It adds a base URL, local font declarations, optional reduced-motion emulation, and ephemeral storage. It does not recreate component markup.

- `library.js` owns portal navigation, source/docs readers and preview lifecycle.
- `shell-stories.js`, `input-stories.js`, `work-stories.js` and `context-stories.js` prepare fixtures with existing handlers and public state inputs.
- Each preview has in-memory `localStorage` and `sessionStorage`. It cannot overwrite the application's saved chats or memory.
- Workspace stories include the fictional Global Search scene. Other stories use the embedded chat surface.
- Preview framing hides the unrelated welcome content in composer/header examples. It does not replace component styles.
- `foundations/` contains the supplied design-system tokens, Manrope font files and font license used by the developer portal.

The SDK and live adapters live under `developer/`. They connect the source interface to a provider. Search results, authorisation, persistence, uploads, model responses, voice capture and tool execution belong to QA services. See [Prototype boundaries](developer/docs/BOUNDARIES.md) for the full division.

## Rebuild the handoff

From this directory:

```sh
node developer/tools/build.mjs
```

The builder requires the repository's Node dependencies, including `esbuild`. It writes `developer/build/` and `developer/releases/savant-handoff.zip`; do not edit generated files. Source remains outside those output directories. The built example is at `developer/build/savant-panel/component-library/developer/example/index.html`.

## Verification

The current portal check is `qa/developer-library.browser.cjs`, with results in `qa/developer-library.json` and rendered captures named `qa/developer-*.png`.

This pass verified:

- Catalog/search and all 8 documents.
- Keyboard tabs, state launch, source-byte equality, clipboard and file download.
- Preview replacement during asynchronous setup and deterministic Replay.
- JavaScript reduced-motion setup and the authored Memory dark appearance.
- Mobile navigation focus/inert handling and no page overflow at 390px for the guide and composer page.
- The initial interactive state of each of the 31 families, without page or HTTP errors.

The older family reports in `qa/` record the preceding 165-state audit. They remain separate evidence; the portal refresh did not rerun every combination or every historical state. SDK and live-adapter checks are recorded under `developer/` by their owners.

To run the portal check against another local server, set `SAVANT_LIBRARY_URL`. Set `PLAYWRIGHT_MODULE` and `CHROME_PATH` if Playwright or Chrome is installed elsewhere. Run with Node:

```sh
SAVANT_LIBRARY_URL=http://127.0.0.1:5236/savant-panel/component-library/ \
  node qa/developer-library.browser.cjs
```

QA service integration, staging acceptance and production release are separate checks. No deployment is part of this library handoff.

## Current UI refinements

The shared component source includes compact Recent chats with an animated, optional search field; neutral search focus styling; compact chat details; a 32px tinted Plan band; 600-weight interface text; and voice/text transitions that keep shared controls visible. The merged host animates collapse at a fixed internal panel width and distinguishes pointer focus from keyboard focus. Panel-position controls remain hidden in the product header; placement states in this library document the retained host API.
