# Use the component library

Each component has a playground, named states, behavior notes and source links. The preview runs the approved component code. The story file only arranges a state around it.

## Find and replay

Search by component or state name. Select a state to load a fresh fixture. Reset replays the same setup. Copy link keeps the component and state in the URL, so a developer and designer can review the same example.

Transient states keep moving. A loading or streaming story is not a paused screenshot. Reset it when you need to see the start again.

Choose the width that matches the surface. Use a compact rail for the composer and chat, and a full workspace for docking, computer use and dialogs. Check the supported theme and reduced motion before considering a component complete. Dark variants are authored for Memory only; the rest of the supplied panel is a light-theme reference.

## Source files

Use the source list for the component, then follow its imports. CSS load order matters because later shared rules normalize icons, typography and states. Copying a single early stylesheet may revive a treatment the approved UI already replaced.

Do not copy markup out of the preview iframe and maintain a second version. Reuse the runtime or move the component into the application framework with a parity test against this library. Keep the behavior contract alongside the new implementation.

## Read the state contract

`component-contracts.json` contains all 31 component families and 170 named states. The five contact-segment and credit checkpoints are under **Editable plan**. See [Plan, segment and credit approval](PLAN-APPROVAL.md) for the complete flow. For each family it records:

- What the component must preserve during interaction.
- Keyboard behavior and focus expectations.
- Reference runtime events/APIs.
- The backend responsibilities still needed in QA.
- Source files and direct preview states.

Reference runtime APIs describe the prototype. For application integration, use the typed SDK contract. Do not couple QA business logic to internal DOM selectors or a story helper.

## Add a state without forking the UI

Add a story that calls the existing public API or operates the real controls. Fail the story if a required control is absent. Do not silently substitute a different state or mock the component's HTML.

Give the state a durable ID, a short label and one sentence describing what to inspect. Update the machine-readable inventory and add a focused check for any new behavior. Keep old deep links working when a label changes.

## What reviewers should compare

Compare the actual target at its intended width, with the production font loaded. Check geometry, icon stroke/size, text weight, hover, focus, disabled state, loading and motion. Also complete the interaction; a matching screenshot is not enough.

The library is the visual reference. The provider tests and QA flow checks establish whether real data and permissions work. Neither replaces the other.
