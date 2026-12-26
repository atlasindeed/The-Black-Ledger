# The Last Train · Native Godot dispatch office

Plan static dispatch for Blackwater’s recorded omnibus routes.

From the repository root, with Node.js 22+ and Godot installed:

```
node last-train/godot/launch.mjs 1851 28
```

Set GODOT to the executable if it isn't on PATH. Each worker has a recorded home and work ward, walking and riding durations, fare eligibility and one common 96-quarter-hour daily budget. The bar shows daily activities and selected travel time. Two boardings per trip are counted in the remaining capacity. Submit for a feasible plan and benchmark score. Completion progress is recorded locally by seed.

```
node last-train/godot/proof.mjs
```

Fresh headless Godot 4.8 proof loads a constrained case, draws the worker budgets, prevents oversold capacity, submits an optimal plan and checks saved progress. Shared native demo host/proof infrastructure is reused from the probate desk and newsroom. Desktop visual review remains open.

### Comparative dispatch audit

After a valid assessment, the native office opens a comparative allocation sheet. It shows weekly boardings already consumed, new allocation and leftover boardings (including any unpaired single boarding), fares, completed shifts and one best feasible static plan. Each recorded worker has a submitted and benchmark journey with a daily budget bar, affordability/time constraints and why a missed shift is constrained in that particular plan. The comparison evaluates static plans. Return to the draft, revise, and assess again; unsubmitted edits do not alter the last assessed comparison. The benchmark remains sealed until a valid assessment.
