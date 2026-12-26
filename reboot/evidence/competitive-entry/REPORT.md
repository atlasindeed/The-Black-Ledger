# Market Ward competition

**Keep opt-in.** Over 104 weeks the pilot filled 40 and 29 additional vessel requests. It filled one more footwear request in 1851 and 14 fewer in 1853. Residents missed 165 and 335 additional food provisions. By the end of 1853's run both cobblers had closed. Two seeds show a risk to investigate, without identifying its cause.

The [verified single-shop baseline](../../footwear-report.md) remains the default.

## Paired fresh campaigns

Both policies use the full world and the authored pottery example with one incumbent processor employee instead of five. This exposes a shortage without creating buyers, cash or stock. A separate five-worker check saw no missed vessel demand at the fifth settlement and no entrants. The four control snapshots matched SHA-256 hashes of complete uninstrumented saves on `1a29a3eb`.

Each goods column gives **filled requests / unmet funded requests / stock / wages paid in pence**. Stock counts plain pairs or vessels at the checkpoint including closed inventory and regional vessels. Wages cover all goods made by the final workshops including Blackwater Potteries. Quotes show base posted prices observed over the run in pence, S for plain shoes and P for vessels. Closures and reopens count workshop events. Missed food counts living residents with an unfulfilled ward provision summed over weeks. The last column is a cash snapshot.

| Seed | Policy | Week | Shoes | Vessels | Quotes | Closed/reopened | Missed food | Under 4d/living |
|---|---|---|---|---|---|---|---|---|
| 1851 | control | 52 | 71/118/0/270 | 84/76/0/104 | P3 S7 | 0/0 | 1002 | 121/353 |
| 1851 | control | 104 | 128/149/0/492 | 171/110/0/208 | P3 S7 | 0/0 | 3489 | 178/379 |
| 1851 | pilot | 52 | 75/23/0/276 | 127/27/0/168 | P3 P4 S7 S8 | 3/0 | 1119 | 130/353 |
| 1851 | pilot | 104 | 129/81/0/480 | 211/59/0/272 | P3 P4 S7 S8 | 3/0 | 3654 | 191/381 |
| 1853 | control | 52 | 50/13/0/186 | 53/51/0/104 | P3 S7 | 0/0 | 1070 | 130/353 |
| 1853 | control | 104 | 81/24/1/312 | 101/74/0/208 | P3 S7 | 0/0 | 3276 | 202/389 |
| 1853 | pilot | 52 | 46/28/1/174 | 83/19/6/170 | P3 P4 S7 S8 | 3/2 | 1145 | 132/353 |
| 1853 | pilot | 104 | 67/84/2/264 | 130/36/0/288 | P3 P4 S7 S8 | 6/2 | 3611 | 196/389 |

Requests are local shopping occasions, including repeat attempts. Footwear counts due wearers with a funded sponsor after food settlement. Pottery counts local adults on the existing shopping cadence with at least the regional price. Fulfillment requires a newly acquired durable on the recipient that week, including eligible shoe variants. The populations, timing and number of funded attempts change with policy. A smaller backlog alone does not establish better access.

## What actually happened

- In 1851 two funded shoe requests went unfilled in world week 2. Josie Holmes put up 40d and hired Mildred Hickman. Betty Cotton followed in week 3 with Luella Ervin. Mildred earned 420d over the run. Cotton sold 19 articles for 132d. With 40d in capital and 40d materials, 60d wages and 72d rent, Cotton had nothing left to pay the next 2d rent in week 40. The worker and site were released. Remaining property stayed with the closed firm.
- Duard Aranda had 80d, an 8d household reserve and a willing applicant, Ina Muhammad. He declined the 26d pottery investment in week 2. His risk and experience score was 0.225 against 0.430 required. Vera Mcdowell employed Ina instead and paid her 42d. Andy Ervin's pottery also hired and traded.
- In 1853 Mary Sullivan and Earl Hair opened competing shoemakers. Hiram Correa lost his pottery tenancy in week 36 and reopened in week 45 with 26d of his own money and Earl as employee. Elva Elliott also reopened. Both pottery firms eventually closed again.
- Separate sixpenny starts used ordinary work and travel. Kit Finch bought from Holmes and Sullivan respectively. Tom Bell bought from Mcdowell and Elliott through the same timed interface. In a branch of each save Tom bought the remaining vessels first. Kit's stale order failed without charging him or advancing the clock. Tom's detailed visit is test-directed. The long runs use autonomous household buyers.

## Reproduction

Run from repository root with a fresh save path.

```sh
node reboot/play.mjs --full-world --workshop-pilot --seed 1851 /tmp/workshops.json
node --test reboot/workshops.test.mjs
node reboot/entry-proof.mjs
node reboot/entry-audit.mjs 1853 pilot 104 > /tmp/weekly.jsonl
```

For the terminal replay use `go market`, twice `work 12`, five rounds of `next` and `go market`, then `idle 5h` and `makers`. Reopen the same file and use `buyfrom 22 footwear`. Kit paid 7d and Holmes went from one pair to zero. Cotton still had two. Seller numbers come from inspection and vary by run.

To regenerate the control hashes in a clean temporary directory run the following from repository root.

```sh
base=$(mktemp -d)
git archive 1a29a3eb reboot | tar -xC "$base"
cp reboot/evidence/competitive-entry/pinned.mjs "$base/reboot/"
node "$base/reboot/pinned.mjs" | diff - reboot/evidence/competitive-entry/pinned.txt
```

Weekly checks reconcile total cash (6,033,006d), acquired inputs against conversion and remaining lots, output against sales and stock, and payroll against named income. Both pilots round-trip at 52 weeks and compare again after the next week. Detailed purchase tests also replay from disk. The optional demand observer lives outside save state.

## Boundaries

The pilot uses Market Ward shells and one paid bench per shop. Footwear uses the existing wardrobe assortment and up to one paid batch per week. Vessels use up to four lots with the carrier's prior inventory. The incumbent retains first call on materials. Prices move within a one-penny band. The regional vessel fallback remains. There is no backorder guarantee or new wear or external-market policy.

Add ordinary single-output durables through a matching industry household possession and a workshop pattern with the same input, chain and price. Entry uses local coarse adults, aggregate funded failures, household reserves, traits, experience, applicant willingness and a settlement-day time allowance. Detailed actors can inspect and buy. Detailed founder scheduling, additional wards, multi-worker expansion and connected-client controls are outside this pilot. Existing campaigns stay on their saved policy.

## Regression results

`npm test` passed 5 map checks, 491 native tests and 34 connected-client tests. The six workshop tests and the paired table were also rerun separately after the final binding change. The separate default campaign check (`cd reboot && LEDGER_LONG=1 node --test --test-name-pattern="Years of ordinary" campaign.test.mjs`) passed at week 10,401 with 6,033,006d conserved. The experimental policy was tested through 104 weeks only.
