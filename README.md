<div align="center">

<img src="docs/banner.svg" alt="The Black Ledger — Victorian crime and dynasty sandbox" width="100%"/>

**A Victorian crime and dynasty sandbox**

*Begin with sixpence. Leave behind a dynasty.*

[Play locally](#play-locally) · [Visual preview](#a-city-drawn-in-ink) · [Roadmap](ROADMAP.md) · [Bounties](BOUNTIES.md) · [Contributing](CONTRIBUTING.md)

![Status: active prototype](https://img.shields.io/badge/status-active%20prototype-b58a4e) ![Runtime: Node 22+](https://img.shields.io/badge/runtime-Node%2022%2B-63a69a) ![Mode: singleplayer](https://img.shields.io/badge/mode-singleplayer-34443c)

</div>

## Blackwater

The Black Ledger is a single-player simulation-driven Victorian crime RPG. Begin as one person in a city that lives independently of you. Find a livelihood, form connections, enter the underworld, build enterprises, acquire property, raise a family and discover what survives you.

Criminal enterprises, organized crime, property and financial offenses, justice, wealth and social relationships share the same evolving city. Work and goods involve named people, finite inventory and actual accounts. Residents have individual dispositions, limited information and time; fortunes rise and fall, businesses fail and surviving family members can inherit. The city continues whether or not the player intervenes.

## Play locally

### Terminal campaign

Install Node.js **22 or newer**, clone the repository and execute:

```sh
npm start -- blackwater-new.json
```

New campaigns open the full-world policy by default. Use an unused save filename for a new life; existing saves preserve their own policy and progress. Use the in-game help and contextual views.

### Godot source preview

Install Python 3, Node.js 22+ on PATH and Godot 4.8. From this checkout:

```sh
cd presentation/living
python prepare.py
godot --headless --import
godot
```

Windows users can use `py -3 prepare.py` or open the imported `presentation/living/project.godot` in Godot and press Run. **Your life** starts the same full-world campaign as the terminal, while the bakery and Sunday demo tabs remain independent reference lives. The city diagram, Daybook, present-people selector and seven connected venue plates share the actual campaign save; elapsed actions are resolved by the game engine. See the [source client guide](presentation/living/README.md). This is not a packaged Windows executable.

## A city drawn in ink

[![Sunday Market, forty actual present actors](presentation/living/evidence/connected/market-preview.jpg)](presentation/living/evidence/connected/market-preview.jpg)

*Sunday market — 40 actual present residents staged using the same saved simulation, not anonymous background crowds.*

<table>
<tr><td width="50%"><a href="presentation/living/evidence/connected/one-life-preview.jpg"><img src="presentation/living/evidence/connected/one-life-preview.jpg" alt="A single sixpence life from bakery work to Sunday market"/></a><br/><em>One continuous life</em></td><td width="50%"><a href="presentation/living/evidence/connected/city-map-preview.jpg"><img src="presentation/living/evidence/connected/city-map-preview.jpg" alt="Public city diagram with registered shells and observed signs"/></a><br/><em>Know your city</em></td></tr>
</table>

[![Five actual registered workplaces: railway, mill, tavern, warehouse and gaming house](presentation/living/evidence/connected/workplaces-preview.jpg)](presentation/living/evidence/connected/workplaces-preview.jpg)

The connected scenes show actual registered premises and present people. The diagram reads 64 commercial shell records and the real ward graph; inspecting does not spend time, but travel does. The latest offline Blender previews use the actual scene packets, reusable geometry and authored camera/pose staging. They are not new Godot viewport screenshots. The underlying Godot interactions and save/reopen sequences were independently tested. Broader 3D city geometry, richer characters and contextual interactions are under development.

## Development at a glance

[![Development map](docs/development-map.svg)](docs/development-map.md)

Every tile represents a scoped acceptance unit. Color reflects evidence, not invented percentages of the entire project. See the [roadmap](ROADMAP.md), [development status](docs/development-status.md), [release verification](docs/release-consolidation.md) and [architecture](docs/architecture.md).

The integrated source baseline passed **285 ordinary native tests**, **22 combined focused startup, presence and presentation checks**, and **five development-map checks**. Ordinary Godot replays and the shared world startup are verified on Linux. The ordinary 200-year invariant test and full-world 100-year audit (including year-50 save/reload) both passed. See the release verification for measured outcomes and limitations. Conservation is not proof of a healthy economy.

```sh
npm test
npm run test:long
npm run audit:century -- --full-world --reload
```

Development uses two long-lived branches: `main` is the reviewed baseline, `dev` is shared integration. Unverified experiments remain separate.

## Community

Independently created and maintained by **Atlas Indeed (@atlasindeed)**. Contributions and feedback are welcome. The [bounty board](BOUNTIES.md) indexes live voluntary engineering challenges and owner reservations. Read the [contribution guidelines](CONTRIBUTING.md), [engineering handbook](AGENTS.md), [license](LICENSE.md) and [contributor agreement](CONTRIBUTOR_AGREEMENT.md).

<div align="center"><strong>THE BLACK LEDGER</strong> · <em>A city worth living in.</em></div>
