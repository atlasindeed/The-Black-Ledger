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

## Retained stock, actual owner provisions and unclaimed personal property

- Direct-source inventory at physical capacity no longer prevents a funded, actually staffed supplier from serving an existing paid stock order. In Northfields seed1851, the former full 30-lot farm could not sell despite real mill shortage. The new actual paid service week sold eight existing lots without inventing production. First mill closure moved from week35 to week41; 52-week paid deliveries 156→178 and source wages 324→432d. Seed1853 was unchanged. Later failure from loss of paid mill employees remains open. Cashless or unappointed suppliers cannot sell through the paid-service path.
- A successful stall was selling every delivered good, leaving its detailed sole proprietor unable to draw an own portion after weekly clearing. The existing timed retention request can now reserve one actual funded inbound serving, which arrives and is excluded from paid sales. An owner physically collects it with the normal time and stock action, or the reservation releases the next week. In the actual sixpenny life, 120 delivered, 119 paid sales, one retained turnip, 114d prior paid wages and 1d owner cash unchanged through the draw. Actual off-site, duplicate and unclaimed-release tests enforce title, presence and finite stock.
- Clean personal estates without legal kin no longer assign their cash, savings, transit holdings or possessions to an arbitrary unrelated individual. Actual cash/deposits transfer to existing town custody; transport shares use the existing public title, physical belongings remain in recorded probate custody, and no unrelated person is promoted. Actual legitimate heirs still inherit and collect their own physical property. No eligible adult player successor still ends play. Estates containing firm or industrial title, unresolved financial claims, active repair requests or goods escrow remain outside this narrower branch: the living-person title schema needs its own custody representation.
- Autonomous transit wage tests now locate a genuine funded request and independent observed approval/refusal in a bounded horizon, rather than rely on a pre-provision-fix exact week. A controlled replay disabling only the late wage-funded food clearance restored both former witness dates; the newer actual owner requests changed because household food needs had been met. The new tests retain real local observation, paid request, elapsed time, future rate and independent preference checks.

Optional `affordableCommutes=true` compares actual posted fare and currently feasible walking/attendance against existing wage evidence. In the prior standalone windows experiment two seeds had nearly unchanged overall hunger and improved realized remote wages minus fares. In the latest fully connected prototype, two 26-week runs preserved all accounting/replay checks, hunger person-weeks 169→170 and 185→184, recorded fares 3901→3227d and 4084→3070d. This is an optional voluntary NPC decision, not a fare subsidy or a prohibition on a player's paid ride.

Reconciled targeted tests: 29/29 (owner/source provision, outlet accounting, source-clearance, actual transit wage decisions and clean personal estates); adjacent optional mobility and regional trade 7/7, estate-related Missing Heir slice 7/7. The earlier first-tranche full suite was 519/522, including both now-repaired own-provision failures and one remaining pre-appointment paid-shift witness under investigation. The latest full-world native suite is not yet a reviewed main release gate.

## Municipal food procurement and funded aggregate wardrobe demand

The optional `aggregateRegionalFoodProcurement` contract treats the existing town purchasing pool as one real buyer when its current funded residual regional food orders exceed physical supply. Individual named purchases and actual local staple sales remain separate. Across two constrained 26-week runs the same total paid food was acquired, but aggregate funded shortages were shared proportionately rather than assigned to the final ward by loop order.

The paired `aggregateTextilePartialProvision` rule corrects the resulting all-or-nothing clothing gate: actual served aggregate share determines eligible existing waiting wardrobe replacement, missed food expense is reserved before counting discretionary savings, and actual cash/stock still cap purchases. Over two constrained 52-week pooled scenarios, domestic textile receipts recovered from 300d each to 32,700d/34,200d; actual food, named hunger, worker pay and physical raw/ward balances matched. Both calibrated unconstrained replays preserved exact state apart from selected flags. Neither policy assumes individual household decisions from aggregate averages.

## Actual owner work and prices

Ordinary controlling proprietors with recorded work attendance may observe and fund real local input purchases through the same existing actor action. Capturing actual 140 quarter-hours of owner labor allowed an owner-operated mill to buy a real 3d lot despite having no paid employee. Remote/unworked/unfunded owners still cannot. Two-year matched annual measurements showed no automatic extra trades from this eligibility alone, because actual working capital and seller price still constrained buying.

The ordinary surplus-price decision no longer raises its ask because a cost-compatible reduction is impossible. In the real falling reference/unsold stock case, a 3d ask was incorrectly raised to 12d; the corrected decision retained the 3d ask rather than manufacturing a new discount. In the affected 52-week campaign, buyer mill receipts 5,132→8,219d, remained open instead of closing; supplying farm delivered 178→242 lots and paid wages432→564d, while its cash fell110→74d and shortages rose22→33. Second seed unchanged. This is a genuine price-choice correction, not guaranteed profitability.

Shared title query helpers now distinguish the registered owner, living operating authority and actual beneficial account (corporate treasury and municipal transport holder already modeled). Two 26-week matched full states were identical, including all title and income records. This prepares a proper estate holding schema without creating dummy owners; minority and controlling heirless title migration remains unresolved.

## Ordinary repair and better-work choices

The optional autonomous durable repair choice uses actual existing paid workshop request, deposit, service and collection boundaries when an owned fitting article nears expiry and an affordable fitting replacement is unavailable. In two matched 104-week campaigns, 81 actual paid repairs generated 486d; real material, labor and service slots reconcile. New goods purchases and operating margins changed; endpoint hunger was unchanged40 / reduced47→43. No price subsidy or free repair, and the player retains explicit choice.

The optional ordinary net appointment policy compares two actual paid work periods and intent-recorded commute fares with an actually observed funded local vacancy. Four residents voluntarily changed posts across two 13-week campaigns, preserving earned former transit wages and actual timed resignation/application. Hungry-person-weeks declined8→4 and12→11, while two routes lost actual staff and service capacity. Industrial unclosed accrued-pay guard remains enforced; ordinary funded replacement recruitment is the next separate candidate.

Combined final annual prototype gate (all new options except the subsequent replacement recruitment experiment): two 52-week normal and experimental campaigns conserved 6,033,006d, maintained unique nonnegative accounts and valid property, savings and employment, and reopened every 13 weeks with exact next-week continuation. Hungry-person-weeks normal→experimental: 1,076→996 and1,174→958; ending hunger24→22 and23→16. Open firms14→9 and16→16 respectively. Paid industrial actor-weeks4,658→4,675 and4,629→4,750. Extra closures in the first seed remain an economic tradeoff requiring actual causal review. Targeted combined suites passed 12, 11 and 12 checks across food/repair/owner-work, title, price and prior stock/consent boundaries.

## Integrated experimental campaign

The named `--integrated-experimental` profile composes the existing prototype with the fifteen audited options: chronological and affordable commutes, finite scheduled transit windows, independent expansion and replacement hiring, finite external trade and autonomous bids, finite regional food and textiles, pooled food procurement, proportional clothing provision, shared retail counters, paid repair choice, net appointment choice, settled employment reporting and voluntary standing durable listings. Existing saves and ordinary defaults remain unchanged.

Replacement hiring uses existing observed paid vacancies and appointment rules; a pending applicant never creates capacity until paid work. Two 52-week paired campaigns restored actual route service capacity from 30/0 and 0/0 to 90/90 and 90/120 seats. Standing listings are authorized by the proprietor at a real posted price and enable actual locally available stock sales when the owner is off duty; no fictitious sales or repricing. In the mature combined two-year campaigns, 6,033,006d remained conserved, quarterly saves and exact continuations passed, and hungry-person-weeks were 3,503 and 3,199 versus previously measured defaults 3,602 and 3,502. Ending hunger was 44 and 40; both had 16 open firms. These are two seeds, not proof of universal economic stability.

The optional employment report distinguishes nominal roster and appointment counts from physically supported paid wage-equivalents, reconciling actual pooled payroll and food outlays. Industry estate evidence records actual title transfers and beneficiary/custody outcomes; the Missing Heir puzzle reads the same archived facts without changing inheritance policy.

Integrated focused gates: replacement/title 17/17, standing offers and reporting 13/13, Missing Heir 9/9, initial selectable profile 8/8, living connected projection 41/41. The named profile's final activation regression includes the standing listing switch.

The complete named-profile activation (including the fifteenth standing listing switch) passed 8/8 tests, including direct fresh CLI creation, exact previous manually selected flags, 13-week play/save/replay and actual funded local sales.

## Household replacement and dependent reserves

The ordinary funded household replacement purchase now retires its expired, accessible, same-owner household item rather than leaving an accumulating duplicate. The archived title records actual buyer, seller, price, original transfer history and successor. Manual purchases may deliberately retain an old item; inaccessible, serviceable and inherited holdings are not indiscriminately removed. In two matched 104-week continuations (weeks 105–209), 344 genuine paid replacements retired old vessels (161 and183). Paid sales remained identical (419 and438 cumulative), as did all sampled resident cash, wages, hunger, firm stock, workers, and complete town/regional accounts. All four saves replayed exactly. This makes durable property lifecycles consistent without introducing demand or boosting receipts artificially.

