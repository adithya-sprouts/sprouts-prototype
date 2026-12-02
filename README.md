# Sprouts product prototype

The current Sprouts interface prototype, including the Partners workspace, account tracking and conversations, Prospects, Campaigns, Dialer, Account Intelligence, and shared design system.

[Open the live prototype](https://sprouts-1p-adithya-prototype.vercel.app/?skipAuth=1&partners=accounts)

## Run locally

Clone this repository, then serve its root with Python 3:

```sh
git clone https://github.com/adithya-sprouts/sprouts-prototype.git
cd sprouts-prototype
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [the local prototype](http://127.0.0.1:8080/?skipAuth=1). Use `index.html` as the application entry point. The main prototype is static HTML, CSS, and JavaScript; no package installation or build is required to run it.

The interface uses sample data and browser storage. Sending messages, invitations, credit changes, account allocations, and connections in the prototype simulate product behavior; they do not connect to a production CRM or outreach backend. Saved state is local to the browser and origin.

## Useful routes

| View | Local URL |
| --- | --- |
| Main prototype | `http://127.0.0.1:8080/?skipAuth=1` |
| Partner network | `http://127.0.0.1:8080/?skipAuth=1&partners=partners` |
| Partner accounts | `http://127.0.0.1:8080/?skipAuth=1&partners=accounts` |
| Capio tracking detail | `http://127.0.0.1:8080/?skipAuth=1&partners=partners&partner=capio` |

## Source map

| Path | Purpose |
| --- | --- |
| `index.html` | Current application shell and static entry point. |
| Root `.js` and `.css` files | Workspace behavior, models, dialogs, tables, and styling. |
| `partners*`, `partner-tracking*` | Partner network, setup, account tracking, conversations, and reassignment. |
| `unified-system/` | Shared interface source, prebuilt runtime bundles, and tests. |
| `src/shadcn/` | Shared source primitives. |
| `studio/` | Dialer interface, assets, and source. |
| `savant-panel/`, `streaming-runtime/` | Savant interface and runtime source. |
| `assets/`, `vendor/` | Bundled imagery, fonts, icons, and vendor dependencies. |
| `docs/` | Design-system contracts and developer handoff documentation. |
| `reference/`, `home-operator-2026-10-29/`, `discover-prototype-v2.html` | Historical/reference implementations; the active application starts at `index.html`. |

The repository contains the editable source, assets, and existing tests, including the source behind bundled components. Each nested `package.json` applies to its own SDK, handoff, or reference project rather than the main static application.

## Latest Partners changes

- Account discovery modes, count-based quarterly quotas, neutral setup copy, Status defaults, and reusable custom fields for each partner.
- Separate email and phone counts in the partner list; simplified Status, Partner, and Priority quick filters.
- Tracking and enrichment Activity views, with one Filter button opening a shared Industry / HQ country / Headcount panel.
- Signals and Intent in compact follow-ups, with expected pipeline separated from actual closed-won deal value.
- Shared account conversations, profile photos, replies, multi-selection, and reassignment through the existing review flow.
- Editable quota top-ups that preserve the original request and change quotas only after approval.
- Company-size reporting alongside separate expected-pipeline and closed-deal reporting.
- Visible icon-only Assign to partner action in the Prospects selection bar, immediately before the contacts arrow.
- Sticky Accounts headings, draggable columns, Priority / Priority mix naming, Assigned to, and Share Signals.


## Run focused checks

With a current Node.js LTS installation, run from the repository root:

```sh
node --test partners-model.test.cjs partner-tracking-model.test.cjs prospects-account-signals.test.cjs unified-system/column-studio.test.mjs workspace-navigation.test.mjs unified-system/table-column-dnd.test.mjs
```

Other test files live beside the features they exercise. Historical release notes describe their own checkpoints and are not a statement about today's full test suite.

## Team collaboration

The default branch contains this prototype snapshot. Team members with repository access can clone or pull it, run it locally, and create branches and pull requests. For a private repository, the owner grants access under **Settings → Collaborators** (or **Collaborators and teams** for an organization).

The source repository is separate from the existing Vercel deployment workflow. Pushing source here does not change hosting configuration or connect automatic deployments. Production updates require a deliberate deployment to the existing `sprouts-1p-adithya-prototype` Vercel project by a maintainer with access. Local environment files and Vercel authentication/link metadata are excluded from Git.

## Design references

- [Design-system contracts](docs/DESIGN_SYSTEM.md)
- [Developer handoff](docs/V2-DEV-HANDOFF.md)
- [Canopy tokens and interface rules](CYAN-INDIGO-DESIGN-SYSTEM.md)
- [UI style contract](SOAR-UI-STYLE-CONTRACT.md)
- [Motion system](SPROUTS-MOTION-SYSTEM.md)
- [Historical release notes](docs/RELEASE-HISTORY-2026-12-01.md)
