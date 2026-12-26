# The Oracle of Blackwater — native Godot statistical office

Install Node 22+ and Godot 4.8, then run from the source root:

```sh
npm run play:oracle:godot
# Or choose the archive seed and length:
node oracle/godot/launch.mjs 1851 24
```

The local engine records thirteen-week snapshots before the Godot client opens. Choose a forecast round, browse the six measurements, and commit one direction for each. The chart plots only dated observations available at that round; after grading it reveals the next quarter as a different dashed segment. Future values are revealed after grading. Completed rounds are stored locally. The shared chart control can also display other authorized historical observations.

For a fresh headless Godot import and interaction proof, run `npm run test:oracle:godot`. It verifies sealed future, all six answers, each revealed chart point and saved progress with the existing local engine. Desktop visual review and packaged Windows export are still open. The browser game remains supported.

Choose **Conviction mode** before committing a new round to allocate its twelve evidence points. The six controls initially assign two each; move a point from one prediction to another to express stronger or weaker conviction. The commit control is blocked until every direction and exactly twelve whole points are selected. Incorrect high-conviction predictions lose the square of their points; correct predictions gain their allocated points. After commitment, the subsequent chart point, raw accuracy, conviction score and per-level accuracy appear. Conviction completion has a distinct saved marker; reopening the office restores progression without fetching old outcomes. After the outcome is revealed, repeat the round for practice.

**Desk navigation.** Open first/next unsolved selects an unsolved round; Reset this forecast reopens the same known date with empty predictions and the outcome sealed. Each metric name opens its corresponding historical chart; the date caption identifies current and sealed dates. After a complete submission, each forecast shows the returned direction and correctness; conviction results still use the original twelve-point allocation and calibration.
