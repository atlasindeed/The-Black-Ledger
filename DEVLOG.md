# Development log

## December 29, 2026 — Development closed

**Development closed — December 29, 2026.** This experiment did not provide the results we were looking for, and we will be pursuing a different path. The existing source and development history remain available as a record of the experiment.

## Contextual browsing in the etched view

[Native relief gallery and replay](presentation/living/evidence/relief-pass/README.md). A live quote can stage the clerk, customer and supported goods. Looking at the registered tavern and selecting a market visitor preserve the full save. The optional plate turn uses the previous native viewport. No simulation rule or save migration changed.

## December 25 — Consolidated living-world source

- The active runtime and its full-world startup are synchronized with the source Godot client. 285 native ordinary checks, 22 combined focused checks, five map checks, actual Linux headless Godot replays, and a verified prepared public art archive.
- Both extended audits passed: ordinary 200 years and full-world 100 years (all 101 annual checkpoints and exact year-50 save/reload). Economic churn remains unresolved.
- Seven actual scene bindings, one continuous life, 64-shell public diagram, expanded fictional market, property, organizational and institutional consequences. See [release verification](docs/release-consolidation.md) and [Current status](docs/development-status.md).

## Earlier public history (historical baselines)

# Public snapshot note

Earlier entries describe internal development and retained private history. Historical review numbers and source pins are not public issue/commit references. Public repository history begins with this snapshot. The native test command can reproduce the present source baseline.

<div align="center">

<img src="docs/banner.svg" alt="The Black Ledger" width="100%"/>

[Home](README.md) · [Roadmap](ROADMAP.md) · [Handbook](AGENTS.md) · [Journal](DEVLOG.md)

</div>

---

# Development log

**Current baseline:** PR #41 merged into main `d177ec753bdf4d471145d83a21bd319ee3b2cfb4`, 154/154 native tests and generated tracker verified. Redundant PRs #25, #29–39 and issues #26–40 closed; bugs #42–44 open. For current work, see [queue](docs/development-status.md#current-queue). Entries below are historical records of their respective snapshots.

## Bootstrap
- PR #1: build/01-a-nobody, initial browser prototype. Four inline smoke checks passed; full Node suite and browser verification pending as of original implementation report.
- ROADMAP.md: proposed M00–M10 gates.
- AGENTS.md: coordination and handoff rules.
- Next: M00-01 verify PR #1; then CI and save/invariant validation.

## Entry template
Date / agent / task ID / status / branch / base and head SHA / PR / changes / test commands and results / limitations / decisions / next action.

## Documentation design pass
- Added branded masthead, release deck and architecture graphics; unified navigation across core documents.
- Documentation only; no gameplay status advanced. GitHub rendering not yet visually verified.

## 2026-12-22 — R00 rebaseline
- PR #1 merged into main, merge SHA 05662e174e2fd54dc27c341b1274a0c5f61b30f7; owner authorized. 66 commits integrated.
- Strict boolean availability fixed (19ee36f). Seven existing test suites executed in a JS compatibility harness: 57,034 assertion evaluations passed. Native Actions run 51238244051 failed; job logs unavailable (404), steps empty. Browser smoke not performed.
- New architecture: docs/simulation-reorientation.md, R00–R08. Existing hardcoded crews and enterprises are migration scaffolding. Class, audience reputation, institutional power, liabilities and irreversible failure mandatory.
- Next: diagnose CI, browser smoke, then R01 stable entity/asset contracts. Visual dashboards remain historical pending regeneration.

## 2026-12-22 — Entity and economy consolidation
PR #2: identity/assets/obligations, knowledge/social/agreement/family/cast foundations, cohorts, facilities, projects, transport, delivered trade, procurement, workforce production, campaign seed, 198 commodities and dated jurisdictional laws. Compatibility tests recorded in individual commits; native CI/browser unresolved. One-year audit exposed external inflow and history growth. Approved future design consolidated in docs/economic-architecture.md. Owner explicitly authorized merge to main.

## 2026-12-23 — Overnight R08 review candidates

