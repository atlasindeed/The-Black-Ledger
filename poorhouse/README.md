# The Poorhouse

A playable relief committee prototype. Requires Node.js 22 or later.

    node poorhouse/server.mjs 1851 40 8769

Open http://127.0.0.1:8769 once startup completes. Choose a week, examine actual documented applications and assign integer pence within the limited envelope. The municipality pays from its existing balance, with existing claimant means tests and maximum grants. Compare two actual subsequent weekly records, with and without the selected allocation. Each decision starts from the same paused city; repeated trials are independent counterfactuals, not additional awards to a running campaign.

The committee's discretionary envelope is a scenario rule: half total eligible requests, bounded by the actual municipal relief envelope and payroll reserve. It is not an asserted historical charity or an existing council vote. The standard automatic quarterly policy remains unchanged. No future record or raw city save is exposed to the browser. Hunger, employment, death and cash are observed consequences, not invented evaluation scores. The UI does not imply that aid guarantees recovery.

Run `node --test poorhouse/poorhouse.test.mjs` from the repository root. Browser rendering is not independently verified; local HTTP flow is tested.

The [native Godot relief board](godot/README.md) uses the same actual docket and allocation engine. Launch with `npm run play:poorhouse:godot`.

### Three-review administration

The native relief board also offers a continuous administration from an actual archived review. It keeps one real intervention state while each approved discretionary allocation advances the city two weeks; the next docket is rebuilt from that actual state, applicants and current municipal envelope. The committee can submit no awards when necessary, including when no applications qualify. Unused appropriation remains in the actual treasury. Three successive reviews cover six simulated weeks. A separate comparison begins from the same original city and advances without the committee's extra allocations; ordinary automatic policy stays active on both timelines. The comparison is revealed only through each completed period, and later new residents are not incorrectly matched by ID to a divergent population. Previous requested/paid awards and actual outcomes remain in the session. An unfinished administration is local to the running server session; the native client saves completed markers separately. The original independent one-shot reviews and browser workflow remain supported.
