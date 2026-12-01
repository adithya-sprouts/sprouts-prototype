# Google callback screen · design handoff

## Feedback and target

The product team's 21 October screenshot shows the Sprouts-owned `qa.gtmsprouts.ai/auth/callback/google` page between returning from Google and entering Sprouts. A roughly 150 px wide white “Signing you in…” card is difficult to read against a full blue background. This design addresses that callback page only. Google's account chooser and consent screens are outside Sprouts' UI ownership.

## Design

- Keep the existing Sprouts auth background at full viewport. Center one 432 px maximum surface with the existing 24 px auth radius, surface/border/shadow tokens, and Manrope hierarchy used by the current login and Global Search UI.
- Show the Google and Sprouts marks in matching 40 px bordered surface tiles, with their artwork centered at 22 px and 24 px respectively to balance their visual weight. Use a 24/32 heading, a 14/22 explanatory line, and a contained 48 px progress row using the auth focus blue. The waiting state reads “Signing you in with Google” and “We’re confirming your Google account and bringing you back to Sprouts.”
- The identity row places Google on the left and Sprouts on the right. It restores the three-node linking sequence: three fixed 6 px dots sit in a 44 px bridge, and their blue highlights move left to right without scaling. Each active dot and its 2 px halo occupies at most 10 px, leaving at least 9 px between neighbors; highlight windows are staggered so adjacent dots are not active together. Quiet 1 px endpoint rings mark departure and arrival. The full dot and endpoint sequence repeats on a 1.8-second cycle for as long as the callback is pending; the interactive prototype routes at the end of the first cycle. Error keeps the dots neutral. Reduced-motion pending accents the center dot without travel.
- Keep the waiting state passive. The callback completes automatically in the interactive prototype, then follows the existing provider account/link/workspace path. The prototype does not perform OAuth.
- On callback error or timeout, replace the status row with a plain explanation, **Try again with Google**, and **Back to sign in/up**. A retry clears the simulated failure and re-enters the callback state.
- At narrow widths, the panel uses the available width with 16 px page padding and 24 px panel padding. Dark mode uses the existing auth semantic tokens and dark auth-background treatment. Reduced motion leaves a visible static progress indicator.

## Review routes

- `discover-prototype-v2.html?authState=google-callback` — stable waiting-state preview.
- `discover-prototype-v2.html?authState=google-callback-error` — stable recovery-state preview.
- Add `&auth=signup` to preview the sign-up return path. Clicking either Google button in the normal prototype displays the waiting state for 1.8 seconds, then uses the existing local provider simulation.
- Add `&providerResult=error` or `&providerResult=timeout` while using a Google button to preview a failed return. These are local prototype routes, not production OAuth behavior.

## Implementation boundary

Production should render the waiting state while the Google callback is being validated, route success through existing session/account logic, and route OAuth cancellation, failure, or timeout to the recovery state. Actual network timing, identity verification, and token exchange remain service responsibilities. The UI should not display or log provider tokens or account secrets.

## Verification status

- Implemented in the local V2 auth working copy; the two HTML entrypoints are kept identical.
- Focused Node tests cover the callback entry and provider completion; syntax checks pass.
- The public callback pending and error states were visually inspected at 390 px in dark mode, and the pending state was also inspected at desktop width in light mode. Both marks sit in equal surface tiles with Google on the left and Sprouts on the right. The three 6 px nodes remain separated; computed animation iterations remain infinite after the first cycle. The staged publication retains the same callback markup and styles.
