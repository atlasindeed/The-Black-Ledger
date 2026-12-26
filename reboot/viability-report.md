> Historical development evidence. Current public baseline and limits: [release verification](../docs/release-consolidation.md).

# Blackwater firm viability review

## What changed

A weekly casual hire could earn a wage yet leave the shop unable to trade. In
`game.mjs`, `work` pays the worker and records `shiftCost`. Player and timed
assignment callers also set `shift`. The unattended weekly hire does not.
With no healthy permanent crew, `commerce.retail` rejected that paid labor.
The shared goods branch check now recognizes positive current shift cost.
Operating close clears it. Historical `lastShift` cannot unlock another week.
The change grants no extra shift bonus, stock, funds, customers or appointments.
No save migration or client change is needed.

Seed 1851, full-world, firm 14 opened in calendar week 16 with 100d, bought
six units for 42d and paid 2d municipal tax. In week 17 it had 56d, paid
24d for a shift and 8d rent, had no payroll, quoted 27d and sold zero.
In week 18 another 24d shift exhausted the till with five units still held.
With the fix the same week 17 shift enabled four sales at 27d, collecting
108d. The till closed at 70d after rent, wages, 9d dividends, 49d purchases
and 4d other costs. Both regression tests fail on the pinned base.

## Matched unattended results

Node 24.22.3. Base `[historical development source pin omitted]`.
Candidate differs in runtime only by the retail labor check. Each pair is
base → candidate, seed 1851. Every weekly census conserved **6,033,006d**.
The 13-week observations agreed within each policy. Repeated first-year
closures justified following both policies through five years.

| Policy and weeks | Population | Employed | Hungry | Open | Closures | Reopens | Wages d | Sales d |
|---|---|---|---|---|---|---|---|---|
| Ordinary 52 | 43150 → 43150 | 17533 → 17532 | 55 → 61 | 16 → 17 | 8 → 5 | 5 → 3 | 22900 → 22902 | 85600 → 86516 |
| Full 52 | 43151 → 43151 | 17527 → 17528 | 66 → 76 | 12 → 12 | 7 → 11 | 0 → 4 | 20048 → 19741 | 62356 → 63429 |
| Ordinary 260 | 43239 → 43249 | 17536 → 17538 | 45 → 38 | 34 → 35 | 199 → 193 | 188 → 183 | 117726 → 116122 | 491190 → 488280 |
| Full 260 | 43236 → 43247 | 17525 → 17524 | 51 → 59 | 9 → 8 | 67 → 63 | 31 → 26 | 87531 → 85964 | 255460 → 255136 |

Population and employment use census totals including aggregate wards.
Hungry counts living individual household members flagged hungry, with
405 → 411 ordinary and 403 → 413 full individuals at 260 weeks. Aggregate
ward residents have no individual flag. Wages sum actual firm payroll and
shifts. Sales count only statement credits tagged sales, including interfirm
transfers. Separate household bread receipts were 38915 → 37314d ordinary
and 38149 → 38439d full over five years. The audit keeps all categories,
including tuition, goods, bookings and stakes. Capital and ambiguous other
credits are excluded from sales. Statement flows are cumulative.

Seed 1852 at 52 weeks gave ordinary closures 7 → 5, reopens 6 → 4,
wages 22762 → 22224d, sales 83152 → 82882d and hunger 66 → 61.
Full had 11 closures, five reopens and 77 hungry on both runs, wages
21692 → 21716d and sales 66900 → 66893d. These are small samples.
The clear gain is crediting paid work. Employment, wages, receipts and
hunger do not improve consistently. Later trajectories diverge after sales.

## Churn and capital at 260 weeks

| Sector | Ordinary closures / reopens | Full closures / reopens |
|---|---|---|
| Hashish | 84/80 → 78/76 | 26/15 → 16/5 |
| Opium | 53/50 → 57/54 | 16/5 → 19/7 |
| Bootleg liquor | 58/54 → 55/50 | 21/11 → 24/14 |
| Extortion | 4/4 → 3/3 | 1/0 → 1/0 |
| Silk, gambling, adult vice combined | 0/0 → 0/0 | 3/0 → 3/0 |

Ordinary firms 14–16 alone recorded 35 closures and 34 reopens on base.
Firm 14 had staff at 71 of 198 open week ends and reopened 12 → 13 times.
Full firm 30 reopened 5 → 6 times. Across 31 new full-world firms, those
with no sales credits fell from 13 to five. Seven → eight entrants had
fewer than two eligible list-price buyers at the end of founding week.
A demand counter alone cannot establish affordability.

