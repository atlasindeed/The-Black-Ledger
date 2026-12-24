# Where to work

[README](../README.md) · [Engineering workflow](../AGENTS.md) · [Current queue](development-status.md#current-queue)

The game is an offline static web app with a deterministic CommonJS-compatible simulation. There is no bundler, framework, package install, network service or generated runtime code. `index.html` loads ordinary scripts, in explicit dependency order.

| Area | Entry and responsibilities | Relevant tests |
|---|---|---|
| Campaign | [simulation.js](../src/simulation/simulation.js): shared action resolver, clock, initial state, module composition and daily scheduling | [foundation](../tests/foundation-acceptance.test.cjs), [campaign](../tests/simulation.long.test.cjs) |
| Economy | [simulation modules](../src/simulation): finance, agreements, markets, commodities, transport, regional trade, enterprises, workforce, [household demand](../src/simulation/household-market.js), [domestic clearing](../src/simulation/commerce-clearing.js) and infrastructure | [market](../tests/market-acceptance.test.cjs), [households](../tests/household-market.test.cjs), [clearing](../tests/commerce-clearing.test.cjs), [transport](../tests/transport-atomic.test.cjs), [finance](../tests/financial-atomic.test.cjs) |
| People and laws | [population](../src/simulation/population.js), [social](../src/simulation/social.js), [entities](../src/simulation/entities.js), [law](../src/simulation/law.js) | [social](../tests/social-acceptance.test.cjs), [world](../tests/world-acceptance.test.cjs), [institutions](../tests/institutions-acceptance.test.cjs) |
| City | [city.js](../src/world/city.js): canonical geography, parcels, addresses, district metrics | [city](../tests/city.test.cjs), [world](../tests/world-acceptance.test.cjs) |
| Browser | [index.html](../index.html), [UI](../src/ui): initial state, map, panels, save/backup handlers, app setup, stylesheet | [delivery](../tests/delivery-acceptance.test.cjs), [seeded creation](../tests/seeded-ui.test.cjs), [recent ledger](../tests/recent-ledger.test.cjs) |
| Persistence | [persistence modules](../src/persistence): save store, backup codec, detached and live session history archives | [save store](../tests/save-store.test.cjs), [backup](../tests/save-backup.test.cjs), [archive store](../tests/history-archive-store.test.cjs) |
| Tools | [tools](../tools): native audits, browser smoke pages, deterministic development tracker | [tracker](../tests/tracker-contract.test.cjs), [strategy](../tests/strategy-regression.test.cjs) |

## Test loop

- All checks: `npm test` (Node 22+; no dependencies installed).
- One suite: `node --test tests/delivery-acceptance.test.cjs` (substitute relevant filename).
- Regenerate ledger: `npm run tracker`.
- Browser: serve root via local HTTP; open [save smoke](../tools/browser-save-smoke.html) and [archive smoke](../tools/browser-archive-smoke.html). Use a disposable origin for gameplay smoke. Native fixtures do not certify real browser behavior. [Browser entry regression](../tests/browser-entry.test.cjs) checks real script order with an isolated VM and DOM double.
- Source ownership is independent of requirement hierarchy. Search the [work index](development-work-index.md) by stable ID. Update evidence for affected requirements, not every contract that happens to reference the same module.

## Records

`docs/qa/` retains historical task evidence; `docs/history/` contains earlier discovery/baselines. Their old paths and commands describe the snapshots at the time, not current entry points. [Binding simulation design](simulation-reorientation.md) and [economic design](economic-architecture.md) are active contracts. [DEVLOG](../DEVLOG.md) is chronological engineering history, not the live task list.

Historical source revision identifiers in the requirements inventory identify reviewed internal revisions. They are retained for truthful provenance, not links to public Git history. Verify the public snapshot by running the included tests and tracker check.
