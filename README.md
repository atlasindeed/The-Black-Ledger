<div align="center">

<img src="docs/banner.svg" alt="The Black Ledger — Victorian crime and dynasty sandbox" width="100%"/>

**A Victorian crime and dynasty sandbox**

*Begin with sixpence. Leave behind a dynasty.*

[Play locally](#play-locally) · [Visual preview](#a-city-drawn-in-ink) · [Roadmap](ROADMAP.md) · [Bounties](BOUNTIES.md) · [Contributing](CONTRIBUTING.md)

![Status: active prototype](https://img.shields.io/badge/status-active%20prototype-b58a4e) ![Runtime: Node 22+](https://img.shields.io/badge/runtime-Node%2022%2B-63a69a) ![Mode: singleplayer](https://img.shields.io/badge/mode-singleplayer-34443c)

</div>

## Blackwater

The Black Ledger is a single-player, simulation-driven Victorian crime RPG. Begin as one person in a city that lives independently of you. Find a livelihood, make connections, enter the underworld, build enterprises, acquire property, raise a family and discover what survives you.

People have ambitions, relationships, money and limited time. Goods move through working industries, businesses can fail, and civic institutions respond to economic and social pressure. The same deterministic world supports a poor newcomer and a wealthy proprietor. Death may pass control to an eligible adult heir, or end the dynasty.

## Play locally

### Terminal campaign

Install Node.js **22 or newer**, clone this repository and run from its root:

```sh
npm start -- blackwater-new.json
```

Use `help` and the contextual views. Saves update automatically; use an unused save filename for a fresh run. A shared 15-minute clock gives everyone **96 units per day** for travel, work, activities and rest.

### Godot development preview

The visual source kit contains one integrated player workspace, the exact verified simulation runtime, editable artwork and source. Download or reconstruct it using the [visual preview instructions](presentation/release-preview/README.md). Extract it into a writable directory, keep the two sibling folders together, open `Blackwater-Player/project.godot` in Godot 4.8 and press F5. Node 22+ is required. This is a source preview, not a standalone Windows executable.

## A city drawn in ink

<table>
<tr><td width="55%"><a href="docs/previews/blackwater-waterfront.jpg"><img src="docs/previews/blackwater-waterfront.jpg" alt="Modeled Blackwater waterfront with articulated anonymous extras" width="100%"/></a><br/><em>The waterfront</em> · <a href="docs/previews/blackwater-waterfront-close.jpg">Closer view</a></td><td><a href="docs/previews/blackwater-home-day.jpg"><img src="docs/previews/blackwater-home-day.jpg" alt="An illustrated, verified home-to-work day" width="100%"/></a><br/><em>Home, work and travel</em></td></tr>
<tr><td><a href="docs/previews/blackwater-family.jpg"><img src="docs/previews/blackwater-family.jpg" alt="Actual relationship and family replay with illustrated character views" width="100%"/></a><br/><em>Relationships and consequences</em></td><td><a href="docs/previews/blackwater-career.jpg"><img src="docs/previews/blackwater-career.jpg" alt="Paid education and career progression" width="100%"/></a><br/><em>Education and careers</em></td></tr>
<tr><td><a href="docs/previews/blackwater-enterprise.jpg"><img src="docs/previews/blackwater-enterprise.jpg" alt="Business ownership and construction evidence" width="100%"/></a><br/><em>Enterprise and funded construction</em></td><td><a href="docs/previews/blackwater-inventory.jpg"><img src="docs/previews/blackwater-inventory.jpg" alt="Actual purchase, depletion and replenishment of inventory" width="100%"/></a><br/><em>Inventory and goods</em></td></tr>
</table>

[Observed residents: anonymous and known 3D presence](docs/previews/blackwater-society.jpg) · [A complete day with real time, fare and wages](docs/previews/blackwater-home-day.jpg) · [Staged bakery shift](docs/previews/blackwater-bakery-shift.jpg).

These are development renders and illustrated saved-state replay evidence, not screenshots from a finished graphical campaign. The Godot player workspace reads actual simulation state; geometry and some camera anchors remain illustrative.

[![Bakery before, during and after funded expansion](docs/previews/bakery-construction.jpg)](docs/previews/property-lifecycle.md)

A genuine campaign records paid construction and the resulting level-two property expansion. The corresponding scene changes while the actual project is underway and after completion. [See the property lifecycle evidence](docs/previews/property-lifecycle.md).

### The people and their places

![A staged reading room with articulated 3D residents](docs/previews/blackwater-atelier-iv-room.jpg)

*The reading room — modeled furniture, bookshelves, articulated residents and selectively softened portrait ink.*

<table>
<tr><td width="50%"><a href="docs/previews/blackwater-architecture-cabinet.jpg"><img src="docs/previews/blackwater-architecture-cabinet.jpg" alt="Modular houses, workshops, railway station, and three furnished rooms" width="100%"/></a><br/><em>Modular buildings and interiors</em></td><td><a href="docs/previews/blackwater-working-shop.jpg"><img src="docs/previews/blackwater-working-shop.jpg" alt="Verified bakery expansion, paid construction, stock and lodging changes" width="100%"/></a><br/><em>A working shop — state-driven replay</em></td></tr>
</table>

<table>
<tr><td width="50%"><a href="docs/previews/blackwater-atelier-iv-wardrobes.jpg"><img src="docs/previews/blackwater-atelier-iv-wardrobes.jpg" alt="Seven adult wardrobe silhouettes and softly rendered faces" width="100%"/></a><br/><em>Seven walks of life</em></td><td><a href="docs/previews/blackwater-3d-youth.jpg"><img src="docs/previews/blackwater-3d-youth.jpg" alt="Age-specific physical youth bodies and clothing" width="100%"/></a><br/><em>Childhood and adolescence</em></td></tr>
</table>

[Explore the wardrobe and body variants](docs/previews/blackwater-3d-wardrobe.jpg) · [Fitted bonnet and articulated head](docs/previews/blackwater-3d-bonnet-fit.jpg).

Characters are built from articulated three-dimensional components, with swappable clothing, hairstyles, body shapes and stable visual identity. Buildings have distinct purposes, reusable interiors, and construction states. These development renders show the direction of the visual layer; the artwork does not invent economic outcomes.

The development gallery includes newer artwork and replay studies beyond the downloadable baseline. The [Godot source preview](presentation/release-preview/README.md) remains pinned to its verified release.

[Visual acceptance sequences: two lives in Blackwater](docs/previews/scene-sequence.md) · [Actual duty day](docs/previews/blackwater-duty-day.jpg) · [Acquired employment and independent refusal](docs/previews/blackwater-acquired-work.jpg).

### The workplaces

<table>
<tr><td width="50%"><a href="docs/previews/blackwater-career-interiors.jpg"><img src="docs/previews/blackwater-career-interiors.jpg" alt="Six original reusable three-dimensional venue interiors" width="100%"/></a><br/><em>Six reusable rooms</em></td><td><a href="docs/previews/blackwater-venue-silhouettes.jpg"><img src="docs/previews/blackwater-venue-silhouettes.jpg" alt="Five distinct building silhouettes including a corner tavern, hall, narrow shop, warehouse and public office" width="100%"/></a><br/><em>Distinct street-facing venues</em></td></tr>
</table>

[Thirty-three separate 3D props](docs/previews/blackwater-career-props.jpg) · [Room details](docs/previews/blackwater-career-room-details.jpg) · [Closer frontage details](docs/previews/blackwater-venue-silhouette-details.jpg) · [Four actual ordinary career branches](docs/previews/blackwater-career-roles.jpg) · [Five additional actual career days](docs/previews/blackwater-expanded-career-days.jpg) · [Two actual reception days](docs/previews/blackwater-reception-days.jpg) · [Arrival knowledge test](docs/previews/blackwater-reception-arrival-knowledge.jpg).

[26 original goods](docs/previews/blackwater-ordinary-goods.jpg) · [Reusable furnished/empty stores](docs/previews/blackwater-goods-empty-stock.jpg) · [Stock study connected to actual inventory](docs/previews/blackwater-authorized-stock-study.jpg) · [Reusable articulated doors and lighting](docs/previews/blackwater-scene-states.jpg) · [Same building, four modular configurations](docs/previews/blackwater-street-transitions.jpg) · [Five civic and service rooms](docs/previews/blackwater-civic-service-rooms.jpg) · [Actual funded building upgrade](docs/previews/blackwater-modular-frontage-proof.jpg) · [Actual education and housing chronology](docs/previews/blackwater-civic-education-and-housing.jpg) · [Verified standalone weekend-work study](docs/previews/blackwater-weekend-supplement.jpg) · [Real local provisions in the aligned development player](docs/previews/blackwater-local-provisions.jpg) · [Observed district and actual local route availability](docs/previews/blackwater-local-route-context.jpg) · [Actual small-business forward contract](docs/previews/blackwater-forward-owner.jpg) · [Actual ordinary support chronology](docs/previews/blackwater-ordinary-concern.jpg) · [Acquired profile and individual local opinion](docs/previews/blackwater-profile-local-opinion.jpg) · [Actual municipal desk consultation](docs/previews/blackwater-public-service-desk.jpg) · [Modular farmyard art study](docs/previews/blackwater-farmyard-expansion.jpg) · [Field and covered market art](docs/previews/blackwater-rural-market.jpg) · [Rural asset modules](docs/previews/blackwater-rural-modules.jpg) · [Actual family and career choice, local market](docs/previews/blackwater-family-career-market-final.jpg). These newer development studies distinguish real actor-authorized counts from illustrative stage art; the pinned downloadable engine is unchanged.

The newer development studies include five additional full-length career days. Nine actual paid work branches and additional independent refusal branches use acquired-offer and assignment controls; the illustrations are staged from verified simulation states, beyond the pinned download. The venue cabinet is reusable art; its location and occupancy depend on actual simulation knowledge.

## Development at a glance

[![Development map](docs/development-map.svg)](docs/development-map.md)

Each tile represents a scoped acceptance unit; parents roll up their children. Color reflects evidence, not an invented percentage of the entire game. See the [roadmap](ROADMAP.md), [development status](docs/development-status.md) and [source map](docs/architecture.md).

The integrated engine passes **107 ordinary tests and a separate full 200-year regression**, plus five development-map checks. The visual source kit has verified saved-state replays and a shared runtime. The city still has unresolved long-horizon cash concentration, industrial breadth, and fuller actor knowledge and movement; technical correctness is not proof of economic balance.

```sh
npm test
npm run test:long
npm run audit:century
```

Development uses two branches: `main` is the verified baseline and `dev` is the shared development integration. Experimental economic changes remain separate until validated.

## Community

Independently created and maintained by **Atlas Indeed (@atlasindeed)**. Contributions and feedback are welcome. The [bounty board](BOUNTIES.md) lists voluntary engineering challenges and owner reservations. Read the [contribution guidelines](CONTRIBUTING.md), [engineering handbook](AGENTS.md), [license](LICENSE.md) and [contributor agreement](CONTRIBUTOR_AGREEMENT.md).

<div align="center"><strong>THE BLACK LEDGER</strong> · <em>A city worth living in.</em></div>
