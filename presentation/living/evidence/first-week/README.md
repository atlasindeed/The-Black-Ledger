# One week in Blackwater

Kit Finch starts with sixpence in the Rookery. Two lives begin on the same seed. One starts with paid work in East Docks. The other starts in Market Ward with a choice at Cobb Bakery. Both reach midnight at the start of day eight.

**Play it.** From a prepared checkout run `node presentation/living/launch.mjs --relief`. In Market Ward look in **Street book** or open a local counter. Review a choice to see its time and stakes. **Leave it** costs nothing. A counter quote, a shift and an attempted offence spend real time. The book also shows your own judgments and any disputed goods you still hold.

## A room at stake

![Kit reviews a 45-minute choice at Cobb Bakery in Market Ward](decision.jpg)

Kit can leave the bakery alone or attempt shoplifting. In the second outcome, Cobb Bakery loses a sack of grain. One record ties Flora North's loss to the grain Kit carries. It cannot serve as a meal. In both lives Kit buys seven portions of bread, meets Nell Morgan, rents a municipal room in the Rookery and works three casual shifts at the Night Jar tavern in East Docks.

| At the third shift | Rent comes due |
|---|---|
| ![A 15d wage and an 18d fine leave Kit with less cash](fine.jpg) | ![Kit loses the Rookery room at midnight](street.jpg) |
| The conviction is for **bootleg liquor at the Night Jar**. The court receives 18d. Kit temporarily loses access to restricted work. | With 1d left, Kit cannot renew the room for 4d. |

![Kit keeps the room after declining the encounter](room.jpg)

On the other branch Kit waits the same 45 minutes. The three shifts pay 39d instead of 42d. There is no conviction and the household renews its room. The table shows every change to Kit's purse over this week. Both branches keep the same 6,033,006d city total after each order.

| Decision | Start | Wages | Bread | First rent | Fine | Renewal | Left |
|---|---:|---:|---:|---:|---:|---:|---:|
| Attempt shoplifting | 6d | +42d | −21d | −8d | −18d | — | **1d** |
| Decline and wait | 6d | +39d | −21d | −8d | — | −4d | **12d** |

## A regular post

| Night Jar shift | Last trip to Market Ward |
|---|---|
| ![Kit on a recorded shift](work.jpg) | ![Kit considering another loaf](market.jpg) |

On the first route Kit earns affiliation and a standing post, rents in East Docks and meets Olive Kent. At the last market visit Kit has a choice. Keep the cash and finish the week with 13d, or buy another loaf and finish with 10d and one portion. Both saves include the 12d standing wage payment and the renewed room.

## Reproduce the native comparisons

Node 24.22.3 and Godot 4.7.2 on Linux, compatibility renderer with Mesa llvmpipe. Use fresh directories outside the checkout. Run from the repository root after preparing and importing the existing art. The following commands use the actual scene controls without a display.

```sh
node presentation/living/browser-proof.mjs /tmp/kit-opening --opening --headless
node presentation/living/seven-days.mjs /tmp/kit-opening/life.json /tmp/kit-job --compact --native
node presentation/living/casual-week.mjs /tmp/kit-casual --native
```

For native captures use new directories, omit `--headless` and replace `--native` with `--graphic`. Replays compare the complete world against the terminal after each commitment and check that inspection and cancellation preserve the save. The regular route compares 34 opening states, then 84 shared states and 10 or 9 after reopening at unit 598. Casual work compares 3 shared states and 64 per branch after reopening at unit 37. Full traces include every SHA-256. The final save prefixes are listed below.

| Unit 672 | Regular, keep | Regular, buy | Casual, take | Casual, decline |
|---|---|---|---|---|
| SHA-256 | `e50a06d51537` | `cf56634bac63` | `53f4e64524a3` | `dfe55ec0fcbc` |

Both careers use one employer and two different acquaintances. Relationships here are introductions. These runs demonstrate one week on seed 1851. They do not establish balance across seeds, a complete criminal career, or long-term housing stability. The municipal room has a district and household, without an individual titled building.

## Restoring a painted portrait

![Identical East Docks frame before and after reading Kit's authored vertex colors](color.jpg)

The earlier native comparisons above predate this correction. Kit and Ruth have painted skin tones in the mesh. At unit 258 only the relief shader changed. The left and right pictures use the same save, camera, cast and lighting. A fixed crop at (469, 315), 39 × 45 pixels on the 1280 × 720 frame, contained 482 pixels above 244 on all three channels before the change and zero afterwards. This measures one shot on the software renderer. Reproduce the updated view with the captured third-shift save and a fresh output directory.

```sh
node presentation/living/plate-proof.mjs /tmp/kit-casual/taken-native/frame-28-258.json /tmp/kit-portrait scene still 1280
```
