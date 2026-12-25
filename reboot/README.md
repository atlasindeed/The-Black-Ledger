# The Black Ledger • One living Blackwater

Run `node reboot/play.mjs` at the repository root with Node 22+ (tested on 24.22). No installation required. Use `quit` to exit. Successful commands autosave to blackwater.save.json. Pass an unused file path to start fresh. The terminal uses the canonical world seed for new games; `--seed` can explicitly select a different test seed. Version 1 and 2 reboot saves upgrade on the next write, so keep a copy for #118. Older event text remains readable without actor metadata. Only open trusted local saves with one process per file.

Run `npm test` for the current ordinary checks plus map validation, and `npm run test:long` for the 200-year world stress test on the same rules. After a player game over, that headless test continues the city simulation only; the actual campaign ends.

## Mortality, inheritance and personality

Every person has a hidden seed-derived natural lifespan roll from 60 to 110 years. The terminal never reveals it. In-game habits, hunger, fatigue, diagnosed hereditary conditions and illness accumulate fictional life wear. Random illnesses can be mild or serious; a serious illness may end a life early. These are game-balance parameters, not medical predictions. Seven continuous vice traits are mostly modest with rare extremes; exactly zero or one of mercy, charity and diligence may appear (3% chance of any virtue on newly generated characters). Existing save traits are preserved. The `health` inspection displays current symptoms, diagnosed conditions and habit scores, not a remaining lifespan. `exercise` occupies one calendar action; actual weekly activity and missed rest affect health together with the abstract habit profile. The habits do not yet debit individual stores or record specific purchases as consumption.

Genetic predispositions are rolled privately and can pass through biological ancestry; adopted children retain their own inherited profile. Existing save relatives whose genetic ancestry was not recorded are not retroactively assigned a fictional lineage. Diagnosis and family lineage persist after death. Background residents age and die too; a bounded recruitable pool can represent existing ward residents without creating money or increasing city population. This is not yet a calibrated demographic model.

When the player dies, the oldest living adult (18+) blood or adopted child becomes the active character, with their own age, skills, relationships and membership. The rest of the world, calendar, property and history remain the same. Eligible personal estate assets/obligations transfer; corporate leadership follows its separate organizational rules. A spouse, unrelated adult or minor child does not qualify as a playable successor. Without an eligible adult child the campaign ends. Waiting stops immediately at the succession/game-over boundary. Old version-3 saves without health and player identity are upgraded additively. Back up saves before using an older build.

## Scenario-driven development: street-to-heiress

New games now begin with Kit, an eighteen-year-old adult man, six pennies, no known contacts and street residence. Founding wealthy households have actual family links to existing railway, mill, bakery and school ownership. Social class derives from real personal and eligible household resources. `social` lists apparent leisure-venue availability and previously known people (full physical social presence is still in development), `go market|garden|reading-room` consumes travel time, `meet PERSON` introduces a visible adult, `profile PERSON` reveals readable interests and reciprocal impressions after meeting. The player can court, visit, gift, share a funded meal, meet relatives, ask family opinion and propose. Courtship is mutual and can be declined. The NPC can send invitations on its own. Each meeting reserves participants' shared calendar block. Family opposition does not determine an adult's marriage choice; it can change family standing, eligibility for estate assets and living arrangements. `rentroom`, `reconcile`, `familyhome`, `elope`, and `leavecity` are ordinary game actions, not scripted endings. A departure ends the played city campaign and preserves an archived record; no unseen off-map lives are fabricated. New saves use the canonical opening-world seed by default; the scenario accepts an explicit test seed for repeatability.

[Scenario 1 playthrough and agency-gap report](scenario-one-report.md) describes actual outcomes. `node reboot/play.mjs new-story.json --seed 1851 < reboot/scenario-one.txt` replays actual ordinary commands from boot, without supplied money or relationship state. The current interface remains terminal screens, not graphical rooms. [Social acceptance cases](social-scenarios.md) set the larger direction.

## Family preparation and social time

Use `visit PERSON` (adult contact or your child) to spend one shared block together, grow mutual familiarity, and make a later adult marriage possible. `fund CHILD PENNIES` transfers real savings to the child; `educate CHILD` pays the school from your cash, once per school year, then records years of schooling. Family lists show only living adult blood/adopted children as eligible successors. Children who do not fit within the detailed cast stay as lightweight family records, still aging, being fed and attending school when a sponsor can afford it. Background adults form households through local, age-compatible relationships, and children can be born inside or outside marriage. At the named cast ceiling, further background births are counted in ward population; full ward age cohorts and employment response remain to be implemented. Existing family histories are preserved.

