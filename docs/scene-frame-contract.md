# Frozen scene frame — renderer integration contract

The renderer reads the saved-world clock, actor reservations, site occupancy and authored scene templates.

`reboot/scene-presence.mjs` exports `sceneFrame(state, options)`:

- `mode: "developer" | "player"` is mandatory. Use developer mode for test and art tools; gameplay uses the player-scoped projection.
- `ward` and `venue` are mandatory. Supported authored templates are currently `market` and `workplace`. A workplace requires `siteId`, which must belong to that ward. Site occupancy and a local work reservation identifies its cast. A vacant or closed shell has no cast.
- Player scope requires `viewerId` and that actor’s current reservation at the scope. Unknown present identities remain anonymous, and private purpose metadata is not exposed.
- Optional `templateId` must match the scope. Optional `focusActorId` must be present. Templates can add compatible clusters and slots without new renderer core code.
- Output schema: `blackwater.scene-frame.v1`; `presence` contains the current clock, scope, cast and (where relevant) site/building IDs; `layout` contains deterministic authored placement, pose, layer and omitted actor IDs. `artAnchorOnly` and `illustrative` distinguish staging from precise physical simulation co-ordinates. The frame is read-only.

## Reproduce the two reference frames

From the repository root, run the ordinary simulation:

```sh
cd reboot
node --input-type=module <<'JS'
import {start,act} from './game.mjs';
import {save} from './save.mjs';
const b=start();act(b,'idle 9h');save(b,'/tmp/bakery-dawn.json');
const m=start();act(m,'idle 157h');act(m,'idle 15m');save(m,'/tmp/market-sunday.json');
JS
node inspect-scene.mjs /tmp/bakery-dawn.json 3 workplace site:3:01 13
node inspect-scene.mjs /tmp/market-sunday.json 3 market - 13
```

The current accepted runtime contains the Cobb Bakery owner at 09:00 and 39
detailed Sunday market reservations at 13:15, all with nonintersecting
authored slots. This opening market currently consists largely of ordinary leisure.
The purpose and replenishment extension still needs its game checks.

## Godot implementation acceptance

- Populate views from this contract. Scene-local mesh and
  pose assets may be chosen from their own reusable asset catalog.
- Reflect current occupancy and appearance.
  Use stable appearances and anonymous identities for strangers.
- Rebuilding the same paused frame produces the same actor/slot mapping; overflow
  stays explicit. Time advances only through the ordinary simulation interface.
- Render both reference frames and verify select/inspect/return through the
  existing gameplay client. Bind visitors and transactions to presence and transaction records; authored placement illustrates ward-level records.
- Additional actor purposes, background presence and precise street navigation remain simulation work.

## Integrated source client

The current full-world campaign supplies the same versioned frame and an additive actor-scoped contextual command projection. Presence, registered site, acquired identities and clock remain authoritative. The source client has seven reusable authored venue/workplace plates, a present-people selector and a public city-diagram packet. The diagram selects public commercial shells and acquired signs; stale signs do not disclose current hidden occupancy. Inspection is free and travel uses the command clock. More contextual commands are planned for the graphical client. See [current release verification](release-consolidation.md).
