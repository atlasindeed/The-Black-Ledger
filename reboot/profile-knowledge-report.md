# Actor-specific profile knowledge — narrow engine patch

Accepted source: exact 182 `vcs-root-forward-review/reboot`; independently patched in `vcs-profile-knowledge-experiment/reboot`. Then applied the same three-file unified patch to exact 187 `vcs-root-concern-forward-review/reboot` copied to `vcs-profile-concern-rebase/reboot`. No push or changes to accepted source.

## What changes

- `social.mjs`: public presence comes from actual subject venue, actual observer/subject ward and valid actor records, not global player ID. `profileProjection` is actor scoped and pure. Unknown public strangers show existing anonymous appearance cues only, never a name or hidden hobby/occupation. The 'appears wealthy' text is a presentation impression from the existing 'well dressed' cue, not a live financial classification or actual cash disclosure.
- Actual successful ordinary contact stages prepare primitive snapshots at observed unit and commit only if the same timed action completes. Both participants acquire their own historical identity and impression records; no passive weekly updates, no new action or time cost. Historical family names from previous introductory conversation semantics are recorded explicitly; actual family meetings refresh them. Preserve existing own relation state, opinions, and family research flag. No live parent wealth, debt, residence, availability, death or current title reads from absence. Old immediate-family conversation names remain historical.
- Stale known contacts stay in actor-facing profile contact lists even if the subject dies or leaves offscreen. Legacy trust without a snapshot gives a known contact ID and unknown details, not a retroactive name from live state. Explicit acquired work offers may give their recorded firm/name; never infer current employment or ownership. Existing gameplay candidate enumeration `visiblePeople` and genealogy tree mechanics are unchanged.
- `game.mjs`: one hook prepares and commits snapshots around actual existing social action duration. Unattended simulation does not create profile memory.
- `play.mjs`: terminal `profile` / `familyof` and social listing use observer-facing contact projection. Existing 187 concern menu and context routes retained.

Strict scope: other legacy terminal views (including boot-wide firm cash/ownership display) still have their own knowledge problems; not redesigned by this narrow patch. Existing genealogy research tree is not converted to snapshot storage. No new NPC autonomous dialogue feature; reciprocal real observed contacts demonstrate actor parity. The contact snapshots are participant records, not a change in eligibility/consent.

## Exact 182 proofs

- 188/188 ordinary tests pass (84.573 seconds), existing 182 plus six profile checks.
- Focused profile + existing scenario/genealogy: 18/18 before sixth terminal fixture; all six profile checks subsequently pass independently.
- Actual terminal fixture uses a saved genuine observed contact, synthetic remote name/job/cash change, then runs `profile N` and `familyof N`. Historical text matches exact projections; hidden changed name absent; save state unchanged.
- Three actor-knowledge boundaries tested: reciprocal NPC observation, unrelated observer, legacy trust without snapshot. Profile rejects cloned fake observer, unaffected by changing playerId.
- Actual encounter clock: meeting consumes the existing 4 units, observation timestamp at its start and persisted only at completion. Profile/family/social reads consume zero time/state. Save/load and subsequent real actions match exactly.
- Exact previously accepted courtship command sequences on both base and patch (no fixture rewrite):

| Route | Commands | SHA256 command sequence (JSON) | Outcome |
|---|---:|---|---|
|remain|154|bc377700a3c88ccb6eca451fdf04cdcd51aaaf151e0542ef00e22e0bc310cd77|married in Blackwater|
|rent|155|9e2ffdad7432fcb9c7300b321fe058ce96600987fb94b837955078276a27a5a7|rented a shared room|
|reconcile|603|c9cc92dbe299002608270eb77ee65058f9f817fad848fad9103415107e427eab|sought reconciliation|
|depart|155|8123ebd340401077f664fb57bd0680b522621c23c453bcd12698437ae0165173|married in Blackwater (existing outcome)|

All four conserve ledger and preserve exact command/outcome behavior rather than forcing revised success. Prior scenario still requires observed dress and interest cues; these now appear as recorded impressions, not financial/consent assertions.

Canonical full state SHA256 base and patch exactly equal:
- opening `c899fe0e632d18905e39596da9a26c27dce3e781884ed8caabaed5b210275e4`
- after 52 unattended weeks `f47514a1155d734e6e88f5b4a746bffec358a766f6f985136fa2104c0d337649`
- both have no snapshot holders without real contact, and preserve all pennies.

## Exact 187 rebase

The only overlapping difference in the three patched base files was 187's concern help line; it is preserved. Applied original patch cleanly with dry-run. Rebased start hash exactly matches accepted 187 opening. Focused profile/concern checks 11/11. Full ordinary and conditional single approved native200 gates are running; no result claimed until logs complete.

Exact rebased ordinary gate: **193/193 passing, 89.775 seconds, exit 0**. Raw `reboot/profile-rebase-ordinary.log`. The one approved full native 200-year gate is now running; no extra variant run.

## Native200 gate completed

**193/193 passing, exit 0**, 1128.766 seconds total; actual unattended 200-year test 1095.910 seconds. Week 10401 money exactly 6,033,006d, town 2,110,776d, municipal treasury 276,265d, outside accounts 259,923d, dead cash 0, public jobs 13. Simulation recorded 1,159 births, 180 estates/deaths, 656 marriages and 35,107 business reopenings. Raw `reboot/profile-rebase-native200.log`. No other heavy variants were run.