[Interface vision](interface-vision.md): a pocket ledger at the beginning, evolving into a desk, drawers and business files as the player builds a life. Documents expose actual knowledge and decisions; orders require available people rather than magically execute.

## Universal six-block clock (current runtime)

Every calendar day advances through Early morning, Morning, Noon, Afternoon, Evening and Late night, four hours each. Accepted player actions occupy a block; inspections and rejected orders do not advance time. Use `sleep [1–6]` to rest, `idle [1–42]` for individual elapsed blocks, `next` to advance through the next weekly close without cooling heat, or `wait 1–52` to advance through that many weekly closes with routine rest and work. Ordinary waiting schedules rest and attendance, including recovery if sleep was missed. The date and fatigue appear in the terminal. Prolonged wakefulness lengthens recovery, then forces sleep and can cause illness. All detailed citizens register at most one scheduled activity per block; employees attend their own jobs and proprietors rotate available management time. Ward employment is counted as aggregate person-blocks. Existing weekly bookkeeping settles after every 42 blocks; salary contracts, life events, regional trade and several autonomous business decisions still use weekly batches. This first clock milestone does not yet make every legacy weekly event an individually scheduled task, model travel duration or add a full shift editor. Existing version-3 saves without a clock migrate to the start of their saved week; keep a backup before opening them with the clock build.

The executable `reboot/clock-campaign.txt` explicitly includes time and rest commands. Run it on a fresh save with `node reboot/play.mjs new-clock-save.json --seed 1851 < reboot/clock-campaign.txt`. The original `campaign.txt` and historical checkpoint narrative below remain useful for understanding the earlier milestone; the regression suite inserts explicit calendar commands for those scenarios, and never runs a different simulation mode. The 200-year test now traverses 436,800 four-hour blocks and preserves integer-penny accounting.

## From a paid shift to a managed portfolio

Start with `map`, `crime`, `market` and `jobs`. Use `portfolio` for controlled venues, investments and your workplace. `books 14` shows ownership, staff, wages, the last settled week, transactions since settlement, available buyers, the next price, shipments and recent events. All amounts are integer pennies. Sales are only one part of cash flow.

To replay the ordinary campaign from the repository root, use **an unused save path**. The file contains terminal commands only. It includes no state, cheats or preset outcomes.

```sh
node reboot/play.mjs kit.json --seed 1851 < reboot/clock-campaign.txt
node reboot/play.mjs kit.json
```

At completion inspect `portfolio`, `market` and the business books. The earlier week-20 checkpoint below is historical. The current replay reaches week 21, hires a replacement employee and preserves all accounts; different character traits and illness now change outcomes.

Type `timeline` for Kit’s story, `news` for recent city events and `inspect 14` for the same detailed accounts as `books 14`. Numbers in brackets are shortcuts for commands. A penny is written as 1d.

**From six pennies to two parlors.** Kit Finch earned 25d in two shifts at Nell Hart’s Night Jar, a bootleg liquor tavern in East Docks. Kit traded bootleg liquor and hashish, then paid an 18d fine for selling hashish and lost two weeks of criminal work. Selling twelve packets of opium brought in 300d. By week 11 Kit had 325d.

**Hiring managers.** Kit spent 100d apiece to found Finch’s Hashish Parlor in the Rookery and Finch’s Hashish Parlor in East Docks. Kit Bell ran the first with a 65d delivery wagon. Nell Wade ordered hashish for the second through Fen Railway, a freight railway in Iron Quarter. When Wade held back orders to cover rent and wages in week 14, Kit Finch invested another 130d and asked Wade to compete on price.

**A rival and a partner.** Jane Lane founded Lane’s Hashish Parlor in Iron Quarter in week 16 and appointed John Finch to manage orders in week 19. That week Nell Hart invested 40d for a quarter of Finch’s Hashish Parlor in East Docks. Kit Finch kept the other 75%.

**The unsold stock.** In week 20, Lane’s Hashish Parlor in Iron Quarter and Finch’s Hashish Parlor in East Docks each sold eight packets of hashish for 120d. That met all local demand. Finch’s Hashish Parlor in the Rookery had sixteen packets left and spent 20d on wages and 8d on rent. Kit Finch invested another 100d and asked Kit Bell to protect the profit margin. The following week each of Kit Finch’s two parlors sold seven packets of hashish for 98d. The court fined Finch’s Hashish Parlor in the Rookery 95d and convicted its manager, Kit Bell. Kit Finch had 270d in personal savings.

### Operating orders

