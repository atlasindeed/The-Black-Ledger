# Engineering handbook (humans and AI)

**Development closed — December 29, 2026.** This experiment did not provide the results we were looking for, and we will be pursuing a different path. The existing source and development history remain available as a record of the experiment. Do not begin or resume project work, claim issues, or merge development changes unless Atlas explicitly reopens the project. The requirements below remain as historical engineering guidance.

Start with [README](README.md), the [current roadmap](ROADMAP.md), [bounty board](BOUNTIES.md), and [source map](docs/architecture.md). Inspect relevant live source, tests, issues and scenario reports. Consult the current source and roadmap for active work; journal entries record earlier decisions.

## Work claims (required before implementation)

The [public issue list](https://github.com/atlasindeed/The-Black-Ledger/issues) is the shared coordination board; the development map records feature evidence. Check issue assignees, comments, reservations and linked PRs before selecting work. For a requirement with no issue, request a new narrowly scoped issue before writing code.

- **Owner priority:** Atlas-directed agents and maintainers have first priority. Issues marked `[OWNER RESERVED]` or assigned to Atlas are not externally available unless Atlas explicitly releases or splits the scope. Owner-directed agents may start reserved work immediately under their assigned scope; record the active claim or handoff in the issue without sharing nonpublic details. For a new scope, coordinate the reservation with Atlas or the authorized coordinator before starting.
- **Contributor claims:** On an available issue, the contributor or their authorized agent comments `Claim: @GitHub-handle | work/requirement ID | proposed scope | estimated handoff`. Wait for Atlas or an authorized coordinator to confirm a claim before implementing. While waiting, read the source, run baseline tests and prepare an approach. One active implementation per scope.
- **Conflict handling:** If another contributor is already confirmed, request a non-overlapping subtask or await a handoff. Atlas-directed work may take priority, but the coordinator must communicate any reassignment or split before duplicate changes are made. Claims do not guarantee a merge or grant access/ownership.
- **Keep claims current:** Record status, linked PR and blockers on the issue; update at a meaningful checkpoint or before stepping away. If blocked, release the claim or agree on the next check. After seven days without progress, maintainers may review and reassign inactive claims after checking with the contributor.

External contributors work from their own forks and use isolated branches. Maintainers approve and merge contributions. Work from the accessible source and share evidence appropriate to its audience.

## Project-wide acceptance standard

These requirements apply across the project. Design each feature for reuse and verify its extension.

See [product design governance](docs/design-governance.md) and [gameplay parity](docs/gameplay-parity.md) for the project-wide design and evidence standard.

- Identify the authoritative state, reusable definition/template, shared execution contract, and extension points. An ordinary new variant must be authorable through data, bindings, or composition of existing components; if it requires bespoke engine code, describe the new capability and establish the corresponding reusable primitive first.
- Shared world-building templates must generate or bind named entities, coherent histories and relationships, valid premises and funded economic records. Model demand, shortages and conflicts with explicit sources and shared state.
- **Harvest bespoke work:** dissect each unique implementation or asset into reusable primitives, definitions, parts, scene components, validation and tests. Identify other consumers across the project, replace their overlapping implementations where applicable, and verify the extension before accepting the original work. Reuse the shared parts wherever they serve existing consumers; keep domain-specific features local.
- The same rules apply to player and NPC activity, to lawful and illicit gameplay, and to simulation and presentation. Bind assets and interface actions to authoritative records and the shared simulation.
- Every accepted system must demonstrate the existing case and at least one materially distinct extension using the same contract, relevant validation and deterministic saved-world replay. Where a system is a fundamental primitive rather than catalog content, demonstrate composition by multiple clients using the same implementation.
- Use [the world authoring contract](docs/architecture.md#authoring-contract-build-a-world-from-definitions) for the complete acceptance requirements. The scope of this gate includes engine, population, economy, crime, city, asset pipeline, player UI, tooling, tests, and repository organization.

## Workflow

Consolidation takes priority. Extend the shared contracts before opening new feature tracks. The active simulation is `reboot/`; `archive/legacy-browser/` is retained historical source. See [architecture](docs/architecture.md) for state ownership and the serial queue. Use one runtime, validator and player projection across roles and interfaces.


1. Confirm the claim or reservation above and record ownership. This repository maintains exactly two long-lived branches: `main` (verified baseline) and `dev` (shared development integration). Atlas-directed changes go through `dev`; coordinate concurrent edits and do not create permanent task branches. External contributors can use branches in their own forks. Never promote `dev` to `main` without Atlas approval.
2. Identify acceptance conditions and relevant tests; reproduce bugs on disposable state before fixing them. Keep changes focused, protect unrelated work, coordinate shared schema/resolver/save changes, and version breaking saves with migrations.
3. Preserve deterministic core, integer pennies, validated atomic actions, stable IDs, explicit sources/sinks, persistent events and fixed canonical geography. Model class, knowledge, liabilities and genuine failure; no automatic player rescue. Keep simulation decisions deterministic and local. Use the project’s existing asset workflow and document the rationale for new dependencies.
4. Add or update tests, run `npm test` from root, and exercise the actual terminal and saved-world paths. Run `npm run test:long` when changing long-run simulation behavior. List any checks still to run.
5. Record the relevant milestone, evidence, scope changes and blockers in [DEVLOG](DEVLOG.md). Keep `dev` buildable; review and promote via a single `dev` → `main` PR or an explicitly approved fast-forward. Include changed files, acceptance, checks, limitations and save migration implications. No force pushes, destructive rewrites, or additional persistent branches.
6. Keep the roadmap, status page and development map accurate at meaningful milestones. Update only the affected scoped unit in `docs/development-map.json` with its evidence; run `npm run map` to refresh both views and `npm run map:check` to check them. Map area is the number of scoped units.

## Universal simulation clock (verified baseline)

Use one shared integer clock for the whole world: 96 quarter-hour units/day and 672/week. The six daypart labels and legacy elapsed block index are derived presentation/compatibility data only.

- Reserve one non-overlapping activity per actor at actual duration; movement changes location only on completed travel. Reserve social activity for present, available participants.
- Use the same duration and location rules for every actor. NPCs and the player can choose different routines. Distant actors may batch work and commuting within an equivalent time and eligibility budget.
- Normal sleep is eight hours. Carry fatigue and sleep pressure; forced rest and health consequences act on the same calendar. `sleep 8h`, `idle 30m`, `next` and `wait N` are ordinary commands; old numeric durations still denote four-hour compatibility blocks.
- Charge purchases and fares to the payer. Observing public signs is free; decisions use acquired information and independent choice. Some old weekly consumption and legacy wage contracts remain aggregate, not fully reconciled to daily actions.
- Delegated work reserves the employee's own available effort. Use common knowledge and eligibility rules, recorded parcel IDs and available vehicle-location records.

See [verified quarter-hour acceptance](reboot/quarter-hour-report.md). Run ordinary, save/replay and extended checks before promoting.

## Campaign succession and health

The only player continuation after death is a living adult (18+) blood or adopted child in the same world. Without an eligible adult child, end the campaign. Children remain NPCs whose schooling and upbringing matter. Transition transfers eligible estate assets, not automatic skills, personal trust, office or organizational loyalty. Continue from the heir's existing life and relationships; rivals may press competing claims. Natural lifespan is rolled privately from 60–110 for each person. Health wear and illness can shorten this; biological predispositions follow biological ancestry, not adoption. Seven vice scores usually remain modest, extremes rare; at most one rare virtue. Preserve the active character identity and dynasty through saves. Expand family formation and health gameplay through the shared clock.

## Player-facing interaction and interface

Use a single diegetic record-based workspace: a pocket journal for the poor, expanding into a desk, documents and filing cabinets for powerful proprietors. The same simulation provides each view. Inspections are free; decisions occupy real calendar time; delegated orders need a qualified available person and funds. Show clear reasons and consequences; keep implementation variables and hidden lifespan/genetic traits internal. See `reboot/interface-vision.md`. Identify meaningful player interactions while expanding systems; prioritize interesting decisions over feature count.

## Documentation and interface copy

Write for the person using the page or screen. Lead with the action or fact, use direct language and consistent terms, and put technical details and test evidence in the appropriate reference. Include constraints that affect the reader’s task. Verify commands and links; describe capabilities and open work precisely.

## Where status lives

- [Current queue](docs/development-status.md#current-queue): next engineering priorities; the [public coordination board](https://github.com/atlasindeed/The-Black-Ledger/issues) records claims; [PRs](../../pulls) record reviews. Only the integration owner certifies milestones.
- [ROADMAP](ROADMAP.md): long-term product scope.
- [Development status](docs/development-status.md): a compact milestone and evidence overview. Use the scoped development map and its freshness check.
- [DEVLOG](DEVLOG.md) and `docs/qa/`: historical decisions and evidence; older commands/paths describe their original source pins.

At handoff record working tree state, risks, decisions and the next concrete action. If blocked by hosted CI, run native checks and record the hosted CI blocker.


## Scenario-driven development

- Test story goals from a fresh campaign through ordinary shared-simulation actions. Repair missing agency through reusable systems and record outcomes, refusals and failures.
- Persist identities, ownership, balances and quantities of goods across simulation detail tiers. Keep nearby/relevant people on the shared action schedule; advance distant named actors more coarsely under equivalent time and eligibility constraints. Promote and demote by player relevance, proximity and relationships while preserving state and inventory. Detailed behavior is expensive; names and durable records are cheap.
- One canonical starting city and fixed world seed: identical unattended histories for the same version. Player-created characters have separately rolled persistent hidden lifespan and luck (1–10); luck is a minute statistical nudge, never displayed, never a reroll, and never substitutes for decisions. Same world, character seed and inputs must reproduce after reload. Keep independent world/character randomness so passive character rolls do not alter the untouched world.
- Use large provenance-checked historical given-name and surname pools, mostly Western European/North American with wider immigrant diversity; preserve families and original surnames. For NPC man/woman marriages the surname convention is about 95% adoption of the husband's surname, with exceptions; player choice is explicit. Historical name pools and linked family structure are present; audit naming, inheritance and hidden attributes against the current kernel.


## Interconnected city development (owner direction 2026-12-24)

- Start from named livelihoods and actual household support; family work patterns vary. Each representative industrial chain uses the shared accounts and actual inventory, jobs, movements, paid counterparties and distinct product categories. Production uses abstract inventory transformations. Enterprise counts follow economic constraints.
- Government is a separate autonomous institution. Finite treasury, named public officials and salaries, education and qualifications for law and skilled careers, federal grants/loans with scrutiny, repayment, public-order and credit conditions. Proclamations respond to persistent city capital outflow with funded local support and measured foreign-investment taxes within the treasury and funding rules. Track local and external balances separately. Existing city-wide budget failure is a regression to address.
- Infrastructure and property: limited actual sites, government and private titles, transfers/shares, funded construction and upkeep, transport services with named payers and staff, eventual electrical services. Information and valuations are discovered through records, news, proximity and relationships; family spreads information through actual contacts. Player and NPCs have equal access, knowledge limits, time blocks and location constraints. Decisions require acquired information and travel follows the action clock. Careers and household locations affect commuting.
- The Tommy Two Fingers cross-sector scenario remains a regression: a fresh six-penny adult can progress into diverse businesses and transport ownership with actual recurring income, through ordinary supported gameplay. Record failures and gaps. Keep work in small measured passes on the single `dev` branch. Next verify universal time, then connect real property state and player-facing camera/inspection, with owner-approved promotion only.
