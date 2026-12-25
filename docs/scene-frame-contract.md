# Frozen scene frame — renderer integration contract

The renderer is a consumer of the same saved-world clock, current actor reservations,
site occupancy and authored scene templates. It does not populate a second world.

`reboot/scene-presence.mjs` exports `sceneFrame(state, options)`:

- `mode: "developer" | "player"` is mandatory. Developer inspection is for test/art tools only; never feed its names or developer-only blind spot counts into a gameplay HUD.
- `ward` and `venue` are mandatory. Supported authored templates are currently `market` and `workplace`. A workplace requires `siteId`, which must belong to that ward. Actual site occupancy plus an actual local work reservation identifies its cast. A vacant or closed shell has no cast.
- Player scope requires `viewerId` and that actor's actual current reservation at the scope. Unknown present identities remain anonymous, and private purpose metadata is not exposed.
- Optional `templateId` must match the scope. Optional `focusActorId` must actually be present. Templates can add compatible clusters and slots without new renderer core code.
- Output schema: `blackwater.scene-frame.v1`; `presence` contains the actual clock, scope, cast and (where relevant) site/building IDs; `layout` contains deterministic authored placement, pose, layer and omitted actor IDs. `artAnchorOnly` and `illustrative` distinguish staging from precise physical simulation co-ordinates. No simulation state is changed.

## Reproduce the two reference frames

From the repository root, run the ordinary simulation through its actual public runtime:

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

The current accepted runtime contains the actual Cobb Bakery owner at 09:00 and 39
actual detailed Sunday market reservations at 13:15, all with nonintersecting
authored slots. This opening market currently consists largely of ordinary leisure.
The separately evaluated purpose/replenishment candidate must not be represented as
accepted scene behavior until its underlying game checks pass.

## Godot implementation acceptance

- Use this contract, not the whole save, to populate a view. Scene-local mesh and
  pose assets may be chosen from their own reusable asset catalog.
- Reflect current occupancy and appearance, not stale opening-world assumptions.
  Unknown people can have stable illustrative appearances but no private names or facts.
- Rebuilding the same paused frame produces the same actor/slot mapping; overflow
  stays explicit. Time advances only through the ordinary simulation interface.
- Render both actual reference frames and verify select/inspect/return through the
  existing gameplay client. Do not infer visitors or transactions from a prop,
  fabricate occupants to fill a room, or imply ward-level records are room coordinates.
- Additional actual actor purposes, coarse actor chronological presence, and
  precise street navigation are ongoing simulation work, not visual-compositor authority.

## Integrated source client

The current full-world campaign supplies the same versioned frame and an additive actor-scoped contextual command projection. Presence, registered site, acquired identities and clock remain authoritative. The source client has seven reusable authored venue/workplace plates, a present-people selector and a public city-diagram packet. The diagram selects public commercial shells and actually acquired signs; stale signs do not disclose current hidden occupancy. Inspection is timeless and actual travel uses the shared command clock. New fictional contextual commands are not yet all exposed in the graphical client. See [current release verification](release-consolidation.md).
