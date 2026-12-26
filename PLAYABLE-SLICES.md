# Blackwater: playable standalone slices

The seven games are self-contained **source prototypes**, not complete commercial games or a continuation of your main campaign save. They use the same actual engine and independently generate recorded cases and observations.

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

The browser versions support the original single-case gameplay; the more elaborate hearing, serial editorial, conviction, administration, comparative and cross-examination interfaces described below are native additions. All seven native clients save completion markers locally; the Missing Heir, Gazette and Penny browser clients use browser storage for their completion markers. Other browser clients do not claim persistent progress. Unfinished multi-edition or administration sessions live on the running local server. Retrospective outcomes and case answers are computed by that server. HTTP/API behavior is tested; interactive browser rendering has not been independently verified.

## The Missing Heir
The [native Godot probate desk](missing-heir/godot/README.md) now provides a reusable opened-evidence reader, pinned comparison, actual claim validation and locally persisted case progress. Launch with `npm run play:heir:godot` (Godot installed). The original browser game remains supported.

Find the actual legal recipient under the simulation's detailed or background succession rule. Inspect the estate's civil and relationship records, cash/debt inventory and exclusions. Submit the recipient, relationship, cash figure, and why a particular competing claimant does not prevail. The native desk also offers a full probate hearing when every actual rival can be resolved: inspect each competing claimant’s vital records and justify their exclusion independently before the whole verdict is accepted. The source is an actual settlement; a custodian is not represented as a legal beneficiary. This is a fictional law code, not historical legal advice. Real estate evidence is captured at transfer time; the present inventory is not assumed to be the old estate.

## The Gazette
The [native Godot newsroom](gazette/godot/README.md) composes a real front page from selected public records, with a lead headline and lower columns, limited space, actual editorial grading and saved progress. Launch with `npm run play:gazette:godot`.

A crowded weekly correspondence tray is drawn from real recorded city events. Choose a limited number of front-page stories, then publish. The game measures editorial judgment via an explicit fictional rubric: the recorded category's public-interest base, plus related public developments over the next 13 weeks (up to six). The game does not claim to know actual historical readers' opinions or make the newspaper influence subsequent city events. Newer consequences are held back until publication. The native desk also offers a connected three-edition run across consecutive real crowded weeks: cite a previously printed story, verify its connection by shared recorded person or firm, reserve a later page slot to correct an unsupported connection, and revisit actual follow-up records as the archive cutoff advances. Full thirteen-week hindsight opens only after all three editions are printed.

## The Last Train
The [native Godot dispatch office](last-train/godot/README.md) displays each worker’s actual daily budget as a time-allocation bar, journey options and real remaining boardings. Launch with `npm run play:dispatch:godot`.

Static dispatch from actual weekday snapshots: current remaining omnibus capacity, real named workplace/home locations, real fare affordability and the common 96-unit daily budget. Allocate one day's walking/omnibus round trips and missed work. The optimal grade maximizes completed shifts, then reduces travel time and fare spending. After submission, the native comparative sheet shows the actual workers’ plan and a sealed feasible benchmark side by side, including constraints, fares and time budgets. This does not control NPC schedules or invent railway services. [Dispatch details](last-train/README.md).

## The Oracle of Blackwater
The [native Godot statistical office](oracle/godot/README.md) charts actual dated historical measurements and reveals the next quarter only after six predictions are committed. Launch with `npm run play:oracle:godot`.

Forecast six real economic and population measurements using historical quarter-by-quarter trends. The actual next simulated quarter is revealed only after submitting all predictions. Optional conviction mode allocates twelve nonmonetary evidence points across six predictions, with incorrect high-conviction answers carrying a larger score penalty. The basic game remains available. The default three-year run yields eight rounds, and a longer archive allows a five-year historical period. [Forecast details](oracle/README.md).

## The Poorhouse
The [native Godot relief board](poorhouse/godot/README.md) provides actual application dossiers, a finite allocation bar and genuine paired two-week outcomes. Launch with `npm run play:poorhouse:godot`.

Allocate actual municipal relief from a bounded discretionary envelope. Real dated household applications, current means and actual maximum awards, money-conserving shared grant settlement, and two subsequent weeks compared against an unchanged branch. Optional administration carries the actual funded city across three successive two-week reviews, resourcing new dossiers and live treasury from the continuing world and comparing a parallel ordinary no-extra-award history. [Relief guide](poorhouse/README.md).

