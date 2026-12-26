# Source map

[Home](../README.md) · [Development status](development-status.md) · [Release verification](release-consolidation.md)

The active persistent simulation is `reboot/`. The terminal and Godot client share the validated simulation and economy.

| Contract | Source and scope |
|---|---|
| Campaign startup and persistence | `campaign-start.mjs`, `game.mjs`, `save.mjs`: fresh shared policy, seeded world and durable state. Existing saves retain their policy. |
| Names, households and livelihoods | `genealogy.mjs`, `lives.mjs`, `disposition.mjs`, `livelihoods.mjs`: living named identities, relationships, generations and actual support. |
| Time, work and movement | `action-time.mjs`, `clock.mjs`, `employment.mjs`, `mobility.mjs`: common reservations, employment identity and finite transport. |
| Economy | `market.mjs`, `commerce.mjs`, `industry.mjs`, `industry-definitions.mjs`, `timed-production.mjs`: accounted money, goods, jobs and transactions. |
| Ownership and civic institutions | `property-sites.mjs`, `property.mjs`, `portfolio.mjs`, `civic.mjs`, `justice.mjs`: distinct sites, titles, public funds and consequences. |
| Criminal world | Shared organization, property, market, incident and case modules: persistent outcomes using the shared accounts, actors, time and knowledge rules. |
| Information and presentation | `information.mjs`, `scene-presence.mjs`, `scene-slot-templates.json`: current observations, reservations and authored placement. The source Godot player lives in [presentation/living](../presentation/living/README.md). |
| City diagram | `spatial-layout.mjs` and the source player's `city-map.mjs`: authored public shell and ward geometry, with travel costs supplied by the simulation. |
| Testing and evidence | Native tests and scenario reports in `reboot/`, living presentation tests, development map and the [release verification](release-consolidation.md). |

## Authoring contract: build a world from definitions

Each new variant should be expressible through a reusable definition/template, shared validator/execution path and asset binding. Generate or bind named entities and funded relationships using authoritative state. Demonstrate a materially different variant through the same template and test deterministic scenarios, accounting, eligibility, time and save/reload.

Presentation reads the simulation’s outcomes, acquired knowledge and presence records. Models and art anchors illustrate the recorded state.

The original browser prototype is historical; read current launch instructions in the root README.
