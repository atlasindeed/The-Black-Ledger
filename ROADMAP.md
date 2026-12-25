# The Black Ledger — Development roadmap

[Home](README.md) · [Current status](docs/development-status.md) · [Bounties](BOUNTIES.md) · [Development map](docs/development-map.md) · [Source map](docs/architecture.md)

The goal is a crime-first Victorian life sandbox in a persistent, independently evolving city. Work proceeds in playable, tested slices. A milestone is complete when the relevant ordinary-game scenario and regression checks provide evidence; a feature being present does not mean it is finished.

## Current development direction

The verified playable baseline uses a universal quarter-hour clock, actual paid production, family and civil careers, and a connected Godot player preview. The publicly downloadable engine passes 107/107 ordinary and separate 200-year checks; see the [shared civic eligibility repair](reboot/civic-closed-school-report.md) and [development status](docs/development-status.md). Regional and new-industry experiments remain separate until they show sustainable outcomes, rather than merely conserving cash. Newer development visual studies are shown in the [gallery](README.md#a-city-drawn-in-ink); the downloadable preview remains pinned to the earlier verified engine.

## Current queue

| Priority | Milestone | Acceptance condition |
|---:|---|---|
| 1 | **Economic sustainability** | A credible unattended city: funded demand, continuous production, viable business entry and exit, capital circulation, meaningful fiscal responses. Measure the same long-run audit before and after. |
| 2 | **Industrial diversity** | Expand representative source-to-consumer chains and service professions; named labor, actual goods, logistics and buyers; entrepreneurs respond to real opportunities rather than a fixed roster. |
| 3 | **Household livelihoods** | The opening 340 named livelihoods are accounted for; sustain support, family overlap, employment transitions and genuine hardship across generations. |
| 4 | **Movement and information** | Home and workplace, actual commute cost and time, one universal 15-minute action budget for everyone, discoverable opportunities, family communication and fair NPC knowledge. |
| 5 | **Empire management** | Transferable property, utility and transport titles, actual staff and authority, delegable operations, succession, independent investors and rivals. |

Visual [property lifecycle and player interface](https://github.com/atlasindeed/The-Black-Ledger/issues/18) follows the physical-clock work: persistent sites and tenants, real construction/renovation, observation and travel with camera views. The integrated Godot source preview now verifies ordinary home, travel, social, family, career, enterprise and inventory actions; broader live placement and Windows graphical QA remain open.

## Execution plan — next development passes

Work through the five simulation priorities in order, allowing directly related industrial demand work to inform sustainability. The visual integration track runs alongside them against the same verified build; it does not invent simulation state or become a separate game. Each pass ends in a small, reproducible build checkpoint, with a measured before/after comparison and a documented remaining limitation.

| Pass | Implement and verify | Gate to advance |
|---:|---|---|
| 1A | **Circulation and fiscal balance.** Trace each material long-run cash account; make already-authorized public wages, purchases, relief and funded services circulate through actual recipients. Keep regional trade open and every transfer accounted for. | Reproduce baseline and compare the same deterministic 10-, 100- and 200-year horizons. Report town liquidity, government balances, hunger, named wages, legitimate firm survival and total ledger reconciliation. Retain a change only after explaining its causal effect. |
| 1B | **Viable firms and mobility.** Repair lawful business entry, closure, ownership transfer and vacancy transitions. Let funding, demand and labor capacity constrain growth; don't reintroduce a hard cap. | No phantom receipts or unpaid production. Demonstrate viable openings and actual failures, workers finding alternatives, and fewer pathological repeat closures without masking genuine recession. |
| 2 | **Representative industries.** Expand staple foods, materials, clothing, transport, retail and visible services from named sources through funded processing, inventory and consumption. Reuse the same accounting and staffing contracts. | Real quantities, named workers, paid purchases, shortages, replenishment and alternative suppliers in ordinary play. Check that demand, capacity and customer budgets produce meaningful differences between industries. |
| 3 | **Every resident has a livelihood.** Audit the initial roster; account for work, ownership, dependent support, savings, education, retirement or genuine poverty. Assign positions to people, including varied shared and split family employment. | Every opening named resident has a documented, funded or explicitly precarious support state; nobody is silently assigned phantom income. Births, deaths, schooling and job changes remain consistent in long runs. |
| 4 | **Equal physical and informational rules.** Build on the verified 15-minute clock: home/workplace routes, paid fares, personal presence, observation of public signs and relevant family conversations. | Player and NPC can complete an ordinary commute/work/shop/eat/sleep day within 96 units under identical constraints. Unknown private facts stay unknown; public visible facts can be learned by presence. Repeat after reload. |
| 5 | **Ownership and delegation.** Establish transferable property and ordinary company holdings, named authority and staffing, financed repairs and construction, succession and competing opportunities. | A six-penny character can develop and sustain a diversified lawful portfolio through regular commands without granted assets; an autonomous actor faces the same rules. Ownership and staffing persist through save/reload, and heirs or accountable estates handle succession. |

### Parallel visual integration

1. **Persistent site identity and construction:** preserve actual firm/site IDs through snapshots and funded construction. Distinguish firm proxies from real parcels until land and tenancy have authoritative records. Unknown placement is unplaced, never guessed.
2. **Visual objects and people:** map actual known public activities, inventory and transport to the reusable paper-prop and modular character libraries. Keep quantities and identity stable; don't expose concealed stock or private traits to the player.
3. **Building interaction and views:** tie click targets, camera presets, signage, entrances and observation to the same movement and knowledge rules. Use the same visual kit for distinct property classes and variants.
4. **Playable Godot vertical slice:** start at home, travel, visit a business, make a normal transaction, return, save and reload. The renderer reflects real state and elapsed time, not its own separate economy.
5. **Evidence and polish:** compare matched camera frames using genuine saved construction and inventory events. Inspect a real before/after, test on the target Windows/Godot configuration when accessible, preserve editable sources and the verified archive.

### Operating rhythm

- Keep only `main` and `dev`. The private `dev` branch is the integration checkpoint; never promote unfinished experiments to main or the public preview.
- Each pass starts by reading the current baseline, records exact tests and observations, and ends with a durable, verified commit. A failed hypothesis is not a success; discard or revise it and retain the evidence.
- Finish the current pass before sweeping into unrelated engine features. Independent rendering may continue in parallel, but both tracks use the same authoritative state.
- Update the development map and bounty documentation from verified evidence, not guessed percentages. Keep the journal concise. Use periodic progress updates only for meaningful results or blockers.
- No-player deterministic replay (including midpoint reload) and a fresh-start real playthrough remain mandatory regression gates. An externally visible release additionally requires a working launch and visual inspection.

## Milestones

- **Playable foundation** — deterministic city, clock, saves, families, succession, careers, transactions and criminal enterprise.
- **Living economy** — current focus areas above, tested with ordinary careers and unattended century runs.
- **Player-facing depth** — rich context, a physical ledger and evolving spaces, visible businesses, usable maps and meaningful personal interactions.
- **Campaign breadth and polish** — more industries, professions, institutions, technology, criminal careers and endgame opportunities; accessibility, packaging and release checks.

Current limitations and measured regression evidence are recorded in [development status](docs/development-status.md) and the [engineering journal](DEVLOG.md). Tasks and claims live in the issue/PR board rather than numerical completion estimates.