A narrow family reserve correction now lets an independently funded minor pay their actual food bill before drawing their already-fed parent's last small reserve. Ordinary solvent family sponsorship is unchanged. Across four paired 52-week campaigns, two state histories remained identical; nine unnecessary emergency support charges were avoided in the other two and all three genuinely needful observed emergency meals were maintained. Total hungry-person-weeks changed 893→892 and 1,174→1,168 in the affected campaigns; minor hunger/end-week hunger did not change. All monetary and physical provision accounts and replay hashes passed.

## Settling household departure and same-week food availability

Both spouses must settle **all** registered local business holdings before voluntarily leaving Blackwater. Previously the existing rule checked only ordinary firm holdings, allowing industrial and transport stakes to remain registered to permanently departed people. Actual seed1900 purchased a 119d omnibus quarter-share, departed with 9d, and later received 6d into the departed wallet. An independent spouse in seed1901 bought a 77d industrial quarter-share and could also depart while retaining it. The correction checks all three shared title kinds and does not transfer assets; the existing voluntary sale permits departure once the title has genuinely changed hands. Four new actual legacy/full-world scenarios and three related tests passed.

Provision assessment now permits a previously unfed, already independently funded local resident to buy newly baked bread when the bakery's ordinary production supplies the missing offer later in the same weekly settlement. Exactly six observed 3d buyers in the two-year replay received real newly produced loaves; bakery receipts increased only by actual transfers, its physical stock fell one per buyer and existing weekly provision cleared. Ending hunger 44→42 in one seed and 40 unchanged in the other. Across four matched 52-week default and experimental pairs, cumulative hunger changed 941→941 / 893→899 / 973→972 / 1020→1016; endpoint results were mixed. Every transaction and exact save continuation reconciled. This repairs a specific availability chronology rather than declaring economic stability.

## Accrued employee pay, workshop provenance and stock-aware procurement

Three separately selectable economic policies now preserve (1) actual completed cooperative duty, (2) accrued standard industrial work when a worker voluntarily resigns, and (3) a workshop article's paid materials and work provenance.

- Cooperative duty may generate an employer obligation from actual completed scheduled units, subject to the existing named-duty wage. Four shifts (64 units) generated 2d in two genuine playthroughs; a funded 1d installment and later funded 1d installment paid the same claim in full despite zero subsequent output. Actual estate payments follow the recorded settlement. Four matched 52-week ordinary/constrained revenue runs retained exact economic state, since those profiles produced no detailed unpaid duty. Across 416 aggregate settlements, actual gross payroll planned against produced lots was fully paid; no new pooled payroll arrears are inferred from a nominal roster.
- Standard industrial accrued-wage exit preserves actual completed work, not imagined future attendance. Resigning with 160 actual units earned a 6d claim; re-employment during the same period did not duplicate it. A genuinely funded 2d installment left 4d outstanding until later receipts allowed payment. Two naturally evolving 26-week trials recorded 40 real former-worker claims, 78d paid and 18d outstanding. Hungry-person-weeks moved 135→132 and 153→98; employment conflicts remained zero, currency reconciled, and the disabled option matched exact original state. Distinct forward orders, construction, outlets and workshops retain their existing exit rules.
- Maker provenance follows paid materials, dated manufacturing batches, individual physical units and recorded named paid labour in existing pottery and footwear workshops. In two paired 13-week campaigns, 76 actual held purchases had traceable production histories. Every non-provenance state matched exactly; no sale price, grade or premium was created. Legacy stock remains unattributed. Existing custody records preserve household-retirement provenance.

A separate optional procurement cap accounts for already-held materials before buying more raw input than actual scheduled production needs. Two four-week observed checkpoint pairs kept the same output, actual named staffing, missed provisions and posted terms. Processors retained cash while carrier and farm receipts fell during stock drawdown. A real 24d funded wholesale order dispatched exactly as before (16d material, 6d labour); the paired world snapshots conserved the full 6,033,006d. Longer comparisons must measure upstream viability before changing the integrated profile.

Two actual disinheritance cases now distinguish playable adult succession from legal estate distribution: the separate spouses received the recorded 125d and railway title / 100d and bakery title respectively, while the disinherited adults became playable without receiving those holdings. New event and legacy display evidence reflect the real independent outcomes; title and cash policy are unchanged. Two paired seeds match after normalizing only the corrected event evidence.

The five candidates above pass 11 integrated focused tests and a further eight direct industrial/cooperative wage-claim checks. The ordinary owner-provision terminal replay was also rerun from the correct source directory and passed all five checks.

## Shared earned-payment boundary and integrated campaign v2

Ward, industrial and transit accrued wage claims now call one common validation and actual cash settlement helper; their distinct eligibility, wage calculations, timing and recorded legal recipients remain unchanged. Seventy-two exact state comparisons, including partial payments and estate settlements, passed without stripping fields. Existing transport and industrial transfers have the same actual settlement outcomes.

The second integrated experimental profile adds the three separately tested wage/provenance policies. Matched 52-week campaigns with the same fifteen-option control, prior local fixes and three new options conserve all 6,033,006d and reopen every quarter exactly. Hungry-person-weeks 972→865 (1851) and 1,016→899 (1853); final hunger 25→20 and 25→14. Open firms 14→13 and 13→15; paid named industrial actor-weeks 4,756→4,698 and 4,727→4,506. Dated industrial claims: 78 claims/176d earned, 163d paid/13 owed in 1851; 83 claims/190d earned, 177d paid/13 owed in 1853. The corresponding 90/62 held maker-traced articles were produced and bought with existing funds, stock and labour. The stock-aware procurement option remains separately selectable.

The shared ordinary succession resolver also retains already-earned transport attendance if an adult heir changes from coarse to detailed player simulation immediately before the weekly route payroll. Two actual five-day workers previously received no wage after inheriting the role; they now receive their existing 2d wage exactly once. A third actual heir had zero recorded attendance and receives no wage, with the rest of that saved world exactly unchanged. Existing inherited 28d cash, 48d debt, industrial holdings, route appointment and location remain intact. Three new and six related tests pass, and legacy saves reopen exactly.

The shared wage-adapter checks pass 15/15; the v2 fresh terminal/launcher exact-option and succession tests pass 6/6. The development-map verification passes 6/6.

## Further independent economic options

The established-kin provision option completes a previously missed meal only when an older resident received ordinary support from the same eligible family member in the prior week, the supporter becomes actually eligible after receiving wages, and the unserved recipient is still present. The supporter and dependent minors must have received their own provisions. Prior retry transfers cannot establish new automatic eligibility; a real purchase pays the actual seller and clears one slot. Across four 52-week matched ordinary and experimental campaigns, elderly hungry-person-weeks changed 407→404, 422→408, 543→514 and 547→540. City-wide endpoint results vary. The opt-out campaign matched exactly.

A stock-aware processor option uses existing raw inventory against current paid work and actual finished-product capacity before placing a new order. Two 26-week comparisons kept source/cart wages and all four upstream chains staffed; hungry-person-weeks 488→440 and 514→519, with one additional ordinary firm closing in each seed. A separate optional safety-stock quote surveys an actual funded physical supply shortfall and renewed paid sales, then permits up to eight additional raw lots after covering the next shift payroll. Two matched recovery windows produced a stable eight-lot holding and a real 16d timing transfer to the carrier without changing output, wages or hunger. No permanent subsidy or speculative forecast is used.

A definition-driven workmanship option introduces one ordinary carefully finished vessel. The 4d article consumes two actual paid manufacturing capacity units per lot rather than one; catalog service life is 260 weeks rather than 156. Buyers use real current funds beyond their existing household reserve, compare the posted ordinary alternative and only buy the variant when the expected service-life cost is lower. Ordinary and premium vessels fulfill the same household replacement function. Two matched 26-week trials recorded 31 paid premium purchases (124d), 30 with an ordinary alternative available. Combined pottery receipts and wages increased; operating margin remained negative, and cumulative hunger was unchanged/slightly lower (135→135, 152→151). The prototype establishes differentiated cost, stock and genuine choice rather than declaring commercial success.

Maker-traced footwear retirement now retains the actual original production and purchase history when paid replacement removes a worn fitted item. Two natural 39-week continuations archived 35 previous physical titles; all 174 sold tracked units remained identifiable against shelf inventory and active or archived holdings. Six exact whole-state checkpoint comparisons matched the baseline after removing only the new historical archive. Household retirement retains its existing separate record. Legacy unrecorded maker provenance is not invented.

The optional late family, inventory reserve and workmanship policies remain separate from experimental profile v2. Integrated affected regressions pass 18/18.

## Definition-driven family businesses and voluntary expansion

