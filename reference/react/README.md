# React extraction reference

This directory contains the actual React component work that already exists behind the Sprouts Discover V2 prototype. It is included so the production team can extract proven component anatomy and APIs instead of rebuilding from screenshots.

It is **not** the runtime deployed by Vercel and it is intentionally not wired as a second app in this delivery repository. The current rendered source of truth remains [`../../index.html`](../../index.html).

Use it in this order:

1. Read [`../../docs/SYSTEM_AUDIT.md`](../../docs/SYSTEM_AUDIT.md).
2. Start with `src/components/ui/primitives.jsx`, `src/components/identity.jsx`, and `src/components/SavantOrb.jsx`.
3. Reconcile the overlapping `src/shadcn/ui.jsx` layer before creating a production barrel export.
4. Copy the required Central Icon and product asset folders into the consuming application.
5. Render each extracted component against the live Vercel prototype at the same theme, state, data, and viewport.

`package.json` and `package-lock.json` document the exact dependency versions used by this reference. The original build scripts and duplicated asset tree are omitted because this directory is an extraction aid, not an alternate deploy target.

The feature demo shell and its seeded contact-style records are also omitted. Their approved rendered output remains available in `index.html`; production teams must bind these components to their own typed models, permissions, and services.

Do not introduce a third primitive layer, replace Central Icons with Lucide, or normalize approved feature geometry without a rendered parity review.
