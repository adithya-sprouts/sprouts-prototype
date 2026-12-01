# Competition main merge — 12 November 2026

Status: local main integration implemented and verified; not deployed or pushed.

## Source and merge

Main base: campaigns-publication-stage-2026-11-11, matched to the current live deployment dpl_H1ahuRy1bxNNHgeGG3kBrdALbwsQ. Deployment identity rechecked before this merge.
Approved Competition source: competition-main-integration-2026-11-12, Option 2 only.
Destination: this complete main-prototype staging directory. The baseline and design drafts are preserved.

All 2,454 baseline files were hash-verified before copying. 2,453 remain identical; only intelligence-lab/competition-workspace.js differs. 17 scoped Competition assets were added. No baseline file was removed. Option 1 assets were not copied. Audit: verification/competition-integration/merge-audit.json.

## Preview

http://127.0.0.1:8787/discover-prototype-v2.html?skipAuth=1
Account Intelligence → Philips → Competition.
Only the final experience is shown; no option selector.

## Verification

- Loader syntax and retained state contract pass.
- Main app entry through Account Intelligence listing and Philips works.
- All four Competition sections switch and expose correct selected state.
- Signals renders after leaving Competition; zero Competition-owned styles remain.
- People & Hiring / Saved contacts / Other people at Philips render through existing navigation.
- Returning to Competition restores the sole final experience.
- Main merged screenshot: verification/competition-integration/main-merged.png.
- Existing full Option 2 visual, responsive, keyboard and interaction verification is recorded in competition-main-integration-2026-11-12/COMPETITION-VARIANTS-MERGE.md; this merge does not alter those assets.

No live account writes, repository push or public deployment. Publication requires the user's next approval.
