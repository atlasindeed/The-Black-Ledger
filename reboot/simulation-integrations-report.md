# Household provisioning, commuting, tools and probate

December 26, 2026. Matched source: public dev `914f7459` / private dev `8b5c1778`. Engine work only.

| Change | Matched evidence | Remaining work |
|---|---|---|
| Cross-ward core provision paid by existing direct kin | Two 52-week seeds (1851, 1853): 565/461 sponsored local purchases, net local staple sales +79/+68; hungry-person-weeks 1025→964 and 985→908; all 6,033,006d conserved. | Terminal hunger counts rose 19→21 and 19→25. No change in closures. |
| Chronological named commuter attendance | Optional `chronologicalCommutes=true`; two 13-week pairs: 106 zero-attendance commuter-weeks→0, actual attendance equivalents 650→747.15 and 689→774.125. Both routes retained finite seats; exact replay. | Route saturation, cost of commute and modest hunger increases. Not a capacity expansion. |
| Ordinary farm-tool demand | Existing `ordinaryTools` option: two 52-week pairs, 0→4 and 0→7 paid purchases, all physical stock accounted for. Both 104-week replays exactly match; 4 and 3 tools reach 12,480 paid work units. | Seller runs out of staffed supply, so funded replacement only proven in a controlled test. Finite demand and roster/cost feedback are next. |
| Background estate possessions | Two actual ordinary purchases, one with a named heir and one without, settled by controlled mortality at a real year boundary. Property ID and physical custody preserved; exact save/reload. | Recorded unclaimed custody is not sold automatically. |

Family provision selection, ordinary funded item purchases, attendance, and estate custody reuse the existing settlement paths. No new funds or actors were introduced. The scheduler option is a saved experiment, not enabled by default. The final reconciled focused run passed all 12 checks, including existing possession and terminal regressions.

## Prototype integration, 26 weeks

All six actual prototype replays (two seeds; prior baseline, integrated default, chronological option) maintained 6,033,006d, valid holdings, unique accounts and employment records, and exact save/reload and next-week continuation.

| Seed | Prior baseline hunger person-weeks | Integrated default | Chronological option | Integrated default paid tool sales |
|---|---:|---:|---:|---:|
| 1851 | 157 | 163 | 287 | 4 |
| 1853 | 170 | 190 | 218 | 7 |

Closed-firm counts were unchanged (4 and 1), and the dedicated tool seller still ended without sufficient payroll. The chronological option is not a default; higher cumulative hardship in the combined prototype warrants further investigation. Standalone improvements must be evaluated in the actual combined campaign before main promotion.

## Combined personal debt

Two seeded ordinary campaigns reproduced a spouse payment to the wrong creditor: 68d actual bank debt, only 4d received by the bank, 64d sent to the court even though the personal combined balance went to zero. Shared settlement now routes the full 68d to the bank, while preserving the total originally owed, sponsor capacity, and cash conservation. The same helper serves self-pay, family, and existing organizational support. The legacy stale bank-only component is reconciled to the recorded total before further settlement or inheritance, never re-created or recovered a second time. Four focused tests verify actual timed loan, ordinary CLI, mixed creditor accounting, inheritance, and exact replay. Nine neighboring estate and savings tests pass.

## Funded late-meal clearance

The normal weekly transit payroll arrives after household food settlement. The correction lets an otherwise unfunded, still-unfed resident buy one available local bakery or regional portion from their own newly received same-week wages. It records the actual payer, receipt and fulfilled slot without reopening industrial retail books or bypassing available local staple stock.

Across 52-week paired runs, 62/59 actual purchases in the ordinary campaigns reduced hunger person-weeks 964→941 and 908→893; 52/43 purchases in the unified prototype reduced 1091→1076 and 1197→1174. Ending hunger was 21→17, 25→24, 19→24, 24→23 respectively. All quarters reopened exactly; ledger and weekly provisioning reconciled.

## Optional physical economy extensions

- **Representative aggregate textiles:** `aggregateRegionalTextiles` models carried regional stock and a bounded 52-cohort external replacement pool, allocating finite fibre fairly to funded orders and limiting outside intake. Two 52-week matched prototype runs preserved all 25 observed economic and hunger metrics under calibrated capacity, while deliberate shortage tests retained unsold textile stock and reduced actual paid wages. Prices remain fixed, and this aggregate representation does not model external production wages.
- **Regional bids:** an observed one-off exterior bid is separate from the standing domestic ask. `ordinaryExternalAutonomy` permits eligible NPCs to accept actual surplus bids. In two 52-week seeded demand campaigns, four additional lots were sold each, without reducing domestic volumes, prices or paid wages. Actual paid cargo and buyer consumption followed. Hunger person-weeks rose by 8/3, while producer cash improved by 18d/15d. No default autonomous bidding.
- **Transit staffing:** `transitExpansion` uses existing private ownership and paid review/hiring to authorize one additional funded roster position, with additional service capacity contingent on current paid work, no fabricated stock or vehicles. In both 26-week chronological prototype pairs, hunger person-weeks declined 287→266 and 218→208, and Fen denied journeys declined 11,943→11,313 and 10,414→9,477. Actual fare burden increased. Keep optional pending affordability and service-window work.
- **Shared durable counters:** `ordinarySharedCounters` uses actual paid same-ward retail service capacity, stock and wholesale/retail funds to sell goods when the dedicated seller lacks staff. In two matched 104-week continuations, five naturally worn tools were replaced and one additional first tool was bought (baseline zero replacements). Producer payroll increased by 6d/12d; endpoint hunger rose 38→40 and 43→47. This creates an actual alternative market boundary, not guaranteed business viability. All matched continuations conserved money and reopened exactly.