- `manage 14 volume` appoints the highest-ranking available employee, breaking ties by service. Volume targets 16 packets of hashish and prices below competing quotes subject to a floor. `manage 14 margin` targets nine and reacts to remaining demand. Orders run after settlement and set the next price. A sick or departed manager interrupts purchasing. Reissue the command to appoint a replacement.
- Managers reserve rent, payroll, incoming storage and a 3d dispatch payment. The supplier loses stock when the order departs. Fen Railway, the freight railway in Iron Quarter, takes 9d for up to six packets of hashish arriving in one week at East Docks or two elsewhere. `wagon 14` spends 65d of venue cash on a wagon carrying twelve packets of hashish with a one-week journey and 3d running cost per trip. `manage 14 off` cancels future batches. Paid loads still arrive. Direct purchases remain an immediate, higher unit cost option outside management.
- `partner 15 1` asks Nell Hart for 40d working capital in exchange for a quarter of a wholly owned venue. They need two trust, adulthood and at least 60d. The shares earn distributions and can pass through estates.
- Legal inputs use the same managed delivery queue. The second operations test buys flax for a cloth mill and checks a paid shipment after cancellation.

## Play from six pennies

Read `jobs` for vacancies and owners, `contacts` for trust and experience, `inspect 0` for the accounts of Night Jar, a bootleg liquor tavern in East Docks and `timeline` for recent personal events. A numbered employer takes casual shifts. Two marks unlock house membership. A trusted owner with a vacancy can hire you. Posts pay 12d weekly, then 16d after promotion and 20d as deputy. Schooling and trust matter when the deputy seat opens. Use `resign` before changing employers.

Enter one command per line on a new save.

```
work 0
work 0
join 1
apply 0
wait 2
ship
ship
ship
```

Kit Finch shipped six cases of bootleg liquor from Night Jar, Nell Hart’s tavern in East Docks. Fen County paid the tavern 144d. Kit earned three 6d bonuses, then lost the job and paid an 18d fine. Kit had 81d at week 8. During the suspension try `leave`, twice `work 10`, then `apply 10` and `wait 2`. Fen Railway, a freight railway in Iron Quarter, promoted Kit to foreman. To return use `resign`, `work 0`, `join 1`, `apply 0`. Leaving cost two marks.

For a second career use a fresh save, twice `work 3`, then `join 1`, `apply 3`, `wait 2`, `study`, `host`. Kit Finch hosted a tournament at Crown Tables, Rose Morgan’s illegal gambling hall in West End. Players won 70d from the house. Kit finished week 7 as lieutenant with 78d. A win brings the venue 90d. Both special duties require promotion and four points in the relevant trade. Cargo needs stock, tables need schooling. NPC staff can take the same risks.

## Family, control and crossings

On a fresh save follow the first five commands of the cargo route through `wait 2`. Continue with the following.

```
study
wait 3
marry 1
adopt
wait 52
buy 0
buy 0
buy 0
hire 0
expand 0
wait 5
wait 52
central 0
wait 32
harbour 0
wait 52
family
river
quit
```

Kit Finch became lieutenant at Night Jar, Nell Hart’s bootleg liquor tavern in East Docks. Kit married Nell, adopted Arthur Wade and paid Nell 120d for a controlling 75% stake in the tavern. Arthur enrolled at Union Hall, a school in West End. Iris Finch was born during the run. The extension cost 120d. The firm contributed up to 300d per bridge and Kit funded the balance of the 1,200d and 2,400d projects. Each needs timber, ward labour and staffed weeks. Bridge revenue flows into the owning firm and upkeep raises rent. Reopen, set `toll harbour 10`, `wait 1` and check `river`. Repeat at 1d. Harbour traffic moved from zero to 48 of 60 trips. At week 204 Kit held 5,066d. The restart and uninterrupted paths matched.

## Criminal careers

Enter `crime` for the action menu, `people` for character IDs, `record` for convictions, `market` for inventory and competing prices, and `groups` for membership, rivalries and treasuries. Use one command per line. The normal terminal restarts on the same files in `crime.test.mjs`.

