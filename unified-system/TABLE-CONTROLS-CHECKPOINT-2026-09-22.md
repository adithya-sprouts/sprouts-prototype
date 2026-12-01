# Table-header controls propagation — 22 September 2026

## Source and scope

Approved source: Prospects → Segments → Website visitors → Members. The user explicitly requested propagation of its grip, resize handle, sort indicator, and sort/move/hide dropdown, with contextual actions. The original member implementation is unchanged.

Implemented in the working candidate only:

- Global Search accounts and contacts.
- Prospects accounts and contacts.
- Account Intelligence accounts and contacts.
- Segments index and member source pickers.
- Website Visitors list and catalog tables.
- Shared HTML-table enhancement for other simple, single-header tables. Complex spanning headers are deliberately not rewritten. React-owned tables use native components, not DOM replacement.

## Behavior

- Sort, clear sort, move left/right, drag reorder, keyboard reorder, resize, hide and restore.
- Required identity fields and action/selection columns keep their applicable protections.
- Numeric/account data is sorted before pagination; page selection consumes the same sorted list.
- Contact visibility in Global Search now has its own Columns menu and count.
- Contextual menus preserve numeric Savant filters and expose Prospects owner, engagement, priority and pipeline filters where supported.
- Resized widths are memory-only. Existing HTML column-order persistence is preserved.
- The trailing three-dot table action is kept after search; repeated Prospects renders do not duplicate it.

## Verification status

Implemented: yes.

Rendered verification: Global Search, Prospects, Intelligence, Segments index, member reference, account-source modal, Website Visitors and product catalog inspected in the local browser. Header alignment, checkbox inset, menu geometry and clipping checked. Shared dropdown width is 210px; native reference styles are reused.

Functional verification: full-list account/contact sorting; numeric values; page 2 maintains sort/order/width; pointer drag and keyboard resize; hide/restore with matching header/body counts; required visitor fields cannot be hidden; catalog action column remains fixed; source picker sorting without adding records; menu keyboard navigation and Escape. No runtime errors in the checked browser session.

Automated verification: 134 tests passed with `node --test unified-system/*.test.mjs`. Both React bundles rebuilt successfully. New data-adapter tests cover full-list sorting, isolation between entities, numeric currency/percentage sorting, required fields and visibility state.

User approval: source pattern and propagation requested explicitly; the newly propagated rendered screens await user review.
