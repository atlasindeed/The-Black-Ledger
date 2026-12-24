# Engineering handbook (humans and AI)

Start with [README](README.md), the [current work queue](docs/development-status.md#current-queue), and the [source map](docs/architecture.md). Search the [requirement index](docs/development-work-index.md) by affected ID. Read relevant [binding design contracts](docs/simulation-reorientation.md), source, tests, and issue/PR history; do not load the whole development log or work index for every task.

## Workflow

1. Pick one unclaimed issue or work ID; record ownership, branch `task/<ID>-<slug>` from current main (or explicitly agreed integration base). Never merge main without Atlas approval.
2. Identify acceptance conditions and relevant tests; reproduce bugs on disposable state before fixing them. Keep changes focused, protect unrelated work, coordinate shared schema/resolver/save changes, and version breaking saves with migrations.
3. Preserve deterministic core, integer pennies, validated atomic actions, stable IDs, explicit sources/sinks, persistent events and fixed canonical geography. Model class, knowledge, liabilities and genuine failure; no automatic player rescue. No runtime AI, external services or commissioned art. New dependencies need rationale.
4. Add or update tests, run `npm test` from root, and exercise relevant isolated browser checks. Report unrun tests honestly; native VM/storage doubles are not browser proof.
5. Record affected requirement IDs, evidence, scope changes and blockers in [DEVLOG](DEVLOG.md); open a PR with branch/base/head, changed files, acceptance, commands/results, limitations, migration implications and next action. No force pushes or destructive rewrites.

## Where status lives

- [Current queue](docs/development-status.md#current-queue): next engineering priorities; live [issues](../../issues) and [PRs](../../pulls) record claims and reviews. Only the integration owner certifies milestones.
- [ROADMAP](ROADMAP.md): long-term product scope, not issue status.
- `docs/architecture-inventory.json`: canonical requirement scope/evidence. Update only affected leaf records with source symbols/paths, test, assessed revision and result. Stable IDs and provisional weights stay unless scope genuinely changes. Verified means recorded passing acceptance, not release certification.
- `docs/development-registry.json`: queue/release metadata, not duplicate maturity tracking. Run `npm run tracker` after changing inputs; commit generated outputs, never edit them manually. `npm test` checks freshness.
- [DEVLOG](DEVLOG.md) and `docs/qa/`: historical decisions and evidence; older commands/paths describe their original source pins.

At handoff record working tree state, risks, decisions and the next concrete action. If blocked by hosted CI, run native checks and state the limitation instead of claiming CI passed.