The ordinary industry authoring contract accepts opening-family groups by authored group key rather than hardcoded person ID. Actual connected kinship and current reciprocal marriage records choose distinct eligible owner families and an independent worker-family group. The historical assignment records actual selected people, kinship paths and any unfilled preferences; the rest of the staff use the existing ordinary employment attachment. No marriage, person, title cash or employment is manufactured. Existing non-opt-in authored and default worlds remain byte-identical.

The four-stage paper example uses two proprietor families and a third supplying four of ten employees; six are unrelated to the selected family groups. Seed1851 selects the Chen and Izquierdo proprietor families and Chappell workers; seed1853 selects Schmidt and Kaufman proprietors and Ojeda workers. Each of the four existing-capital sites receives 240d, all ten roles are actual unique appointments, and the visual/premises bindings resolve. At 13 weeks the two actual chains created 336 lots each, converted 300/295, paid 276/280d wages and recorded 283/278 paid writing-paper purchases. The normal author-world CLI emits the identical opening audit/save. Oversubscribed workforce-family slots report actual unmet preferences instead of stealing other work. [Definition and authoring instructions](industry-opening-family-authoring.md).

An optional actor-neutral venture expansion reserves the existing 16-quarter-hour commission action for a locally present controlling proprietor, validates the same mapped premise and available real firm funds and materials at completion, and hands the contract to existing named paid construction workers. It does not automatically commission projects. In both actual two-year seeded cities, Flora North invested 120d from her operating bakery (40d material, 80d crew escrow). Existing crews worked 40 paid days over weeks 105→109; the registered site retained its title, footprint and address while level increased 1→2 and rent 14→18. In 13 subsequent compared operating weeks, receipts 1,779→2,256d and 1,968→2,472d; net returns 986→1,327d and 1,118→1,495d, with higher paid rent. This is evidence for this specific voluntary investment, not a universal profitability rule. Currency and every mirrored save replay reconcile. The existing municipal procurement and unbuilt reserved crossing contracts remain separate from actual newly registered roads.

Family authoring and venture expansion pass 12 combined focused regressions in the current source.

## Reproducible long campaigns

The existing resumable annual observer now supports all four campaign profiles, accepts a persistent annual checkpoint directory and records a deterministic runtime source fingerprint, full-state hash, and exact next-week continuation hash. Requested checkpoint or event output paths cannot overwrite existing artifacts. Previously observed annual metrics are retained when the exact matching saved profile and source resume; legacy logs label the starting year of newly collected household metrics.

An actual experimental seed1851 two-year campaign completed both uninterrupted and as year one plus resumed year two. The complete yearly reports, event records and final save bytes match; a deliberately mismatched saved state hash is rejected before writing outputs. Both observer tests pass with the extended gate enabled.

On the current integrated family-authoring and venture-expansion source, the seed1853 experimental annual smoke also passes exact persistent save/reload/next-week verification, with a recorded source fingerprint and unchanged 6,033,006d.

## Retail receipt attribution and organization office authority

The shared named retail settlement records the actual sold commodity and actual payer rather than labeling every controlled venue's purchase as the same product. Every buyer receipt, stock decrement, seller receipt and company statement now uses the same product and price. Four paired 26-week default/prototype campaigns exposed 1,101 mislabeled purchases; all 2,104 candidate purchases reconcile product, payer, seller, stock and actual price. Money and exact saved continuation reconcile throughout, with legacy ordinary startup unchanged in a matched 13-week run. Existing demand quotas never bound any of the 415 tested baseline firm clearing attempts; increasing them indiscriminately is not justified.

An existing company director's personal management mandate expires on the actual office transition, rather than appearing valid until the next accounting period. Actual prior authorized transfers still stand. Both voluntary withdrawal and weekly mortality across two seeds preserve company title, treasury, employment and the selected successor; all four paired states match after normalizing only obsolete mandate removal and the corrected office event. The new director may authorize a new personal mandate under the existing rule. In both actual mortality cases a legitimate prior 1d transfer remains paid. The estate recipient and company director are separately recorded. Older saves display only currently valid authority.

Optional ordinary shift planning selects an earlier feasible departure only after a completed real home sleep reservation of at least 32 quarter-hours. It preserves existing physical commute, finite seats, fares, illness, restriction and other activity guards. Jasper Chen's actual first-week public attendance 140→152 units and payroll10→11d; Enoch Chappell's attendance140→156 and fares3→1d, with the same1d wage. Across two actual13-week comparisons, timed work 135,460→138,200 / 131,760→138,596 units; named wages 20,173→20,307d / 20,282→20,313d and recorded work fares224→207d /169→180d. Hunger endpoint14→5 /2→6, showing mixed welfare; improvement does not imply an automatic schedule change. Same cash conservation, unique employment, exact mid-sleep resume, and unchanged opt-out state.

## Deep family continuity

An actual year-11 campaign has 410 active named people, 33 archived background estates, and 592 distinct legal parent links at depth three and 96 at depth four. Direct lineage now renders those existing paths rather than stopping at grandparents. Abraham Chase's actual family tree grows from nine to 25 recorded people, including a living great-grandmother and deceased great-great-grandfather. Reverse paths reconcile, cycles and duplicate ancestors are handled, and viewer access is unchanged. Marriage, household assistance, succession eligibility and all financial/title state are unchanged.

## Enterprise liabilities and corporate custody

The optional standing-firm wage claim preserves the actual unpaid part of a completed standing appointment against the employer, separate from the proprietor's own debts. In the actual North Mill example, completed 160 quarter-hours earned20d; later real company receipts enable actual payment despite initial insufficient funds. A second actual insolvent cloth company closed with a 6d liability, paid its remaining2d and retained4d outstanding. Its controlling 75% and minority 25% titles then changed hands for recorded56d and14d without extinguishing the company's debt. The sole buyer's voluntary240d recapitalization subsequently funded the actual remaining4d wage payment; closure cash, title proceeds and personal debts all reconcile. Retirement cannot silently drop an outstanding employer obligation.

The separate corporate title custody option excludes representative company title from a director's personal estate and collateral. In two real no-heir founder examples, the previously unclaimed personal5d goes to town custody without converting the actual100d company branch into private property of an unrelated resident. Dormant company accounts, physical inventory and title remain distinct; previously earned ordinary standing payroll is settled once at the existing weekly boundary (actual12d plus8d rent from the branch), no further attendance is attributed to the closed company, and the former director's personal19d mandate expires once in the actual office vacancy record. The later custody does not repeat the same revocation. Corporate-only personal loan availability corrects from60→40d for the actual example. Both verified active-successor cases keep legal personal inheritance distinct from the new corporate office and title. Exact opt-out state is unchanged in the paired initial runs.

The combined corporate custody, office-authority and standing-firm-claim suite passes 11/11 on the current source.

## Explicit selectable campaign experiments

The named integrated v2 campaign remains the same default experimental ensemble. Fresh terminal, source launcher and resumable annual observers now accept the same validated, repeatable experiment names. Selection is canonical, saved in the actual new campaign, and dependency-checked. The ordinary and existing integrated profiles have no new flags unless selected; existing saves resume without reinitialization.

The optional daytime provision policy allows an actor with actual free daytime to buy a real known provision and return within the ordinary clock, rather than confining every extra food journey to the evening. Across the mature 13-week checkpoint it increased paid physical provision journeys 50→92, including34 newly earlier meals; total hungry-person-weeks remained474 and ending hunger19. Four matched13-week opening trajectories likewise retain exact money, saves, and unchanged measured hunger; three exhibit more genuine purchases. Existing weekday owner work, rest and actual travel/fare constraints remain intact. This is an access improvement for already funded residents, not relief for structurally unfunded needs.

Fresh terminal and prototype launcher tests select the same actual add-ons with identical state, reject duplicates and missing dependencies, preserve old profiles, reopen without resetting options and advance exact paired states. Integrated affected tests pass 9/9.

## Immediate corporate office vacancy and voluntary joint provision

A mid-period death of an actual corporate office holder now runs only the existing shared office reconciliation under the custody option. Active company succession immediately records the actual eligible member's title/authority separately from the personal heir; a vacant office retains actual branch cash and stock. Actual four controlled mortality cases reconcile without another weekly decision, fee, wage, new work or duplicate mandate expiry. Two ordinary weekly mortality comparisons remain exactly identical to the preceding runtime; the existing weekly settlement order is unchanged.

Two historical natural test witnesses moved after the corrected retail-product histories changed ordinary life trajectories. The other tests reproduce exactly their original criteria. The greedy-owner refusal test now uses seed1852 week30, worker120 and owner16: real local acquired and considered 4d request, affordable firm budget, documented refusal, no posted new contract. Dependent provision uses the same actual parent78/child336 in seed1853 week46 (6d parent reserve remains, paid own4d), and established family retry uses actual parent234 and child236 in seed1851 week21 after a real previous paid meal and 6d newly paid wage. No runtime criteria are relaxed. The combined affected regressions pass 28/28.