Base closure events attributed 168 ordinary and 58 full failures to zero
receipts, the remaining 31 and nine to penalties. In 49 ordinary and 38
full cases the closing week showed paid labor, remaining retail stock and
zero operating receipts. This screen includes payroll and uses closing
inventory, so only the controlled week-17 replay isolates the labor bug.
Full gambling took 29d stakes against 26d payouts and adult vice 78d
bookings against 54d provider fees on base. Neither margin covered even
rent. These services have receipt channels and different viability issues.

| Cash account d | Opening | Ordinary base → candidate | Full base → candidate |
|---|---:|---:|---:|
| People | 27232 | 154306 → 150719 | 108813 → 107975 |
| Firms | 5572 | 15809 → 16272 | 6810 → 6602 |
| Local government | 119753 | 117807 → 119130 | 91117 → 87826 |
| Town | 1877784 | 1883114 → 1883907 | 2001422 → 2004946 |
| Region | 1749307 | 1597686 → 1599152 | 1569957 → 1571401 |
| Federal | 250000 | 250000 → 250000 | 250000 → 250000 |
| Wards | 1994760 | 1994760 → 1994760 | 1994760 → 1994760 |

The observer reconciles the remaining industry, transport, organization,
court, bank and savings balances too. Net regional depletion coincides with
household accumulation and, especially in full-world, rising town balances.
Unchanged balances alone cannot establish trapped money. Firms paid
190270 → 185909d ordinary and 105411 → 105652d full dividends to owners
or organizations, plus 75330 → 75564d and 33068 → 33156d town rent.
Adult ownWorth median / p90 / max moved from 80/88/784d at opening to
8/2386/16918 → 9/2318/16391d ordinary and 6/418/22069 → 7/315/25420d
full. This measure includes cash, savings and private firm shares. High
concentration persists.

Ordinary countdown reopenings transfer 240d each from a qualifying
investor and replace title, totaling 45120 → 43920d. Full voluntary
owner subscriptions totaled 7440 → 6240d. Both policies also funded 3100d
of new firms. Those are investments. Counting them as consumer spending
would mask losses. Repeated reinvestment in premises without staff or
funded customers remains unresolved. No changes to ownership, entry,
reopening policy or demand are included. No comparison to other revisions'
200-year results is implied.

## Matched 20-year follow-up

Persistent churn warranted extending both policies to 1040 weeks with
seed 1851. All four runs reproduced the earlier checkpoints and conserved
6,033,006d weekly. Each final hunger count covers 400 individual residents.

| Measure | Ordinary base → candidate | Full base → candidate |
|---|---:|---:|
| Population | 43333 → 43334 | 43326 → 43339 |
| Employed | 17526 → 17536 | 17534 → 17521 |
| Hungry | 81 → 12 | 117 → 99 |
| Open firms | 51 → 57 | 11 → 9 |
| Foundings | 103 → 92 | 87 → 87 |
| Closures | 2282 → 2219 | 350 → 287 |
| Reopenings | 2216 → 2170 | 260 → 195 |
| Wages d | 367063 → 346943 | 217834 → 239864 |
| Sales d | 1900725 → 1832869 | 874246 → 920190 |
| New branch sales d | 542843 → 494983 | 94185 → 52919 |
| Household bread d | 154317 → 146296 | 142232 → 145282 |
| Dividends d | 777203 → 739708 | 476480 → 480267 |
| Adult worth median / p90 / max d | 5/213/17680 → 20/247/21312 | 5/332/26172 → 5/265/30804 |
| People cash d | 58263 → 64547 | 109832 → 100143 |
| Firm cash d | 29589 → 29604 | 5521 → 7027 |
| Organizations d | 77824 → 77085 | 64 → 58 |
| Local government d | 249453 → 182137 | 9501 → 9159 |
| Town d | 2211719 → 2262265 | 2677334 → 2651015 |
| Region d | 1150513 → 1161493 | 980490 → 1016240 |
| Federal d | 250000 → 250000 | 245250 → 245250 |

