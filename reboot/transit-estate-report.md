# Transit estate custody and dividend regression

An independent economic diagnosis supplied for public challenge #16 found that a background resident with no eligible heir could die holding an omnibus share. The old transit succession function transferred title only when an heir was provided. The holder's archived record remained an eligible payee, so conservation alone missed payments to a dead person.

## Independently reproduced baseline
Canonical no-player world, original integrated kernel, Node 24.24.0; ordinary `advanceWorld(s,52)` annually. Exact checkpoint at year 200: 6,033,006d total; 702d town; 1,994,760d ward accounts; 57,186d dead resident balances; 24,927 reopenings. A direct funded 25% title fixture demonstrated a dead holder receiving 12d, with the full ledger still conserved.

## Narrow correction
Actual living heirs receive the share as before. An heirless transit title enters the existing municipal public shareholder account (no new asset or money). Recompute controlling title and end the deceased seller's unaccepted listing or invalid mandate. At the next ordinary transit settlement, older saves with orphaned transit shares transfer those titles to public custody and return already stranded archived-wallet money to the existing town estate-cash fallback; record an explicit correction exactly once. Subsequent dividends cannot reach deceased holders. This is game-only estate accounting.

Three focused tests verify heirless custody, living inheritance, listing/authority ending, conservation and repair-once for an already-stale title. Extended annual checks verify each route totals 100 percent and no dead person holds a transit share.

## Results
| Measure | Baseline year 200 | Corrected year 200 |
|---|---:|---:|
| Total tracked pennies | 6,033,006 | 6,033,006 |
| Town purchasing balance | 702 | 965 |
| Dead resident cash | 57,186 | 0 |
| Reopening events | 24,927 | 24,820 |

84/84 normal engine tests and 84/84 full 200-year checks passed; all five map checks passed. This fixes one real accounting/estate defect, not late-century liquidity. The separate proposed business-reopening policy is **not** part of this change and is not accepted by these tests.

Work remains in the private development build until approved for release.
