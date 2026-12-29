<div align="center">

# THE BLACK LEDGER

**A Victorian crime and dynasty sandbox**

*Begin with sixpence. Leave behind a dynasty.*

[Play locally](#play-locally) · [What you can do](#what-you-can-do) · [Development](#development) · [Contribution status](CONTRIBUTING.md)

![Status: development closed](https://img.shields.io/badge/status-development%20closed-777777) ![Runtime: Node%2022%2B](https://img.shields.io/badge/runtime-Node%2022%2B-63a69a) ![Mode: singleplayer](https://img.shields.io/badge/mode-singleplayer-34443c)

</div>

**Development closed — December 29, 2026.** This experiment did not provide the results we were looking for, and we will be pursuing a different path. The existing source and development history remain available as a record of the experiment.

## Blackwater

The Black Ledger is a single-player Victorian crime RPG built around an independently evolving city. Begin as a young resident and build a life across generations. Residents have families, work, preferences, money, goods, homes and competing obligations; their lives continue whether or not you intervene.

The game is driven through contextual menus, a personal Daybook and the city map. The same world tracks economic conditions, legal consequences, limited knowledge and the passage of time. Wealth and businesses can change hands; family members can continue a legacy. Criminal and lawful life share the same rules and institutions.

## Play locally

Requires Python 3, Node.js 22 or later and Godot 4.8 for the native source client.

- **Windows:** after cloning the complete source, open PLAY-PROTOTYPE.cmd.
- **Linux:** run bash PLAY-PROTOTYPE.sh.
- **Terminal:** node reboot/play.mjs --prototype blackwater-new.json creates a new unified profile. Resume the same save with node reboot/play.mjs blackwater-new.json. Run npm start for the separate full-world profile.

The native launcher restores the asset pack and creates or resumes your local save. Open the Daybook or city map to choose your next activity. The source release requires the installed tools above. See [native source instructions](presentation/living/README.md).

**Economic simulation preview:** Create the current integrated v3 campaign with `node reboot/prototype-launch.mjs blackwater-experimental.json 1851 --integrated-experimental`. Open that same save in the native client with `node presentation/living/launch.mjs --life-save /absolute/path/blackwater-experimental.json`. See the [campaign experiments](reboot/README.md#select-additional-experiments) and [simulation evidence](reboot/simulation-integrations-report.md).

For the experimental etched view, run `node presentation/living/launch.mjs --relief`. Browse people, inspect local counters and visit an observed frontage from the same save. Add `--reduced-motion` to skip plate turns. [Native relief gallery and replay](presentation/living/evidence/relief-pass/README.md).

[Follow two lives for seven days](presentation/living/evidence/first-week/README.md). Kit can take a regular post or make ends meet on casual shifts. Review a Street Book choice and see how a single decision can put next week’s rent at risk. [Follow the regular-post week](presentation/living/SEVEN-DAYS.md) with the new reservation shortcut.

## What you can do

- Find work, earn wages, rent a room and make a living.
- Explore the city, discover businesses and travel between districts.
- Build relationships, raise a family and pursue wealth through property, business or a new career.
- Enter the underworld and work with its venues and organizations.
- Trade goods, use services, buy and select carried tools, inspect titled industrial accounts, and respond to a changing economy.

Start with sixpence. Earn wages at a venue, rent a room, attend a scheduled shift and buy food on your way home. The Godot client and terminal use the same simulation and saves.

### Other games from the city

Seven standalone games draw on Blackwater’s simulated history: [The Missing Heir](missing-heir/godot/README.md), [Gazette](gazette/godot/README.md), [Last Train](last-train/README.md), [Oracle](oracle/README.md), [Poorhouse](poorhouse/README.md), [Auctioneer](auctioneer/README.md) and [Penny](penny/README.md). See the [playable-slice guide](PLAYABLE-SLICES.md).

## A city drawn in ink

[![Kit on shift at the Night Jar and buying bread in Market Ward](presentation/living/evidence/december-opening/opening.jpg)](presentation/living/evidence/december-opening/README.md)

*Two native Godot captures from the same sixpence life. Kit works at the Night Jar, then buys bread with earned wages.*

The registered view draws 50 of the opening city's 65 records. The remaining footprints need models. A separate paid construction replay adds one building after the workers finish it. The dense waterfront study is illustrative artwork.

## Development

The reviewed simulator source at [c5fe433](https://github.com/atlasindeed/The-Black-Ledger/tree/c5fe433ea19cadecdbbd628daeba2ce79d898437) passes 750 native engine and 47 connected-client checks. Shortage-responsive source hiring, funded wage offers, voluntary employment transitions, investment and municipal reviews have [actual matched evidence](docs/development-status.md). The [completed 50-year core audit](docs/economy-50-year-verification.md) identifies repeated closures and lost paid industrial work. A separate [five-year mature investment trial](docs/mature-portfolio-five-year.md) reduces redundant outlet openings. The [stocked-outlet recovery trial](docs/development-status.md#stocked-outlet-payroll-review--27-december-2026) restores a year of paid work and real sales. The selectable [forward-order experiment](docs/development-status.md#independently-funded-forward-orders--27-december-2026) lets separate buyers fund real workers and materials independently. The optional [historical market authoring experiment](docs/development-status.md#historical-ordinary-establishment-networks--27-december-2026) creates independently owned competing ordinary establishments within finite existing capacity. A selectable [family holding experiment](docs/development-status.md#independently-financed-family-farms--27-december-2026) uses genuine savings, shared title and local buyer demand. The optional [startup employment trial](docs/development-status.md#reserve-funded-ordinary-startup-employment--27-december-2026) ties voluntary named hiring and procurement to actual working capital and funded shortages. Optional [mobile counters and storefront assortments](docs/development-status.md#ordinary-mobile-distribution-and-storefront-assortments--27-december-2026) track product-specific sales, finite paid transport, physical stock and shared retail capacity.

[![Development map](docs/development-map.svg)](docs/development-map.md)

The development map separates open flagship release gates from demonstrated implementation slices and links each to evidence. The tile counts are not a completion percentage: this is still a playable prototype.

The native prototype, terminal campaign and seven standalone games are playable from source. Development priorities include economic balance, career variety and city-wide presentation. See the [verification report](docs/release-consolidation.md) for current test results.

[Roadmap](ROADMAP.md) · [Current status](docs/development-status.md) · [Release verification](docs/release-consolidation.md) · [Architecture](docs/architecture.md) · [Bounties](BOUNTIES.md)

## Community

Created and maintained by **Atlas Indeed (@atlasindeed)**. Contributions and voluntary engineering challenges are welcome. Consult the [engineering handbook](AGENTS.md), [contributor agreement](CONTRIBUTOR_AGREEMENT.md), [license](LICENSE.md) and live [issue list](https://github.com/atlasindeed/The-Black-Ledger/issues). Development uses reviewed main and shared dev branches; the issue's claim scope and status are authoritative.

<div align="center"><em>A city worth living in.</em></div>

The selectable [physical retail lease experiment](docs/development-status.md#registered-neighborhood-retail--27-december-2026) places viable merchants in existing commercial shells after demonstrated actual sales, while street carts remain itinerant.
