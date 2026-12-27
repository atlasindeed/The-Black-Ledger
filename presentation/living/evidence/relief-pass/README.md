# Blackwater in relief

[Watch or download the silent review cut](relief-review.mp4) · [Previous opening and construction measurements](../december-opening/README.md)

Run `node presentation/living/launch.mjs --relief` after the usual source preparation. Add `--reduced-motion` to skip the plate change. Omit both flags for the existing ink view. Both clients use the same campaign. The evidence below uses disposable saves.

![Recorded 19:30 lighting on the illustrative Blackwater waterfront](waterfront.jpg)

The opening shot uses the original dense waterfront model. Its streets are illustrative. Nine successive camera positions use the same clock, cast, source save and light settings. At 1024×576 the full software OpenGL study took 118 seconds including startup. Fine lines on roofs and rigging still shimmer. This measures an offline capture with competing tests, with no claim about interactive frame rate. The review cut holds actual native frames after the camera move. It lasts 37.6 seconds at 1024×640 including a separate caption strip.

## Try two different lives

**Work at the Night Jar.** Choose Walk & visit, walk to East Docks, then observe the public frontage. Choose View Night Jar to inspect its registered building. Roll the wheel over the scene and right-click to restore framing. Going back, changing the view and looking at the building preserve the save. The first shift paid Kit 12d. The opening continues through a second shift, affiliation, an appointment, rent, work, bread and rest. The full 34 saves match the existing bridge replay with its 24 terminal comparisons. Kit finished at 06:00 on day three with 20d.

| Observed commercial corner | Staff on recorded duty |
|---|---|
| ![Night Jar exterior](frontage.jpg) | ![Day two on duty](work.jpg) |

**Try a local counter.** On a fresh sixpence campaign, visit the market and sleep eight hours. Choose Local counters, Cobb Bakery, then Ask for terms. At 09:00 the list has no visitors. At 09:15 the quote names Flora North and five visitors are visible to Kit. The wide view samples four visitors. Select a visible figure or use People here to inspect the fifth without spending time. Select Back to return. A portrait grants no introduction.

![Flora North quotes the current price to Kit](terms.jpg)

Six loaves are shown from the existing tray when the quoted stock supports the whole tray. The card reports the actual total of 16. A half-hour purchase moved 3d to the bakery. After a process restart Kit sold the loaf for 2d and held 5d. The complete saves agree with ordinary simulator actions through unit 41. The worker comes only from a current inspected quote. This composition illustrates that exchange, with no added stall on the map. Other goods currently use text. The later 19:30 market save has 18 other people and no eligible counters.

[Free portrait](portrait.jpg) · [Mid-turn capture](turn.jpg) · [Resale after restart](resale.jpg) · [Recorded evening](market.jpg) · [Market relit at night](market-night.jpg) · [Night Jar relit at night](interior.jpg)

## The registered city

[Shop at site:3:01](shop.jpg) · [Municipal clinic exterior](clinic.jpg) · [Completed row at its recorded hour](paid.jpg)

| Before and during work | After paid completion |
|---|---|
| ![Ground before the new structure](before.jpg) | ![The resulting commercial row](complete.jpg) |

This separate optional investment replay uses the same camera and 13:00 comparison lighting for five dates. Only the camera coordinates come from the completed record. The earlier saves supply their own actual geometry. Units 2026 and 2688 produced identical views with 50 bound buildings across 65 records. At unit 4704 the completed row at `site:4:development-01` brought those counts to 51 and 66 after 40 worker-days and 80d of payroll. Views at 4792 and 4808 matched the completed exterior, including after the separate founding. The world total stayed at 6,033,006d. Fifteen plots still lack matching shells. A bare footprint says nothing about vacancy. There is no construction-progress mesh or tenancy change on the sign.

## Reproduce

[Runtime revision](https://github.com/atlasindeed/The-Black-Ledger/tree/93af2889e6b44535adf188acacd35e29c2b80ebe). Linux, Godot 4.7.2 compatibility renderer, Mesa llvmpipe, Node 24.22.3. Use a graphical display, the prepared Living project and new output folders. All commands run from the source root.

```sh
cd presentation/living
out=$(mktemp -d)
node browser-proof.mjs "$out/open" --opening --reduced-motion
node browser-proof.mjs "$out/counter"
node city-proof.mjs "$out/sites"
node survey-proof.mjs "$out/sites" "$out/survey"
node plate-proof.mjs "$out/open/29-174.json" "$out/harbour" waterfront motion 1024
node plate-proof.mjs "$out/open/29-174.json" "$out/square" scene compare 1024
node plate-proof.mjs "$out/open/15-153.json" "$out/room" scene compare 1024
node plate-proof.mjs "$out/open/29-174.json" "$out/clinic" opening-infra:civic:clinic still 1024
node plate-proof.mjs "$out/open/29-174.json" "$out/shop" site:3:01 still 1024
node plate-proof.mjs "$out/sites/complete-development.save" "$out/paid" site:4:development-01 still 1024
bash relief-reel.sh "$out/harbour" "$out/open" "$out/counter" "$out/survey" "$out/review.mp4"
```

The last command uses FFmpeg with drawtext, DejaVu Serif and libx264. Append `--headless` to either browser proof for input checks without images. Keep raw saves outside the repository. Comparison presets hold time fixed. Only recorded lighting represents that clock. Sky, glints, lamp dressing and relief are rendering choices. The material uses tapered cuts on the surfaces, a separate depth edge and local lighting. The plate and impression references are [Homer’s copper plate](https://www.metmuseum.org/art/collection/search/814994), [its print](https://www.metmuseum.org/art/collection/search/348594) and [Meryon’s Paris etching](https://www.metmuseum.org/art/collection/search/371650).
