<div align="center">

# THE BLACK LEDGER

**A Victorian crime and dynasty sandbox**

*Begin with sixpence. Leave behind a dynasty.*

[Play locally](#play-locally) · [What you can do](#what-you-can-do) · [Development](#development) · [Contribute](CONTRIBUTING.md)

![Status: active prototype](https://img.shields.io/badge/status-active%20prototype-b58a4e) ![Runtime: Node%2022%2B](https://img.shields.io/badge/runtime-Node%2022%2B-63a69a) ![Mode: singleplayer](https://img.shields.io/badge/mode-singleplayer-34443c)

</div>

## Blackwater

The Black Ledger is a single-player Victorian crime RPG built around an independently evolving city. You begin as a person, not a faction. Residents have families, work, preferences, money, goods, homes and competing obligations; their lives continue whether or not you intervene.

The game is driven through contextual menus, a personal Daybook and the city map. The same world tracks economic conditions, legal consequences, limited knowledge and the passage of time. Wealth and businesses can change hands; family members can continue a legacy. Criminal and lawful life share the same rules and institutions.

## Play locally

Requires Python 3, Node.js 22 or later and Godot 4.8 for the native source client. No runtime AI service.

- **Windows:** after cloning the complete source, open PLAY-PROTOTYPE.cmd.
- **Linux:** run bash PLAY-PROTOTYPE.sh.
- **Terminal:** node reboot/play.mjs --prototype blackwater-new.json creates a new unified profile. Resume the same save with node reboot/play.mjs blackwater-new.json. The older npm start launcher retains its own full-world startup; it is not the same profile.

The native launcher checksum-verifies/restores the included split asset pack, imports assets and creates a local save only if it does not already exist. Open the Daybook or city map to choose an available activity. This is a source preview, not an installer or a finished Windows executable. See [native source instructions](presentation/living/README.md).

## What you can do

- Find ordinary time-bound employment, earn wages, rent a room, buy food, eat and sleep.
- Discover public premises and travel through the city; viewing already available information is distinct from spending time on an action.
- Establish relationships and raise a family. Pursue wealth through property, businesses or different careers in the shared city.
- Enter fictional underworld venues and organizations. Economic choices, employment, affiliation and scheduled attendance use actual saved-world records.
- Examine named firms, finite goods and paid services, and encounter consequences of the city's ordinary decisions.

These are supported prototype systems, not a claim that every desired career or scene is complete. The actual ordinary unified replay begins with sixpence, earns wages at a venue, rents a room, attends a scheduled shift, purchases food, returns and sleeps. The real native Godot control replay and terminal share the same engine and state.

### Other games from the city

Seven available local standalone source prototypes share actual simulation evidence: [The Missing Heir](missing-heir/README.md), [Gazette](gazette/README.md), [Last Train](last-train/README.md), [Oracle](oracle/README.md), [Poorhouse](poorhouse/README.md), [Auctioneer](auctioneer/README.md) and [Penny](penny/README.md). See the [playable-slice guide](PLAYABLE-SLICES.md). They are distinct client experiences, not alternative simulation engines.

## A city drawn in ink

The native client uses original modular architecture, clothed characters, props and contextual interfaces. Visual placement must follow actual registered sites and known state, without fabricating actors, stock or private facts. The current native client has a registered-city exterior view: 65 public plot records, 50 compatible exact exterior meshes at opening, and 66/51 in a separate funded-shell case. Unsupported templates remain visibly unrepresented. Complete navigation and every interior remain in development. 
[![Actual native Godot prototype: sixpence life, paid work, Night Jar, market and sleep](docs/gallery/living-prototype.jpg)](docs/gallery/living-prototype.jpg)

*Actual native Godot desktop captures from the unified prototype replay. 34 real UI input/save states exactly matched the independent ledger bridge. Reusable exterior staging is illustrative, not a surveyed street or exact current parcel. The Night Jar and market shown correspond to actual recorded work and present scene context.*

## Development

[![Scoped development status](docs/development-map.svg)](docs/development-map.md)

Each area of the development map represents scoped acceptance evidence, not an estimated percentage of all work.

Unified prototype verification: **508 ordinary engine checks, 36 connected-client checks, 34 standalone-game checks and five map checks**, plus two fresh seeds over 13 weeks with exact save/reload and ledger conservation. The 20-frame actual ordinary player journey and 34 native desktop UI input states matched independent terminal/bridge saves. The project remains an active prototype with uneven economic health, incomplete careers and city-wide presentation.

The shared engine source fingerprint for this baseline is `bc9617ab782bf973cd6da31632ff19d08b9181e0f84f562834490260fa3a6d0c`. Reproduce against the exact checked-out public Git revision.

[Roadmap](ROADMAP.md) · [Current status](docs/development-status.md) · [Release verification](docs/release-consolidation.md) · [Architecture](docs/architecture.md) · [Bounties](BOUNTIES.md)

## Community

Created and maintained by **Atlas Indeed (@atlasindeed)**. Contributions and voluntary engineering challenges are welcome. Consult the [engineering handbook](AGENTS.md), [contributor agreement](CONTRIBUTOR_AGREEMENT.md), [license](LICENSE.md) and live [issue list](https://github.com/atlasindeed/The-Black-Ledger/issues). Development uses reviewed main and shared dev branches; the issue's claim scope and status are authoritative.

<div align="center"><em>A city worth living in.</em></div>
