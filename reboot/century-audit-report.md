# Unattended Blackwater: two identical centuries

December 24, 2026. Native Node execution, canonical seed 1851, zero player commands. Two separate processes; the second saves and reloads at year 50. All 101 yearly complete-state SHA-256 hashes and all sampled measures match byte for byte. 218,400 four-hour blocks each; every penny conserved. The player is an inactive starting person, not removed from the world; ordinary background continuation proceeds after campaign death.

Final state SHA-256: `b9030c4f91b2f2d28c9f843a15ddae6112bf91be6db700c26319eb05a8505a90`.

| Year | Named living | Children | Named jobs | Aggregate jobs | Live surnames | Births | Deaths | Marriages | Open firms | Reopenings | Treasury (d) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 340 | 10 | 0 | 17400 | 84 | 0 | 0 | 0 | 14 | 0 | 1997726 |
| 1 | 350 | 29 | 12 | 17400 | 82 | 19 | 9 | 22 | 16 | 15 | 1953455 |
| 10 | 407 | 94 | 14 | 17400 | 76 | 93 | 26 | 51 | 16 | 285 | 1802567 |
| 25 | 400 | 55 | 12 | 17400 | 71 | 141 | 81 | 88 | 15 | 747 | 1725346 |
| 50 | 400 | 113 | 15 | 17400 | 60 | 292 | 232 | 144 | 18 | 1533 | 1642291 |
| 75 | 400 | 128 | 14 | 17400 | 44 | 493 | 433 | 251 | 17 | 2266 | 1555771 |
| 100 | 397 | 84 | 15 | 17400 | 38 | 619 | 562 | 366 | 17 | 2997 | 1481866 |

## Actual stories and evidence

- Of 91 tracked founder individuals, 68 still have a living descendant or are alive at year 100. These are not disjoint dynasties: family trees overlap. Largest recorded line: Leonard English, 116 living linked descendants.
- Caleb Moss leads measured wealth initially and at year 25; Olive Kent leads at year 50, Jack Bell at year 75, and Myrtie Ward at year 100. Worth is personal cash plus estimated firm holdings, not total societal wealth. The five wealthiest adults account for 10.7% of measured adult worth initially and 37.6% at the end.
- Fen Railway and North Mill pass from Mary Lane and Edwin Lake to Fanny Dye; Cobb Bakery and Union Hall pass from Flora North and Caleb Moss to Myrtie Ward. The actual ownership ledgers show these changes.
- The inactive protagonist dies in week 3005 without an adult heir; the city keeps running. Migration reserve remains untouched.

## Not a convincing economy yet

- Only five autonomously founded businesses in 100 years, all in year one. Reopenings: 2,997, about 30 per year across fewer than 20 firms. This churn is not credible. Prioritize closure causes, replenishable demand and viable entrants/exit, not merely lowering a counter.
- Named jobs remain in the low teens even as adults number in the hundreds; aggregate jobs stay static at 17,400. Goods and named workers are the next meaningful slice.
- Named population exceeds its intended 400 ceiling by seven at year 10 (detailed births bypass the background cap). Only 38 living surnames remain versus 84 initially; name changes, line extinction and demographic caps all contribute. The reserve was not drawn, so this does not prove ongoing migration.
- Money remains 6,033,006d; the town treasury falls from 1,997,726d to 1,481,866d while regional balances grow from 2,000,216d to 2,360,842d. Conservation is not economic health. Production and consumption need named, funded counterparties.

## Reproduce

Run `node reboot/century-audit.mjs > century-a.json` and `node reboot/century-audit.mjs --reload > century-b.json`; compare the files. Each yearly report includes complete-state hash, current ownership, ranked fortunes and living founder links. This is the actual shared simulation, not a second engine. Separate character seeds and hidden luck remain future work.
