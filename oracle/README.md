# The Oracle of Blackwater (M2)

Run `node oracle/server.mjs 1851 12 8768` from a current Black Ledger source checkout, then visit http://127.0.0.1:8768. Node 22+, no extra dependencies. The second argument is the archive length in actual thirteen-week quarters (5–80). For the five-year history example, set it to 24 and select a forecast round after twenty quarters.

Study graphs of six real historical measurements: open firms, named employment, named hunger, town purchasing funds, total population and regional exchange funds. Forecast rise, fall or unchanged for the next quarter. The future outcome is calculated by the actual unattended city and withheld from the browser until your predictions are submitted. Grading compares actual before and after values. You never intervene in the economy.

The default three-year campaign produces eight independent prediction rounds after the first year of history. It verifies money conservation at all quarterly snapshots. The archive test independently replays actual observations to exact equality, and the HTTP tests reject incomplete predictions and reveal only the chosen quarter's future on grading. Different seeds can produce different actual outcomes. No fabricated events, prices, or answers.

This is an early playable local server prototype. The six-question score measures forecasting accuracy rather than the worth of a real investment; historical simulation figures are fictional. Browser visual inspection is still unverified.

The [native Godot statistical office](godot/README.md) uses the same archive and grading API. Launch with `npm run play:oracle:godot`.

### Optional conviction forecasting

The native statistical office also offers a conviction mode. Allocate exactly twelve non-currency evidence points across all six direction forecasts, one to three whole points each, based on how strongly the available history supports your choices. A correct forecast earns its allocated points; an incorrect forecast loses the square of those points (one, four, or nine). The score is a round-only challenge, not a probability, wager, or economic transfer. Raw accuracy is still shown, and the revealed results report actual accuracy by point level and the penalty for incorrect conviction. The API rejects incomplete or invalid allocations without revealing the future; the ordinary basic forecasting endpoint and browser game remain supported.