The separate joint-family provision experiment records two individually willing, reciprocal and physically present eligible parents' earmarked contributions toward one actual missed child's provision, when neither has enough for the whole price. It requires the prior actual missed need, current own provisions, other dependent meals, actual seller stock and individual available money. No shared dwelling, pooled wallet, pension or entitlement is presumed. In the actual mature thirteen-week seed1851 checkpoint, three genuine meals cost12d from separate paid family contributions; hungry-person-weeks 474→471, minor240→239, older205→203, endpoint19→18. In four opening 26-week matched runs no qualifying joint payment occurred and outcomes were identical. This contract remains separately selectable; it is not general relief for fragmented family cash.

## Integrated experimental profile v3

The three enterprise policies (standing-firm-wages, corporate-custody, venture-expansion) are now included in the named integrated experimental profile. A current-revision annual comparison using the v2 ensemble and the same ensemble with all three explicitly selected produced equal complete year-one saved states after excluding only the three additional policy flags and explicit selection metadata in both seeds. Hunger821/775 person-weeks, ending16/14, open firms13/14, and paid industry weeks4,667/4,720 were unchanged; all balances reconciled at6,033,006d and all annual checkpoints replayed exactly. This no-intervention parity supports enabling actual title/custody and employer-liability rules in the wider experimental campaign; genuine intervention and insolvent/estate examples are documented above. Other independently selected policies stay separate. Prior saved worlds retain their recorded options when opened.

Joint provision, prior related evidence and the shared campaign-selection regressions pass a further 15/15 checks in the integrated source.

The v3 fresh launcher and terminal, manual flag equivalence and explicit experiment validation pass all five focused regressions.

## Asynchronous local work offers and paid Central crossing approaches

Optional written work offers use an actual funded vacancy, current proprietor authority, one posted local premises/ward, dated expiry and an independently acquired notice. Real offer posting consumes four units; another actor's local reading consumes two; the actual normal employment application remains four units and revalidates the post. In seed1851 Dale Grady posted a funded 6d provision-work role at unit1376, then physically left. Tom Reed and another resident independently read the actual notice at1378 while the proprietor traveled, Tom accepted the single available slot at1382, and the subsequent applicant was denied. Tom completed158 actual work units and received one actual5d wage in the next settlement. Ordinary standing firm posts use the same record and their existing contact and qualifications. Across two matched eight-week opening campaigns, 28/29 actual posts, 7/10 reads and 7/8 hires occurred; hunger6→1 and0→1, named wages12,174→12,340d /12,334→12,277d. The option is selectable rather than a guarantee of better employment.

Two existing paid bridge projects were independently reproduced: Central paid360 worker-days and1,080d actual payroll; Harbour paid1,100 worker-days and2,200d. Their old reserved spans had no authoritative approach nodes and did not change the existing named travel graph. The new optional Central approach contract explicitly binds a verified authored plan to actual existing road gate and bank attachments, exact plan fingerprint and immutable approval snapshot. A named government clerk files, two independent named councilors choose actual approval or deferral, and only the actual owner with an approved acknowledged permit purchases the40d right and120d work contract. In the seed1868 sixpence playthrough both councilors approved, 4 timber and 80d of crew wages funded40 actual worker-days and approaches completed at week30, while the bridge still required30 days of work. Only after the Central bridge completed at week31 did the 142m built-unopened connection become a real recorded physical corridor. Seed1851 independently produced approval plus defer, no permit or paid approach. The existing travel graph and fares remain untouched: alternative named/representative crossing admission and single toll accounting are the remaining separate design. No automatic projects or hypothetical routes are made active.

Current integrated work-offer, central-approach and ordinary authoring test files pass 11/11.

The current named work-offer/approach experiment selectors, actual local work offer and actual paid approach tests pass 10/10. An existing integrated v3 campaign opens in the native ledger bridge and one actual walking action matches the same terminal-generated save exactly, including every stored selected policy.

The native Godot 4.8 headless source opening imports the existing verified art pack and opens an already-created integrated v3 save with posted-work-offer and Central-approach selections. Its before/after saved bytes are identical. The matching bridge walk replay is exact. The earlier integrated v2 full local native suite passes629/629 (including both previously resource-interrupted files); the current expanded release suite is running separately.


## Long-run circulation and estate custody

Paired 20-year seed1851 runs on integrated v2 and its prototype control conserved 6,033,006d at all 1,040 weekly settlements, with 20 exact annual save and continuation comparisons per run. Cumulative named hungry resident-weeks fell from 52,710 to 42,522 (19.3%), unmet provision from 51,197 to 41,268 (19.4%), and closed industrial facilities from 30 to 15 at year20. Industrial paid resident-weeks fell from 68,394 to 65,413, endpoint open firms from 24 to 20, and the second omnibus route ceased service. These measures distinguish materially improved provision from impaired employment and transport.

The later v3 source's four matched 104-week campaigns recorded hungry resident-weeks of 3,528→2,510 (seed1851) and 3,474→2,317 (seed1853). Paid industrial resident-weeks fell in both; open firms changed 12→17 and 24→15. Every annual save and next-week state matched its own replay. The estate-custody correction below receives a separate matched rerun.

A natural multi-decade dynasty benchmark exposed a later unclaimed-property save failure after exact annual checkpoints through year50. If a resident inherited an article already held in another estate, then died with no eligible beneficiary, the old holder ID survived the second transfer despite the new deceased owner's actual custody record.

Successive inheritance now transfers custody to the correct deceased estate while preserving the same item, original holding ward, title and record history. In a mature actual paid-property example, one existing item purchased for 3d transferred to its rightful spouse and then the spouse's heirless estate; the former holder53 and current owner61 mismatch is corrected to holder61, with money unchanged. An independently saved malformed legacy record recovers exactly that one holder field when the complete probate and item history corroborate it. The existing strict possession verifier still rejects conflicting history. Two additional actual 50-week campaigns reproduce the double inheritance using only controlled mortality boundaries; their actual paid products and legal families are not fabricated.

Five regression cases whose fixed seeded dates or experiment controls changed have been tightened to actual current alternatives: a newly stocked bakery purchase, a later paid route meal, a falling-reference supplier quote, full-source retained-stock clearing, and the included v3 earned-wage policy's disabled control. All former acceptance assertions are retained. Each test was independently demonstrated to fail with only its relevant behavior disabled or wrong at the witnessed settlement. The corrected combined targeted suite passes 17/17.


## Reviewed repaired-runtime acceptance

