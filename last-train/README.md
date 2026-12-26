# The Last Train — Blackwater omnibus dispatch

Plan a workday using Blackwater's omnibus routes.

    node last-train/server.mjs 1851 28 8767

Open http://127.0.0.1:8767. Requires Node.js 22+. The archive advances the city through 28 days and selects weekday dawn cases where workers compete for remaining round-trip boardings and at least one person cannot walk and complete a full shift.

Inspect each worker's home and work wards, fare affordability, and daily activities. Fit preparation, meals, rest, shopping, work and travel within the shared 96-quarter-hour day. Walking follows ward links and riding uses route duration. A round trip consumes two available boardings and the fare for a day's pass.

The score prioritizes completed shifts, then travel time and fares. Dynamic programming provides the best feasible benchmark. Submit your dispatch plan to compare it with the benchmark; the archive remains unchanged. Live dispatch authority is future work.

Two four-week campaigns produced 12 constrained cases. At seed 1851 day 4, 15 of 90 weekly boardings remained; seven round-trip workers used 14 boardings, completing all 23 shifts rather than 18 by walking alone. At seed 1853 day 12, 18 workers competed for four boardings and the optimum completed 16 shifts. Both archives reproduced exactly with conserved ledgers. Three scoped tests include HTTP play and invalid travel/capacity rejection.

Launch the [native dispatch office](godot/README.md) with npm run play:dispatch:godot.

### Comparative assessment

Inspect named submitted and benchmark allocations after grading. Compare fare affordability, time feasibility, paired boardings, missed shifts, and unpaired leftover boardings. The native office displays both plans with daily budget bars. The browser version provides the aggregate assessment.
