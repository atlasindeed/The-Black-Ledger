# Blackwater: playable standalone slices

Seven standalone games explore different parts of Blackwater’s history. Each creates its own local archive from the shared engine.

## Launch any game

Install Node.js 22+ and, for the native experience, Godot 4.8 on PATH (or set the `GODOT` environment variable to its executable). No additional JavaScript packages are required. From the repository or complete seven-game source package root:

```sh
npm run play:games
```

Choose a numbered game and either `godot` (native source client) or `web` (local browser). The same launcher also works without the interactive menu:

```sh
npm run play:games -- --list
npm run play:games -- oracle godot
npm run play:games -- oracle web
```

The browser version prints its local URL; open it in your browser. The native launcher creates and closes its own loopback server. Archive preparation simulates the city and can take a few minutes; the common native launcher now checks for Godot 4.8+ before generating a history. To try a different seed and archive length, use `npm run play:games -- <id> <godot|web> <seed> <length>`; for example `npm run play:games -- oracle godot 1851 12`.

| Game ID | Default archive length | Web URL |
|---|---:|---|
| `heir` | 104 weeks | [127.0.0.1:8765](http://127.0.0.1:8765) |
| `gazette` | 104 weeks | [127.0.0.1:8766](http://127.0.0.1:8766) |
| `dispatch` | 28 days | [127.0.0.1:8767](http://127.0.0.1:8767) |
| `oracle` | 12 quarters | [127.0.0.1:8768](http://127.0.0.1:8768) |
| `poorhouse` | 40 weeks | [127.0.0.1:8769](http://127.0.0.1:8769) |
| `auctioneer` | 65 weeks | [127.0.0.1:8770](http://127.0.0.1:8770) |
| `penny` | 104 weeks | [127.0.0.1:8771](http://127.0.0.1:8771) |

The browser versions support the original single-case gameplay; the more elaborate hearing, serial editorial, conviction, administration, comparative and cross-examination interfaces described below are native additions. All seven native clients save completion markers locally; the Missing Heir, Gazette and Penny browser clients use browser storage for their completion markers. The other browser clients keep progress in the active session. Unfinished multi-edition or administration sessions live on the running local server. Retrospective outcomes and case answers are computed by that server. HTTP/API behavior is tested; interactive browser rendering has not been independently verified.

## The Missing Heir
The [native Godot probate desk](missing-heir/godot/README.md) provides document reading, pinned comparisons, claim validation and saved progress. Launch with `npm run play:heir:godot` (Godot installed). The original browser game remains supported.

Find the lawful recipient under the simulation's detailed or background succession rule. Inspect the estate's civil and relationship records, cash/debt inventory and exclusions. Submit the recipient, relationship, cash figure, and why a particular competing claimant does not prevail. The native desk also offers a full probate hearing when every competing claimant can be resolved: inspect each competing claimant’s vital records and justify their exclusion independently before the whole verdict is accepted. Use the in-game law code and the estate ledger recorded at transfer. Custody and legal inheritance are distinct.

## The Gazette
The [native Godot newsroom](gazette/godot/README.md) composes a front page from public records, with a lead headline, lower columns, limited space, editorial grading and saved progress. Launch with `npm run play:gazette:godot`.

A crowded weekly correspondence tray is drawn from recorded city events. Choose a limited number of front-page stories, then publish. The score combines the story category’s public-interest value with up to six related developments over the next 13 weeks. The city’s timeline proceeds independently of publication. Newer consequences are held back until publication. The native desk also offers a connected three-edition run across consecutive busy weeks: cite a previously printed story, verify its connection by shared recorded person or firm, reserve a later page slot to correct an unsupported connection, and revisit follow-up records as the archive cutoff advances. Full thirteen-week hindsight opens only after all three editions are printed.

## The Last Train
The [native Godot dispatch office](last-train/godot/README.md) displays each worker’s daily time budget, journey options and remaining boardings. Launch with `npm run play:dispatch:godot`.

Plan dispatch from weekday snapshots: remaining omnibus capacity, named workplace and home locations, fare affordability and the 96-unit daily budget. Allocate one day's walking/omnibus round trips and missed work. The optimal grade maximizes completed shifts, then reduces travel time and fare spending. After submission, the native comparative sheet shows your plan and a feasible benchmark side by side, including constraints, fares and time budgets. The plan is scored against the recorded transport constraints. [Dispatch details](last-train/README.md).

## The Oracle of Blackwater
The [native Godot statistical office](oracle/godot/README.md) charts dated historical measurements and reveals the next quarter only after six predictions are committed. Launch with `npm run play:oracle:godot`.

Forecast six economic and population measurements using historical quarter-by-quarter trends. The next simulated quarter is revealed only after submitting all predictions. Optional conviction mode allocates twelve nonmonetary evidence points across six predictions, with incorrect high-conviction answers carrying a larger score penalty. The basic game remains available. The default three-year run yields eight rounds, and a longer archive allows a five-year historical period. [Forecast details](oracle/README.md).

## The Poorhouse
The [native Godot relief board](poorhouse/godot/README.md) provides application dossiers, a budget bar and paired two-week outcomes. Launch with `npm run play:poorhouse:godot`.

Allocate municipal relief from a limited budget. Consider household applications, means and maximum awards, then compare two weeks of outcomes against the original timeline. Optional administration carries the funded city across three successive two-week reviews, resourcing new dossiers and live treasury from the continuing world and comparing a parallel ordinary no-extra-award history. [Relief guide](poorhouse/README.md).

## The Auctioneer
The [native Godot appraisal office](auctioneer/godot/README.md) combines firm dossiers, named staff and four-week charts with sealed thirteen-week return grading. Launch with `npm run play:auctioneer:godot`.

Estimate a firm’s next 13 weeks of whole-firm distributions using its four prior weekly statements, current property, stock, cash and named employees. Later accounts reveal the owner distributions and the return-appraisal score. [Appraisal guide](auctioneer/README.md).

The native comparative desk additionally compares three simultaneous businesses on the same four historical accounting weeks and thirteen-week future window. Record each estimate before committing, then compare distributions and the resulting rankings, including ties.

## A Penny for Your Thoughts
The [native Godot civil index](penny/godot/README.md) provides three evidence fragments, selected and pinned candidate dossiers, and identity validation. Launch using `npm run play:penny:godot`.

Recover an anonymized life from dated work, family, education and support records. Each case has three distinct fragments, plausible alternative residents and one uniquely corroborated identity. Optional cross-examination requires three distinct biographical index citations and a contradictory clue for every surviving alternative; the complete proof is graded as a whole. [Deduction guide](penny/README.md).

## Shared engine
The games present evidence with stable IDs, source and as-of week, and explicit public, dossier-only or sealed visibility. The shared engine determines recorded outcomes. Most games observe an independently advancing timeline; the Poorhouse instead applies ordinary funded awards to a cloned city and compares the real consequent history against a continuing no-extra-award control. Both approaches use the shared ledger and separate local archive saves. The local server releases sealed answers after valid submissions.

Run `npm run test:launcher` to verify the seven native and web launch routes, `npm run test:slices` for the scoped engine-backed game/API checks, and the individual `npm run test:<id>:godot` commands for native interaction proofs (for example `npm run test:oracle:godot`). [M16 native evidence](reboot/evidence/anthology-m16/README.md) and [shared development status](docs/development-status.md) identify the accepted scope and revision-specific checks. The anthology has native desktop 1280×800 screenshots and replay proofs for all seven games. Windows packaging and browser visual testing remain open. Consult the repository license and contributor agreement for source use.

## Shared native presentation

All seven Godot clients share the same serif, square-rule ledger theme with distinct institutional accents. Probate, relief, appraisal and identity comparison use the same opened-evidence paper component. The probate, civil-deduction, newsroom, appraisal and relief clients also share the case browser: search disclosed captions, filter completion, keep an active dossier or draft while filtering, and open a single exact result with Enter. Canonical source assets are distributed as verified identical script copies; use `npm run sync:native-assets` after editing and `npm run test:native-assets` to check. 1280×800 layout checks identify and reject control overflow outside the viewport (scroll content is intentionally excluded). See the desktop gallery for visual review.

M14 refines the Gazette's editorial desk, Poorhouse's live appropriation display and Auctioneer's comparative ledger. All three retain actual evidence, sealed outcomes and save progression; [current native proofs](reboot/evidence/anthology-m14/README.md) exercise the exact transit-enabled integration source.

M15 improves the probate drawer and finite dispatch presentation: actual document filters, retained pinned records and next-unread navigation, current capacity and remaining time, missed-worker filters and sealed post-assessment comparison. [Native proof](reboot/evidence/anthology-m15/README.md).

M16 improves actual forecast and biography-deduction navigation and scoring feedback, including first/next unresolved, direct metric or clue selection and replay/reset. Sealed results remain inaccessible until ordinary submission. [Native interaction evidence](reboot/evidence/anthology-m16/README.md).

M17 reconciles the observed native desktop defects: retained actual final Gazette issued page and correction; bounded chart endpoints and exact whole numbers; real Poorhouse completed outcomes. [Actual before/after images and verification](reboot/evidence/anthology-m17-desktop/README.md).
