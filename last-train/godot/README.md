# The Last Train · Native Godot dispatch office

This is the native Godot presentation of the existing static dispatch puzzle. The available transport here is the recorded omnibus service; no fictional rail timetable or live dispatch authority is invented.

From the repository root, with Node.js 22+ and Godot installed:

```
node last-train/godot/launch.mjs 1851 28
```

Set GODOT to the executable if it isn't on PATH. Each actual worker has a real recorded home/work ward, walking and riding durations, fare eligibility and one common 96-quarter-hour daily budget. The bar shows the amount of ordinary daily time plus selected travel; it is deliberately not an asserted hour-by-hour itinerary. Two boardings per trip are counted in the actual remaining capacity. The same existing server scores feasible plans and the optimal result. Completion progress is recorded locally by seed.

```
node last-train/godot/proof.mjs
```

Fresh headless Godot 4.8 proof loads a real constrained case, draws the worker budgets, prevents oversold capacity, submits a genuinely optimal plan to the unchanged scorer and checks saved progress. Shared native demo host/proof infrastructure is reused from the probate desk and newsroom. Desktop visual review remains open.

### Comparative dispatch audit

After a valid assessment, the native office opens a comparative allocation sheet. It shows actual weekly boardings already consumed, new allocation and leftover boardings (including any unpaired single boarding), fares, completed shifts and one best feasible static plan. Each recorded worker has a submitted and benchmark journey with an actual daily budget bar, affordability/time constraints and why a missed shift is constrained in that particular plan. This is not a live departure timetable or NPC movement. Return to the draft, revise, and assess again; unsubmitted edits do not alter the last assessed comparison. The benchmark remains sealed until a valid assessment.
