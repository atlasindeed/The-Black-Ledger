# Source map

[Home](../README.md) · [Roadmap](../ROADMAP.md) · [Engineering handbook](../AGENTS.md)

The active game is the deterministic Node.js simulation in `reboot/`. The terminal client calls the same action resolver used by tests. No install step is required. The legacy browser entry point and `src/` experiments are historical; they are not the current playable campaign or interchangeable saves. The Godot development preview is a player-facing bridge to the same simulation, with a separate developer-only projection.

| Area | Source | Responsibility |
|---|---|---|
| Campaign | [game.mjs](../reboot/game.mjs), [clock.mjs](../reboot/clock.mjs), [action-time.mjs](../reboot/action-time.mjs) | Shared state, 96 quarter-hour daily units, settlement and ordinary commands |
| Persistence | [save.mjs](../reboot/save.mjs) | Atomic save file, compatibility upgrade and reload |
| People | [lives.mjs](../reboot/lives.mjs), [health.mjs](../reboot/health.mjs), [genealogy.mjs](../reboot/genealogy.mjs), [social.mjs](../reboot/social.mjs) | Family history, relationships, health, employment, education, death, succession |
| Economy | [market.mjs](../reboot/market.mjs), [commerce.mjs](../reboot/commerce.mjs), [industry.mjs](../reboot/industry.mjs), [ward-production.mjs](../reboot/ward-production.mjs) | Accounts, inventory, paid production, wages, market settlements |
| Enterprise | [careers.mjs](../reboot/careers.mjs), [operations.mjs](../reboot/operations.mjs), [property.mjs](../reboot/property.mjs), [delegation.mjs](../reboot/delegation.mjs) | Jobs, working-capital mandates, voluntary titles, investment, freight and construction |
| Institutions | [civic.mjs](../reboot/civic.mjs), [organizations.mjs](../reboot/organizations.mjs) | Public finances, careers, credit, organizations and authority |
| Travel and knowledge | [mobility.mjs](../reboot/mobility.mjs), [information.mjs](../reboot/information.mjs) | Actual district movement, named fares, observed commercial notices and scoped knowledge gates |
| Household support | [livelihoods.mjs](../reboot/livelihoods.mjs), [ward-production.mjs](../reboot/ward-production.mjs) | Named opening employment, household support and aggregate workplace records; [provisions](../reboot/provisions.mjs) tracks ordinary purchased bread |
| Interface | [play.mjs](../reboot/play.mjs), [guide.mjs](../reboot/guide.mjs), [story.mjs](../reboot/story.mjs) | Terminal interaction, dossiers, readable transactions and timelines |
| Verification | [test runner](../reboot/test-runner.mjs), [century audit](../reboot/century-audit.mjs) | Native tests and deterministic no-player evidence |

Run `npm test` for the ordinary suite and `npm run test:long` for extended regressions. Review source and actual scenario reports before expanding a capability. Keep the simulation independent of its eventual graphical client. The [checksummed Godot source preview](../presentation/release-preview/README.md) includes editable artwork and the exact verified runtime. Developer projections are not player-knowledge interfaces.
