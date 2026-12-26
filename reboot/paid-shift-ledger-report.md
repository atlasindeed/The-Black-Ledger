> Historical development evidence. Current public baseline and limits: [release verification](../docs/release-consolidation.md).

# Cumulative same-week shift costs

Base: accepted dev 8573cd3. A real ordinary six-pence character completed two paid shifts at Cobb Bakery before the weekly settlement. Actual wages 12d + 13d = 25d were present in the cash ledger, but the previous scalar assignment retained only 13d in shiftCost. The reported pre-distribution operating result overstated by 12d (92d instead of 80d) and the bakery distributed 73d instead of 64d. The correction accumulates each actual wage in the existing weekly shift-cost field and resets at its existing settlement. Actual wage amounts, location, cash, and timing are otherwise unchanged. Acceptance test ordinary fresh player, real terminal commands, actual settlement, exact midweek save/reload; all money conserved. This is a narrow accounting repair, not a remedy for unpaid attendance, macroeconomic churn, or idle capital. Timed casual work candidate remains held with 22 failures. Full native gate and matched unattended state comparison pending.

Matched unattended evidence now complete: seeds 1851 and 1853 each 52 weekly whole-state hashes exactly match the accepted source, with 6,033,006d throughout. The issue is observable with multiple paid shifts within a week; these unattended seeds do not exercise that particular repeated-shift action. Do not infer macro improvement.

Integration evidence: 368/368 native, 21/21 presentation, 20/20 local standalone including the independently staged Auctioneer, and five map checks pass. The six-game appraisal source is a separate checkpoint.
