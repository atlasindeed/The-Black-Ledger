# The Poorhouse — native Godot relief board

Install Node 22+ and Godot 4.8. From the source root, use `npm run play:poorhouse:godot` or `node poorhouse/godot/launch.mjs 1851 40`. The same engine generates actual review opportunities before the client opens.

Choose a week, read the named municipal relief dossiers, and distribute the actual limited appropriation. Individual award maxima and the sum are checked; the reusable appropriation bar makes the finite shared budget visible. The engine compares two real future histories across two weeks with and without the selected awards. Completed rounds are saved locally. No separate economy, fabricated assessment, or guaranteed success.

`npm run test:poorhouse:godot` runs a fresh headless import and actual gameplay proof: excessive total rejected, actual funded grants and exact two-week outcomes verified, progress persisted. Desktop visual review and packaged Windows builds remain open.

The review archive searches disclosed week and appropriation captions (such as W43), with All files / Unsolved / Completed filters. The selected awards are preserved when filtering hides the active review, and reopening the office restores completion markers without fetching any sealed outcomes. The shared archive component is synchronized from tools/case_browser.gd by npm run sync:native-assets.

Use **Begin 3-review administration** from an actual archived case to play six continuous simulated weeks rather than independent counterfactual puzzles. The actual retained treasury, payroll-protected relief envelope and eligible applications determine each new two-week docket. Prior requested/paid awards, treasury changes and named outcomes are shown alongside the ongoing no-extra-award comparison. The archival selector remains locked while administering so a later docket cannot be silently replaced with an independent snapshot. After completing or leaving the administration, return to the ordinary archive. Completed administrations have a separate saved marker; incomplete sessions live on the running local server.
