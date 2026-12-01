# Navigation skeleton handoff · updated 10 November 2026

## Scope and source

This isolated candidate starts from the public Savant release of 4 November 2026. It changes the loading presentation for the 14 destinations in the main left navigation. The existing application screens and data/actions remain the source of truth. The supplied cleaned Sprouts Design System V1 handoff (4 November) supplies the Manrope, surface, spacing, and geometry direction; these skeletons are a documented addition for navigation loading, not a claimed component from that ZIP.

The held preview measures the **rendered destination page** and places neutral skeleton surfaces, text lines, controls, and media at their actual positions. A shared simplification pass limits text to consistent line heights and widths, clips shapes to visible panels, removes duplicate/hidden geometry, and draws tables as one surface with evenly spaced rows and restrained cell placeholders. Empty states keep their illustration and action positions. This follows the selected page's current content state and responsive width without reproducing every nested DOM element as a competing shape. The route layouts below are only an immediate fallback while an asynchronous destination has not rendered yet; the `MutationObserver` replaces that fallback as soon as the destination DOM appears. The real page stays mounted under the skeleton, so its controls and layout are ready before reveal.

Source files: `navigation-skeletons.js` (ready to reuse route templates and lifecycle) and `navigation-skeletons.css` (light/dark, narrow content, reduced motion). Both HTML entry points load the same files. The skeletons use the prototype's semantic theme variables, which resolve to the cleaned V1 light/dark surface family.

## Route coverage

| Layout | Left navigation destinations | Expected page structure |
| --- | --- | --- |
| Dashboard | Daily Brief, Campaigns | Header, metric cards, work cards, activity/chart region |
| Search | Global Search | Centered prompt, search composer, suggestion controls |
| Table | Website Visitors, Prospects, Partners, Account Intelligence | Header, filter/action bar, table header and rows |
| Split workspace | Inbox, Dialer | Item list and detail/working pane |
| Board | Opportunities | Header, controls, three pipeline columns and cards |
| Canvas | Agents | Header, controls, agent cards and graph/work region |
| Form | Get started, Personalization | Header and grouped setup fields |
| Cards | Connectors | Header, controls, provider cards |

Settings uses the form layout when reached from the account menu. Savant and notifications remain persistent shell surfaces and are outside the main page skeleton.

Account Intelligence's embedded People, account research, and Competition workspaces also use structural placeholders while their iframe or assets load. Their existing retry/error copy remains visible when loading fails. The visual rules are in `intelligence-lab/people-native.css`.

## QA preview

Run from this candidate folder: `python3 -m http.server 5238`. Open `http://localhost:5238/?skipAuth=1`. Use the single **Skeleton loaders** switch near the bottom of the left navigation to hold the current page's skeleton. While it is on, choose another left-nav page to see that page's skeleton; turn it off to reveal the loaded page. The switch is keyboard operable, exposes `role="switch"` with `aria-checked`, and is available with the nav collapsed. It updates the local `?skeleton=routeKey` query so a QA reviewer can share or reload a specific preview state. This query does not change product data.

Open `http://localhost:5238/navigation-skeleton-review.html` for the all-route gallery. Its full-size links use the same query and turn on the in-prototype switch automatically.

Check each route in light and dark, with Savant expanded and collapsed, and at full and narrow widths. On a real navigation click, the destination's geometric skeleton replaces the brief fallback when its DOM renders. A 280 ms eased crossfade reveals the content in the same positions; no fixed delay is added. The loading region has one screen reader status and `aria-busy`; its decorative blocks are hidden from accessibility APIs. Reduced motion removes the shimmer and reveal animation.

## Developer integration

1. Copy `navigation-skeletons.css` and `navigation-skeletons.js` beside the prototype entry point; load the stylesheet in `<head>` and the script after the application route functions. Do not bundle the old screen's DOM into the skeleton.
2. For a left navigation action, call `SproutsNavigationSkeleton.navigate(routeKey)`. The candidate's `renderNav()` shows this exact wiring. The wrapper preserves the existing navigation guard, yields one paint for the skeleton, then invokes the existing `goModule(routeKey)` behavior. It captures the destination's rendered geometry, preserving page specific layout without duplicating product content or data.
3. For an asynchronous page or data owner, call `SproutsNavigationSkeleton.show(routeKey)` when loading begins and `SproutsNavigationSkeleton.clear(false)` after its own ready or error state is rendered. `clear(false)` performs the eased reveal; `clear()` removes immediately for cancellation. Keep the page's error/empty/retry UI distinct from the loading skeleton. Avoid a fixed fake delay; fast pages can complete on the next frame.
4. Use the `layouts` route map for fallback compositions before the destination DOM exists. `liveMarkup()` measures and simplifies rendered geometry for the held preview and final handoff. Keep its visibility filter, ancestor clipping, deduplication, and table-row treatment together when porting it; these prevent stacked or stray placeholders. Update the fallback when a destination's first paint changes. Do not show actual values or interactive controls in a loading state.
5. For a QA preview switch, use the candidate's `#navSkeletonSwitch` markup and `togglePreview()` implementation. Keep its accessible name constant and reflect state through `aria-checked`. This manual hold is a preview aid; production loading still follows the real async lifecycle.

The present prototype integrates the navigation wrapper. Application teams should connect `show()` / `clear()` to real asynchronous data boundaries rather than treating the navigation wrapper as proof of data readiness. This candidate does not change network contracts or supply a production framework package.

## Acceptance checks

- No center aligned plain “Loading…” copy appears during main left navigation transitions.
- Each destination shows the matching full viewport structure, including current empty/data state, without old content appearing above it.
- The destination's controls, cards, text lines, and media settle into their skeleton positions through the eased reveal; reduced motion is immediate.
- Fast navigation resolves to the same final route and controls as before; blocked navigation keeps its guard.
- Theme, narrow content width, reduced motion, keyboard focus, and status announcement remain usable.
- One left-nav switch holds and releases the current skeleton, follows route changes, works with keyboard and collapsed nav, and persists a shareable route query.

Status: revised in the isolated candidate after visual QA feedback. User visual acceptance remains separate from implementation and publication.
