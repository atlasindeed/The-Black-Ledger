# Current campaign acceptance — CR-003 / CR-004

Reference: atlasindeed/VCS@acbaf692c59ddd413a16e5caddaa884d93920250. Source review only; no runtime execution.

## Evidence inventory

- `reboot/first-month.test.mjs`: starts the current campaign, uses visible street options, checks conservation after each action, reaches 2,688 quarter-hour units (28 days), and verifies save/load. Its asserted endpoint is a regular worker; it does not establish a distinct criminal opening.
- `reboot/criminal-campaigns.test.mjs`: contains five existing fictional campaign scenarios covering organizational advancement, enterprise ownership, closure, disputes, and delegation. Its setup calls the older `start()` entry point and enables policies manually. It is not evidence of current-campaign availability without a compatibility check.
- `reboot/career-choice.test.mjs`: checks offer acceptance/refusal, wages, elapsed time, independent NPC decisions, and knowledge boundaries. Uses older startup and replay fixtures.
- `reboot/campaign-current.test.mjs`: establishes common startup and save/replay across terminal and native bridge, but does not independently certify career-specific availability.

## CR-003 release gate

Keep the existing first-month worker regression. Add an independent current-campaign scenario using only player-visible fictional actions, without injected money, privileged knowledge, or manual policy switches. Record opening and ending state, elapsed time, selected career, actual income, household provision, failures, and persistent consequences. Verify ledger conservation and save/reload. A blocked route is a reported failure, not a reason to substitute the lawful route. The native client and terminal must expose equivalent supported choices.

## CR-004 release gate

Use existing organization and assignment records to verify fictional membership, completed assignments, earned advancement, independent NPC decisions, and persistence. Check actual recorded outcomes rather than narrative labels. Reuse existing tests where compatible; report missing capabilities separately. Do not infer automatic inheritance of rank or personal loyalty: succession follows the existing estate and relationship rules.

## Integration checklist

1. Inspect current campaign policy and test runner at integration head.
2. Run existing four suites above and record results separately.
3. Author current-campaign replay fixtures from actual supported UI choices; verify both interfaces.
4. Run root regression suite and record failures without changing expected values merely to obtain a pass.

Status: acceptance specification staged; executable current-campaign scenarios and runtime verification pending.
