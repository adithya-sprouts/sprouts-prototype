# Savant release · updated 10 November 2026

## Where to start

- [Public prototype](https://sprouts-discover-prototype.vercel.app/)
- [Component library](https://sprouts-discover-prototype.vercel.app/savant-panel/component-library/)
- [Ready-to-use handoff package](https://sprouts-discover-prototype.vercel.app/savant-panel/component-library/developer/releases/savant-handoff.zip)

## Source branch

`savant/finalized-handoff-2026-11-04`

[Open the developer handoff branch](https://github.com/dharamchauhan-sudo/sprouts-discover-prototype/tree/savant/finalized-handoff-2026-11-04).

Repository: `dharamchauhan-sudo/sprouts-discover-prototype`. This is a separate handoff branch; `main` is unchanged.

The 10 November contact-segment plan, segment picker, credit checkpoint, five library states and [implementation guide](PLAN-APPROVAL.md) are included on this branch, the public Vercel prototype and its downloadable handoff package.

## What this release contains

The finalized Savant panel replaces the old chat owner. It includes voice and text transitions, voice planning, editable plans, attachments, mute, recent chats, memory, computer use, and the shared developer library. Host adapters connect existing Sprouts actions to this panel.

The library and downloadable package use the same component files. Start with `START-HERE.md`, implement the provider contract, and use `RELEASE-CHECKLIST.md` before connecting real QA services. Demo responses are local fixtures; this prototype deployment does not deploy the QA backend.

## Preservation and rollback

The previous production deployment is `dpl_7VvT12p7vKGR3Ai1PFsiPKtH2dGp`, available at https://sprouts-discover-prototype-haexc13ow-dharam-sprouts.vercel.app.

All 1,048 deployed source files matched the starting baseline before this release. Existing changes are confined to Savant ownership, its host entry points, and the segment save API used by Savant. The Vercel project configuration, unrelated assets, and frozen baselines are preserved. No main-branch merge is part of this release.

The release is staged and checked before the public alias is promoted. Keep the previous deployment available for rollback.