The reviewed source at [b424d6e](https://github.com/atlasindeed/The-Black-Ledger/tree/b424d6ec32b019c1dbedc3182112c8e26c4dcf8a) passed 689 native engine checks (1 deliberate long-observer gate skipped in the ordinary suite and run separately), 41 connected-client checks, and six development-map checks on Linux. The dedicated resumable observer passed both cases, including exact direct-versus-resumed annual events and state. Four matched 104-week repaired-runtime campaigns reproduced their complete prior hashes and conserved 6,033,006d.

A natural 62-year campaign progressed from the sixpence opening to an adult successor, retaining actual estate and enterprise title and exact next-action continuation. The original runtime reproduced a successive-inheritance save failure at week2757; the corrected runtime recovered the identical malformed save by repairing only two corroborated estate-holder fields. New and recovered saves then replayed exactly.

The paired 20-year V3 comparison (seed1851) measured 53,966→44,543 hungry named resident-weeks, 53,079→41,769 unfulfilled named resident-weeks, and 72,224→50,348 paid industrial resident-weeks. Closure events increased 90→154, reopenings 57→113, and the municipal treasury fell 59,693→28,805d. The separate town purchasing account rose 1,544,831→1,747,119d. Both arms conserved 6,033,006d at all 1,040 weekly settlements and exact annual continuations.

The integrated V3 policy remains an explicit experimental campaign. The ordinary default is unchanged. Real household benefit and sustained business viability are separate acceptance gates; subsequent isolated simulator work addresses measured input, employment, ownership and accounting gaps.

## Paid multi-input production and funded assembly planning

Definition-only bookbinding consumes real raw paper and additional paid timber within existing processor inventory, wages, work and output capacity. Two 26-week authored runs produced 52 bound ledgers and five sheets each; households bought the 52 ledgers for 11d apiece. The processor paid 312d for 52 timber lots, clearing with 146d rather than its opening 240d. A distinct three-input variant used paid coal as well, produced and sold 26 ledgers at 18d each, and ended at 272d. Neither case manufactures initial inventory. Existing definitions retain their prior settlement.

The opening land authority now reserves existing authored agricultural footprint and access before other facilities are assigned. In the additional bookbinding historical-source seed1853 city, all six land rights remain valid, and freight facility25 becomes unplaced rather than overlapping the field. Every other opening site, worker and account remains unchanged.

The optional co-product rule allocates shared paid processor capacity in response to actual prior funded misses, the downstream workshop's existing standing order, real current attendance, sufficient business funds and independent controlling proprietors. On current integrated v3 seed1851, at weeks65–68 the matched run made four additional paid leather lots instead of four meat lots; the workshop paid another 16d for materials and 24d wages, sold seven additional units, and ended at 126d rather than 109d. In seed1853 the same conditions occurred at weeks91–92. Explicit multi-input recipes retain their already-funded production plan.

A separate selectable exterior review considers a real dated ask above a standing posted bid only if the actual buyer can fund the complete profitable order. Two mature 13-week trials each funded a four-lot delivery at 6d per lot and produced four goods consumed in actual purchases, with 72d receipts and actual wages. There was no repeat order when funded demand ended.

The authored municipal room register uses existing rental actions, town receipts and occupancy records. In two campaigns the tenant paid 8d admission plus two actual 4d renewals, then lost the room when unable to pay. The same capacity became available, complete payment history survived exact reload, and invalid or duplicate occupancy is rejected. The current authored catalog contains two single rooms; they have ward identities but no physical building mapping.

Combined staged checks: 12/12 production, placement, exterior and prior authoring checks, followed by 7/7 native campaign selection, fresh co-product witness, tenancy and bridge checks. The two existing campaign profiles generated identical complete opening states across seeds1851–1854; two paired seeds then remained identical each week for 4 prototype and 13 integrated weeks with all new options off. Two 13-week campaigns with all three new options selected conserved 6,033,006d, each made one actual exterior accepted order, and reloaded exactly into week15. These are separate experiments, not changes to the integrated default.

The registered municipal-room policy now shares a single four-quarter-hour admission reservation and settlement between the player and ordinary detailed NPC actors. In both seed1851 and1853, actual NPC Nell Hart paid 8d from her own wallet at the local room provider and occupied units0–4. Kit Finch earned funds, traveled to the other ward, occupied units36–40, and paid 8d by the same boundary. No new tenancy is recorded until completed time, available registered room, actual presence and funds are revalidated. Three later weekly settlements and save/load matched exactly; Nell paid three 4d renewals, while Kit paid two and lost the room when unable to renew. The two unchanged legacy runs and all six focused cases passed.

Fresh household authoring can explicitly declare finite logical units and their initial legal family occupants. In both tested seeds, an authored Market unit binds the recorded Flora/Caleb reciprocal spouses and Olive's existing family lodging; a Borough unit binds the generated household's reciprocal parents and legal minor. Previously unknown residences are recorded only when selected by the authored unit rules. Existing street/family/paid lodging remains distinct; later household members are not auto-inferred. The same actual unit can be left for a paid municipal room by the shared timed action. Three focused tests and two exact legacy three-week replays passed; the verifier preserves unit identity, capacity and actual current residence.


## Dormant transport service and actual restart authority

A mature ordinary route's first new paid appointment previously required the last service period's receipts to cover payroll even when the route had no staff, no service and 121d unencumbered cash. Its local sole proprietor was available; no active staff or external manager could authorize a new appointment.

The selectable restart policy lets an actual local titleholder explicitly authorize a bounded 4d trial against existing route cash above its 100d reserve and accrued liabilities. It creates neither an appointment nor capacity. An independent eligible actor must physically acquire and accept the existing vacancy, attend and receive actual paid wages before service capacity returns. Ordinary continuation still requires actual service receipts; unused authorization expires.

On the archived year20 world, Flora locally reviewed and authorized the trial. Odessa independently took the existing Crown route from ward0 to ward3, acquired the Fen vacancy in person and accepted it. Her first actual 128 work units earned 1d and activated 30 seats; the next 160 units earned 2d and the route received 21d for 22 rides. The trial converted to ordinary service; 3d of the 4d authorization was used, money remained conserved and save continuation matched exactly. The paired control stayed dormant. A separate fresh controlled ordinary actor-exit scenario reproduced the restart through actual authority and worker action. Eleven focused adjacent cases passed, including unfilled expiry and exact disabled behavior.

The existing author-world command now accepts an authored-world-v1 envelope with industry and opening-occupancy definitions. Rule-only housing templates select actual eligible opening households by deterministic seed and unit identity, not fixed resident IDs. The same three-unit definition selected distinct legal named families in seeds1851 and1853, preserving recorded lodgers; all capacities and cross-unit membership validate atomically. The original explicit-anchor authoring remains supported. Actual CLI/direct opening audits and two-week saves matched in both seeds, six focused cases passed, and prior industry-only authoring remained whole-state identical.

## Cooperative capital and liquid holdings

The 1,992,600d held across eight ward accounts is operating capital, not unused household savings. In the year20 integrated-v2 archive, actual fibre expense 36,226,800d and export/domestic receipts 108,144,600d + 535,800d exactly reconcile with named wages 914,871d, former earned claims 48d and aggregate wages 71,538,681d. The 200d per-lot spread is paid out as wages. All eight employer balances therefore return to the same working capital despite gross transactions; no additional money is transferred to households merely because these balances are large.

The separate town purchasing account currently receives pooled aggregate wages and funds modeled aggregate consumption. Its annual improvement does not imply municipal-government liquidity: in matched year20 saves the municipal treasury fell from 86,499d to 50,474d while the purchasing account increased from 1,659,353d to 1,866,130d. The city models about 17,400 worker-related weekly aggregate provision slots, distinct from its approximately 42,945 ward residents.

Named adult liquid holdings (wallet plus backed personal savings, excluding ownership/share values) remain highly unequal. At year20 the richest tenth held 96.8% in the prototype and 90.8% in the integrated v2; median holdings rose 8d to 13d, while zero-liquid-holding adults fell 56 to 47. Both endpoints had 29 hungry adults, almost all with less than 4d liquid holdings. A lower cumulative hunger measure is not evidence of full population coverage or a mandate to redistribute enterprise capital.


## Cohort-funded aggregate purchasing and ordinary reopening decisions

An optional fresh per-ward household account now starts at zero and receives only actual earned aggregate cooperative payroll. Local bread and staples, regional food, finite pooled purchases and physical clothing use the same ward household cash instead of charging the town purchasing account a second time. The employer's operating capital remains distinct. Two four-week integrated campaigns paid 345,708d in actual aggregate wages each and 343,200d in food each; paid clothing was 600/300d, leaving 1,908/2,208d in the recorded ward cohort balances across each city. Eight-week scarce-food comparisons retained real cash where supply was unavailable, without representing that unspent food money as discretionary clothing income. Low-fibre low-wage runs produced over 50,000 genuinely unfunded modeled meal slots, with no manufactured payment or clothing. Eighteen focused cases and 28 feature-off comparisons passed in the isolated candidate; all selected cohort balances and receipts use actual cash and exact replay.

By year13 in current v3, 22 ordinary cloth closures concentrate among three actual sites. Two sites never sold any output despite 19 repeated 240d investments by the same controlling proprietor. The corresponding prototype could access local paid flax, whereas the experimental full-stock supplier in the same ward had no paid employees and the regional exchange had zero flax; the 260d regional quote exceeded viable buyer terms. Pooled buyer cash was not exhausted. Existing generic finished cloth orders still lack distinct downstream product/use records.

The optional ordinary reopening review lets the actual local controlling owner acquire the same input observation for a closed premise without buying anything before reopening. Prior repeated zero-receipt failures, actual current available offers and usable reopening funds inform voluntary keeper/reopen choice. In one actual four-week matched save, the proprietor inspected available offers and found none, then held the inactive premise rather than spending another 240d. No inventory, title, subsidy or output was created. The control owner had 1,260d and open firm 228d, while the observed-choice owner retained 1,500d and a closed firm with no cash. Both ledgers conserved money and continued exactly. Explicit manual choices remain available.

Legal adoption of an actual child now ends their old authored-unit occupancy record even if the home ward remains the same. It retains the original household history without presuming a room in the adoptive home. Actual cross-ward and same-ward adoption saves, two seeds and unchanged default adoption paths, passed five focused checks.


## Recorded fictional enterprise counterparties

The year14 actual snapshots include fictional service enterprises with no explicit recorded client. The older settlement substitutes a fixed fallback firm and can then book cash from it despite the absence of a recorded obligation. The optional strict ledger policy requires an explicit current recorded counterparty and valid assignment/title authority; it does not substitute a party or fabricate a new agreement. Existing valid referenced receipts remain unchanged.

Four matched weeks of the current integrated seed eliminated 1,244d of unreferenced payments, while the prototype eliminated 1,708d. Both matched campaigns conserved 6,033,006d and reloaded exactly; the integrated closure/reopen count stayed 1/1, while the prototype changed from 0/0 to 2/1. Disabled behavior is byte-identical. This is a correctness boundary for fictional account records, not a completed new career or a claim that eliminating unsupported receipts improves firm viability. The future abstract relationship/obligation authoring must supply genuine records before this policy is included by default.

## Optional integrations: matched acceptance, December 27

The complete local development-map, native simulator and connected-client regression pass on runtime fingerprint `559054d76982ed7f63a0b4a40819c1df511ae15bcfd4d0d3462eb3b1ab2950e4` finished with six map checks, 721 engine passes (one separately selected long observer), and 41 connected-client passes, without failures. The combined focused tests passed 35/35.

Four actual 104-week campaigns on seeds 1851 and 1853 compared the existing integrated profile against seven explicitly selected options. Both feature-off complete annual states and next-week hashes matched the previous reviewed profile exactly. All four held 6,033,006d and exact yearly save/replay. With the seven selected, cumulative hunger fell 2,510→2,422 and 2,317→2,191; paid industrial person-weeks changed 7,641→7,679 and 8,215→7,816. Open firms at year two changed 17→16 and 15→18, closures 15→19 and 28→43. The options have measurable activity and costs, but the mixed economic outcomes do not justify changing the default campaign. The separately named options are available to fresh campaign authors for further testing.

The separately enabled long-observer suite also passed both cases, including identical direct versus resumed annual records, closure events and saved state.


## Municipal budget review

The optional municipal-budget-review campaign experiment uses the existing civic authority and rent appropriation mechanism. An actual council must approve a 26-week term from recorded receipts and real budget evidence; the approved law applies only to future settlement, and existing legacy terms remain intact. Two independent councils deferred; a third approved and the first qualifying settlement moved 45d of actual 182d Town rent receipts. No new charge, tax or currency was introduced. Historical authority is validated at payment. The findings remain separate from overall fiscal viability.

## Existing provision outlet capacity and investment appraisal

The actual year-28 city had 458 provision outlet records, 413 open, and 384 open outlets with no lifetime sale, retaining 23,004d. Repeated local founder entry used the same residual wholesale bulletin even while the same owner had idle existing stalls. The selectable outlet-portfolio-review experiment budgets projected new supply against the one actual public notice and requires real paid sales plus exhausted physical service or storage capacity in the existing open local portfolio before autonomous expansion. It does not cap ownership or remove voluntary manual investment. On the actual year-20 world, the next 26 weeks reduced new outlets from 27 to 1 and never-sold idle capital from 11,760d to 10,200d, preserving paid wages, cumulative hunger (488 resident-weeks), and actual final hunger (15); physical cumulative sales were 44,593 versus 44,588. Both runs conserved currency and reproduced exact saved continuation.

## Optional investment and budget reviews: matched acceptance

Exact runtime fingerprint `b0b8b02ffe4c8ebed187cb0c8ad280a11976158fc37e743a67be0dde06e7ec4f` passed 725 engine checks, 41 connected-client checks, six map checks and both separately enabled long-observer tests. The combined focused suite passed 16/16. The four actual 104-week runs with the previous seven selections and all nine now available preserved all 6,033,006d and exact annual continuation; seven-selection states and next-week hashes are identical to the preceding reviewed source for both seeds.

With all nine selected, compared with the previous seven-selection runs, provision outlets fell 32→20 and 33→21, while actual outlet sales rose 6,275→7,160 and 6,342→7,349. Never-sold open outlets fell 10→1 and 10→0. Paid industrial person-weeks rose 7,679→8,281 and 7,816→8,402, while cumulative hunger increased 2,422→2,468 and 2,191→2,359. This is useful productive restructuring, not a general economic resolution. Both new experiments remain explicitly selectable.


## Reciprocal local industrial employment applications

The optional industrial-applications selection uses a four-quarter-hour timed application from a current, locally acquired funded industrial notice. It supports available workers and existing local cooperative workers considering a better recorded wage; the existing employer's actual earned duty survives a voluntary transfer. The same completion validator applies to the player and independently scheduled named actors. A different existing industrial appointment can be left through the existing accrued-duty exit action before applying.

An actual actor with two completed cooperative shifts kept a one-penny earned claim through the timed application and received it at the ordinary boundary. An authored eight-penny vacancy was accepted voluntarily by an existing six-penny cooperative worker, with subsequent actual pay. Fresh two-seed 13-week runs found no qualifying independent preference, so no transfers were invented. In the actual year-35 save, after 23 weeks a resident who previously received 5d chose a known local 6d industrial offer, completed the same one-hour action, received the full prior earned 6d at the next settlement (new job paid zero initially) and subsequent three 6d industrial payrolls. All money and save continuation reconciled. This is a local voluntary application slice, not a solved labor market or an automatic wage increase.

## Reciprocal industrial applications: matched acceptance

Exact source fingerprint `44922e3e803712b10d4ca5adfb205be6b82f4470f21ad3577b3cf88a51b1c5c2` passes 727 native engine checks, 41 connected-client checks, six development-map checks and both separately enabled long-observer cases. Eighteen combined focused tests pass. The native Godot 4.8 client also opened the actual ten-option seed-1853 year-two save, with its complete SHA-256 unchanged.

All four 104-week actual campaigns on two seeds conserve 6,033,006d and match exact annual state and next-week replay. The nine-selection comparison arms are identical to the preceding reviewed source. With the industrial application option selected, seed1851 retains sixteen actual reciprocal acceptance events involving nine distinct people; seed1853 retains two acceptances, one reciprocal. Some applicants encounter a changed vacancy and some workers receive no subsequent pay; no appointment guarantees an outcome. Cumulative hungry resident-weeks are unchanged at 2,468 in seed1851 and fall 2,359→2,244 in seed1853; actual paid industrial person-weeks vary 8,281→8,253 and 8,402→8,533. This selection remains optional.

## Funded industrial wage offers

The selectable industrial-wage-offers policy lets a local controlling owner post a current funded ordinary vacancy offer using actual closed trading receipts, operating costs, existing payroll, earned claims and a full payroll reserve. The shared industrial application revalidates the particular notice at completion, and the existing wage-contract mechanism records prospective terms. Later actual attendance is paid at the contractual rate; a former earned claim uses the same rate and survives voluntary exit. Existing paid terms remain valid history. No worker or money is created by the offer.

In a mature saved city, Market Dairy Works had 64d of real paid household receipts and 396d cash. The actual local controlling owner independently posted a 7d opening; a local cooperative worker with previously paid6d independently acquired and accepted it. The initial base settlement preceded the prospective rate, then the actual industrial wage became7d and persisted through the 13-week trial. Both controlled and unattended exact save/next replay pass. A fresh controlled actual vacancy proves offer funds exclude capital receipts and the prior earned7d industrial claim settles once on voluntary exit. No opening state, traits or new household funding is invented.

The first wage-offer trial exposed an employment-choice defect: a worker returning to a six-penny cooperative late in the week received a correctly prorated zero-penny opening settlement. The next autonomous comparison treated that partial settlement as the continuing wage and selected a three-penny carrier offer. The actual worker quit and repeated the same cycle every three weeks. The refined selectable policy compares booked full-week terms during the opening settlement, and actual payment after a complete service period; voluntary manual applications remain legal. In a replay from the same actual year-one save, the previously cycling resident retained the existing six-penny cooperative post and received the actual six-penny payroll continuously through week 59 instead of repeatedly returning to the three-penny job. The regression test earns the zero opening settlement through ordinary timed actions and verifies the same lower vacancy no longer becomes the autonomous preference. The change does not modify the shared application validator.

The refined eleven-option matched campaigns retain exact annual continuation and all 6,033,006d. The ten-option counterfactual states match the previously reviewed ten-option campaigns exactly. New results for seed 1851 were 2,468→2,525 hungry resident-weeks, 8,253→8,093 paid industrial resident-weeks and 18→23 closure events; seed 1853 recorded 2,244→2,233, 8,533→8,413 and 35→36 respectively. These measurements justify continued consideration of realistic funded wages, not a default wage-policy change. Both paired fresh selected campaigns recorded offers but no retained acceptances; the mature independently accepted 7d offer remains verified.

## Funded source-industry wage offers and marginal demand

The selectable `industrial-input-wage-offers` policy extends shared contractual wages to existing lawful direct producers with reconciled actual local-input receipts. The proprietor's autonomous source hiring decision uses their recorded paid orders, current inventory, physical production capacity under current and expanded staffing, and the latest public funded shortage. Estimated additional receipts at the producer's actual paid price must cover the offered wage. The shared application, earned wage settlement and owner-initiated offer validators continue to apply.

A two-seed, 104-week screen found 53 affordable source-vacancy weeks in seed 1851 and none in 1853; six of the 1851 weeks had actual marginal demand that could cover a higher wage. On an unmodified week-54 seed-1851 save, the Day Flax Farm had sold eight lots for 56d, held no stock, and observed a four-lot funded shortage. Its one existing worker could produce eight lots; the land could support up to 15. Owner May Reed independently posted 7d. Georgetta Kinney independently accepted the offer from her existing 6d cooperative appointment and subsequently received 7d for actual attendance.

The matched 13-week runs show two more physical deliveries cumulatively at weeks 56–58; by week 67 both had delivered 102 new lots. Actual source production increased 104→124 lots, ending stock 2→22, paid wages 78→161d and closing farm cash 350→344d. Cumulative city hungry resident-weeks were 417→416. The earlier stock-rich week-105 comparison has no new offer and exact normalized states through all 13 weeks; actual 74 lots delivered, 78d paid wages and 604 hungry resident-weeks in both arms. All four arms conserve 6,033,006d and reproduce exact saved continuation. The result models a genuine response to shortage and the risk that demand subsequently subsides.

Across fresh two-seed 104-week matched campaigns, the eleven-option controls reproduce their preceding complete annual and final saved states byte-for-byte. With the twelfth option selected, seed 1851 records one demand-qualified source offer and acceptance; Day Farm deliveries increase 355→362 lots and paid input receipts 2,485→2,534d, while wages increase 318→667d. City hungry resident-weeks change 2,525→2,516, paid industrial resident-weeks 8,093→8,118, open firms 12→10 and closure/reopen events 23/9→24/8. Seed 1853 has no funded source offer and its entire final normalized state matches the control, with all economic metrics unchanged. The new option remains selectable.

### Follow-up: durable input procurement (27 December)

Reproduced the original farm-implement liquidity failure against the twelve-option reviewed baseline. The generic stock-aware policy already constrains local staple procurement but omitted author-defined durable retail processors. On both seeds, adding durable processors to that same existing opt-in rule makes inbound raw requirements respect current finished-stock room, existing raw inventory and the actual secondary stock destination. No existing wage is cancelled, all actual output and payment records remain, and no buyer is created.

| Seed and policy | W14 processor cash | Raw lots held | Paid processor worker-weeks (13 weeks) | Paid tool sales |
|---|---:|---:|---:|---:|
| 1851 reviewed 12 selections | 1d | 71 | 12 | 4 |
| 1851 existing stock-aware | 0d | 71 | 12 | 4 |
| 1851 extended stock-aware | 59d | 0 | 26 | 4 |
| 1853 reviewed 12 selections | 0d | 77 | 13 | 7 |
| 1853 existing stock-aware | 0d | 77 | 13 | 7 |
| 1853 extended stock-aware | 76d | 0 | 26 | 7 |

At 104 weeks, all six arms conserve 6,033,006d. Existing→extended stock-aware: seed 1851 hunger 2,711→2,476, paid industrial resident-weeks 8,073→8,129, closures 14→19, tool purchases 6→6; seed 1853 hunger 2,396→2,473, paid industrial resident-weeks 8,472→7,778, closures 47→52, tool purchases 13→9. Both extended processors are unstaffed at year two, though their raw stock is now zero. Existing and extended selections both differ from the reviewed twelve-option control, so do not infer a universal welfare improvement. The targeted physical accounting tests pass; the extended candidate is not merged. Further work must address actual paid service capacity, owner scheduling and replacement demand, not simply inventory limits.

## Stocked outlet payroll review · 27 December 2026

Reviewed source [7faabe0](https://github.com/atlasindeed/The-Black-Ledger/tree/7faabe021609baaf35b7424758107f02d7c1fe00): 732 engine and 46 connected-client checks, six map checks and two separately enabled long-observer checks. The selected year-two save opens in Godot 4.8 unchanged.

A stocked outlet can have no usable payroll despite an actual inventory, previous paid sales and a resident prepared to work. The independent `outlet-payroll-review` option requires `outlet-portfolio-review`; it lets controlling local owners use the shared ordinary investment preference, actual recent paid work and previous paid regional demand to assess the finite payroll shortfall. The existing portfolio choice remains unchanged.

In the actual year-25 starting save (week 1301), Beard's outlet held twelve food portions and 5d, while its controlling owner had 162d. Its existing worker had five days of recorded attendance but was unpaid. In the matched following year, the selected policy retains actual paid work for 45 weeks, pays 270d to the worker and sells 250 additional portions. The owner contributes 24d in seven dated transactions. The business accounts reconcile: 1,000d sales, 24d capital, 270d wages, 717d wholesale input and 2d municipal tax; cash increases from 5d to 40d. Without the policy, it remains at 5d, the worker leaves, and the stock spoils. Cumulative hunger is 3,259→3,255 and paid named industrial resident-weeks 2,047→2,064.

| Fresh 104-week matched campaign | Hunger person-weeks | Paid industrial resident-weeks | Outlet wages | Paid portions | Closures |
|---|---:|---:|---:|---:|---:|
| 1851 | 2,516→2,422 | 8,118→8,238 | 5,994→6,738d | 6,754→7,148 | 24→18 |
| 1853 | 2,233→2,164 | 8,413→8,539 | 6,328→6,654d | 7,184→7,654 | 36→36 |

The twelve-option comparison saves match their previous exact bytes; the additional option is separately selectable. Each run conserves 6,033,006d, with exact save and next-week replay.

[Matched annual evidence](../docs/simulator-outlet-payroll-2026-12-27.json).

![Actual outlet payroll recovery, paid sales and cash over the matched year](../docs/outlet-payroll-recovery.png)

## Industrial company accounts · 27 December 2026

Reviewed source [86a9ee9](https://github.com/atlasindeed/The-Black-Ledger/tree/86a9ee9d897e1c2c16ded7e5d6155ce44d380c04): 47 connected-client checks; the preceding 732-engine baseline is unchanged by this read-only projection.

The Accounts & payroll section now shows an ordinary titled industry's actual stock, registered status, roster and paid worker count, unsettled former-worker wages and dated business statement. The same account details appear in the terminal's `industries ID` view.

Kit Finch starts with 6d and earns 105d through seven real paid railway shifts. After travelling to the published offer, he subscribes 93d at Hargreaves Cartage for a recorded 25% holding; 18d remains in his personal wallet. The following closed week reconciles 250d opening, 157d received (64d goods and 93d share capital), 58d spent (36d goods, 18d payroll and 4d dividend), and 349d closing cash. Three employees actually received pay; 40 raw lots remain in stock.

The native Godot Daybook displays the same company accounts; unrelated residents have no access to this titleholder statement. Inspecting the account leaves the saved game unchanged. Both fresh thirteen-option 104-week histories match their previous exact checkpoint and next-week state hashes and final save bytes.

[Recorded opening and dated statement](../docs/facility-ledger-opening-2026-12-27.json).

## Independently funded forward orders · 27 December 2026

Reviewed source [f93e363](https://github.com/atlasindeed/The-Black-Ledger/tree/f93e363049f000749577a7cb638372e0e660f8bd): 734 ordinary engine, 47 connected-client and six development-map checks, plus two separately enabled long-observer checks.

The selectable `multi-forward-orders` experiment removes the single outstanding order limit for the existing roots supply market. Each real buyer funds separate escrow against an actual available worker, physical raw inputs and processor output space. Settlement pays the agreed existing wage; changed terms or unavailable workers refund only the affected buyer. Produced and paid goods remain titled to the buyer until physical collection.

At week 58 of two actual constrained campaigns, the same processor has a staffed roster but only 3d or 4d cash. Over the next 13 weeks, the compared policy permits up to four and three simultaneous allocations instead of one. Actual paid escrow rises 192d→528d and 288d→336d; raw conversion rises 146→196 and 100→118 portions; wages rise 774d→852d and 750d→756d. Hunger person-weeks are 448→448 and 420→432, so this is an expansion of funded order access rather than a general livelihood improvement. All four runs conserve 6,033,006d with exact save and next-week replay.

In both fresh 104-week histories no additional early ordering occurs; the selected and control final states match apart from the explicit option fields. The previous thirteen-option controls match their existing final save bytes. Legacy single-order behavior is unchanged unless the option is selected.

[Matched order and checkpoint evidence](../docs/multi-forward-orders-2026-12-27.json).

## Historical ordinary establishment networks · 27 December 2026

Reviewed source [06fa487](https://github.com/atlasindeed/The-Black-Ledger/tree/06fa4870564ee318e98b1de8b11d69dbc73a344b): 741 ordinary engine, 47 connected-client and six development-map checks, plus two separately enabled long-observer checks.

The selectable `competitive-staple-network` and dependent `competitive-exchange-network` experiments use the [period establishment-size priors](../docs/historical-establishment-distribution.md) and reusable opening market authoring. Grain, dairy, poultry, roots, and livestock can have independent proprietors, physical stocks, wages and capital at each existing stage. The author may select a concentrated stage instead of a small-employer distribution. Supplier selection uses the amount actually requested, not excess seller inventory; equally effective offers compete through deterministic buyer choices.

Two 104-week matched campaigns use 43 and 44 establishments instead of 15, with the same 65 opening worker slots and exactly 6,033,006d in both worlds. The existing default and previously selected thirteen-option saves have unchanged exact final bytes. Actual plural forward orders use real processors and carriers; with `forward-order-templates` and its prerequisite `multi-forward-orders`, 15 and 8 arrived, 360d and 192d were actually paid, across two processors in each run; the second includes eggs.

| 104 weeks | Baseline | Selected | Baseline | Selected |
|---|---:|---:|---:|---:|
| Seed | 1851 | 1851 | 1853 | 1853 |
| Hungry resident-weeks | 2,422 | 2,294 | 2,164 | 2,236 |
| Unmet named resident-weeks | 2,356 | 2,213 | 2,125 | 2,159 |
| Paid named industrial resident-weeks | 8,238 | 7,902 | 8,539 | 8,185 |
| Firm closure events | 18 | 14 | 36 | 38 |

The optional market structure and ownership/stock accounting work; these outcomes are mixed. Sustainable wages, demand, pricing and startup capital require further development. The separate mandatory-price and pass-through experiments did not pass viability review and are not included.

[Matched saved-state and establishment evidence](../docs/competitive-market-network-2026-12-27.json).

## Independently financed family farms · 27 December 2026

Reviewed source [cdcda8d](https://github.com/atlasindeed/The-Black-Ledger/tree/cdcda8d33e3d28714007412add3e1a33e03b553e): 743 native engine, 47 connected-client, six map and two long-observer checks.

The optional `historical-source-partnerships` opening policy chooses eligible related adults who have actual savings and a nearby funded firm using the source product. They put up 60/40 contributions to land and working capital, individually retain household reserves, and obtain corresponding title. It uses ordinary source holdings, sales and worker accounting. In both opening seeds the farmers jointly pay 100d: 40d for a recorded land right and 60d working capital, without creating new money.

| Actual 104-week result | Parke farm (1851) | Sheehan farm (1853) |
|---|---:|---:|
| Flax lots produced | 572 | 608 |
| Lots delivered | 548 | 584 |
| Sold to existing local buyer | 546 | 582 |
| Paid receipts from existing buyer | 1,081d | 1,200d |
| Wages actually paid | 1,128d | 1,248d |
| Closing firm cash | 27d | 26d |

Both selected worlds conserve 6,033,006d; both unselected fresh 104-week saves match the previous reviewed selected market byte for byte. The existing mill remains open at 104 weeks in both selected runs; the baseline seed 1851 mill was closed. Household outcomes are mixed: adding the family farms raises hungry resident-weeks from 2,294 to 2,361 and 2,236 to 2,386, while paid industrial resident-weeks fall from 7,902 to 7,719 and 8,185 to 7,997. This is opening infrastructure for a historically plausible distribution of ownership, not a recommendation to change the default. Dynamic joint founding and sustained viability remain open.

[Matched family-holding evidence](../docs/historical-partnership-2026-12-27.json) · [Opening competition audit](../docs/opening-competition-audit.md)

## Reserve-funded ordinary startup employment · 27 December 2026

Reviewed source [43fd125](https://github.com/atlasindeed/The-Black-Ledger/tree/43fd125f9f62ee8a9a4e7b05e96baee5bf9bbaba): 744 native engine, 47 connected-client, six map and two long-observer checks.

The selectable `industrial-startup-offers` policy uses an actual reserve of business capital, recent funded ordinary demand, physical raw inventory, attainable wages and the existing timed local wage-offer and application commands. It does not record speculative demand as sales. Owners travel to inspect their own establishments, and workers may accept or decline. A cautious proprietor can decline an uneconomic opening. New carriers restock against the actual paid processor's demand, not fictitious throughput.

In a mature seed 1853 city, Cobb Provisions Works had 300d, no employees or output, and 16 actual funded household requests went unfilled at the exchange. Its owner travelled 16 quarter-hours round trip and spent four posting actual terms. A cooperative worker accepted at week 110; the company paid 7d for full attendance after the initial settlement. After reserves of raw goods ran out, an independent carrier owner posted an offer using the actual eight funded upstream requests. A second worker accepted, paid transport restored supply, and eight finished lots per week resumed. Both firms ultimately face ordinary demand and rival firms; the first carrier later loses sales to a competing staffed carrier.

| Actual 52-week mature-city pair | 1851 control | 1851 selected | 1853 control | 1853 selected |
|---|---:|---:|---:|---:|
| Livestock lots produced | 624 | 624 | 0 | 344 |
| Livestock wages paid | 416d | 416d | 114d | 687d |
| Paid industrial roster-weeks | 3,086 | 3,086 | 3,147 | 3,247 |
| Hungry resident-weeks | 2,099 | 2,099 | 2,327 | 2,339 |

Fresh 104-week seed 1851 remains unchanged in measured economic outcomes; seed 1853 livestock production rises from 1,081 to 1,397 and actual sector wages from 1,573d to 2,020d, while hungry resident-weeks rise from 2,236 to 2,248. The startup option remains explicit and the default unchanged. Both fresh 104-week unselected worlds reproduce the exact prior saved states; all paired worlds preserve 6,033,006d and raw inventory accounting. The regional exchange still buys meat at 4d and sells it at 3d; the startup profitability appraisal uses the conservative actual household price, not the exchange's higher payment. Wider circulation and consumer welfare remain open.

[Matched startup employment and upstream evidence](../docs/startup-employment-2026-12-27.json).


## Ordinary mobile distribution and storefront assortments · 27 December 2026

Reviewed source [3387e62](https://github.com/atlasindeed/The-Black-Ledger/tree/3387e62af167652d80ec1c484d46d09f734f80e0): 748 native engine, 47 connected-client, six map and two long-observer checks. 

The selectable `mobile-outlet-visits` policy lets an existing paid cart crew acquire actual unsold goods after ordinary local purchases, without drawing down its home stock. Supplemental goods arrive in the next period; the visiting counter uses the same paid crew, actual round-trip route, handling and sales capacity. The selectable `storefront-assortments` policy uses recorded per-product sales, stock on hand, incoming orders and applicable margins to select actual goods within one establishment's cash and physical capacity. The clothier chooses among authored batches, preserving rotation unless observed previous sales support a stockout replacement. No alternate shop, worker, payment, or product inventory is created by the assortment selection.

| Matched opening and period | Startup baseline hungry person-weeks / paid roster-weeks | Mobile only | Assortment only | Combined |
|---|---:|---:|---:|---:|
| 1851 mature 52 weeks | 2,099 / 3,086 | 2,085 / 3,101 | 2,077 / 3,092 | 2,085 / 3,082 |
| 1853 mature 52 weeks | 2,339 / 3,247 | 2,339 / 3,247 | 2,338 / 3,242 | 2,343 / 3,249 |
| 1851 fresh 104 weeks | 2,294 / 8,854 | 2,482 / 9,304 | 2,449 / 8,620 | 2,494 / 8,433 |
| 1853 fresh 104 weeks | 2,248 / 9,287 | 2,108 / 9,098 | 2,271 / 9,365 | 2,144 / 9,352 |

Actual mature visiting counter sales: 356 and 21 by seed; fresh: 492 and 409. Market Ward's ordinary household purchases precede extra dispatch. Parke and other local grocers sold seven distinct physical provisions. Seed 1851 Holmes Shoemakers sold 18 rather than 14 actual clothing and accessory articles and retained six distinct merchandise lines. Seed 1853 had no active cobbler sales in either mature run. All measured monetary, physical stock and paid worker constraints reconcile. Fresh 104-week controls with both new options disabled match the exact earlier startup-enabled save bytes for both seeds. The two policies remain independently selectable because fresh welfare and mature sales are mixed; general cloth tailoring, wider storefront founding and distribution still require work.

[Matched retail and distribution evidence](../docs/storefront-distribution-2026-12-27.json).

## Registered neighborhood retail · 27 December 2026

Reviewed source [c5fe433](https://github.com/atlasindeed/The-Black-Ledger/tree/c5fe433ea19cadecdbbd628daeba2ce79d898437): 750 native engine, 47 connected-client, six map and two long-observer checks.

The optional `retail-premises` policy lets merchants keep actual itinerant ward carts. An existing proprietor may lease a compatible commercial shell only after two profitable paid periods, constrained physical capacity, recorded unmet demand and a three-period reserve in business cash. The proprietor pays actual rent to Town through the common ledger, and the larger leased location increases physical storage. Existing retained titles are not displaced. Grocery and clothing profiles favour households; worker-facing suppliers favour actual paid workplaces; freight hubs require appropriate warehouse premises. The street layout uses candidate geometry, not individually proven residential addresses. True physical carrier assets and address-level travel remain gaps.

| Fresh 104-week matched comparison | 1851 baseline | 1851 selected | 1853 baseline | 1853 selected |
|---|---:|---:|---:|---:|
| Hungry resident-weeks | 2,494 | 2,468 | 2,144 | 2,085 |
| Paid industrial roster-weeks | 8,433 | 8,502 | 9,352 | 9,341 |
| Actual outlet sales | 6,390 | 6,544 | 7,734 | 7,715 |
| Fixed retail leases at end | 0 | 2 | 0 | 1 |

Beatrice Kinney and Forrest Parke independently leased registered Northfields sites after actual paid cart trade, and Eunice Connelly did the same in the second seed. Both controls with the option disabled match previous saved bytes exactly. Actual Kit walked to Northfields in 16 quarter-hours and the isolated Godot city-map control displayed two local registered shop signs and two paid street-cart markers. The authored ward junction is not an exact cart doorstep or a new parcel-level travel path. Mandatory shop rent from the first experiment reduced food access and was discarded.

[Matched neighborhood retail evidence](../docs/neighborhood-retail-2026-12-27.json).
