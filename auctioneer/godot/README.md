# The Auctioneer — native Godot appraisal office

Install Node 22+ and Godot 4.8. From the source root, run `npm run play:auctioneer:godot` or `node auctioneer/godot/launch.mjs 1851 65`.

Inspect an operating firm’s dossier, stock and employees. Plot four weeks of cash, receipts, expenses and owner distributions using the same historical chart as Oracle. Estimate total whole-firm distributions across the next thirteen weeks. Submit the appraisal to reveal future owner distributions and the score.

The packaged chart is an exact copy of Oracle's reusable source; both run and proof check for drift. To update it, copy `oracle/godot/trend_chart.gd` to this folder. The native proof verifies recorded history, sealed outcomes, incorrect and exact appraisals, future rows and saved progress. Run `npm run test:auctioneer:godot`. Desktop visual review and Windows export remain open.

The recorded lot archive searches disclosed firm names and exact week tokens (such as W43), with All files / Unsolved / Completed filters. Filtering does not discard the active valuation or fetch any new dossier. Completion markers update after grading and restore when the office reopens; the future remains sealed until submission. The shared archive component is synchronized from tools/case_browser.gd by npm run sync:native-assets.

**Comparative desk.** Choose an eligible recorded date and select Compare firms this week. Three firms share the same opening date, four historical statements and thirteen-week later observation window. Switch between their existing dossiers and charts, record a separate whole-pence estimate (zero is valid), and seal only once all three are recorded. The final assessment compares distributions, mean single-lot score and pairwise ranking, including ties.