The inventory-feedback policy was separately tested and not included: it reduced idle stock but did not produce sustainable business viability.

## Ordinary company membership and work

In two actual funded company/branch scenarios, an employee's voluntary withdrawal from the association previously destroyed their otherwise independent lawful freight appointment. Withdrawal now changes only membership when the workplace has no membership requirement. The same timed actor action works for either player or NPC; the actual corporate title, treasury, and employment record remain intact. In the following week the existing employer paid the worker 12d for 106 recorded work units; earlier baseline paid zero. Membership-dependent jobs keep their original departure rule.

The reconciled second tranche passed 23/23 focused tests before company continuity; its two added actual company regressions also passed. In the actual 26-week combined prototype, late food and debt changes brought cumulative hunger to 160/185 (previous integrated 163/190); enabling all new optional policies plus chronological commuting yielded 262/204 (prior isolated chronological 287/218). All four exact quarter reloads and continuations passed with 6,033,006d; no ownership/account/employment conflicts. This supports the individual contracts but not default activation of the optional mobility and trade policies.

## Scheduled transit departures

The optional chronological scheduler originally spent the entire weekly 90-seat route pool in the first one or two days. `transitServicePolicy='daily'|'windows'` preserves that same weekly capacity, with the latter distributing each day's slots across morning, midday and evening. Unused slots expire rather than being assigned to fictional boardings. Existing daily ticket prices and validity remain unchanged; boarding requires an actual available slot.

Two 26-week prototype comparisons (chronological → daily → windows) measured cumulative hunger person-weeks of 287→245→178 and 218→206→187. Remote coarse workers' total fares fell from 2,533d/2,347d (weekly pool) to 1,422d/1,585d (windows). Windowed service used 4,392/4,393 of 4,680 weekly-period route slots and preserved actual evening boardings. Real remote work earnings, net fare burden, and endpoint hunger still vary; do not treat capacity allocation as guaranteed welfare. All matched simulations conserved currency and reopened exactly.

In the combined 26-week prototype with all second-tranche options, adding the scheduled departure windows reduced hunger person-weeks from 262 to 169 (1851) and 204 to 185 (1853), compared with the integrated default's 160 and 185. Both six-month continuations passed the full account, ownership, employment, custody and exact-reload checks; 10/10 targeted combined regressions passed. This makes windows the stronger optional service schedule, while the default native policy remains unchanged.

## Regional food, local agricultural entry and authorized wholesale

- `aggregateRegionalFood` carries actual bought/produced representative regional portions across weeks up to their authored service life, replenishing only funded need within the finite capacity. Two calibrated 52-week prototype pairs preserved all 28 observed economy, food and hunger metrics; 897,089/896,995 paid portions consumed, 894,489/894,395 produced after 2,600 carried opening portions. A deliberate 17,000-portion capacity stress caused 3,191/3,219 funded unmet import requests, without payment for failed deliveries. Existing local purchases continued. All stress shortages fell in the last processed ward, a deterministic ordering issue awaiting separate pooled procurement tests. The representative exterior still has fixed prices and does not claim named outside agriculture or payroll.
- Added one approved but **unbuilt** agricultural land offer in Northfields. Two independent actual founders acquired it in separate source-enabled 52-week campaigns, paying 40d and 60d working capital. Funded flax shortages fell 65→26 and 83→16, with actual 156/288 local lots and 324d/564d paid source wages. One mill still failed when source stock reached capacity and supplier service stopped; that concrete causal bottleneck is next. In the already-supplied historical unified prototype, held source and economy were unchanged and the added parcel remained an offer, not an invented farm.
- Shared wholesale counters reuse proprietor quote actions. A local titleholder may explicitly authorize a positive wholesale price, or withdraw the durable-specific offer with zero; no free sale. Standing consent persists until revoked or title changes, not merely owner presence. Actual 5d seller receipt and 8d customer payment preserve quote provenance. NPC and player use the same timed action; no silent sale of player property; current chain definitions exclude simultaneous business-input and durable-retail products.

Two 26-week integrated all-option replays with food capacity and Northfields offer produced the same cumulative hunger 169/185 and named industrial paid actor-weeks 2427/2429 as the prior scheduled-service option; all world invariants and exact saves/continuations passed.
