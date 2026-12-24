# Engineering handbook (humans and AI)

Start with [README](README.md), the [current work queue](docs/development-status.md#current-queue), and the [source map](docs/architecture.md). Search the [requirement index](docs/development-work-index.md) by affected ID. Read relevant [binding design contracts](docs/simulation-reorientation.md), source, tests, and issue/PR history; do not load the whole development log or work index for every task.

## Work claims (required before implementation)

The [public issue list](https://github.com/atlasindeed/The-Black-Ledger/issues) is the shared coordination board; the development ledger defines scope, not ownership. Check issue assignees, comments, reservations and linked PRs before selecting work. For a requirement with no issue, request a new narrowly scoped issue before writing code.

- **Owner priority:** Atlas-directed agents and maintainers have first priority. Issues marked `[OWNER RESERVED]` or assigned to Atlas are not externally available unless Atlas explicitly releases or splits the scope. Owner-directed agents may start reserved work immediately under their assigned scope; record the active claim or handoff in the issue without sharing nonpublic details. For a new scope, coordinate the reservation with Atlas or the authorized coordinator before starting.
- **Contributor claims:** On an available issue, the contributor or their authorized agent comments `Claim: @GitHub-handle | work/requirement ID | proposed scope | estimated handoff`. A claim request is not an assignment: wait for Atlas or an authorized coordinator to confirm it before implementation. While waiting, read, run baseline tests, and prepare a proposed approach; do not open a competing implementation. One active implementation per scope.
- **Conflict handling:** If another contributor is already confirmed, request a non-overlapping subtask or await a handoff. Atlas-directed work may take priority, but the coordinator must communicate any reassignment or split before duplicate changes are made. Claims do not guarantee a merge or grant access/ownership.
- **Keep claims current:** Record status, linked PR and blockers on the issue; update at a meaningful checkpoint or before stepping away. If blocked, release the claim or agree on the next check. After seven days without progress, maintainers may review and reassign inactive claims after checking with the contributor.

External contributors work from their own forks and use isolated branches. Only the maintainer decides acceptance and merges. Do not assume private resources or unpublished changes are accessible. Keep claims, testing and review evidence scoped to materials suitable for their audience.

## Workflow

1. Confirm the claim or reservation above, record ownership, branch `task/<ID>-<slug>` from current main (or explicitly agreed integration base). Never merge main without Atlas approval.
2. Identify acceptance conditions and relevant tests; reproduce bugs on disposable state before fixing them. Keep changes focused, protect unrelated work, coordinate shared schema/resolver/save changes, and version breaking saves with migrations.
3. Preserve deterministic core, integer pennies, validated atomic actions, stable IDs, explicit sources/sinks, persistent events and fixed canonical geography. Model class, knowledge, liabilities and genuine failure; no automatic player rescue. No runtime AI, external services or commissioned art. New dependencies need rationale.
4. Add or update tests, run `npm test` from root, and exercise relevant isolated browser checks. Report unrun tests honestly; native VM/storage doubles are not browser proof.
5. Record affected requirement IDs, evidence, scope changes and blockers in [DEVLOG](DEVLOG.md); open a PR with branch/base/head, changed files, acceptance, commands/results, limitations, migration implications and next action. No force pushes or destructive rewrites.

## Where status lives

- [Current queue](docs/development-status.md#current-queue): next engineering priorities; the [public coordination board](https://github.com/atlasindeed/The-Black-Ledger/issues) records claims; [PRs](../../pulls) record reviews. Only the integration owner certifies milestones.
- [ROADMAP](ROADMAP.md): long-term product scope, not issue status.
- `docs/architecture-inventory.json`: canonical requirement scope/evidence. Update only affected leaf records with source symbols/paths, test, assessed revision and result. Stable IDs and provisional weights stay unless scope genuinely changes. Verified means recorded passing acceptance, not release certification.
- `docs/development-registry.json`: queue/release metadata, not duplicate maturity tracking. Run `npm run tracker` after changing inputs; commit generated outputs, never edit them manually. `npm test` checks freshness.
- [DEVLOG](DEVLOG.md) and `docs/qa/`: historical decisions and evidence; older commands/paths describe their original source pins.

At handoff record working tree state, risks, decisions and the next concrete action. If blocked by hosted CI, run native checks and state the limitation instead of claiming CI passed.
