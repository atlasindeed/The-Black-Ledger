# Source map

[Home](../README.md) · [Roadmap](../ROADMAP.md) · [Engineering handbook](../AGENTS.md)

The active game is the deterministic Node.js simulation in `reboot/`. The terminal client calls the same action resolver used by tests. No install step is required.

| Area | Source | Responsibility |
|---|---|---|
| Campaign | [game.mjs](../reboot/game.mjs), [clock.mjs](../reboot/clock.mjs) | Shared state, six daily blocks, settlement and ordinary commands |
| Persistence | [save.mjs](../reboot/save.mjs) | Atomic save file, compatibility upgrade and reload |
| People | [lives.mjs](../reboot/lives.mjs), [health.mjs](../reboot/health.mjs), [genealogy.mjs](../reboot/genealogy.mjs), [social.mjs](../reboot/social.mjs) | Family history, relationships, health, employment, education, death, succession |
| Economy | [market.mjs](../reboot/market.mjs), [commerce.mjs](../reboot/commerce.mjs), [industry.mjs](../reboot/industry.mjs), [ward-production.mjs](../reboot/ward-production.mjs) | Accounts, inventory, paid production, wages, market settlements |
| Enterprise | [careers.mjs](../reboot/careers.mjs), [operations.mjs](../reboot/operations.mjs), [property.mjs](../reboot/property.mjs) | Jobs, management, investment, freight and construction |
| Institutions | [civic.mjs](../reboot/civic.mjs), [organizations.mjs](../reboot/organizations.mjs) | Public finances, careers, credit, organizations and authority |
| Travel | [mobility.mjs](../reboot/mobility.mjs) | District movement, named fares, transport service, title shares |
| Interface | [play.mjs](../reboot/play.mjs), [guide.mjs](../reboot/guide.mjs), [story.mjs](../reboot/story.mjs) | Terminal interaction, dossiers, readable transactions and timelines |
| Verification | [test runner](../reboot/test-runner.mjs), [century audit](../reboot/century-audit.mjs) | Native tests and deterministic no-player evidence |

Run `npm test` for the ordinary suite and `npm run test:long` for extended regressions. Review source and actual scenario reports before expanding a capability. Keep the simulation independent of its eventual graphical client.
