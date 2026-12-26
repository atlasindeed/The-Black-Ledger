# The Oracle of Blackwater — native Godot statistical office

Install Node 22+ and Godot 4.8, then run from the source root:

```sh
npm run play:oracle:godot
# Or choose the archive seed and length:
node oracle/godot/launch.mjs 1851 24
```

The local engine records real thirteen-week snapshots before the Godot client opens. Choose a forecast round, browse the six real measurements, and commit one direction for each. The chart plots only dated observations available at that round; after grading it reveals the actual next quarter as a different dashed segment. No future values enter the ungraded forecast packet, and no new state is invented. Completed rounds are stored locally. The shared chart control can also display other authorized historical observations.

For a fresh headless Godot import and interaction proof, run `npm run test:oracle:godot`. It verifies sealed future, all six actual answers, each revealed chart point and saved progress with the existing local engine. Desktop visual review and packaged Windows export are still open. The browser game remains supported.

Choose **Conviction mode** before committing a new round to allocate its twelve evidence points. The six controls initially assign two each; move a point from one prediction to another to express stronger or weaker conviction. The commit control is blocked until every direction and exactly twelve whole points are selected. Incorrect high-conviction predictions lose the square of their points; correct predictions gain their allocated points. After commitment, the actual subsequent chart point, raw accuracy, conviction score and actual per-level accuracy appear. Conviction completion has a distinct saved marker; reopening the office restores progression without fetching old outcomes. Like basic forecasts, repeated attempts after the first revealed outcome are practice, not an unseen forecast.

**Desk navigation.** Open first/next unsolved selects an actual untouched ordinary round; Reset this forecast reopens the same known date with empty predictions, without fetching its future. Each metric name opens its corresponding historical chart; the date caption identifies current and sealed dates. After a complete submission, each forecast shows the returned actual direction and correctness; conviction results still use the original twelve-point allocation and calibration.
