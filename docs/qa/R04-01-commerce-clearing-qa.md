# R04-01 — Domestic commerce clearing (2026-12-23)

Implementation `336757b404110644f854cc52016e8c737a080738` extends only the opt-in funded household profile. The generic employer pool previously retained nearly all city money while the firms ran out of funds. Daily market/lodging clearing now uses already-authorized budget (at most existing cash and previous daily cap) to buy actual supplier output before the residual flows back to the generic employer pool. Market receipts purchase services/freight/tools (50/30/20 shares); lodging receipts buy services. Provisional shares reflect abstract retail/maintenance/transport demand, not a tuned policy or guarantee of firm income. Household bread is not purchased by this path. Actual affordable stock decreases; exact payment increases provider cash and recorded sales. Partial/no-stock orders leave residual cash for existing clearing. Producer rotation is deterministic. No new money, no automatic grants or hidden recapitalization. Existing first-month legacy enterprise support remains; no new subsidy introduced.

Same explicit Boswick/dockhand funded campaign, same daily player action, before and after; all 3,650 day totals conserved at 138,922d; exact full save reconstruction both ways.

| Day | Metric | Household-only baseline | Commerce clearing |
|---:|---|---:|---:|
| 365 | Generic employers cash | 137525 | 65228 |
| 365 | Firms cash combined | 16 | 71204 |
| 365 | Firms with positive cash | 1 | 5 |
| 365 | Paid aggregate workers | 0 | 20 |
| 365 | Latest household spend | 0 | 305 |
| 365 | Regional cash | 2 | 9 |
| 3650 | Generic employers cash | 137504 | 73715 |
| 3650 | Firms cash combined | 0 | 48980 |
| 3650 | Firms with positive cash | 0 | 1 |
| 3650 | Paid aggregate workers | 0 | 10 |
| 3650 | Latest household spend | 0 | 64 |
| 3650 | Regional cash | 2 | 566 |

Ten-year clearing purchased 161,471 service units, 6,193 tools, 2,119 freight units for cumulative 716,296d (turnover, not newly created money). The service sector dominates and the remaining employers cash pool is too large; goods production and external trade remain insufficient. Positive cash is not a solvency or stability certification. **The ten-year system is still economically unhealthy.** Next: diagnose and model actual interregional supply/consumption and production; replace generic commerce assumptions with authored customer/sector demand and reviewed wage/employment economics.

Tests: `node --test tests/commerce-clearing.test.cjs tests/household-market.test.cjs`, full `npm test` 180/180, exact legacy fresh and seeded 365-day snapshots compared with prior review. Actual browser/hosted CI unrun.
