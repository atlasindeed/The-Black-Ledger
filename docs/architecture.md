# Source map

[Home](../README.md) · [Development status](development-status.md) · [Release verification](release-consolidation.md)

The active persistent simulation is `reboot/`. The terminal and Godot source player consume the same validated world; neither frontend creates a second economy.

| Contract | Source and scope |
|---|---|
| Campaign startup and persistence | `campaign-start.mjs`, `game.mjs`, `save.mjs`: fresh shared policy, seeded world and durable state. Existing saves retain their policy. |
| Names, households and livelihoods | `genealogy.mjs`, `lives.mjs`, `disposition.mjs`, `livelihoods.mjs`: living named identities, relationships, generations and actual support. |
| Time, work and movement | `action-time.mjs`, `clock.mjs`, `employment.mjs`, `mobility.mjs`: common reservations, employment identity and real finite transport. |
| Actual economy | `market.mjs`, `commerce.mjs`, `industry.mjs`, `industry-definitions.mjs`, `timed-production.mjs`: accounted money, goods, jobs and transactions. |
| Ownership and civic institutions | `property-sites.mjs`, `property.mjs`, `portfolio.mjs`, `civic.mjs`, `justice.mjs`: distinct sites, titles, actual public funds and consequences. |
| Criminal world | Shared organization, property, market, incident and case modules: fictional persistent outcomes that use the same accounts, actors, time and knowledge as ordinary life. |
| Information and presentation | `information.mjs`, `scene-presence.mjs`, `scene-slot-templates.json`: current actual observations, reservations and authored placement. The source Godot player lives in [presentation/living](../presentation/living/README.md). |
| City diagram | `spatial-layout.mjs` and the source player's `city-map.mjs`: authored stable public shell and ward geometry, not a guess at precise actor position or metric travel cost. |
| Testing and evidence | Native tests and scenario reports in `reboot/`, living presentation tests, development map and the [release verification](release-consolidation.md). |

## Authoring contract: build a world from definitions

Each new variant should be expressible through a reusable definition/template, shared validator/execution path and asset binding. Generate or bind actual named entities and funded relationships, do not create duplicate sources of truth. Show at least one materially different ordinary variant via the same template. Every accepted system needs real deterministic scenario evidence, correct accounting, actual actor/time eligibility and save/reload.

The presentation is observational. It must not invent economic outcomes, pose unknown private facts as player knowledge, or create people at a location without actual presence records. A model or art anchor represents the recorded state illustratively.

The original browser prototype is historical; read current launch instructions in the root README.
