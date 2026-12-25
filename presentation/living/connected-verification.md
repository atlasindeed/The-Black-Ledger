# Connected living plates: verification

Base runtime: VCS dev `c50ff5a8033833a392d0d7355caa273b3403e7d1`; source client from PR 146 `0bd754acba5da3789644d433d60a1cf0ecf28ee9`. This was the original additive presentation candidate. The subsequent integrated runtime now includes the separately verified simulator expansion and one shared campaign-start policy. See [consolidation acceptance](../../docs/release-consolidation.md) for the current 285 native and 22 focused checks and extended audit status.

## One save, not teleporting between demonstration lives

A fresh player began with 6d, walked to Market Ward, observed Cobb Bakery, worked two ordinary shifts, took a regular post, rented a room, slept and advanced time through the same clock. At Day 2 10:15, actual player and Flora North work reservations are rendered at `site:3:01`. The purchase of one bread portion spends 3d and two quarter-hour units. Eating consumes the portion. Weekly life advances with nightly sleep; on Sunday actual market reservations produce 40 present actors. One ordinary introduction is remembered through save/reload. All state changes belong to existing engine commands. The scene title and camera choose the current compatible reservation; unmodeled environments display an honest fallback.

## Other actual work sites

| Plate | Site | Actual actors at tested reservation | Knowledge boundary |
|---|---|---:|---|
| Fen Railway | site:4:01 | 2 | Observed railway sign, work reservation |
| North Mill | site:6:00 | 2 | Observed mill sign, work reservation |
| Night Jar | site:1:00 | 2 | Existing personal paid employment |
| Grey Packet | site:1:01 | 2 | Existing personal paid employment |
| Crown Tables | site:5:00 | 1 | Existing personal paid employment |

The railway and mill have distinct façade artwork, not identical shop models. Private venue art is chosen only when the player has a current genuine work reservation and owns the business or holds the job. Private art does not reveal hidden stock or unrelated organizations. The Crown Tables packet has one person: the client must not populate an unrecorded customer or dealer.

All seven plates reuse source scene-frame stages and existing archive assets. An occupied site is resolved from the current reservation, not guessed from an original art model. A conversion to incompatible tenancy or closure clears the relevant scene. Authored local anchors are not simulation coordinates. Room capacity is explicit; omitted actors are counted. A selectable list provides access to present people when their rendered figures are obscured.

## Reproduce

Run the original README preparation from a trusted checkout. All seven original artifact archives used to prepare the client were verified against their repo manifest checksums. Godot 4.8 headless imports and replays were verified with Node 24 on Linux. The 16 combined Node tests cover the original scene-source contract, real actor selection, purchases and personal inventory, single-life persistence, actual occupied site/tenancy binding, and existing private employment visibility. Existing runtime's 261 ordinary tests were independently verified before this presentation-only pass. The renderer does not change simulation code.

No graphical desktop was available in the independent verification environment. The offline Blender proofs render actual frozen player packets using the same source GLBs, art anchors and camera definitions, with approximate Blender rig pose conversion and an optional print-style finish. They are not Godot viewport screenshots. The original Codex Godot screenshots remain in evidence. No canonical surrounding parcel geometry, genuine on-site customer activity for every person, physical collision, newly generated per-person meshes, citywide route navigation, or a packaged Windows release is claimed.

## Public city diagram

Four additional projection tests pass (20 total combined Node checks). The diagram reads all 64 actual registered commercial shell bounds, eight ward centers, authored road polylines and the one actually built Crown crossing. No hidden tenant, owner, precise player location, private stock, or unbuilt bridge is disclosed. Only a just-observed local public sign or personally present workplace attaches a name to an exact plot; stale sign memories remain ward-level. Selecting a district or plot consumes no time; a genuine walk spends the existing action duration. The independent Godot map replay inspected an unknown plot, spent one actual hour walking to Market Ward, saw and selected Cobb Bakery's acquired sign, and returned to the same scene clock without cost. The single-life replay continues to pass. Diagram coordinates are authored presentation geometry, not actual metric travel time.
