> Historical development evidence. Current public baseline and limits: [release verification](../docs/release-consolidation.md).

# Municipal assessment: capital is not operating profit

Accepted prior runtime `4fc74c6` (M6 presentation-only `174032a`) asserted tax on actual operating surplus but included every cash receipt in the base. Instrumented exact ordinary control (no world-state change) found 36 actual assessment events where owner reopening/authorized working capital alone increased the tax. Fresh 260-week seed1851: 4 events, 384d capital, 12d overassessment. Fresh 260-week seed1853: 27 events, 6,287d capital, 219d. Late 104-week seed1853 from actual year60: 5 events, 1,200d capital, 41d. Total 272d excluded in the old histories if their same state is assessed on operating cash, not financing. These are not projected savings across different subsequent simulation paths.

Change: extract the existing industry dividend capital-classification filter into the shared market journal helper and reuse it in municipal assessment. No new account/stock/cash, no change to receipts evidence or equity titles, no change to foreign-entry levy, no change to the existing industrial dividend rule. The ordinary sales/tax rate remains unchanged. Other nonoperating flows or refundable liabilities may merit a separate measured review; this slice only repairs capital classification.

Two focused tests pass: actual owner and share contributions retain their full cash ledger, a genuine 100d sale minus 25d expense pays the 3d municipal tax, exact saved state, and an actual unattended ordinary reopening on a tax week no longer taxes its capital. Existing taxpayer availability and cash cap remain enforced. All three paired horizons conserve 6,033,006d at every week, with exact annual save/reload; the dependent future is not identical because the correction changes actual balances.

| Scope | Control → corrected tax collected across run | Named hungry weeks | Detailed | Coarse missed | Other closures | Reopens | Endpoint hungry |
|---|---:|---:|---:|---:|---:|---:|---:|
| Seed1851 fresh260 | 2429→2503 | 14564→14131 | 1063→500 | 13502→13633 | 28→28 | 7→6 | 49→53 |
| Seed1853 fresh260 | 2640→2459 | 13862→13922 | 951→695 | 12917→13234 | 108→112 | 92→92 | 52→50 |
| Seed1853 late104 | 1594→1561 | 9240→9357 | 165→231 | 9079→9129 | 13→11 | 11→10 | 79→85 |

The changed tax totals reflect subsequent behavior, not the 272d frozen-control overassessment. Real welfare outcomes are mixed; a correct accounting category is the acceptance criterion, not a claim of economic recovery. Year60 checkpoint belongs to prior pinned runtime62bfd; both late branches loaded the same actual checkpoint and applied the current runtime in exactly the same manner.

Verification: 396/396 native engine checks and five development-map checks passed. Actual controls and matched runtime audits are in the evidence directory.
