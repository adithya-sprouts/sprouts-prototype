# Start here

Release branch: `savant/finalized-handoff-2026-11-04`. See [publication status and release links](PUBLICATION.md).

Use the library to inspect Savant. Use the SDK to connect it. Keep the approved visual source intact while you wire QA data and services around it.

There are three parts:

| Part | What it gives you |
| --- | --- |
| Component playground | The actual approved UI, with named states you can replay and share |
| Visual runtime | The same HTML, CSS, icons, fonts, assets and interaction code used by the preview |
| Integration SDK | A typed boundary for requests, streaming, Plan approval, actions, files, voice and cancellation |

The playground uses local examples. A working animation is not evidence of a working backend. The live entry point must use your QA provider; it must never fall back to the example search, canned voice or scripted computer-use tour.

## First pass

1. Open the component you are implementing. Use its state selector, then try the controls yourself.
2. Read its Behavior and Keyboard contract. Test the empty, working, completed, stopped and error states that apply.
3. Open its source links. Reuse those files and tokens instead of matching a screenshot with new CSS.
4. Run the integration example with your QA client. Start with text and Stop before enabling extra capabilities.
5. Compare the integrated UI with the same library state at the same width, theme and motion preference.

## Files to keep together

- `sdk/index.js` and `sdk/index.d.ts`: public integration API and types.
- `sdk/react.tsx`: React wrapper for applications using React.
- The live panel entry and its source/assets: the rendered UI.
- `component-contracts.json`: behavior, keyboard, states and source references for each component.
- `motion-contracts.json`: the approved motion recipes.
- `behavior-contracts.json`: complete flows to test across component boundaries.
- `docs/INTEGRATION.md`: what QA needs to supply.
- `docs/PLAN-APPROVAL.md`: the plan, segment and credit checkpoints, with the QA data contract.
- `docs/RELEASE-CHECKLIST.md`: checks before moving between environments.

The ZIP includes a local package named `@sprouts/savant-handoff`; it is not published to npm. Install that local package or copy the SDK source into your application. Keep the packaged `savant-panel/` directory intact when copying the visual runtime to your public assets. Preserve the license files shipped with fonts, icons and other third-party assets.

## Decisions that are already made

Use Manrope and the supplied Lucide icons. Keep the black cursor with its white outline and blue spot. Keep welcome content above the composer at the bottom of an empty chat. Use the shared composer for text, Plan, files, replies and voice. Only the latest answer shows the response actions.

Recent chats uses one-line rows with recency, an optional search field and no row rename action. Rename is available in Chat information. The header has a direct Collapse Savant control; panel-position controls are hidden. Keep the same composer bottom edge and shared-control positions when switching voice and typing.

The main workspace owns records and durable output. Savant owns the conversation, concise progress, questions, approvals and recovery. Do not put a second large results table inside chat.

## What is not included

This handoff does not provide your authentication, model endpoint, tool executor, file service, speech service or production memory store. Those remain QA application responsibilities. See Prototype boundaries for the exact distinctions, then implement the provider against the services you already use.

## Theme support

The complete panel and live integration example are light-only. Memory has authored dark states. Do not treat a theme setter or a few dark tokens as full dark support; composer, header and other panel surfaces still need approved dark variants.

## Verification

Read [the verification record](VERIFICATION.md) for the checks that ran and the remaining QA service work. From the unpacked package, run `npm test` and `npm run verify`; the second command checks every packaged file against its recorded hash.
