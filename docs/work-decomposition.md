# Product decomposition and architecture traceability (historical)

> **Archived method:** This records the earlier browser architecture and removed hierarchical tracker. It is not the active backlog or a current implementation assessment. Use [the bounty board](../BOUNTIES.md), [current scoped map](development-map.md), [roadmap](../ROADMAP.md) and [current source map](architecture.md). Historical registry references remain documentary context.

Task R00-WBS-01 / issue #26. Requirement decomposition and acceptance reconciliation were integrated by PR #41. This document records the original architecture method and historical sequence.

## Findings

The 62-capability registry is too coarse for actionable progress. simulation.js (82861 characters) combines identity, finance, social state, markets, workforce, facilities, transport, law and campaign validation. index.html combines rendering and orchestration. city.js, save-store.js and save-backup.js demonstrate existing boundaries worth preserving. See architecture-inventory.json for source anchors against existing stable capability IDs. The recursive workTree now covers all 62 capabilities and 441 leaves. Thirteen simulation modules have been extracted; historical package records remain as traceability context.

## Target structure

Product > workstream (R00–R08) > capability > subsystem > independently accepted deliverable. Workstreams remain release gates; they need not be physical directories. Source symbols are evidence anchors, not automatically deliverables. A deliverable can span modules; shared dependencies are references, never duplicate scope.

Each deliverable needs stable ID, parent, behavioral contract, dependencies, source paths/symbols, acceptance criteria, verification evidence with commit and test command, owner/issue when claimed, and blocker. Distinguish unknown, planned, prototype, partial, functional, implemented and accepted. Unknown is not planned. Source presence is not proof of behavior. Parent status is derived from children; incomplete decomposition must be visible. Scope weights require rationale and are not effort percentages.

## Migration sequence

1. Complete repository file and test inventory; map observed source and tests to capability IDs. Preserve unmatched source and requirements as explicit audit gaps.
2. Decompose every capability against binding design and roadmap, including absent systems and content targets. Review independent acceptance boundaries before assigning weights.
3. Audit behavior and tests; assign maturity only with evidence. Preserve historical registry until reconciliation; no automatic promotions from symbol names.
4. Pilot on persistence and funded regional settlement; define contracts and dependencies before code extraction.
5. Extract cohesive modules incrementally: persistence already separate; candidate simulation boundaries identity/assets, accounting/obligations, knowledge/social, agreements, markets/production, transport, law, population and campaign. Preserve browser entry point, CommonJS API, deterministic order, save schema and seeded state hashes. Avoid mass file moves or speculative rewrites. Extract UI orchestration separately after core boundaries.
6. Generate treemap from accepted hierarchy, not function count. Use stable layout, explicit unknown state and independent verification/blocker overlays. Retain legacy views until reconciliation.
7. Require future PRs to identify deliverable IDs, acceptance evidence and impacted contracts. One temporary branch per work package as appropriate; no permanent branch hierarchy.

## Pilot acceptance

See explicit work-package entries in architecture-inventory.json for storage atomicity, legacy fallback, bounded backup decoding, funded regional settlement and history retention. Source-inventory entries have null acceptance intentionally; convert or consolidate them after behavioral review.

## Refactoring gates

Before moving runtime code: fresh integrated Node suite and deterministic seeded baseline; browser smoke; preserve public exports and save migration; compare seeded state hashes before/after each extraction. Hosted CI currently blocked; do not certify release gates. Module extraction and final native integration verification are complete; browser verification remains pending.

PR #25 was superseded and closed. See the [current source map](architecture.md) and [current queue](development-status.md#current-queue).
