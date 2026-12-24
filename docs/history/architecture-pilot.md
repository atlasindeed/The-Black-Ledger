# Architecture pilot

Source inspection of financial transfer, obligations, commodity trade, regional projection, migration and browser storage/backup bodies. 17 behavioral deliverables added to inventory: 14 source-inspected functional candidates and 3 planned regional deliverables. No execution or acceptance claimed. Existing source-inventory entries remain references, not additional scope. Existing pilot work-package entries are provisional and must be reconciled with behavioral entries before rendering.

## Dependencies

- Funded regional accounts precede offer reservation/settlement; both depend on conserved transfer and atomic commodity exchange contracts. Replenishment depends on explicit funding sources and conservation tests.
- Loan funding depends on transfer preflight, obligation creation and conserved commit; repayment depends on transfer and obligation state.
- Save migration validates shared domain contracts; storage and backup codecs remain independent of simulation internals. Browser orchestration depends on all three.

## Extraction pilot

Prefer accounting preflight/commit and obligation operations as the first core boundary after test baseline. Keep wallet resolution and state shape explicit; preserve existing exported API, journal order and save schema. Do not split by function count. Test rejected mutation, overflow, aliasing, loan atomicity, repayment and seeded replay before and after extraction.

## Discovery limitation

Repository code search returned no results for node:test, simulation imports, regional or archive. No complete directory listing was available in this pass. Test inventory remains incomplete; do not infer absent files from empty search. Next obtain complete checkout/tree and run integrated native suite before runtime extraction.
