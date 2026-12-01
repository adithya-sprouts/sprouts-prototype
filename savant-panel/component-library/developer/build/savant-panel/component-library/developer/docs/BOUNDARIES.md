# Prototype boundaries

The approved appearance is reusable. Some behaviors still use local fixtures. Keep that distinction visible while integrating QA.

| Area | What the reference does | What QA must provide |
| --- | --- | --- |
| Search | Runs local sample records or the main prototype's sample interpreter | Real query parsing, permissions, filters, result revisions and record IDs |
| Responses | Demonstrates activity, streaming, follow-ups and recovery | Model/tool output with ordered events and cancellation |
| Plan | Edits and reorders steps; the visual demo still dispatches its supported sample intent | An executor that uses the approved edited revision and order |
| Enrichment | Shows permission, running, complete and stop states | Actual enrichment, credit checks and partial-result reporting |
| Save list | Isolated stories save locally; the clean main copy writes its local Segments store | Persistent list creation with real membership and exclusions |
| Files | Reads local files and demonstrates viewer states | Upload, scanning, access control, preview URLs and lifecycle cleanup |
| Voice / dictation | Simulated voice states and transcript examples | Permission, capture, speech-to-text, playback and session cleanup |
| Memory | Local memory data and role fixtures | Backend storage, revisions, authorization and policy enforcement |
| Skills | Local catalog and staging | Authorized skill IDs, versions and execution |
| Computer use | Stories run scripted tours. The live host adapter renders real event coordinates without executing clicks | Real task execution, target mapping, authorization, cancellation and audit events |
| Usage notice | Fixed usage example | Current entitlement and usage data |
| Citations / mentions | Local source/entity examples | Authorized record lookup and attributable, validated sources |

The clean main prototype includes compatibility code for older workspace callbacks. That code exists to preserve prototype behaviors while replacing its chat UI. It is not a general-purpose production integration API.

Do not ship sample contacts, canned voice transcripts, fixed result counts, callback evaluation or fake success receipts as live behavior. Do not mark a control complete because its story animates correctly.

The SDK provides the application boundary. It does not supply your backend, authorization model or deployment configuration. Enable a capability only after its provider is connected and its acceptance flow passes in QA.

Full dark-panel support is not supplied. Memory has authored dark variants; the composer and remaining panel surfaces require a separate approved dark pass. Keep the live entry light.
