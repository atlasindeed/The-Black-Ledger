# R04-01: opt-in funded regional settlement

The live daily market can now use finite regional wallets. Configure a fresh day-zero campaign explicitly using `configureRegionalFunding(s, balances)`; every named domestic/foreign region must be present, with nonnegative integer pennies. No default endowment is selected, and existing campaigns retain the legacy prototype model. Opening external money is included in conserved total; existing domestic money is unchanged. Import receipts replenish the named region; export/service purchases debit that region. Other regional income, wages and consumption are not yet modeled. The initial balances and named trade history reconcile on load; invalid or forged balances reject.

The old allocator now operates on persisted remaining daily offers. Rejected orders do not alter capacity, stocks, cash or journal; accepted orders commit exact lots and preserve regional/municipal conservation. The next market day projects a fresh offer set; failed demand remains unmet rather than credited to the city.

Actual 365-day seeded shelter runs, explicit hypothetical equal opening budgets (not default or a balance recommendation):

| Opening per region | Total money (start/end) | End regional wallets | End domestic | Imports | Exports/services |
|---:|---:|---:|---:|---:|---:|
| 0d | 55,222d | 1d | 55,221d | 443d | 442d |
| 1,000d | 62,222d | 5d | 62,217d | 1,371d | 8,366d |
| 10,000d | 125,222d | 4d | 125,218d | 9,920d | 79,916d |

Every run conserves exact integer money and loads validly. The native regression repeats the actual 1,000d run and compares full serialized states. All three examples nearly exhaust external funds: a meaningful correction to the old unfunded inflow, not an economically stable solution. Next design and implement conserved regional production/wages/consumption and class-based city demand without arbitrary money creation; then run multi-year stability checks. Native tests only; actual browser save test blocked by absent Chromium binary and cloud browser refused local connection.
