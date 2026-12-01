# Beautiful UI audit — Discover Savant

Source inspected: https://github.com/slev12397/beautiful-ui (MIT), 2026-09-08.

The latest interaction rule is natural-language-first. Beautiful UI is the
source for necessary Savant primitives, not a quota of widgets to expose.

| Discover need | Beautiful UI source | Local use |
| --- | --- | --- |
| Natural-language composer, `@`, `/`, attachments, dictation, send/stop | `PromptBar.tsx` | `BeautifulPromptBar` |
| Compact working status and useful operation summaries | `ThinkingState.tsx` + `ToolChips.tsx` | `BeautifulActivity` |
| Longer multi-step activity with live/completed rows | `TaskRows.tsx` | `BeautifulActivity` task-row mode |
| Clarification and consequential credit confirmation | `ApprovalCard.tsx` | shared `SavantDecisionCard` |
| Rare manual-workflow intervention | `RecommendationCard.tsx` | `SavantSuggestion` |
| Buffered answer arrival, actions, and follow-ups | `StreamingText.tsx` | `StreamingResponse` + `FollowUpSuggestions` |
| User/assistant conversation and task continuity | `Chat.tsx` | `UserMessage` + conversation scroller |
| Uploaded files and attached Discover context | `ContextCards.tsx` | removable compact composer chips |
| Recent tasks and task restoration | `SidebarNav.tsx` | Savant-local history view |
| Workspace selection handoff | `SelectionActions.tsx` | selection-aware starters and composer context |
| Skills/connectors state | shared menu controls | shadcn `DropdownMenu` + `Switch` |

The existing Sprouts Discover table remains the execution canvas. It adopts the
update and selection choreography from Beautiful UI's table primitives, but is
not replaced or duplicated inside Savant.

## Inspected, intentionally not duplicated

- `InsightCards`, `RecordsTable`, `FilterTable`: results already live in Discover.
- `AgentScreen`: Discover itself is the visible agent work surface.
- `DiffTable`: no current Discover workflow needs per-row diff acceptance.
- `CodeBlock`, `Flowchart`, `FineTuneCard`: no matching Discover job.

Low-level controls use the shared shadcn layer: `Button`, `Badge`, `Textarea`,
`DropdownMenu`, `Switch`, `RadioGroup`, `Checkbox`, and `Input`. Lucide supplies
all equivalent interface icons. Discover remains the foreground execution
surface; Savant never duplicates the table as a second results dashboard.