## The Auctioneer
The [native Godot appraisal office](auctioneer/godot/README.md) combines actual firm dossiers, named staff and four-week charts with sealed thirteen-week return grading. Launch with `npm run play:auctioneer:godot`.

Estimate a real firm’s next 13 weeks of whole-firm distributions using its four prior weekly statements, current property, stock, cash and named employees. Actual later accounting reveals the answer. This is a return appraisal, not a sale or title-price benchmark. [Appraisal guide](auctioneer/README.md).

The native comparative desk additionally compares three simultaneous businesses on the same four historical accounting weeks and thirteen-week future window. Record each estimate before committing, then compare actual distributions and implied order including ties. The underlying city is untouched.

## A Penny for Your Thoughts
The [native Godot civil index](penny/godot/README.md) provides three genuine evidence fragments, selected and pinned candidate dossiers, and actual identity validation. Launch using `npm run play:penny:godot`.

Recover an anonymized life from actual dated work, family, education and support records. Each case has three distinct fragments, plausible alternative residents and one uniquely corroborated identity. Optional cross-examination requires three distinct actual biographical index citations and a contradictory clue for every surviving alternative; no partial sealed answer is disclosed. No unrecorded motivations are asserted. [Deduction guide](penny/README.md).

## Shared engine
The games project actual evidence with stable IDs, source and as-of week, and explicit public, dossier-only or sealed visibility. The shared engine determines recorded outcomes. Most games observe an independently advancing timeline; the Poorhouse instead applies ordinary funded awards to a cloned city and compares the real consequent history against a continuing no-extra-award control. Neither approach fabricates residents, creates money outside the shared ledger or edits the main campaign save. There is no public deployment or external hosted validator. The ordinary local server keeps sealed answers out of the game client until valid submission.

Run `npm run test:launcher` to verify the seven native and web launch routes, `npm run test:slices` for the scoped engine-backed game/API checks, and the individual `npm run test:<id>:godot` commands for native interaction proofs (for example `npm run test:oracle:godot`). [M16 native evidence](reboot/evidence/anthology-m16/README.md) and [shared development status](docs/development-status.md) identify the accepted scope and revision-specific checks. The anthology has genuine native desktop 1280×800 screenshots and replay proofs for all seven games; source-client proofs do not establish a packaged Windows release or browser visualization check. Consult the repository license and contributor agreement for source use.

## Shared native presentation

All seven Godot clients share the same serif, square-rule ledger theme with distinct institutional accents. Probate, relief, appraisal and identity comparison use the same opened-evidence paper component. The probate, civil-deduction, newsroom, appraisal and relief clients also share the case browser: search disclosed captions, filter completion, keep an active dossier or draft while filtering, and open a single exact result with Enter. Canonical source assets are distributed as verified identical script copies; use `npm run sync:native-assets` after editing and `npm run test:native-assets` to check. Actual instantiated 1280×800 layout checks identify and reject control overflow outside the viewport (scroll content is intentionally excluded). Headless layout proofs are not desktop screenshot review.

M14 refines the Gazette's editorial desk, Poorhouse's live appropriation display and Auctioneer's comparative ledger. All three retain actual evidence, sealed outcomes and save progression; [current native proofs](reboot/evidence/anthology-m14/README.md) exercise the exact transit-enabled integration source.

M15 improves the probate drawer and finite dispatch presentation: actual document filters, retained pinned records and next-unread navigation, current capacity and remaining time, missed-worker filters and sealed post-assessment comparison. [Native proof](reboot/evidence/anthology-m15/README.md).

M16 improves actual forecast and biography-deduction navigation and scoring feedback, including first/next unresolved, direct metric or clue selection and replay/reset. Sealed results remain inaccessible until ordinary submission. [Native interaction evidence](reboot/evidence/anthology-m16/README.md).

M17 reconciles the observed native desktop defects: retained actual final Gazette issued page and correction; bounded chart endpoints and exact whole numbers; real Poorhouse completed outcomes. [Actual before/after images and verification](reboot/evidence/anthology-m17-desktop/README.md).
