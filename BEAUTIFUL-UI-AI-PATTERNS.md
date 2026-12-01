# Sprouts AI interaction patterns

Use this contract with `CYAN-INDIGO-DESIGN-SYSTEM.md`, `SOAR-UI-STYLE-CONTRACT.md`, and `SPROUTS-MOTION-SYSTEM.md`.

## Reference model

Beautiful UI supplies the interaction primitives for AI-native states. Harness supplies the product composition: the work product owns the main surface and Savant stays in a compact companion panel. Apply that grammar across Sprouts while keeping Sprouts colors, typography, icons, density, and product language.

References:

- https://www.beautifului.dev/
- https://www.beautifului.dev/harness
- https://developers.openai.com/api/docs/guides/latest-model
- https://developers.openai.com/api/reference/typescript/resources/beta/subresources/chatkit/subresources/threads/methods/list_items
- https://www.microsoft.com/en-us/research/project/guidelines-for-human-ai-interaction/publications/
- https://www.erichorvitz.com/uiact.htm
- https://www.eecs.harvard.edu/~kgajos/papers/2021/bucinca2021trust.shtml

## Ownership rule

- Main surface: records, tables, generated columns, filters, edits, comparisons, and durable output.
- Savant panel: request, concise progress, questions, approvals, summary, sources, recovery, and follow-ups.
- Never duplicate a large table, configuration form, or result card inside chat.
- When Savant changes the work product, update the main surface in place and describe the change briefly in chat.

## Savant lifecycle

1. Ready: calm composer, contextual suggestions, no decorative activity.
2. Thinking: short visible summary with an optional expandable trace. Keep reasoning collapsed by default.
3. Working: compact task rows and tool chips; show completed, active, and pending work distinctly.
4. Needs input: ask one precise question with small inline choices. Preserve completed work.
5. Approval: explain the consequence, scope, and reversible action before the primary CTA.
6. Complete: update the main surface first, then show a short result summary, sources, and relevant follow-ups.
7. Retry: identify the failed step, retain successful results, and retry only the failed scope.

## Mixed-initiative behavior

- Savant is open by default on core decision surfaces. Closing it is always one clear action.
- Offer help immediately after a user starts a task Savant can materially accelerate, such as sorting a table, configuring columns, sourcing people, or preparing a follow-up list.
- Each offer names the exact task and consequence. Never interrupt with a generic capability prompt.
- A proactive offer has one accept action and one dismiss action. After three dismissals in a session, stop making unsolicited offers.
- Direct manipulation always remains available. Savant supplements the table, filter, and record controls rather than replacing them.
- Make reversible, low-risk progress without asking permission. Hold exports, outreach, record mutation, and other consequential actions for a concrete review state.
- Ask a question only when the answer materially changes the result. Ask for the smallest missing input and preserve completed work.

## Core surface contracts

- Discover: narrow or compare the market, choose decision-useful columns, find verified decision-makers, and preserve the active filters.
- Prospects: prioritize accounts, find reachable people and warm paths, explain qualification evidence, and prepare a reviewable plan.
- Website Visitors: explain recent intent, identify likely buying roles, and turn high-intent sessions into a focused follow-up list.
- Other routes: summarize what changed, surface decisions waiting for the user, and recommend the next action from the active workspace.
- Bulk table actions remain absent until at least one row is selected. Do not show disabled action clutter.
- The composer inherits the active screen automatically. Do not expose labels such as “Live context” or “Current view attached.”
- File attachment is a first-class composer action and uses the same compact input surface as text and voice.

## Agentic quality bar

- Lead with one high-value recommendation and no more than three secondary actions.
- Keep progress updates short and factual. The active step may animate; completed and upcoming steps stay quiet.
- Keep work traces collapsed by default. “Show work” reveals action summaries and evidence checks, never hidden reasoning.
- When an action completes, update the owned product surface first. Savant then summarizes what changed and offers the next relevant step.
- Use explicit states for ready, working, needs input, approval, complete, stopped, and failed. Never fake activity after work has completed.
- Evaluate route relevance, unwanted interruption, successful dismissal, action completion, recovery, light/dark contrast, reduced motion, and narrow-width behavior before shipping.

## Primitive patterns

- Thinking trace: expandable steps, not a permanent verbose transcript.
- Tool activity: compact chips with icon, source/tool name, and status.
- Task rows: one line per meaningful unit of work; avoid artificial microsteps.
- Streaming answer: stable container, progressive text, sources near the supported claim.
- Approval card: compact, explicit impact, one primary and one secondary action.
- Recommendations and context: short cards only when they help a decision; otherwise use prose.
- Source trail: visible after completion and attached to the affected record or result.
- Follow-ups: two or three contextual actions, never a generic wall of suggestions.

## Motion and state rules

- New content enters close to its origin and settles without bounce.
- State transitions must be interruptible and preserve spatial continuity.
- Progress animation belongs only to the active task; completed and pending tasks stay quiet.
- Opening a panel or dropdown must not cause the underlying work surface to jump.
- On failure, do not clear prior output or restart successful tasks.
- Reduced motion keeps status, hierarchy, and feedback while removing spatial travel.

## Content rules

- Say what Savant understood before doing expensive or consequential work.
- Use plain GTM language and concrete quantities: records, accounts, contacts, sources, and affected rows.
- Distinguish inferred, verified, missing, and failed states.
- Do not simulate hidden chain-of-thought. An expandable trace contains concise action summaries and evidence, not private reasoning.
- Prefer action-oriented summaries such as “Added 1,884 values” over celebratory filler.

## QA checklist

- Work surface and chat do not repeat the same large payload.
- Every lifecycle state has a clear user next step or a clear reason to wait.
- Questions and approvals remain compact at narrow widths.
- Keyboard focus, Escape, focus return, and screen-reader labels work.
- Light and dark themes preserve semantic hierarchy and contrast.
- Loading, partial success, failure, retry, and cancellation preserve completed work.
- Sources remain reachable from the affected output.
