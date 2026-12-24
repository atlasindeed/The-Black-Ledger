# R04-02 — Funded household market diagnostic (2026-12-23)

Implementation pin: `1c2915b535ab3b40f1db151adb21b8011271e687`. New experimental creation option includes seeded households and explicit regional funds. Starting region balances = 30 × each region's day-zero offered demand at commodity base prices (83,700d in total). These are provisional opening endowments, not generated each month. Legacy fresh and seeded modes preserve exact one-year serialized state. All amounts integer pennies.

Monthly paid cohort wages determine actual household purchase budget (80% of paid income, capped by cash). A provisional basket prioritizes bread (60%, local stock), coal (30%, regional stock), tea (10%, regional stock); demand scales by population, available funds and prices. Inventory, regional wallet, enterprise and household cash settle only filled units; unspent funds remain. Regional purchases reserve the same daily capacities as firms. Unmet needs, actual price, affordability, and purchases are visible in the district UI. Demand coefficients are not a validated subsistence basket or class model; regional producers remain abstract. Initial wage settlement occurs day zero; first actual purchase cycle day 30.

| Day | Total money (d) | Regional cash (d) | Household imports cumulative (d) | All city imports (d) | Exports (d) | Latest cycle spend (d) | Bread bought / unmet | Paid cohort workers | Firms with cash |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 30 | 138922 | 47236 | 192 | 2380 | 39036 | 480 | 72 / 43228 | 30 | 6 |
| 90 | 138922 | 2698 | 576 | 7006 | 88584 | 480 | 72 / 43228 | 30 | 6 |
| 365 | 138922 | 2 | 1056 | 7544 | 92298 | 0 | 0 / 43300 | 0 | 1 |
| 3650 | 138922 | 2 | 1056 | 7544 | 92298 | 0 | 0 / 43300 | 0 | 0 |

Conservation checked every day; ten-year exact save roundtrip passed. **Not stable.** Domestic generic employers account holds 137,525d on day 365 while firms have only 16d together. The economy has a cash-circulation failure; external wallets do not replenish through autonomous region-side production/consumption, and domestic spending flows into the generic employer pool instead of paying productive suppliers. Fix the real counterparties, not by adding unlimited money or recapitalizing firms automatically.

Native tests: `node --test tests/household-market.test.cjs tests/seeded-ui.test.cjs tests/browser-entry.test.cjs tests/funded-regional.test.cjs`; full `npm test` 177/177 including tracker freshness. Actual browser, class-specific baskets, sustainable economy and 200-year campaign still unverified.
