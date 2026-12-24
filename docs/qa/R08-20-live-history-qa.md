# R08-20: experimental live history compaction

The browser exposes an explicit **Compact session history (experimental)** button. It moves the contiguous ledger/event prefix older than 30 days to an incremental immutable archive segment, preserving the last eight journal entries and caching up to five older player ledger rows. It verifies readback against the exact segment before removing the prefix. New/load/import starts a separate runtime session; complete primary saves and portable backups materialize all segments plus hot state. If a segment is unreadable, save/export fails rather than writing an incomplete campaign. No old archive generation is deleted and no prior primary save is modified by compaction alone.

Native checks: exact continued replay, more than one segment, previously archived recent player rows, transaction late abort, write/read corruption, state changed during archive verification, switching sessions, actual storage handler save/export/load and failure leaving prior primary intact. The real IndexedDB adapter is exercised via its transaction contract double, not a browser.

Independent native comparison: seeded dockhand Boswick, repeated shelter action, full and compacted simulations running in parallel, file-backed segment store providing exact readback. Monthly explicit compaction plus checkpoint compaction.

| Days | Full JSON bytes | Hot JSON bytes | Full ledger/events | Hot ledger/events |
|---:|---:|---:|---:|---:|
| 365 | 5,613,572 | 804,711 | 46,020 / 30,566 | 3,758 / 2,505 |
| 3,650 | 56,242,000 | 3,805,364 | 457,170 / 304,937 | 3,756 / 2,505 |

Both restored snapshots byte-identical to the untrimmed simulation and conserved 55,222d. Ten-year SHA256 `44e971fbfac9f9e18f319e27bac2343f10e8d2deb0252ac64d1fd20bf5d06c5d`. Peak post-compaction ledger/event rows 3,795/2,582, 123 incremental segments totaling 52,522,372 bytes uncompressed. Hot state remains larger over time because other histories (commodity, external trade, obligations, etc.) are not compacted; full saves/exports still materialize everything. Storage retention across separate sessions and automatic scheduling are unimplemented; no destructive archive pruning. No 200-year performance or actual browser claim.

Browser QA must first use a disposable origin: compact, save, reload, load, export, import, then compare full state and induce archive/storage failure. The cloud Chromium executable was missing and local browser connection refused, so actual browser execution remains a gate.