Status: **Review**, not integrated; 19 draft PRs opened, main remains at `288aad77e0f208092cb85d7fffe8c0121532a9f5`. No main merge, manual hosted CI dispatch or Codex delegation. All proposed files were read back at their remote commits and compared with native-tested local candidates. The combined local test suite passed 87/87 (`node --test *.test.cjs`, Node 24.24.0); original main had 26/27 test files passing, stale commodity assertion. Actual browser/Windows testing pending.

| Task branch | Draft PR | Head | Review base |
|---|---|---|---|
| R08-01-save-reliability | private review #4 | `8e5f00e46a6b` | main |
| R08-02-transport-performance | private review #5 | `b4616d4355d5` | main |
| R08-03-economic-regression | private review #6 | `305a6dccf8f3` | main |
| R08-04-portable-backup | private review #8 | `fe22d22a57e2` | R08-01-save-reliability |
| R08-05-commodity-atomic | private review #7 | `36a30e7a44f3` | main |
| R08-06-seeded-ui | private review #11 | `5af3bb9784bb` | R08-04-portable-backup |
| R08-07-city-metrics | private review #9 | `24e193a49f5c` | main |
| R08-08-primary-compression | private review #15 | `189e2b87c25c` | R08-06-seeded-ui |
| R08-09-financial-atomic | private review #10 | `87a5bdf60737` | main |
| R08-10-strategy-audit | private review #12 | `9bbb0e7bb891` | main |
| R08-11-regional-offers | private review #13 | `ec2c8bf130f0` | main |
| R08-12-funded-region-planner | private review #14 | `1e004d1a9970` | main |
| R08-13-budget-replay | private review #22 | `47c2f2c7b65a` | R08-11-regional-offers |
| R08-14-history-archive | private review #16 | `68160cad4f2b` | main |
| R08-15-archive-storage | private review #19 | `67d494068463` | R08-14-history-archive |
| R08-16-recent-ledger | private review #17 | `f8db96dc2542` | main |
| R08-17-relationship-lookup | private review #18 | `a147e10d0e1c` | main |
| R08-18-market-save-validation | private review #20 | `6ae753c1caed` | main |
| R08-19-social-repayment | private review #21 | `db10fe00542c` | main |