Fewer reopenings can reflect fewer trading weeks. For new branches
(IDs 14 onward), ordinary reopens per 1000 open branch-weeks were
2208/34070 × 1000 → 2163/33662 × 1000, or 64.8 → 64.3.
Full-world rates **rose** from 260/4235 × 1000 to 195/2614 × 1000
(61.4 → 74.6). Full-world owner injections fell from 62400 to 46800d.
Firm 46 alone reopened 61 times on the candidate. New full-world firms
with zero sales fell from 40 to 27, yet combined branch sales declined.
The full-world sales gain came from incumbent firms. Town cash rose sharply
while regional cash and full-world government reserves fell. This is a
reason to trace outflows next, insufficient evidence of a permanent sink.

These outcomes warrant a narrow staffing correction only. They do not
establish a general improvement in survival or a causal effect on hunger.
One seed at this horizon cannot separate later demographic, ownership and
market changes. The separate 200-year test timed out without a result.

## Reproduce from the review branch

```sh
base=[historical development source pin omitted]
out=$(mktemp -d)
git worktree add --detach "$out/base" "$base"
cp reboot/viability-audit.mjs "$out/base/reboot/"
node reboot/viability.test.mjs
for policy in ordinary full; do
  for run in base candidate; do
    root=.
    if [ "$run" = base ]; then root="$out/base"; fi
    node "$root/reboot/viability-audit.mjs" "$policy" 260 1851 > "$out/$run-$policy.jsonl"
    node "$root/reboot/viability-audit.mjs" "$policy" 52 1852 > "$out/$run-$policy-1852.jsonl"
  done
done
echo "$out"
```

Each line contains a checkpoint, cumulative statement categories and
firm IDs with entry observations, closures, paid labor, inventory,
remaining demand and reopening counts. Weeks count completed settlements
from calendar week 1. Staff, stock and open status are week-end snapshots.

## Independent integration review (December 25)

The exact PR candidate and original pinned control were reconstructed from
GitHub blob identities. Both new assertions fail on the original commerce
runtime and pass on the candidate. All four 260-week runs independently
reproduce the table above, including the total money, closures, reopens,
wages, sales, population, employment, hunger and opening counts.

With the already-merged local-counter work, all seven focused market and
staffing tests pass and all 21 presentation projection tests pass. The first
combined ordinary suite was 300/303; the three differences were traced before
making test-only adjustments:

* The ordinary portfolio story at week 20 still has the named manager's
  departure. An actual separate casually hired worker receives 20d. The
  business now makes a one-unit 16d sale, leaving 11 units in stock rather
  than the former 16; the exact statement reconciles. This is the intended
  removal of the labor gate, not a promised profitable operation. The test
  checks paid labor, actual receipts, demand remaining, ownership/history,
  staff changes and exact continuous versus terminal restart.
* With voluntary premise policy enabled, an actual nonplayer acquisition
  still occurs. A 240d proprietor-funded reopening now completes in week 33
  rather than within the old 29-week horizon. The new 36-week test preserves
  ordinary autonomy, title identity, conservation and exact checkpoint reload;
  no state or funds are injected.
* The former no-sales narrative was no longer truthful after the paid sale.
  The narrative test now rejects that incorrect description and independently
  reproduces a naturally open, stocked, zero-sale firm (week 26, firm 14)
  to verify the actual unsold quantity and paid expenses without modifying
  economic state. Only the observing viewpoint is selected.

The distinction is mechanical possibility versus economic outcome. A paid
worker being ignored is an actual rule defect demonstrated by a controlled
single-variable reproduction. A properly staffed firm selling little or
nothing because actual buyers lack funds, preferences differ, real costs
exceed revenue, competition wins sales or an owner makes an unfavorable
decision is a valid sim outcome. The repair must not guarantee prosperity.

### Independent 20-year verification of follow-up PR #152

The same pinned e8e59852 ordinary and full-world controls were independently run for 1040 weeks, alongside the already-merged b490ead combined century run. Both control and candidate year-20 population, employment, hunger, open firms, closures, reopenings, wages, sales, wealth quantiles and reported cash balances reproduced exactly. The follow-up contains no additional production changes; the combined dev keeps its already independently verified campaign assertions (including the separate truthful no-sale narrative test).

## Independent combined century audit

[Both completed 100-year runs](combined-century-report.md) distinguish the legacy automatic reopening policy from actual full-world proprietor decisions and include conserved ledgers, exact save/reloads, annual wealth and hardship, and repeated investor/site evidence. The simulation was not changed during this audit.
