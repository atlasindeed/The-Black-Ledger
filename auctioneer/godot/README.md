# The Auctioneer — native Godot appraisal office

Install Node 22+ and Godot 4.8. From the source root, run `npm run play:auctioneer:godot` or `node auctioneer/godot/launch.mjs 1851 65`.

Inspect a genuine operating legal firm dossier, stock and named employees. Plot actual four-week cash, receipts, expenses and owner distributions using the same historical chart as Oracle. Estimate total whole-firm distributions across the next thirteen weeks. Actual return and each recorded future distribution are withheld until appraisal, then graded by the existing server. This estimates subsequent distributions, not a property auction price.

The packaged chart is an exact copy of Oracle's reusable source; both run and proof check for drift. To update it, copy `oracle/godot/trend_chart.gd` to this folder. The documented native proof verifies complete recorded history, no future packet, both an incorrect and exact appraisal, actual future rows and persisted progress. Run `npm run test:auctioneer:godot`. Desktop visual review and Windows export remain open.

The recorded lot archive searches disclosed firm names and exact week tokens (such as W43), with All files / Unsolved / Completed filters. Filtering does not discard the active valuation or fetch any new dossier. Completion markers update after grading and restore when the office reopens; the future remains sealed until submission. The shared archive component is synchronized from tools/case_browser.gd by npm run sync:native-assets.

**Comparative desk.** Choose an eligible recorded date and select Compare firms this week. Three actual firms share the same opening date, four historical statements and thirteen-week later observation window. Switch between their existing dossiers and charts, record a separate whole-pence estimate (zero is valid), and seal only once all three are recorded. The final assessment compares true recorded distributions, mean single-lot score and pairwise ordering including ties. No purchase price, money, wagering or investment advice.
