<div align="center">

<img src="docs/banner.svg" alt="The Black Ledger — Victorian Crime Simulator" width="100%"/>

[**Development Ledger**](ROADMAP.md) · [**Contributor guidelines**](CONTRIBUTING.md) · [**Agent handbook**](AGENTS.md) · [**Engineering journal**](DEVLOG.md) · [**Pull requests**](../../pulls)

`INDEPENDENTLY OWNED` · `SOURCE-AVAILABLE (NONCOMMERCIAL)`

`OFFLINE FIRST` · `DATA DRIVEN` · `ASSET INDEPENDENT`

</div>

---

> Begin with sixpence. Leave behind a dynasty.

**The Black Ledger** is a systemic Victorian life sandbox set in Blackwater, with deep criminal, commercial and social simulation. Pursue any ambition through shared mechanics; wealth, status, knowledge and institutional power shape consequences. Careers can end in genuine ruin.

## Start here

**Current state:** early public development preview of a playable browser prototype, with an integrated native regression baseline. Not a stable game release. Start with [open issues](../../issues) and the [current work queue](docs/development-status.md#current-queue). The requirements index is a reference to search by ID, not required reading in full.

1. Clone this repository and open its root directory.
2. Use Node.js 22 or newer. No dependency install or build step is required.
3. Run `npm test` to run all native regression tests and check the generated tracker. Native checks are required even if hosted CI is unavailable.
4. To play locally, serve the repository root over HTTP (for example `python -m http.server 8000` if Python is installed), then open http://localhost:8000. Use a disposable browser origin for save tests.

[Working on an issue (human or AI)](AGENTS.md) · [Source layout and test map](docs/architecture.md) · [Contributor requirements](CONTRIBUTING.md)

## ◈ Product vision
Crime-first, menu-driven individual agency within a persistent aggregate economy. Authored founding families and criminal organizations pursue conditional agendas that collide with each other and the player. A roughly 200-year permanently Victorian campaign supports adoption, succession and dynastic legacy. Only 30–50 relevant individuals receive full simulation, with about 300 background NPCs; workforces and the wider population are aggregate. Private infrastructure, public works, philanthropy and monuments allow wealth to reshape the canonical city. [Founding world](docs/founding-world.md) · [Binding design](docs/simulation-reorientation.md).

## ◈ Production intelligence

The canonical R00–R08 roadmap covers the full project scope. The Development Ledger tracks current feature evidence.

[![Hierarchical development map](docs/recursive-development-audit.svg)](docs/recursive-development-audit.svg)

The map shows evidence stages, not estimated effort completion. Parent labels show **V**, the verified share of full provisional scope (including unknowns in the denominator). Unknown scope is gray; area estimates are provisional. The [requirement work index](docs/development-work-index.md) records actionable acceptance contracts and failed/open checks.

[Detailed Development Ledger](docs/development-ledger.svg) · [Requirement work index](docs/development-work-index.md)

[Full canonical roadmap](ROADMAP.md) · [Detailed capability matrix and current queue](docs/development-status.md)

## ◈ Release view

![Release acceptance](docs/release-deck.svg)

[Release scope and acceptance targets](ROADMAP.md#full-content-and-release-targets)

## ◈ The game

| THE CITY | SOCIETY | ENTERPRISE | THE LEDGER | THE GAZETTE |
|---|---|---|---|---|
| Streets, property, travel | People, families, reputation | Work, commerce, organizations | Assets, debt, transactions | News, opportunities, consequences |

These are design targets, not a claim of completed screens.

## ◈ Architecture

![Simulation architecture](docs/architecture.svg)

Canonical geography, persistent entities, integer-penny accounting, seeded randomness and shared player/NPC actions. City growth changes parcels rather than regenerating the starting city. Presentation uses SVG and CSS; no runtime AI or commissioned art.

## ◈ Community Development

This repository begins with a clean public source snapshot. Earlier private development history is retained separately; historical issue numbers and revision identifiers in archived engineering evidence are provenance references, not public links. The current source, tests and requirement tracker are included so anyone can reproduce the current native checks.

The Black Ledger is an independent game project created and maintained by **Atlas Indeed (@atlasindeed)**. Contributions, feedback and suggestions are welcome. Development direction and acceptance of contributions remain at the maintainer's discretion.

[License](LICENSE.md) · [Contribution guidelines](CONTRIBUTING.md) · [Contributor license agreement](CONTRIBUTOR_AGREEMENT.md)

For technical development, read the [agent and engineering handbook](AGENTS.md), request a claim on the [public issue board](https://github.com/atlasindeed/The-Black-Ledger/issues) before implementing (Atlas-directed work takes priority), work on an isolated branch and record evidence in [DEVLOG.md](DEVLOG.md). Do not merge without approval.

<details>
<summary><b>Maintain the visual dashboard</b></summary>

Maintain requirement scope and evidence in `docs/architecture-inventory.json` (the sole treemap source); all generated maturity views derive from it; `docs/development-registry.json` supplies release metadata only, run `npm run tracker`, and commit all generated views. Run `npm test` to detect stale outputs. Capability counts are not effort percentages. Keep stable IDs; record scope changes and evidence in DEVLOG.

</details>

---

<div align="center">

**VCS / THE BLACK LEDGER**  
*Engineering a city worth living in.*

</div>

## Current economic development
[Consolidated economic architecture](docs/economic-architecture.md) · [Commodity catalog](docs/commodity-catalog.md) · [Endurance audit](docs/endurance-audit-01.md). 198 registered goods/services, dated jurisdictional law queries, seeded aggregate workforce and transport. The experimental funded-household creation mode uses finite regional balances, physical commodity purchases and domestic commerce clearing. Native accounting is conserved, but the economy is not sustainable yet: see the [ten-year clearing audit](docs/qa/R04-01-commerce-clearing-qa.md). Production breadth, criminal services, gambling minigames, law enforcement and long-run balance remain planned.
