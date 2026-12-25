<div align="center">

<img src="docs/banner.svg" alt="The Black Ledger — Victorian Crime Simulator" width="100%"/>

**A Victorian crime and dynasty sandbox**

*Begin with sixpence. Leave behind a dynasty.*

[Play locally](#play-locally) · [Roadmap](ROADMAP.md) · [Bounties](BOUNTIES.md) · [Contributing](CONTRIBUTING.md) · [Engineering](AGENTS.md)

![Status: active prototype](https://img.shields.io/badge/status-active%20prototype-b58a4e) ![Runtime: Node 22+](https://img.shields.io/badge/runtime-Node%2022%2B-63a69a) ![Mode: singleplayer](https://img.shields.io/badge/mode-singleplayer-34443c)

</div>

---

## Blackwater

The Black Ledger is a single-player, simulation-driven Victorian crime RPG. You begin as one person in a city that lives independently of you. Work, make connections, enter the underworld, build businesses, acquire property, raise a family, and see what survives you.

We are building a city where people have families, ambitions, livelihoods and limited time; industries consume and move actual goods; money changes hands; institutions respond to economic and social pressures. Legitimate commerce, crime and political influence share the same world and underlying rules. Death may pass control to an eligible adult heir, or end the dynasty.

## Play locally

The current playable build is a terminal-based prototype. It is offline, deterministic, and does not require external AI, dependencies, artwork or a server. A richer ledger-and-map interface is part of the planned presentation.

1. Clone the repository and open its root directory.
2. Install Node.js **22 or newer**.
3. Launch a fresh campaign:

```sh
npm start -- blackwater-new.json
```

Use the game’s `help` and contextual views to discover commands. The save is updated automatically; use a different save filename for an independent run. The canonical world begins from the same seed; development replay seeds are supported explicitly.

To verify the project:

```sh
npm test
npm run test:long
```

The long test runs a 200-year in-game simulation and can take several minutes. `npm run audit:century` produces a detailed unattended century report. See the [source map](docs/architecture.md) for the engine and test entry points.

## A city drawn in ink

The visual direction is an illustrated, explorable waterfront with period architecture and modular characters. These are **development previews**, not screenshots from a finished graphical campaign.

<table>
<tr><td width="50%"><a href="docs/previews/waterfront.webp"><img src="docs/previews/waterfront.webp" alt="Three rendered camera angles of Blackwater's working waterfront" width="100%"/></a></td><td width="50%"><a href="docs/previews/live-campaign.webp"><img src="docs/previews/live-campaign.webp" alt="Live developer inspector showing a real saved campaign and verified ordinary actions" width="100%"/></a><br/><em>Development proof: a Godot camera and live Node simulator bridge. Architecture and camera anchors are illustrative; the status and ordinary actions are real. This is not the distributed player UI.</em></td></tr>
</table>

### The city changes with the simulation

[![Cobb Bakery before, during and after funded expansion](docs/previews/bakery-construction.jpg)](docs/previews/property-lifecycle.md)

One genuine saved campaign: Kit acquired the bakery and commissioned works for 120d and four timber. The scene displays scaffolding while the actual project is pending and a new shopfront when the engine records level-two completion. [Read the test evidence and limitations](docs/previews/property-lifecycle.md). This is an illustrated development proof, not a finished gameplay interface.

![Modular Victorian character render sheet](docs/previews/people.webp)

*Modular character study: independent clothing, hair, headwear, age, condition and pose.*

## Development at a glance

[![Development map](docs/development-map.svg)](docs/development-map.md)

Each area is made of real, scoped acceptance units. Color and text show the current evidence state; parent counts roll up from their children. The map reflects the integrated build and links to reproducible local evidence. It is not a percentage of the full game. [Read the scope and evidence](docs/development-map.md) or [view the current priorities](ROADMAP.md).

Development follows two branches: `main` is the verified playable baseline; `dev` is the shared development integration. Historical branches are retained in an annotated archival tag rather than in the active branch list.

The game is a prototype, not a release. The test harness checks accounting and continuity, but a technically stable long run does not yet mean a healthy economy. The [roadmap](ROADMAP.md) identifies the current development priorities.

### A living campaign

Scenarios are tested by starting a genuine new game and pursuing a goal through ordinary actions. The first cross-sector acceptance playthrough reaches an operating enterprise and controlling stakes in two omnibus services, with real passenger revenue and an identical saved-world replay. Outcomes are not scripted or guaranteed: decisions, competition, finances and other people's choices matter.

## Community

The Black Ledger is independently created and maintained by **Atlas Indeed (@atlasindeed)**. Contributions and feedback are welcome. The [bounty board](BOUNTIES.md) lists current voluntary challenges and owner reservations. See [contribution guidelines](CONTRIBUTING.md), the [agent handbook](AGENTS.md), [license](LICENSE.md) and [contributor agreement](CONTRIBUTOR_AGREEMENT.md).

<div align="center">

**THE BLACK LEDGER** · *A city worth living in.*

</div>
