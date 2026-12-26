# The Oracle of Blackwater

    node oracle/server.mjs 1851 12 8768

Open http://127.0.0.1:8768. Requires Node.js 22+. The second argument controls archive length in thirteen-week quarters (5–80). Set it to 24 for a five-year history example and select a forecast after twenty quarters.

Study six historical measurements: open firms, named employment, named hunger, town purchasing funds, total population and regional exchange funds. Predict rise, fall or unchanged for the next quarter. Submit your forecasts to reveal the city's next observation and accuracy score.

The default three-year campaign provides eight rounds after one year of history. Archive tests replay quarterly values to exact equality and verify ledger conservation, complete predictions and disclosure after grading. Different seeds give different histories.

The [native statistical office](godot/README.md) uses the same archive and grading. Launch with npm run play:oracle:godot.

### Conviction forecasting

Allocate exactly twelve evidence points across six predictions, with one to three points each. Correct predictions earn their allocated points; incorrect predictions lose the square of the allocation (one, four or nine). The score uses round-only points. The results display basic accuracy, per-level accuracy and the conviction score. The original forecast mode remains available.
