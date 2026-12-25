# Engineering handbook (humans and AI)

Start with [README](README.md), the [current roadmap](ROADMAP.md), [bounty board](BOUNTIES.md), and [source map](docs/architecture.md). Inspect relevant live source, tests, issues and scenario reports; older journal entries are historical evidence rather than instructions for the active build.

## Work claims (required before implementation)

The [public issue list](https://github.com/atlasindeed/The-Black-Ledger/issues) is the shared coordination board; the scoped development map records evidence, not assignment or ownership. Check issue assignees, comments, reservations and linked PRs before selecting work. For a requirement with no issue, request a new narrowly scoped issue before writing code.

- **Owner priority:** Atlas-directed agents and maintainers have first priority. Issues marked `[OWNER RESERVED]` or assigned to Atlas are not externally available unless Atlas explicitly releases or splits the scope. Owner-directed agents may start reserved work immediately under their assigned scope; record the active claim or handoff in the issue without sharing nonpublic details. For a new scope, coordinate the reservation with Atlas or the authorized coordinator before starting.
- **Contributor claims:** On an available issue, the contributor or their authorized agent comments `Claim: @GitHub-handle | work/requirement ID | proposed scope | estimated handoff`. A claim request is not an assignment: wait for Atlas or an authorized coordinator to confirm it before implementation. While waiting, read, run baseline tests, and prepare a proposed approach; do not open a competing implementation. One active implementation per scope.
- **Conflict handling:** If another contributor is already confirmed, request a non-overlapping subtask or await a handoff. Atlas-directed work may take priority, but the coordinator must communicate any reassignment or split before duplicate changes are made. Claims do not guarantee a merge or grant access/ownership.
- **Keep claims current:** Record status, linked PR and blockers on the issue; update at a meaningful checkpoint or before stepping away. If blocked, release the claim or agree on the next check. After seven days without progress, maintainers may review and reassign inactive claims after checking with the contributor.

External contributors work from their own forks and use isolated branches. Only the maintainer decides acceptance and merges. Do not assume private resources or unpublished changes are accessible. Keep claims, testing and review evidence scoped to materials suitable for their audience.

## Project-wide acceptance standard

**This is a permanent engineering gate for every system, at every level of the project, not only the current consolidation pass.** A working one-off implementation is not sufficient.

- Identify the authoritative state, reusable definition/template, shared execution contract, and extension points. An ordinary new variant must be authorable through data, bindings, or composition of existing components; if it requires bespoke engine code, justify the genuinely new capability and establish the corresponding reusable primitive first.
- Shared world-building templates must generate or bind real named entities, coherent relationships/histories, valid premises and funded economic records. Generated demand, shortages and conflicts are explicit; no unexplained grants or duplicative state.
- **Harvest bespoke work:** dissect each unique implementation or asset into reusable primitives, definitions, parts, scene components, validation and tests. Identify other actual consumers across the project, replace their overlapping implementations where applicable, and verify the extension before accepting the original work. Keep only the genuinely unique remainder bespoke; do not invent abstractions or unrelated consumers merely to claim reuse.
- The same rules apply to player and NPC activity, to legal and fictional illicit gameplay, and to simulation and presentation. Assets and interface actions must bind to authoritative records, rather than fabricate world state or implement separate gameplay.
- Every accepted system must demonstrate the existing case and at least one materially distinct extension using the same contract, relevant validation and deterministic saved-world replay. Where a system is a fundamental primitive rather than catalog content, demonstrate composition by multiple clients and the absence of a parallel implementation.
- Use [the world authoring contract](docs/architecture.md#authoring-contract-build-a-world-from-definitions) for the complete acceptance requirements. The scope of this gate includes engine, population, economy, crime, city, asset pipeline, player UI, tooling, tests, and repository organization.

## Workflow

Consolidation is currently the owner-directed priority. Do not introduce parallel implementations or new feature tracks while these shared contracts are being unified. The active simulation is `reboot/`; `archive/legacy-browser/` is retained historical source. See [architecture](docs/architecture.md) for state ownership and the serial queue. Use one runtime, one shared validator and one player projection rather than duplicating gameplay by role or interface.


1. Confirm the claim or reservation above and record ownership. This repository maintains exactly two long-lived branches: `main` (verified baseline) and `dev` (shared development integration). Atlas-directed changes go through `dev`; coordinate concurrent edits and do not create permanent task branches. External contributors can use branches in their own forks. Never promote `dev` to `main` without Atlas approval.
2. Identify acceptance conditions and relevant tests; reproduce bugs on disposable state before fixing them. Keep changes focused, protect unrelated work, coordinate shared schema/resolver/save changes, and version breaking saves with migrations.
3. Preserve deterministic core, integer pennies, validated atomic actions, stable IDs, explicit sources/sinks, persistent events and fixed canonical geography. Model class, knowledge, liabilities and genuine failure; no automatic player rescue. No runtime AI, external services or commissioned art. New dependencies need rationale.
4. Add or update tests, run `npm test` from root, and exercise the actual terminal and saved-world paths. Run `npm run test:long` when changing long-run simulation behavior; state any unrun checks honestly.
5. Record the relevant milestone, evidence, scope changes and blockers in [DEVLOG](DEVLOG.md). Keep `dev` buildable; review and promote via a single `dev` → `main` PR or an explicitly approved fast-forward. Include changed files, acceptance, checks, limitations and save migration implications. No force pushes, destructive rewrites, or additional persistent branches.
6. Keep the roadmap, status page and development map accurate at meaningful milestones. Update only the affected scoped unit in `docs/development-map.json` with its evidence; run `npm run map` to refresh both views and `npm run map:check` to check them. Area is the number of scoped units, not an effort estimate.

## Universal simulation clock (verified baseline)

Use one shared integer clock for the whole world: 96 quarter-hour units/day and 672/week. The six daypart labels and legacy elapsed block index are derived presentation/compatibility data only.

- Reserve one non-overlapping activity per actor at actual duration; movement changes location only on completed travel. Social participants must be present and available, not projected into venues.
- Use the same duration and location rules for every actor. NPCs and the player can choose different routines; an unattended schedule does not authorize invisible actions. Distant actors may batch an equivalent work/commute budget, not get free time or teleport.
- Normal sleep is eight hours. Carry fatigue and sleep pressure; forced rest and health consequences act on the same calendar. `sleep 8h`, `idle 30m`, `next` and `wait N` are ordinary commands; old numeric durations still denote four-hour compatibility blocks.
- Charge actual food purchases and physical fares to the real payer; observations of public signs do not consume time. Respect actual known information and independent choice. Some old weekly consumption and legacy wage contracts remain aggregate, not fully reconciled to daily actions.
- Delegated work reserves the employee's own available effort. Keep player/NPC knowledge and physical eligibility parity and do not invent individual vehicle positions or parcel identities.

See [verified quarter-hour acceptance](reboot/quarter-hour-report.md). Run ordinary, save/replay and extended checks before promoting.

## Campaign succession and fictional health

The only player continuation after death is a living adult (18+) blood or adopted child in the same world. Without an eligible adult child, end the campaign. Children remain NPCs whose schooling and upbringing matter. Transition transfers eligible estate assets, not automatic skills, personal trust, office or organizational loyalty. Continue from the heir's existing life and relationships; rivals may press competing claims. Natural lifespan is rolled privately from 60–110 for each person. Health wear and fictional illness can shorten this; biological predispositions follow biological ancestry, not adoption. Seven vice scores usually remain modest, extremes rare; at most one rare virtue. Preserve the active character identity and dynasty through saves. Continue expanding actual gameplay and family formation within the shared clock; do not claim medical or demographic calibration.

## Player-facing interaction and interface

Use a single diegetic record-based workspace: a pocket journal for the poor, expanding into a desk, documents and filing cabinets for powerful proprietors. The same simulation provides each view. Inspections are free; decisions occupy real calendar time; delegated orders need a qualified available person and funds. Show readable reasons for failure and actual consequences, not implementation variables or hidden lifespan/genetics. See `reboot/interface-vision.md`. Identify meaningful player interactions while expanding systems; prioritize interesting decisions over feature count.

## Where status lives

- [Current queue](docs/development-status.md#current-queue): next engineering priorities; the [public coordination board](https://github.com/atlasindeed/The-Black-Ledger/issues) records claims; [PRs](../../pulls) record reviews. Only the integration owner certifies milestones.
- [ROADMAP](ROADMAP.md): long-term product scope, not issue status.
- [Development status](docs/development-status.md): a compact milestone and evidence overview. Use the scoped development map and its freshness check, not archived tracker experiments.
- [DEVLOG](DEVLOG.md) and `docs/qa/`: historical decisions and evidence; older commands/paths describe their original source pins.

At handoff record working tree state, risks, decisions and the next concrete action. If blocked by hosted CI, run native checks and state the limitation instead of claiming CI passed.


## Scenario-driven development

- Run every requested story goal from the actual fresh launch through ordinary player actions in the shared simulation. Repair missing agency in reusable systems, resume the run, and document factual outcomes, refusals and failures rather than scripting a guaranteed ending.
- Persist identities, ownership, balances and quantities of goods across simulation detail tiers. Keep nearby/relevant people on the shared action schedule; advance distant named actors more coarsely under equivalent time and eligibility constraints. Promote and demote by player relevance, proximity and relationships without losing state or inventing inventory. Detailed behavior is expensive; names and durable records are cheap.
- One canonical starting city and fixed world seed: identical unattended histories for the same version. Player-created characters have separately rolled persistent hidden lifespan and luck (1–10); luck is a minute statistical nudge, never displayed, never a reroll, and never substitutes for decisions. Same world, character seed and inputs must reproduce after reload. Keep independent world/character randomness so passive character rolls do not alter the untouched world.
- Use large provenance-checked historical given-name and surname pools, mostly Western European/North American with wider immigrant diversity; preserve families and original surnames. For NPC man/woman marriages the surname convention is about 95% adoption of the husband's surname, with exceptions; player choice is explicit. Historical name pools and linked family structure are present; audit the exact naming, inheritance and hidden-attribute behavior against the current kernel before claiming the full specification.


## Interconnected city development (owner direction 2026-12-24)

- Start from named livelihoods and actual household support; family work patterns vary. Each representative industrial chain uses the shared accounts and actual inventory, jobs, movements, paid counterparties and distinct product categories. Abstract transformation is a game-only inventory operation, not real-world production instructions. No arbitrary enterprise count cap.
- Government is a separate autonomous institution. Finite treasury, named public officials and salaries, education and qualifications for law and skilled careers, federal grants/loans with scrutiny, repayment, public-order and credit conditions. Proclamations respond to persistent city capital outflow with funded local support and measured foreign-investment taxes; no magic bailout. Distinguish local and external balances. Existing city-wide budget failure is a regression to address.
- Infrastructure and property: limited actual sites, government and private titles, transfers/shares, funded construction and upkeep, transport services with named payers and staff, eventual electrical services. Information and valuations are discovered through records, news, proximity and relationships; family spreads information through actual contacts. Player and NPCs have equal access, knowledge limits, time blocks and location constraints. No instant omniscient NPC decisions or teleportation. Careers and household locations affect commuting.
- The Tommy Two Fingers cross-sector scenario remains a regression: a fresh six-penny adult can progress into diverse businesses and transport ownership with actual recurring income, through ordinary supported gameplay. Treat failure and discovered gaps honestly. Keep work in small measured passes on the single `dev` branch. Next verify universal time, then connect real property state and player-facing camera/inspection, with owner-approved promotion only.
