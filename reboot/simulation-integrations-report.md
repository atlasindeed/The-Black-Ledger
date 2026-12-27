# Household provisioning, commuting, tools and probate

December 26, 2026. Matched source: public dev `914f7459` / private dev `8b5c1778`. Engine work only.

| Change | Matched evidence | Remaining work |
|---|---|---|
| Cross-ward core provision paid by existing direct kin | Two 52-week seeds (1851, 1853): 565/461 sponsored local purchases, net local staple sales +79/+68; hungry-person-weeks 1025→964 and 985→908; all 6,033,006d conserved. | Terminal hunger counts rose 19→21 and 19→25. No change in closures. |
| Chronological named commuter attendance | Optional `chronologicalCommutes=true`; two 13-week pairs: 106 zero-attendance commuter-weeks→0, actual attendance equivalents 650→747.15 and 689→774.125. Both routes retained finite seats; exact replay. | Route saturation, cost of commute and modest hunger increases. Not a capacity expansion. |
| Ordinary farm-tool demand | Existing `ordinaryTools` option: two 52-week pairs, 0→4 and 0→7 paid purchases, all physical stock accounted for. Both 104-week replays exactly match; 4 and 3 tools reach 12,480 paid work units. | Seller runs out of staffed supply, so funded replacement only proven in a controlled test. Finite demand and roster/cost feedback are next. |
| Background estate possessions | Two actual ordinary purchases, one with a named heir and one without, settled by controlled mortality at a real year boundary. Property ID and physical custody preserved; exact save/reload. | Recorded unclaimed custody is not sold automatically. |

Family provision selection, ordinary funded item purchases, attendance, and estate custody reuse the existing settlement paths. No new funds or actors were introduced. The scheduler option is a saved experiment, not enabled by default. The final reconciled focused run passed all 12 checks, including existing possession and terminal regressions.