- Transport candidate: unprofiled seeded 365-day runs 17,583/14,761 ms → 986/1,448 ms, byte-identical state hash `3658be78bc213799d1b729f183a52b2643fd4549b65cd8377cf3db031ff125de` and total 55,222d. Results environment-specific.
- Ten-year diagnostic: all annual validators passed, daily conservation 55,222d including external balance; domestic money grew to 4,230,039d (76.6×). Regional tools are diagnostic prototypes, not a funded live market or proof of balanced prices.
- Save stack (#4 → #8 → #11 → #15): browser verification and disposable storage/abort/import tests required before release. Archive experiment (#16 → #19) reconstructs every row exactly and remains detached from live storage; no pruning or bounded-memory claim. Regional replay #22 depends on both #13 and #14; wait for both prerequisites before isolated integration.
- Next: review independently applicable correctness and performance candidates, validate save behavior in a real disposable browser, then decide explicit funded regional settlement and archival retention. No milestone certified for a 200-year campaign. Keep originals and never merge main without Atlas approval.

## 2026-12-23 — Owner-authorized consolidation
All 20 PRs #4–#23 merged into main, including stacked candidates retargeted after prerequisites. Final merge SHA 0ab5f67591568e433cf43cfdba402721d139f7c8. Overnight 87/87 result is pre-integration evidence; fresh integrated tests and browser QA remain pending. Governance and draft legal documents added under Atlas Indeed. Public visibility unchanged; legal and security audit gates remain open.

## 2026-12-23 — Canonical roadmap consolidation
Owner directed a single full-scope roadmap. R00–R08 retained for task traceability; historical M-series removed from active planning. Economic activation folded into existing gates. README and handbook point to canonical roadmap. Documentation-only; no gate advanced and no runtime tests claimed. Legacy graphics no longer linked as active roadmap views.

## 2026-12-23 — Evidence-based tracker migration
Expanded registry to 62 stable capability records aligned with R00–R08; 34 partial, 28 planned, no accepted capabilities or gates claimed. Existing scope weights retained, new weights provisional; no percentage of total effort claimed. Split implementation, verification and blockers; archive and regional diagnostic progress recognized without claiming live activation. Generated ledger, atlas compatibility view, release acceptance and detailed matrix from one registry. Local Node CLI execution and browser rendering remain pending; generator function executed to produce committed outputs. Reference: GitHub Projects best practices and insights (multiple views, structured fields, burn-up). No gameplay changes.

## 2026-12-23 — R00-WBS-01 architecture inventory
Issue #26. Inspected five runtime files; mapped 129 source anchors across 32 of 62 capabilities. Added initial inventory and decomposition contract with five pilot acceptance packages. Remaining 30 capabilities have no anchors in this initial pass, not necessarily absent. No maturity promotions, runtime edits or tests. Next: complete file/test inventory and reconcile behavioral deliverables.

## 2026-12-23 — R00-WBS-01 behavioral pilot
Added 17 behavioral deliverables (14 source-inspected functional candidates, 3 planned regional requirements), explicit acceptance contracts and extraction dependencies. No execution verification or runtime changes. Code search returned empty; complete tree/test inventory remains blocked on checkout or listing access. PR #27 updated; main unchanged.

## 2026-12-23 — Finance extraction pilot
Extracted finance.js with injected entity resolver; preserved simulation exports, browser script ordering and save schema. Native Node 22.16.0 on supplied ZIP: 87/87 before and after. 365-day shelter replay with loan and partial repayment, original and seeded: conserved 55222d; SHA-256 unchanged respectively 60b7a6c4107dcf4a55f70bf890c2b423661e463a76d3035a361b511ec3e6ace5 and 11b2e214b4a816e9f1e836230bb04afa1897397a294d131c095ade49486d7c0b. Same transformation applied to remote branch; remote bytes not independently compared to local. Browser/Windows not executed. Main untouched. Remaining inventory line offsets may be stale; symbols authoritative.

## 2026-12-23 — Entity and asset extraction
Extracted entities.js; preserved API and save schema. Supplied main ZIP with entity extraction alone: Node 22.16.0 87/87 tests, 365-day fresh replay SHA-256 unchanged (5545c303eb49143d8aa27f26ac98c2bbe497d77bc4e1c06fa64c00ff8f63b86f). Equivalent extraction applied to architecture branch on top of finance; combined remote tree not executed. Browser load order updated, browser/Windows execution pending. Updated 26 source anchors; no maturity promotions. Main unchanged.

## 2026-12-23 — Social domain extraction
Extracted knowledge, attitudes, social class and audience standing into social.js with injected entity resolution. Updated browser entry and save smoke fixture, and 22 inventory anchors. Syntax checks passed for module and composition root. Integrated regression and browser execution pending; no maturity promotions. Main unchanged.

## 2026-12-23 — Agreement domain extraction
Extracted agreements.js with injected entity, asset and financial operations; retained atomic trial-state acceptance. Browser load order updated. 10 inventory anchors relocated. Syntax checks passed; integrated runtime and browser regression pending. No maturity promotion; main unchanged.

## 2026-12-23 — Combined extraction verification
Reconstructed all four domain extractions together against owner-supplied main ZIP. Node v22.16.0: node --test *.test.cjs, 87/87 passed, 44 files, 1941.9 ms. Independently loaded actual remote simulation and dependencies through a CommonJS-compatible JS harness; 365 shelter actions completed at day 365, total 55222d. Full native suite was run on reconstructed snapshot, not byte-verified remote checkout. Browser and Windows pending. No maturity promotion; main unchanged.

## 2026-12-23 — Transport extraction
Extracted transport.js including delivered trade and procurement, leaving campaign initialization in simulation. Actual remote pre-extraction source and proposed post-extraction source loaded in isolated CommonJS-compatible JS harnesses: original and seeded 365-day replay serialized states exactly equal (4575677 and 5597052 characters); both total 55222d; initial seeded 0→7 route identical. 2 inventory anchors relocated. Full native suite and browser/Windows pending for this extraction. No maturity promotion; main unchanged.

## 2026-12-23 — Infrastructure extraction
Extracted infrastructure.js with facilities, maintenance and capital projects. Actual remote source before and proposed source after extraction executed in isolated CommonJS-compatible harnesses; both original and seeded 365-day serialized states identical (4575677 and 5597052 characters), total 55222d. 22 inventory anchors relocated. Full native suite and browser/Windows pending for latest extraction. No maturity promotion; main unchanged.

## 2026-12-23 — Economic domain decomposition
Extracted commodities.js, markets.js and regional.js. Daily market orchestration and enterprise expenses remain in simulation. Actual remote pre-extraction and proposed post-extraction source produced exactly equal original and seeded 365-day serialized states (4575677 and 5597052 characters), total 55222d. 34 source anchors relocated. Full native suite and browser/Windows pending. No maturity promotion; main unchanged.

## 2026-12-23 — Enterprise and workforce extraction
Extracted enterprises.js and workforce.js. Actual remote pre-extraction and proposed post-extraction source produced exactly equal original and seeded 365-day serialized states (4575677 and 5597052 characters), total 55222d. 20 source anchors relocated. Full native suite and browser/Windows pending. No maturity promotion; main unchanged.

## 2026-12-23 — Population and law extraction
Extracted population.js and law.js. Actual remote pre-extraction and proposed post-extraction source produced exactly equal original and seeded 365-day serialized states with character generation, promotion and dated legislation (4707703 and 5738630 characters), total 55222d; family, cast and law validation true. 34 source anchors relocated. Full native suite and browser/Windows pending. No maturity promotion; main unchanged.

## 2026-12-23 — R00-WBS-02 Foundation acceptance reconciliation
Issue #28, stacked on #27 at cb3c42e98f52821be3916493cf7d07001d1efb2c. 51/441 requirements reconciled, 46 native-verified, two explicit acceptance failures, two planned and one real-browser gate unassessed. Stable IDs and provisional scope weights retained; source pins and test commands recorded on leaves. Native baseline 87/87; candidate 101/101; generated outputs deterministic. No runtime/save-schema changes, no hosted CI run or real browser proof. See [QA record](docs/qa/R00-WBS-02-foundation-qa.md). Next: Social simulation acceptance and traceability.

## 2026-12-23 — R00-WBS-03 Social simulation acceptance reconciliation
Issue #30; stacked on #29 at e38e41eb96e72666c4d5b493af5dbfa663bae6bb. 54 Social simulation acceptance contracts reconciled, 38 native-verified, 16 outstanding. Total coverage 105/441 contracts, 84 native verified. 13 focused tests added, combined native 114/114, deterministic tracker check passed. No runtime, schema or hosted CI changes; actual browser remains outstanding. [QA record](docs/qa/R00-WBS-03-social-qa.md). Next: Economy.

## 2026-12-23 — R00-WBS-04 Economy acceptance reconciliation
Issue #32; stacked on #31 at 354a389e48687a6695a0ce1e1e4a4aa630af37c8. 98 Economy acceptance contracts reconciled, 71 native-verified, 26 open/partial, one known failure duplicating the Foundation terminal-cutoff gap. Total 203/441 contracts, 155 native-verified. Twelve focused tests added; combined 126/126 native, deterministic tracker check passed. Scope overlap explicitly identified, all IDs/weights retained pending review. No runtime or save schema changes, no hosted CI, actual browser pending. [QA record](docs/qa/R00-WBS-04-economy-qa.md). Next: Crime and institutions.

## 2026-12-23 — R00-WBS-05 Crime and institutions acceptance reconciliation
Issue #34; stacked on #33 at 76a526b6d507dc0a9ef5ffaf41178d729cea7bf7. 61 acceptance contracts reconciled, 27 native verified, 33 open/partial and one failed leaf duplicating cutoff defect. Total 264/441 reconciled, 182 native-verified. Six native tests added; 132/132, deterministic tracker check passed. No runtime, save schema or hosted CI changes, actual browser outstanding. [QA record](docs/qa/R00-WBS-05-institutions-qa.md). Next World/population.

## 2026-12-23 — R00-WBS-06 World and population acceptance reconciliation
Issue #36; stacked on #35 at 4e7a0333f3247ffc780fd687f0007391e92a3e03. 111 acceptance contracts reconciled, 79 native verified, 30 remaining and two failed leaves referencing previously recorded cutoff and tier-event defects. Total 375/441 acceptance contracts, 261 native-verified. Ten new native tests; 142/142, deterministic tracker check. Ten-year native diagnostic exact earlier save and conserved total, not funded economy or 200-year acceptance. No runtime/schema changes or hosted CI, actual browser outstanding. [QA record](docs/qa/R00-WBS-06-world-qa.md). Next Product/delivery.

## 2026-12-23 — R00-WBS-07 Product/delivery reconciliation
Issue #38; stacked on #37 at c6a4bd0740965aa2a4ac2997ee5fa43cc742351e. Final 66 requirements reconciled, 40 native/contract passes, 25 open, one new failed occupancy styling contract. Total 441/441 acceptance contracts, 301 verified, 133 open, seven failed leaves across three bugs. 153/153 native tests, generated consistency, SVG rasterized/inspected. All IDs, ordering and existing weights preserved; parent labels now divide by full provisional scope. No actual browser or hosted CI, no runtime or save-schema changes. [QA](docs/qa/R00-WBS-07-delivery-qa.md). Next integration review preserving newer main contributor docs and privacy decision.

## 2026-12-23 — R00-WBS-08 integrated review candidate
Issue #40; review-only integration of latest main e9bf73c and stack ending #39 bcb9715. Latest main contributor/license files retained exactly, stale governance removed, README tracker documentation reconciled. 441/441 contracts, 303 recorded native/documentation passes, 131 open, seven failed leaves across three defects. Native 154/154 and generator deterministic; no browser, hosted CI or legal/release approval claim. All IDs and provisional scope units preserved; reviewed scope overlap and full-denominator V labels. [Integration and next work](docs/R00-WBS-08-integrated-review.md). No main merge or visibility change.

## 2026-12-23 — R00-03 contributor-ready layout

Issue #45. Based on exact main `d177ec7`; no feature or save schema changes. Root reduced from 80 files to 9; 20 runtime modules moved into `src/simulation`, `src/world`, `src/persistence`; original browser script split in execution order into `src/ui` and CSS externalized. Node and browser paths, test imports and requirement evidence anchors updated. 52 original test files moved into `tests`; one real browser-script-order native VM regression added. Historical QA and discovery records separated into `docs/qa` and `docs/history`. README gives a short start path; AGENTS directs issue-specific reading; current generated queue includes #42–44; roadmap preserves long-term scope. `npm test` is dependency-free and runs the native suite plus tracker freshness; `npm run tracker` regenerates charts.

Native comparison: AST equality for all 20 runtime modules and concatenated original/split UI script, CSS non-whitespace equality; exported simulation API and six 365-day replay serialized states exactly equal (original/seeded across three backgrounds, conserved total 55,222d). Native full suite and tracker check passed; browser-native VM boot verified, not an actual browser or Windows test. All 441 IDs, weights and evidence outcomes preserved. Hosted CI remains blocked. No merge without Atlas approval.

## 2026-12-23 — Terminal campaign command gate (#42)

The regression initially failed on travel after cutoff. Guarded existing player commands, personal transport purchases and action availability; disabled terminal player controls, kept terminal UI rendering from assigning addresses, and preserved read-only views/save access. Internal domain primitives remain available for the final daily settlement; no save schema change. Terminal native save/reload and actual UI functions in VM preserve final state exactly; valid pre-cutoff travel and journey pass. Implementation pin c022c9fc337c5592296d1d2dbe7c489ccc8024d5; 157/157 native tests. Real browser and hosted CI unverified. Next: #43 detailed tier workload.

## 2026-12-23 — Tier-aware NPC scheduling (#43)

Both focused tests failed before fix. Active adults receive daily autonomous turns; active contacts receive daily event evaluation, background contacts monthly (positive day divisible by 30), archives never. Detailed NPC peer selection excludes background/archive and direct inactive autonomous calls leave state unchanged. Explicit player contact with background people remains possible; archived people cannot enter direct social actions. No save migration or loss of genealogy/history. Instrumented 300 background people: zero detailed lookups for days 1–29, 300 at day 30 versus former 9,000 across 30 daily scans; ordinary tier checks remain bounded scans. Promotion restores daily eligibility. Code pin fcaf1b8f0cf8a53b5e33c3414d5a1a84b8d11c91; native 160/160. Next #44 map occupancy.

## 2026-12-23 — Occupancy map rendering (#44)

Reproduced actual renderer mismatch before fix. Polygon fill now uses existing mode-aware parcelColor; occupancy green/ochre renders at full opacity, land-use colors and vacancy opacity preserved, metric overlays use neutral parcel fill so district values remain visually distinct. Native VM verifies every parcel and selection in each applicable mode. Implementation pin 5dcef3786b0e043bbffd83bba3704466e20c87b6; native 161/161 and regenerated tracker. Real browser remains pending. Next: isolated save/load/backup/archive browser QA, then funded regional settlement.

## 2026-12-23 — Opt-in live funded regional settlement (#50)

Connected named finite regional wallets and existing pure allocator to actual daily import/export/service orders with explicit opening endowments only, persisted same-day offers, atomic per-region receipts and save validation against opening balances. Old saves and default prototype remain unchanged. New test also captured a residual tier bug: named background household bread purchases were still daily; now share monthly scheduling, archives never buy. Three actual 365-day funded runs (0/1,000/10,000d per region) conserve totals 55,222/62,222/125,222d, end region balances 1/5/4d; the economy exhausts counterparties without replenishment. No arbitrary default or stability claim. Implementation pin 36495668517a38db616f24cff3bfab9f1da34aa0; 165 native tests; [QA](docs/qa/R04-01-funded-market-qa.md). Browser blocked (missing executable, localhost refused); no hosted CI. Next: bounded history retention and explicit regional replenishment design.

## 2026-12-23 — Experimental live session history retention (#52)

Manual opt-in compaction persists incremental ledger/event segments and verifies exact readback before trimming runtime prefixes. No destructive deletion, automatic compaction or save schema change. Save/export materialize complete history; unreadable segment prevents replacement, and load/new campaign cannot inherit old archive pointers. Native transaction and actual UI handler VM checks pass. 170/170 native tests; ten-year file-backed audit exact restored snapshot, full 56.242MB versus hot 3.805MB, 457,170/304,937 full ledger/events vs 3,756/2,505 hot. Other histories still grow; automatic cadence, cross-session storage retention, actual browser and 200-year gates open. Source pin c11edcda5431b2f60a4c140e1ce63a835e953007. [QA](docs/qa/R08-20-live-history-qa.md). Next: review combined foundation branch and then conserved regional replenishment/class-based demand.

## 2026-12-23 — Opt-in automatic history cadence (R08-20)

Approved foundation integration #54 merged at eaeb349; new work isolated from main. Automatic archive checkbox is off by default; after enabling, due writes happen after a completed player day, first at day 60, then no more than once every 30 days for that campaign. Manual compaction remains available; failed writes preserve history, unlock play and wait until the next interval instead of repeatedly retrying. No new save format or deletion. Native UI VM tests cover opt-in/out, 60/90-day cadence, failure and recovery; archive generation tests still verify atomic readback. 172/172 native tests, source pin 3fb6c6e388f19ad0d0919e6fbdaf32df79e1fe52. Actual browser, durable cross-session retention/pruning, other growing histories and 200-year endurance remain open. Next: funded household demand and regional replenishment.

## 2026-12-23 — Funded commodity-specific household market (R04-02)

New explicitly experimental game creation option combines seeded cohorts, authored provisional regional opening wallets (30 days of offered demand at base prices), and monthly affordable household baskets. Household payments purchase actual bread from local enterprise stock and coal/tea from named regional supply, with exact finite money/inventory settlement, daily offer reservations, unmet quantities and affordable price feedback. Saved version-1 extension validates outcomes and named regional receipts. Legacy fresh and seeded modes replay byte-for-byte after 365 days. Five focused tests and actual UI script VM verification; 177/177 native tests. Ten-year conserved audit: 138,922d total, 1,056d real household imports, but only 2d regional cash by year one, and zero solvent firms by year ten. At day 365 employers holds 137,525d while all firms together hold 16d. This is a circulation failure, not success. Source pin 1c2915b535ab3b40f1db151adb21b8011271e687. [QA](docs/qa/R04-02-household-market-qa.md). Next: bounded domestic commerce procurement against actual goods/services, then wider autonomous regional production/consumption; class-specific preferences and browser acceptance remain open.

## 2026-12-23 — Domestic commerce clearing (R04-01)

Funded profile only: abstract market/lodging receipts buy available services/freight/tools from real suppliers within cash and existing daily clearing cap, before residual returns to generic payroll pool. Physical stock and supplier sales settle exactly, with recorded cumulative turnover; no new grants or money. Native 180/180; both legacy one-year replays exact. Same ten-year funded campaign conserves 138,922d and restores exactly: day 365 firms' combined cash 16d → 71,204d and paid workers 0 → 20; day 3650 firm cash 0d → 48,980d, paid workers 0 → 10. Still only one firm with positive cash after ten years, regional wallet 566d, persistent concentration in generic employer and service accounts; not stable. Code pin 336757b404110644f854cc52016e8c737a080738. [QA](docs/qa/R04-01-commerce-clearing-qa.md). Next: explicit regional-side commerce/production and broader domestic demand/production, browser gate when available.

## 2026-12-23 — Contributor work claims and owner priority

The public issue board is the single claim register for contributors and Atlas-directed agents. Current reserved tracks: R04-01 regional circulation and R08-20 history runtime. Available scoped work: real browser QA, enterprise display regression, and service contract acceptance investigation. Claims require maintainer confirmation for contributors, avoid parallel overlapping implementations, and include handoff/blocker status. No runtime/save/schema or license/CLA changes. Native suite 180/180; hosted CI not retried.


## 2026-12-24 — current playable development preview

This snapshot brings the active terminal campaign, six representative supply chains, household livelihoods and funded circulation, physical attendance and observed notices, named management mandates, voluntary titles and updated development map to the public repository. The current terminal kernel has 81 passing ordinary tests and five map checks; the exact engine stack was also previously verified in a 200-year run. Long-run liquidity and universal 15-minute time remain development targets. The illustrated waterfront, modular people and live developer inspector are presented as development previews; no finished graphical campaign is claimed. Older browser experiments and historical documentation remain separate from the active Node.js build. Start with `npm start -- blackwater-new.json`.


## 2026-12-24 — contributor board reconciliation

Reconciled the open issues against the verified terminal baseline, retired the historical browser-only defect as superseded (not fixed), closed the scoped integrated campaign issue, reserved the universal 15-minute clock and persistent property/visual interface, and refreshed independent contributor challenges. The bounty index links to live issue status; claims remain voluntary and require maintainer confirmation. The latest engine acceptance remains 81/81 plus a 200-year run and five map checks; this is a documentation-only follow-up, not a new simulation feature.


## 2026-12-24 — Integrated quarter-hour and playable visual baseline

The verified baseline includes the universal quarter-hour clock, lawful earnings and funded provision/order corrections, and the shared civic course eligibility guard. 107/107 ordinary and full 200-year engine checks passed; all eleven canonical checkpoint hashes match the earlier accepted city after the civic fix. Five development-map checks pass. The coherent Godot source preview uses the accepted runtime and real player-facing saved-state replays. Windows standalone and graphical validation remain open. Regional employment/working-capital trials and the new footwear chain exposed further late-century liquidity and settlement problems; they remain separate experiments. Next: actual funded construction labor, industrial demand and household livelihoods, followed by movement/knowledge and enterprise management.


## Unified prototype checkpoint (release gate)

Current source supports an explicit unified fresh profile, preserving existing saves and legacy policy. Prior M31 gates: 508 ordinary, 35 connected, 34 standalone, five map. Native headless actual player replay and deterministic ledger/save checks pass. Public current source pin and final integrated validation must be recorded before promotion. No current graphical footage claim.

## Self-contained opening replays · 26 December 2026

Both npm replay commands now create disposable references. The graphical opening matched all 34 independent states and 24 terminal comparisons, ending at 06:00 on day three with 20d. The separate reception replay matched 25 actions, five annual registers and 17 quarterly samples. Tested on Linux with Node 24.22.3 and Godot 4.7.2 using software OpenGL. Windows remains unverified. [Commands and evidence handling](presentation/living/PROTOTYPE.md#reproduce-an-opening).

## Checked source and construction sequence · 26 December 2026

Local regression passed 513 engine, 36 connected-client, 44 anthology and five map checks. A development proof uses the existing earning and investment route in a disposable unified campaign. Marion Cordova and Adam Toth completed 40 paid days. The shell entered the registered map before Kit invested another 100d in a cloth firm there. [Measurements and commands](presentation/living/evidence/december-opening/README.md). The textile denomination test now cleans up its own disposable save.
