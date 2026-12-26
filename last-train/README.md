# The Last Train — Blackwater omnibus dispatch (M1)

A real static scheduling puzzle from Blackwater. Run `node last-train/server.mjs 1851 28 8767` in the repository and visit http://127.0.0.1:8767. Node 22+, no dependencies. The historical title is a series hook; current canonical routes are omnibuses, not invented trains.

The archive runs an actual unattended schedule through 28 days and extracts weekday dawn snapshots where there are more eligible workers than remaining round-trip boardings and at least one worker cannot walk and complete a normal shift. The operator sees actual named workers, origin/work wards, actual affordability, route fare and remaining weekly boarding count. Each plan includes one day's full work and the actual common rest/preparation/eating/shop durations. A local workday must fit 96 quarter-hours; walking uses the real ward adjacency path and an omnibus takes the real action duration for its route. One round-trip requires two remaining boardings and the current fare for a day's pass; impossible travel is rejected. There is no new rail timetable or invented seat count.

The game scores full shifts first, then minimizes total travel minutes, then fares. Dynamic programming calculates the best feasible allocation. No plan changes the actual campaign, NPC decisions or money; this is a dispatch planner using real recorded constraints. A live dispatch authority would be a later independently tested addition.

Two four-week real campaigns produce 12 nontrivial windows. Example seed 1851 day 4: 90 total weekly boardings, 75 used, 15 remain; 23 workers, five cannot walk within daily budget. The optimal dispatch uses 14 boardings (seven round-trip workers), earns 23 completed shifts instead of 18 walking-only. Seed 1853 day 12 has 18 workers and only four remaining boardings; the true optimum is 16 completed shifts, not all 18. Both archives replay exactly and the campaign ledger is conserved. Three scoped tests include actual HTTP play and invalid travel/capacity rejection.

Early playable prototype, browser visual rendering unverified.

### Comparative assessment

The valid grading response also provides named submitted and benchmark allocation rows, derived from the same existing scoring result. The audit separates actual fare affordability and time feasibility from insufficient remaining round-trip boardings in the selected plan, reports unpaired boardings, and shows which named shifts a different feasible allocation could complete. One benchmark is a best feasible plan, not necessarily the unique optimum. The native Godot client presents this side-by-side with the existing daily budget renderer; the browser retains its aggregate assessment. No route, clock departure reservation, new NPC decision or fare payment is created.