- Street. Try `pickpocket 1`, `theft 0`, `robbery 1`, `wait 2`, `heist`, `wait 2`, `sell liquor 1`. Kit Finch took 12d from Nell Hart and stole a case of bootleg liquor from her East Docks tavern, Night Jar. A failed robbery at Ada Shaw’s Cloud Rooms, an opium den in the Rookery, and a failed heist at Blackwater Mutual Bank cost Kit two 18d fines. After selling the liquor for 13d, Kit owed 14d. A later successful heist debited 180d from the bank that funds loans.
- Commerce. Start with `loan`, `purchase hashish 6`, `sell hashish 6`, `purchase opium 8`, `sell opium 8`. Use the resulting 201d to open two firms with `found hashish 2` and `found opium 3`. Hire, order stock and set prices. Nell Hart opened Hart’s Hashish Parlor in the Rookery to compete with Finch’s Hashish Parlor in the same district. When Nell Wade left Finch’s Opium Den in Market Ward, Kit Finch put in another 100d and hired Ada Pike.
- Organization. Use the path at Night Jar, the bootleg liquor tavern in East Docks, through `apply 0`, then `study`, `wait 5`, `claim`, `recruit 11`, `dues 45`, `branch hashish 1`, `hire 14`, `order 14 6`, `supply 14 on`, `grant 14 50`, `racket 10`, `wait 3`. Kit Finch replaced Nell Hart as leader of the Sable Union syndicate and recruited Mary Lane. The syndicate spent 100d to found Sable Union’s Hashish Parlor in East Docks. Fen Railway, Mary Lane’s freight railway in Iron Quarter, paid the syndicate 101d across four collections. Kit earned 33d in commissions.

The long check conserved 6,033,006d. The default 200-year idle run still had 3,775 reopenings, 181 background people and a town balance of 755,981d. Fixed ward employment and an immortal player limit that evidence. No player succession, technology progression, contested wills or historical calibration yet. Frequent closures remain a balance problem. History grows and only immediate relatives are checked. NPC startup activity is bounded. Market demand is pooled and regional supplies replenish on a schedule. Routes use district travel times. Wagon and manager commands currently cover stocked businesses. Player succession and hundreds of individually managed employees remain outside this proof.

## Source map for Agent 1

- `operations.mjs` handles managers, orders against shared stock, freight, wagons and subscriptions. `market.mjs` records both sides of firm cash flows. `portfolio.mjs` presents those records. `operations.test.mjs` checks the ordinary campaign and restart.

- `encounters.mjs` settles targets, court exposure, contracts and bets. `commerce.mjs` handles trading and founding. `organizations.mjs` maintains group control and obligations. `underworld.mjs` routes commands and NPC ambitions. `guide.mjs` displays the action menus.

- `game.mjs` owns initialization, migration, weekly ordering, firms, trade and command dispatch. `market.mjs` settles inventory, payroll and penny transfers.
- `careers.mjs` covers hiring, role progression, deputies, duty settlement and suspension. `lives.mjs` owns event metadata, traits, bonds, dependants, annual transitions and estates.
- `property.mjs` defines projects, construction and toll competition. `play.mjs` and `save.mjs` handle terminal output and atomic replacement. `campaign.test.mjs` runs the same commands.

## Source review

