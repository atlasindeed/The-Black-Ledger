# The Black Ledger — Development roadmap

[Home](README.md) · [Current status](docs/development-status.md) · [Bounties](BOUNTIES.md) · [Development map](docs/development-map.md) · [Source map](docs/architecture.md)

The goal is a crime-first Victorian life sandbox in a persistent, independently evolving city. Work proceeds in playable, tested slices. A milestone is complete when the relevant ordinary-game scenario and regression checks provide evidence; a feature being present does not mean it is finished.

## Current development direction

The integrated baseline passed 81 engine regressions (including a separate 200-year run) plus five development-map checks. The immediate development slice is the [universal 15-minute shared clock](https://github.com/atlasindeed/The-Black-Ledger/issues/17): 96 units/day, identical actor rules, physical travel and actual social availability. The current released terminal game still uses six four-hour blocks. The following five priorities remain connected, with tested partial implementations rather than finished systems.

## Current queue

| Priority | Milestone | Acceptance condition |
|---:|---|---|
| 1 | **Economic sustainability** | A credible unattended city: funded demand, continuous production, viable business entry and exit, capital circulation, meaningful fiscal responses. Measure the same long-run audit before and after. |
| 2 | **Industrial diversity** | Expand representative source-to-consumer chains and service professions; named labor, actual goods, logistics and buyers; entrepreneurs respond to real opportunities rather than a fixed roster. |
| 3 | **Household livelihoods** | The opening 340 named livelihoods are accounted for; sustain support, family overlap, employment transitions and genuine hardship across generations. |
| 4 | **Movement and information** | Home and workplace, actual commute cost and time, one universal 15-minute action budget for everyone, discoverable opportunities, family communication and fair NPC knowledge. |
| 5 | **Empire management** | Transferable property, utility and transport titles, actual staff and authority, delegable operations, succession, independent investors and rivals. |

Visual [property lifecycle and player interface](https://github.com/atlasindeed/The-Black-Ledger/issues/18) follows the physical-clock work: persistent sites and tenants, real construction/renovation, observation and travel with camera views. Rendered city and character previews are not yet a finished graphical campaign.

## Milestones

- **Playable foundation** — deterministic city, clock, saves, families, succession, careers, transactions and criminal enterprise.
- **Living economy** — current focus areas above, tested with ordinary careers and unattended century runs.
- **Player-facing depth** — rich context, a physical ledger and evolving spaces, visible businesses, usable maps and meaningful personal interactions.
- **Campaign breadth and polish** — more industries, professions, institutions, technology, criminal careers and endgame opportunities; accessibility, packaging and release checks.

Current limitations and measured regression evidence are recorded in [development status](docs/development-status.md) and the [engineering journal](DEVLOG.md). Tasks and claims live in the issue/PR board rather than numerical completion estimates.