[Egosoft’s description of X4](https://www.egosoft.com/games/x4/info_en.php) informed the progression from individual trade to management. No X4 code, data or assets were used.

- [Original Gangster](https://github.com/daleeb/original-gangster-release/tree/755fd50fad20acf5cd488f75e3735e9c80953b8c), MIT, notice in vendor/OriginalGangster.LICENSE. Stripped types from src/sim/rng.ts into vendor/rng.mjs. Adapted the inbound room and dispatch deduction rules from src/sim/goodsDelivery.ts to weekly shipments. Adapted weekly pay fractions and district price factors from src/sim/systems/economy.ts, protection from premises.ts and shop stock limits from goodsStorage.ts. The city generator, starting businesses and goods distribution suites passed 44/44 with npm ci --ignore-scripts and local Vitest. The midweek-save, saves and recruit-tabs suites passed 24/24. The recruitment cycle in sim.ts operates on gangs and src/app/save.ts loads an entire boss world. originalWages.ts documents executable-derived data. Kept the reusable rules and wrote fresh premises, jobs, characters and storage. No donor scenarios, original game data, graphics or sound.
- [DopeWars.js](https://github.com/316k/DopeWars.js/tree/87486dee85e2c505a0b2d27fc30fa3e9e7890212), MIT, notice in vendor/DopeWars.LICENSE. Adapted assets/js/models.js Coat capacity, max_quantity, buy and sell into bilateral settlement. Direct donor probe bought five at 8 and sold two at 12, leaving 1,984 and three units.
- [Mafiasource](https://github.com/Mafiasource/Mafiasource/tree/52ced0d8b73dff52051e75faf7ebdb13729eae35), MIT, reviewed only. FamilyService.joinFamily depends on PHP session globals, web tokens and FamilyDAO. The small membership rule did not justify that stack. Torn's Crimes wiki was a progression reference only. No macro engine dependency needed for weekly pooled trade.

- [Neighborly](https://github.com/ShiJbey/neighborly/tree/1303cee0b8c404b1e3cf439e5c1a4b74d5e4ffe3), MIT, vendor/Neighborly.LICENSE. Adapted life_event.py probability averaging with veto and abstention, participant histories and the systems.py/default_events.py approach to role and family transitions. Five business, character and relationship tests passed with attrs installed.
- [Minerva](https://github.com/ShiJbey/minerva/tree/c4385f488276110544602fbd6573f03d48763107), BSD-3-Clause, vendor/Minerva.LICENSE. Adapted characters/succession_helpers.py age-ordered depth chart. Its spouse insertion was commented out. Here spouses follow children, adopted children count and eligibility starts at 18. The succession test failed on drolta 0.5.0 and passed on 0.4.1. No fictional setting content imported.
- [BazaarBot](https://github.com/larsiusprime/bazaarBot/tree/f93df8b1fb1c78794a393a2f6b07af8c2fe6e44b), MIT, vendor/BazaarBot.LICENSE. Adapted the two-yield farmer recipe concept in examples/doran_and_parberry/Assets/scripts/farmer.hs for bakery reserves. Reviewed Economia.js e5737e83b95651efe8920bad0c6f48ce5758ed12. Economy.js clears positive quantities at midpoint without testing price crossing. Retained bilateral settlement.
- Reviewed GiniAi-Sandbox 6fc6498ba40fadf48bd882ef68915335bdec3000 FamilySystem.ts. Its civic and religion dependencies outweighed its value here. Original Gangster orderStaffing.ts depends on its own team and map state. Kept firm posts authoritative. The [Cambridge occupational maps](https://www.campop.geog.cam.ac.uk/research/projects/occupations/britain19c/occupationsenglandwales/) describe district-level male occupations. No census data or unverified assets bundled. No historical calibration claim.

### The named opening families

The default terminal launch uses the canonical world seed 1851. Explicit `--seed` is a developer/replay option. The opening 340 named residents now have reciprocal recorded parents, spouses and children; deceased ancestors and outside relatives are records rather than active city residents. Thirty-three generated extended households have grandparents, adult siblings, their spouses and cousins. The established beginning characters and early recruitment ages are retained. This is the named cast, not yet individually named coverage of the entire aggregate city. A finite 80-person named migrant reserve supplies later promotions from the larger regional population; entry shifts one person from an existing ward population account rather than creating cash or population.

The game bundles 2,969 historically attested masculine given names, 3,000 feminine given names and 8,000 surnames (source/provenance in [names/README.md](names/README.md)). Names are sampled through independent seeded draws. Family IDs and parent links, never name similarity, decide kinship. Marriages generally follow the 95% surname convention; `marry PERSON keep` retains your own name and `marry PERSON take` chooses the partner's surname. Birth surnames, former spouses and biological parentage survive adoption and estate archival. Same-sex adult couples may retain or choose surnames without an opposite-sex default.

Player commands: `familytree` shows your own tree, and `familytree PERSON` shows another known person's tree when a relationship is sufficiently established (trust 3), they are close kin, or you discover the record through `researchfamily PERSON` at the reading room (known contacts or publicly registered firm proprietors). Parents, grandparents, siblings, children, grandchildren, spouses, aunts/uncles, nieces/nephews and first cousins are derived from the graph instead of independent relationship labels. Historical records and adopted parentage stay meaningful. Ordinary existing `family` and `familyof` views remain.

The hidden independently rolled player luck/lifespan distinction and city-wide adaptive detail/traceable production are follow-up work; this is the genealogy and canonical-name slice, not a claim of complete population simulation.

### Named co-operative employment and spending

`wardledger WARD` (0–7) shows actual participants in a weekly textile and food settlement: named employees, wages, physical lots, exports and named food purchases. These are the existing pooled co-operative job slots, not duplicate new jobs. Leaving for detailed employment drops the coarse job. See [economic repair report](economic-repair-report.md) for comparative century results, including the abandoned replacement-business experiment and outstanding treasury and supply-chain problems.

### Representative industries

`industries [ID]` shows named workers and actual stock at the first two representative supply chains. The chain shares the existing economic accounts and uses abstract fictional goods transformations. See [industry report](industry-report.md) for what works, the 200-year evidence, and outstanding treasury and mobility gaps.

### Civic accounts and professional jobs

`civic` opens the municipal balance sheet, named public employees, salaries, vacancies, policy and outside credit. Existing general `study` enables paid `study law|commerce|engineering|teaching` terms; `publicapply ROLE`, `publicresign` and `petition works|relief|education` use ordinary action blocks. `industries` lists public share offers, and `industryinvest ID` subscribes from the character's actual funds. See [civic report](civic-report.md) for the verified fresh-player career, funding tests, and boundaries.
