# Development work index

Generated from the treemap hierarchy. IDs identify individual requirements. Scope weights are provisional; evidence stages are not completion percentages.

## Acceptance evidence by domain

| Domain | Contracts | Native or recorded passes | Known failed contracts | Open / not run | Provisional scope units |
|---|---:|---:|---:|---:|---:|
| Foundation | 51 | 48 | 0 | 3 | 127 |
| Social simulation | 54 | 38 | 0 | 16 | 156 |
| Economy | 98 | 76 | 0 | 22 | 322 |
| Crime and institutions | 61 | 28 | 0 | 33 | 243 |
| World and population | 111 | 83 | 0 | 28 | 377 |
| Product and delivery | 66 | 43 | 0 | 23 | 244 |

Counts are product requirements, not effort or defect counts. Shared acceptance evidence can apply to multiple leaves; review overlapping provisional units rather than double-counting work. A native adapter/VM pass is not a real browser or release certification.

## Known failed acceptance contracts


## 1-1 Entity identity


### Reference semantics


- **1-1.1.1 — Typed identifier construction** (verified, 1 units) — src/simulation/entities.js:entityRef Acceptance: Typed refs serialize as kind:id; reject invalid kind, empty/non-string ID or colon.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: One typed-key rule.
  - Source: [src/simulation/entities.js:entityRef](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-1.1.2 — Entity lookup across three types** (verified, 2 units) — src/simulation/entities.js:resolveEntity Acceptance: Resolve a person, enterprise and crew by stable ID; missing or malformed refs return null.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Three lookup domains and invalid inputs.
  - Source: [src/simulation/entities.js:resolveEntity](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

### Integrity


- **1-1.2.1 — Unique identifiers per type** (verified, 2 units) — src/simulation/entities.js:validIdentities Acceptance: Persisted duplicate IDs within people, enterprises or crews reject without accepting the save.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Three collections share one uniqueness invariant.
  - Source: [src/simulation/entities.js:validIdentities](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-1.2.2 — Crew membership and leader validity** (verified, 3 units) — src/simulation/entities.js:validIdentities Acceptance: Crew leader belongs to its unique membership list and each member resolves to a person; invalid records reject.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Membership, leadership and cross-reference invariants.
  - Source: [src/simulation/entities.js:validIdentities](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-1.2.3 — Player identity invariant** (verified, 1 units) — src/simulation/entities.js:validIdentities Acceptance: The first persisted person remains player; any other ID in that slot rejects.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Single player position invariant.
  - Source: [src/simulation/entities.js:validIdentities](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-1.3 — Replace legacy index adapters** (planned, 5 units) — entities.js explicitly retains legacy adapter Acceptance: All core action, relationship, event and UI boundaries accept stable IDs without array-index coupling; saved legacy references migrate losslessly.
  - Verification: not-run (open acceptance gate, source cb3c42e9). Weight rationale: Cross-module migration, UI adapters and backward compatibility.
  - Source: [src/simulation/entities.js:entityRef](../src/simulation/entities.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js)

- **1-1.4 — Current revision identity regression** (verified, 2 units) — Native verification pending Acceptance: Native identity regression including legacy missing IDs, crew membership, duplicates and player invariant passes at the assessed source revision.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/entities.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: One focused regression gate over multiple identity cases.
  - Source: [src/simulation/entities.js:validIdentities](../src/simulation/entities.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/entities.test.cjs](../tests/entities.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

## 1-2 Accounting


### Wallet resolution


- **1-2.1.1 — Person cash** (verified, 1 units) — src/simulation/finance.js:wallet Acceptance: Resolve a person wallet to that person's integer cash field.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: One money-address mapping.
  - Source: [src/simulation/finance.js:wallet](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-2.1.2 — Institutional accounts** (verified, 2 units) — src/simulation/finance.js:wallet Acceptance: Resolve enterprise and crew wallets to their existing institutional funds; missing accounts return null.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Two account kinds and missing-account rejection.
  - Source: [src/simulation/finance.js:wallet](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

### Transfer


#### Preflight


- **1-2.2.1.1 — Identity and alias rejection** (verified, 2 units) — src/simulation/finance.js:moneyTransferPlan Acceptance: Same ref, same underlying wallet and unknown participant reject without mutation.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Alias and identity checks share a preflight.
  - Source: [src/simulation/finance.js:moneyTransferPlan](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-2.2.1.2 — Integer and balance bounds** (verified, 3 units) — src/simulation/finance.js:moneyTransferPlan Acceptance: Reject zero, negative, fractional, unfunded and overflowing transfers with unchanged state.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/financial-atomic.test.cjs`. Weight rationale: Multiple monetary and atomicity bounds.
  - Source: [src/simulation/finance.js:moneyTransferPlan](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs)

- **1-2.2.1.3 — Journal shape validation** (verified, 1 units) — src/simulation/finance.js:moneyTransferPlan Acceptance: A non-array settlements log rejects without debiting either wallet.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/financial-atomic.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: One journal shape guard.
  - Source: [src/simulation/finance.js:moneyTransferPlan](../src/simulation/finance.js)
  - Tests: [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

#### Commit


- **1-2.2.2.1 — Conserved debit and credit** (verified, 3 units) — src/simulation/finance.js:commitMoneyTransfer Acceptance: A valid transfer debits and credits exactly the same pennies and preserves total money.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Two wallets plus conservation invariant.
  - Source: [src/simulation/finance.js:commitMoneyTransfer](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-2.2.2.2 — Settlement journal** (verified, 2 units) — src/simulation/finance.js:commitMoneyTransfer Acceptance: A successful transfer records one exact day/from/to/amount settlement.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Append record and exact content.
  - Source: [src/simulation/finance.js:commitMoneyTransfer](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-2.2.3 — Simulation API wiring** (verified, 2 units) — src/simulation/simulation.js: finance composition Acceptance: The public simulation export invokes the same money transfer contract with journal and conservation.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Composition wiring and callable entrypoint.
  - Source: [src/simulation/simulation.js:moveMoney](../src/simulation/simulation.js), [src/simulation/finance.js:moveMoney](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

### Assurance


- **1-2.3.1 — Current revision regression** (verified, 3 units) — Native suite pending Acceptance: Native financial and deterministic 365-day regression passes at the assessed source revision.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/financial-atomic.test.cjs tests/obligations.test.cjs tests/simulation.long.test.cjs`. Weight rationale: Cross-domain deterministic regression gate.
  - Source: [src/simulation/simulation.js:total](../src/simulation/simulation.js), [src/simulation/finance.js:moveMoney](../src/simulation/finance.js)
  - Tests: [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs), [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

- **1-2.3.2 — Long-run external conservation** (planned, 5 units) — Unbounded external inflow blocker Acceptance: A long-run funded world market maintains explicit nonnegative counterparty balances, city/region conservation and no artificial money inflow.
  - Verification: not-run (open acceptance gate, source cb3c42e9). Weight rationale: Multi-system finite external budgets and feedback; accounting including an unfunded sink alone does not pass.
  - Source: [src/simulation/regional.js:worldDay](../src/simulation/regional.js), [src/simulation/simulation.js:total](../src/simulation/simulation.js)

## 1-3 Asset ownership


### Asset registry


- **1-3.1.1 — Owner and custodian validation** (verified, 2 units) — src/simulation/entities.js:registerAsset Acceptance: Reject assets with unresolved owner or custodian; valid separate references are retained.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Two entity references and registration preflight.
  - Source: [src/simulation/entities.js:registerAsset](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-3.1.2 — Unique ID, kind and quantity** (verified, 2 units) — src/simulation/entities.js:registerAsset Acceptance: Reject invalid or duplicate IDs, unrecognized kind, and nonpositive or fractional quantity; accept valid records once.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Single registration path with multiple input guards.
  - Source: [src/simulation/entities.js:registerAsset](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-3.1.3 — Lookup** (verified, 1 units) — src/simulation/entities.js:assetById Acceptance: Find the exact asset by ID; return null for missing ID.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: One lookup.
  - Source: [src/simulation/entities.js:assetById](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

### Rights


#### Permission lifecycle


- **1-3.2.1.1 — Owner-authorized grant** (verified, 2 units) — src/simulation/entities.js:grantAssetAccess Acceptance: Only current owner can grant a valid recipient access; repeat grant does not duplicate permissions.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Authorization and uniqueness.
  - Source: [src/simulation/entities.js:grantAssetAccess](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-3.2.1.2 — Owner-authorized revocation** (verified, 2 units) — src/simulation/entities.js:revokeAssetAccess Acceptance: Only current owner can revoke granted access; revocation does not silently change custody.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Authorization plus custody independence.
  - Source: [src/simulation/entities.js:revokeAssetAccess](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

- **1-3.2.2 — Custody transfer authorization** (verified, 3 units) — src/simulation/entities.js:transferCustody Acceptance: Current custodian can transfer custody to an authorized recipient, but unauthorized transfer does not mutate the asset.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Current actor, recipient permission and persistent mutation.
  - Source: [src/simulation/entities.js:transferCustody](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

- **1-3.2.3 — Title transfer independent of custody** (verified, 3 units) — src/simulation/entities.js:transferTitle Acceptance: Only title owner can transfer title; new owner and old custodian remain separate.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Independent ownership and custody contracts.
  - Source: [src/simulation/entities.js:transferTitle](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

### Assurance


- **1-3.3.1 — Persisted asset integrity** (verified, 3 units) — src/simulation/entities.js:validAssets Acceptance: Valid asset records survive migration; invalid reference, permission or quantity rejects before replacement.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Multiple persisted invariants and migration gate.
  - Source: [src/simulation/entities.js:validAssets](../src/simulation/entities.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

- **1-3.3.2 — Current revision regression** (verified, 3 units) — Native verification pending Acceptance: Native asset regression passes on current assessed revision; valid round-trip exact and damaged state refused.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/assets.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Regression spans registration, permissions and migration.
  - Source: [src/simulation/entities.js:validAssets](../src/simulation/entities.js)
  - Tests: [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

## 1-4 Liabilities


### Origination


- **1-4.1.1 — Unique claim and valid counterparties** (verified, 2 units) — src/simulation/finance.js:createObligation Acceptance: Create a unique claim only between valid distinct debtor and creditor; duplicates or invalid parties reject unchanged.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: ID and cross-reference validation.
  - Source: [src/simulation/finance.js:createObligation](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-4.1.2 — Amount, maturity and claim type** (verified, 2 units) — src/simulation/finance.js:createObligation Acceptance: Require positive integer principal, due day not in past and known claim kind; accepted claim holds exact outstanding balance.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Amount, date and claim type checks.
  - Source: [src/simulation/finance.js:createObligation](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-4.1.3 — Atomic loan funding** (verified, 4 units) — src/simulation/finance.js:issueLoan Acceptance: Fund a valid loan and create one claim plus settlement atomically; unfunded, duplicate and malformed requests leave state unchanged.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/financial-atomic.test.cjs tests/obligations.test.cjs`. Weight rationale: Compound two-wallet/claim/log transaction.
  - Source: [src/simulation/finance.js:issueLoan](../src/simulation/finance.js)
  - Tests: [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs), [tests/obligations.test.cjs](../tests/obligations.test.cjs)

### Servicing


- **1-4.2.1 — Partial repayment and balance update** (verified, 3 units) — src/simulation/finance.js:settleObligation Acceptance: Partial repayment reduces outstanding by the exact committed transfer; overpayment or insufficient cash does not settle it.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/obligations.test.cjs`. Weight rationale: Transfer, outstanding balance and status transition.
  - Source: [src/simulation/finance.js:settleObligation](../src/simulation/finance.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs)

- **1-4.2.2 — Default transition and event** (verified, 2 units) — src/simulation/finance.js:assessObligations Acceptance: An unpaid claim defaults only after due day, emits a default event once and does not change money.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Time predicate and one-time event.
  - Source: [src/simulation/finance.js:assessObligations](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-4.2.3 — Receivables and net position** (verified, 3 units) — src/simulation/finance.js:financialPosition Acceptance: Calculate exact cash, outstanding receivables/liabilities, overdue amount and net financial position; no cash creation.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/obligations.test.cjs`. Weight rationale: Aggregation of separate balance categories.
  - Source: [src/simulation/finance.js:financialPosition](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/obligations.test.cjs](../tests/obligations.test.cjs)

### Assurance


- **1-4.3.1 — Persisted ledger invariants** (verified, 3 units) — src/simulation/finance.js:validObligations Acceptance: Outstanding claims remain exact on migration; invalid outstanding amount and malformed claim ledger reject.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/obligations.test.cjs tests/financial-atomic.test.cjs`. Weight rationale: Cross-reference, amount/status and persisted validation.
  - Source: [src/simulation/finance.js:validObligations](../src/simulation/finance.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs)

- **1-4.3.2 — Current revision regression** (verified, 2 units) — Native suite pending Acceptance: Native liabilities and atomicity regressions pass at the assessed revision.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/obligations.test.cjs tests/financial-atomic.test.cjs`. Weight rationale: Focused regression gate.
  - Source: [src/simulation/finance.js:validObligations](../src/simulation/finance.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs)

## 1-5 Save migration


### Browser storage


#### Database lifecycle


- **1-5.1.1.1 — Schema creation** (verified, 2 units) — src/persistence/save-store.js:openDatabase Acceptance: An adapter open at schema v1 creates snapshots store when missing and can write/read it in the transaction contract double.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Open upgrade plus read/write contract; not browser conformance.
  - Source: [src/persistence/save-store.js:openDatabase](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **1-5.1.1.2 — Blocked open and version change** (verified, 3 units) — src/persistence/save-store.js:openDatabase Acceptance: Blocked open rejects, and a versionchange notification closes the database connection in the contract double.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Two independent database lifecycle paths; actual browser separate.
  - Source: [src/persistence/save-store.js:openDatabase](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

#### Transaction lifecycle


- **1-5.1.2.1 — Commit completion semantics** (verified, 3 units) — src/persistence/save-store.js:transaction Acceptance: The adapter reports write success only after commit; an abort after successful request retains the old value in the contract double.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Request versus transaction distinction and state retention.
  - Source: [src/persistence/save-store.js:transaction](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **1-5.1.2.2 — Abort and request failure** (verified, 3 units) — src/persistence/save-store.js:transaction Acceptance: Abort, request failure and quota error reject without replacing prior primary or writing stale fallback in the contract double.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Three failure paths and preserved old data.
  - Source: [src/persistence/save-store.js:transaction](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **1-5.1.2.3 — Connection cleanup** (verified, 1 units) — src/persistence/save-store.js:transaction Acceptance: A connection closes after committed write/read and aborted transaction in the contract double.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: One cleanup invariant.
  - Source: [src/persistence/save-store.js:transaction](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

### Recovery selection


- **1-5.2.1 — Primary record precedence** (verified, 2 units) — src/persistence/save-store.js:createSaveStore Acceptance: A present primary record supersedes legacy bytes; read returns exact committed snapshot.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Primary precedence and exact data.
  - Source: [src/persistence/save-store.js:createSaveStore](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **1-5.2.2 — Legacy fallback only if absent** (verified, 2 units) — src/persistence/save-store.js:createSaveStore Acceptance: Legacy read fallback occurs only when primary absent or IndexedDB unavailable; never overwrite the legacy slot on primary failure.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Primary absence and storage compatibility decisions.
  - Source: [src/persistence/save-store.js:createSaveStore](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **1-5.2.3 — Unreadable primary rejection** (verified, 2 units) — src/persistence/save-store.js:createSaveStore Acceptance: Unknown/corrupt primary records and open failures reject instead of loading stale legacy data.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/save-store.test.cjs`. Weight rationale: Decode and stale-slot safety.
  - Source: [src/persistence/save-store.js:createSaveStore](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **1-5.3 — Simulation schema migration** (verified, 5 units) — src/simulation/simulation.js:migrateSave requires separate audit Acceptance: Version-1 valid seeded and unseeded states migration round-trips unchanged; old missing IDs/enterprise fields remain compatible and malformed markets reject.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/market-save-validation.test.cjs tests/entities.test.cjs tests/seeded-ui.test.cjs`. Weight rationale: Many domains, legacy inputs, no destructive repair; real player file not tested.
  - Source: [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/market-save-validation.test.cjs](../tests/market-save-validation.test.cjs), [tests/entities.test.cjs](../tests/entities.test.cjs), [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs)

- **1-5.4 — Browser recovery verification** (unassessed, 4 units) — Browser execution pending Acceptance: Actual browser on a disposable origin completes new/legacy save, reload/load, aborted overwrite, export and import into a separate fresh origin with exact state.
  - Verification: not-run (open acceptance gate, source cb3c42e9). Weight rationale: Real browser storage and full interface flow; Chromium unavailable, no browser proof.
  - Source: [tools/browser-save-smoke.html](../tools/browser-save-smoke.html), [src/ui/storage.js:replaceCampaign](../src/ui/storage.js)

## 1-6 Clock & events


### Calendar


- **1-6.1.1 — Player rest advances day and invokes daily systems** (verified, 3 units) — src/simulation/simulation.js:act Acceptance: Player shelter advances one day and daily systems preserve accounting through a deterministic native sequence.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs tests/simulation.long.test.cjs`. Weight rationale: Daily cross-system orchestration.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

- **1-6.1.2 — Monthly cohort and maintenance scheduling** (verified, 2 units) — src/simulation/simulation.js:act Acceptance: Cohort funding and facility maintenance do not repeat on days 29 or 31; on day 30 household balance and maintenance period update once.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Two monthly subsystems and boundary scheduling.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/workforce.js:settleCohorts](../src/simulation/workforce.js), [src/simulation/infrastructure.js:settleFacilityMaintenance](../src/simulation/infrastructure.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-6.1.3 — Consistent cutoff across all mutating APIs** (verified, 3 units) — Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run. Acceptance: After campaign cutoff all player mutating entrypoints, including travel, reject without changing the terminal snapshot.
  - Verification: pass (Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run., source c022c9fc); `node --test tests/campaign-cutoff.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Cross-entrypoint terminal invariant; observed travel changes state after cutoff.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:travel](../src/simulation/simulation.js), [src/simulation/transport.js:purchaseJourney](../src/simulation/transport.js), [src/ui/views.js:render](../src/ui/views.js)
  - Tests: [tests/campaign-cutoff.test.cjs](../tests/campaign-cutoff.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

### Events


- **1-6.2.1 — Personal event cooldown and identifiers** (verified, 2 units) — src/simulation/simulation.js:evaluateEvents Acceptance: Repeated evaluation before day 14 cooldown emits no duplicates; at expiry new event IDs are unique.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Time interval and identity checks.
  - Source: [src/simulation/simulation.js:evaluateEvents](../src/simulation/simulation.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-6.2.2 — Relationship and financial event predicates** (verified, 3 units) — src/simulation/simulation.js:evaluateEvents Acceptance: Hardship, prosperity, debt and confidence events are selected from relationship and financial conditions with expected types.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Multiple predicates and relationship references.
  - Source: [src/simulation/simulation.js:evaluateEvents](../src/simulation/simulation.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-6.2.3 — Personal and general journal emission** (verified, 2 units) — src/simulation/simulation.js:evaluateEvents Acceptance: Every emitted personal event has a matching day/text in general journal.
  - Verification: pass (native contract/regression, source cb3c42e9); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Two journals with matching emission.
  - Source: [src/simulation/simulation.js:evaluateEvents](../src/simulation/simulation.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **1-6.2.4 — Tier-aware event selection** (verified, 3 units) — Native regression: active event checks daily, background monthly, archived never; direct inactive citizen turns reject, active autonomous social selection excludes background/archive; promotion resumes daily evaluation. 300 background people: 0 detailed lookups through day 29, 300 on day 30. Acceptance: Detailed daily event selection is limited to eligible active people; background/archive events require explicit tier-appropriate scheduling.
  - Verification: pass (Native regression: active event checks daily, background monthly, archived never; direct inactive citizen turns reject, active autonomous social selection excludes background/archive; promotion resumes daily evaluation. 300 background people: 0 detailed lookups through day 29, 300 on day 30., source fcaf1b8f); `node --test tests/tier-events.test.cjs`. Weight rationale: Cross-tier simulation scheduling; observed background person receives detailed events.
  - Source: [src/simulation/simulation.js:evaluateEvents](../src/simulation/simulation.js), [src/simulation/population.js:isDetailedPerson](../src/simulation/population.js), [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)
  - Tests: [tests/tier-events.test.cjs](../tests/tier-events.test.cjs)

## 2-1 Knowledge & secrecy


### Claim storage


- **2-1.1.1 — Observer, subject and provenance validation** (verified, 3 units) — src/simulation/social.js:recordKnowledge Acceptance: Reject unresolved observer, subject or source before storing a claim.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Three stable references in one claim.
  - Source: [src/simulation/social.js:recordKnowledge](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-1.1.2 — Confidence and topic bounds** (verified, 2 units) — src/simulation/social.js:recordKnowledge Acceptance: Require recognized claim topic, nonempty bounded value and integer confidence 0–100.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Value and confidence validation.
  - Source: [src/simulation/social.js:recordKnowledge](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-1.1.3 — Duplicate claim refresh** (verified, 1 units) — src/simulation/social.js:recordKnowledge Acceptance: Repeat equivalent claim refreshes day and confidence without duplicate record.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: One existing-record update.
  - Source: [src/simulation/social.js:recordKnowledge](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-1.1.4 — Observer-specific copied query** (verified, 2 units) — src/simulation/social.js:knownClaims Acceptance: Query returns only observer-specific claims; edits to returned objects do not mutate source.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/knowledge.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Observer filter plus protective copy.
  - Source: [src/simulation/social.js:knownClaims](../src/simulation/social.js)
  - Tests: [tests/knowledge.test.cjs](../tests/knowledge.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

### Transmission


- **2-1.2.1 — Co-location and speaker knowledge checks** (verified, 3 units) — src/simulation/social.js:discloseClaim Acceptance: Only distinct colocated persons may disclose a claim the speaker actually knows; remote/unknown disclosures reject.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/knowledge.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Two participant constraints plus knowledge check.
  - Source: [src/simulation/social.js:discloseClaim](../src/simulation/social.js)
  - Tests: [tests/knowledge.test.cjs](../tests/knowledge.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-1.2.2 — Confidence attenuation** (verified, 1 units) — src/simulation/social.js:discloseClaim Acceptance: Listener confidence equals floored 75% of speaker's confidence; preserve provenance.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/knowledge.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: One attenuation rule.
  - Source: [src/simulation/social.js:discloseClaim](../src/simulation/social.js)
  - Tests: [tests/knowledge.test.cjs](../tests/knowledge.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-1.2.3 — Direct identity observation** (verified, 2 units) — src/simulation/social.js:observePerson Acceptance: A direct local conversation observes each participant's identity at full confidence in the correct observer records.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/knowledge.test.cjs`. Weight rationale: Two directional observations.
  - Source: [src/simulation/social.js:observePerson](../src/simulation/social.js), [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/knowledge.test.cjs](../tests/knowledge.test.cjs)

### Secrecy integration


- **2-1.3.1 — NPC decisions constrained by known claims** (planned, 5 units) — Requires citizenTurn audit Acceptance: Changing an NPC's known claims alone changes eligible choices when relevant, without access to undisclosed facts.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Cross-domain epistemic decision rules absent from current citizenTurn.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js), [src/simulation/social.js:knownClaims](../src/simulation/social.js)

- **2-1.3.2 — Player-facing information visibility** (unassessed, 4 units) — Requires UI audit Acceptance: Player-facing contacts reveal identity and private facts only when observed or disclosed by relevant claim; test unknown and known local persons through actual UI.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Current rendering displays local names directly; actual browser acceptance required.
  - Source: [src/ui/views.js:renderSocial](../src/ui/views.js), [src/simulation/social.js:knownClaims](../src/simulation/social.js)

- **2-1.4 — Persisted claim validation** (verified, 2 units) — src/simulation/social.js:validKnowledge Acceptance: Valid claims survive migration exactly; unresolved observer or invalid persisted confidence rejects.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/knowledge.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Persisted record and stable references.
  - Source: [src/simulation/social.js:validKnowledge](../src/simulation/social.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/knowledge.test.cjs](../tests/knowledge.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

## 2-2 Relationships


### Contact graph


- **2-2.1.1 — Symmetric relationship lookup** (verified, 1 units) — src/simulation/simulation.js:relationship Acceptance: Reversed numeric relationship indices resolve the same record; missing returns null; legacy fallback equivalent.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/relationship-key.test.cjs tests/population.test.cjs`. Weight rationale: One key lookup invariant.
  - Source: [src/simulation/simulation.js:relationship](../src/simulation/simulation.js)
  - Tests: [tests/relationship-key.test.cjs](../tests/relationship-key.test.cjs), [tests/population.test.cjs](../tests/population.test.cjs)

- **2-2.1.2 — Local acquaintance creation and familiarity** (verified, 3 units) — src/simulation/simulation.js:meetLocal/connect Acceptance: Local meeting creates one acquaintance and mutual contact count, increments familiarity without duplicate relationships.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/population.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Relationship creation, duplicate prevention and repeated familiarity.
  - Source: [src/simulation/simulation.js:meetLocal](../src/simulation/simulation.js), [src/simulation/simulation.js:connect](../src/simulation/simulation.js)
  - Tests: [tests/population.test.cjs](../tests/population.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-2.1.3 — Mutual identity observation** (verified, 2 units) — src/simulation/simulation.js:meetLocal/socialAct Acceptance: Local interaction generates identity claims in both directions.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Two directional observations.
  - Source: [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js), [src/simulation/social.js:observePerson](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

### Interaction


- **2-2.2.1 — Energy, locality and trust eligibility** (verified, 3 units) — src/simulation/simulation.js:socialAvailable Acceptance: Insufficient energy, different location or inadequate trust reject social action without state mutation.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Three eligibility conditions with no mutation.
  - Source: [src/simulation/simulation.js:socialAvailable](../src/simulation/simulation.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-2.2.2 — Conversation, assistance and gifts** (verified, 3 units) — src/simulation/simulation.js:socialAct Acceptance: Talk and help update energy/trust/respect; gift moves exactly six pennies and preserves total.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Three related actions and financial invariant.
  - Source: [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-2.2.3 — Referral and introduction effects** (verified, 3 units) — src/simulation/simulation.js:socialAct Acceptance: Eligible referral adds one valid occupation and cannot duplicate; introduction creates a previously unknown local contact.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Two independently gated relationship effects.
  - Source: [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-2.2.4 — Small loan and debt recording** (verified, 3 units) — src/simulation/simulation.js:socialAct Acceptance: A trusted small-loan request moves twelve pennies, creates matching debt, and rejects second outstanding request.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/repay-atomic.test.cjs`. Weight rationale: Wallet transfer and debt record.
  - Source: [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/repay-atomic.test.cjs](../tests/repay-atomic.test.cjs)

- **2-2.2.5 — Atomic repayment and remaining obligations** (verified, 4 units) — src/simulation/simulation.js:repay Acceptance: Repaying valid debt moves correct pennies, retains reciprocal balance and rejects bad debt without mutation.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/repay-atomic.test.cjs`. Weight rationale: Atomic multi-field transaction.
  - Source: [src/simulation/simulation.js:repay](../src/simulation/simulation.js)
  - Tests: [tests/repay-atomic.test.cjs](../tests/repay-atomic.test.cjs)

### Directional attitudes


- **2-2.3.1 — Six bounded directional axes** (verified, 2 units) — src/simulation/social.js:attitude/changeAttitude Acceptance: Six directional axes clamp independently to -100..100; reverse direction remains unaffected.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Shared directional model and bounds.
  - Source: [src/simulation/social.js:attitude](../src/simulation/social.js), [src/simulation/social.js:changeAttitude](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-2.3.2 — Trust changes from social actions** (verified, 2 units) — src/simulation/simulation.js:socialAct Acceptance: Conversation increases listener's directional trust without replacing speaker's independent attitude.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/social-state.test.cjs`. Weight rationale: Action-to-attitude wiring.
  - Source: [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js), [src/simulation/social.js:changeAttitude](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/social-state.test.cjs](../tests/social-state.test.cjs)

- **2-2.3.3 — Other axes drive decisions and consequences** (planned, 5 units) — No such use in inspected citizenTurn Acceptance: Respect, fear, affection, loyalty and rivalry each influence a relevant action/decision/outcome via documented rules.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Cross-system consequences, no current inspected use of these axes in decisions.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js), [src/simulation/social.js:attitude](../src/simulation/social.js)

- **2-2.4 — Stable typed relationship keys** (planned, 4 units) — relationship/connect use array indices Acceptance: Relationship records use stable person IDs; people can be reordered/promoted/archived without relationship cross-linking, with legacy migration.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Save migration and cross-module ID interfaces; index keys persist.
  - Source: [src/simulation/simulation.js:relationship](../src/simulation/simulation.js), [src/simulation/simulation.js:connect](../src/simulation/simulation.js)

## 2-3 Class & reputation


### Class


- **2-3.1.1 — Rank enumeration and assignment** (verified, 2 units) — src/simulation/social.js:setSocialClass Acceptance: Assign each recognized class to valid person; invalid rank rejects and assignment does not change money.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/social-state.test.cjs`. Weight rationale: One rank contract with validation.
  - Source: [src/simulation/social.js:setSocialClass](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/social-state.test.cjs](../tests/social-state.test.cjs)

- **2-3.1.2 — Class mobility and gameplay effects** (planned, 5 units) — Requires simulation audit Acceptance: Documented class mobility conditions cause class change and demonstrably alter lawful social or economic options.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Multiple social/economic pathways; current setter alone insufficient.
  - Source: [src/simulation/social.js:setSocialClass](../src/simulation/social.js), [src/simulation/simulation.js:available](../src/simulation/simulation.js)

### Standing


- **2-3.2.1 — Audience-specific lookup** (verified, 2 units) — src/simulation/social.js:audienceStanding Acceptance: Different audiences maintain independent scores for same subject; absent audience defaults to zero.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-state.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Two scoped lookups.
  - Source: [src/simulation/social.js:audienceStanding](../src/simulation/social.js)
  - Tests: [tests/social-state.test.cjs](../tests/social-state.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

#### Evidence-based assessment


- **2-3.2.2.1 — Confidence threshold and audience identity** (verified, 3 units) — src/simulation/social.js:assessStanding Acceptance: Standing assessment requires audience's own claim of confidence at least 50; mismatched observer rejects.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Audience identity and confidence gate.
  - Source: [src/simulation/social.js:assessStanding](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-3.2.2.2 — Duplicate assessment rejection** (verified, 2 units) — src/simulation/social.js:assessStanding Acceptance: Same audience/topic/value assessment cannot be counted twice.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/social-state.test.cjs`. Weight rationale: One duplicate-event guard.
  - Source: [src/simulation/social.js:assessStanding](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/social-state.test.cjs](../tests/social-state.test.cjs)

- **2-3.2.2.3 — Bounded score and dated evidence** (verified, 2 units) — src/simulation/social.js:assessStanding Acceptance: Standing caps to -100..100 and stores each assessment topic/value/day; both extremes exercised.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Signed score range plus dated evidence.
  - Source: [src/simulation/social.js:assessStanding](../src/simulation/social.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-3.2.3 — Institutional and NPC reactions** (planned, 5 units) — Requires simulation audit Acceptance: Audience standing changes concrete institutional/NPC options when other conditions equal, without global omniscient reputation.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Cross-system consequences and information fidelity.
  - Source: [src/simulation/social.js:audienceStanding](../src/simulation/social.js), [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)

- **2-3.3 — Persisted social state validation** (verified, 2 units) — src/simulation/social.js:validSocialState Acceptance: Valid social state round-trips on migration; invalid attitude values reject.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-state.test.cjs`. Weight rationale: Persisted directional and reputation records.
  - Source: [src/simulation/social.js:validSocialState](../src/simulation/social.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/social-state.test.cjs](../tests/social-state.test.cjs)

## 2-4 NPC decisions


### Action selection


- **2-4.1.1 — Available paid action filtering** (implemented, 2 units) — src/simulation/simulation.js:citizenTurn Acceptance: NPC considers only available paid work, with risk restriction tied to poverty and personality.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Candidate filters visible in code; targeted fixture still needed.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js), [src/simulation/simulation.js:available](../src/simulation/simulation.js)

- **2-4.1.2 — Utility ranking by poverty, occupation, risk and energy** (implemented, 3 units) — src/simulation/simulation.js:citizenTurn/utility Acceptance: Under identical conditions, poverty, occupation, energy and risk preferences alter the selected job per specified utility rule.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Several interacting decision variables, targeted behavioral matrix missing.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)

- **2-4.1.3 — Deterministic tie breaking** (implemented, 1 units) — src/simulation/simulation.js:citizenTurn Acceptance: Exact utility ties resolve consistently via stable lexical ordering across replays.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: One tie rule; deterministic full run is not direct tie proof.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)

### Daily behavior


- **2-4.2.1 — Home return and social target selection** (implemented, 3 units) — src/simulation/simulation.js:citizenTurn Acceptance: Adult NPC returns home before choice, selects an eligible colocated contact deterministically and applies social action if available.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Home routing, selection and social interaction; targeted fixture missing.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)

- **2-4.2.2 — Spending and rest selection** (implemented, 2 units) — src/simulation/simulation.js:citizenTurn Acceptance: NPC spends within cash balance, chooses paid rest when affordable and shelter otherwise; total money conserved.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Spending and rest branches; targeted NPC proof pending.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)

- **2-4.2.3 — Adult active-tier daily scheduling** (verified, 3 units) — src/simulation/simulation.js:act Acceptance: Daily player turn invokes citizenTurn for adult active NPCs but skips child/background/archive routine turns; interactions remain possible via tier rules.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Four simulated routine eligibility categories.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/population.js:personAge](../src/simulation/population.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-4.2.4 — Knowledge-constrained and directional-attitude decisions** (planned, 5 units) — Inspected citizenTurn uses symmetric trust, not knownClaims Acceptance: NPC action eligibility and utility respond to its private known claims and directional attitudes, not just symmetric trust.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Cross-domain decision engine; current only symmetric trust.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js), [src/simulation/social.js:knownClaims](../src/simulation/social.js), [src/simulation/social.js:attitude](../src/simulation/social.js)

- **2-4.3 — Persistent goals and long-term planning** (planned, 6 units) — Not present in inspected citizenTurn Acceptance: NPC persists meaningful multi-day goals and planning state across save/load and can alter actions when circumstances change.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Broad long-term behavior not present in current local utility.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js)

## 2-5 Personal life


- **2-5.1 — Energy and daily rest** (verified, 3 units) — simulation.js act handles paid lodging and rough sleeping, restores energy and advances player day Acceptance: Paid rest is refused when unaffordable; shelter advances player day, restores energy and supports deterministic subsequent actions.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/simulation.long.test.cjs tests/simulation.test.cjs`. Weight rationale: Two rest paths with finance, energy and time.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs), [tests/simulation.test.cjs](../tests/simulation.test.cjs)

- **2-5.2 — Personal social interactions** (integrated, 3 units) — socialAct handles conversation, assistance, gifts and loans; index.html binds controls Acceptance: Actual player UI buttons call eligible social interactions and display resulting energy, money, relationship and debt updates.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Source and native action tests exist; full browser interaction remains unrun.
  - Source: [src/ui/views.js:renderSocial](../src/ui/views.js), [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js)

- **2-5.3 — Marriage and kinship** (verified, 4 units) — population.js marry and linkParent validate consent and family links Acceptance: Marriage requires mutual consent and valid distinct eligible people; kinship rejects cycle; valid records persist on migration.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/family.test.cjs`. Weight rationale: Family graph, consent and save contract.
  - Source: [src/simulation/population.js:marry](../src/simulation/population.js), [src/simulation/population.js:linkParent](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

- **2-5.4 — Persistent household life** (unassessed, 5 units) — Personal household routines beyond rest and social interactions not established Acceptance: Persistent personal households track relationships, living arrangements, routines and consequences beyond aggregate district cohort.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Broad household lifecycle; current aggregate economy alone cannot establish it.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/workforce.js](../src/simulation/workforce.js)

- **2-5.5 — Personal life acceptance** (unassessed, 3 units) — No runtime acceptance performed Acceptance: End-to-end personal-life play in actual game includes daily rest, social connections, obligations and family transitions with persisted consequences.
  - Verification: not-run (open or partial acceptance gate, source e38e41eb). Weight rationale: Cross-system gameplay acceptance, no real browser playthrough.
  - Source: [index.html](../index.html), [src/simulation/simulation.js](../src/simulation/simulation.js), [src/simulation/population.js](../src/simulation/population.js), [src/ui/views.js](../src/ui/views.js)

## 2-6 Agreements


### Negotiation


#### Proposal


- **2-6.1.1.1 — Party and expiry validation** (verified, 2 units) — src/simulation/agreements.js:proposeAgreement Acceptance: Reject duplicate/empty offer ID, invalid or same parties and past expiry without mutation.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Offer identity and timing constraints.
  - Source: [src/simulation/agreements.js:proposeAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-6.1.1.2 — Immutable copied terms** (verified, 2 units) — src/simulation/agreements.js:proposeAgreement Acceptance: Mutation of caller-provided term list after proposal does not change persisted offer terms.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Deep copy and immutability.
  - Source: [src/simulation/agreements.js:proposeAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-6.1.1.3 — Term type validation** (verified, 3 units) — src/simulation/agreements.js:validTerms Acceptance: Validate nonempty recognized term list, valid parties, positive integer amounts, valid due dates and referenced assets.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Multiple term kinds, parties, amounts and dates.
  - Source: [src/simulation/agreements.js:validTerms](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-6.1.2 — Counteroffer lineage** (verified, 3 units) — src/simulation/agreements.js:proposeAgreement Acceptance: Only reverse-party counteroffer on open prior offer is accepted; parent status becomes countered and child retains parent ID.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: Lineage, party and status conditions.
  - Source: [src/simulation/agreements.js:proposeAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **2-6.1.3 — Reject and expire** (verified, 2 units) — src/simulation/agreements.js:respondAgreement/expireAgreements Acceptance: Recipient rejection and expiry transition state without transferring money.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: Two terminal offer paths.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js), [src/simulation/agreements.js:expireAgreements](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

### Execution


#### Supported consideration


- **2-6.2.1.1 — Cash** (verified, 2 units) — src/simulation/agreements.js:respondAgreement Acceptance: Acceptance transfers exact cash amount between stated parties and preserves total money.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: One settlement primitive and journal.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **2-6.2.1.2 — Debt** (verified, 2 units) — src/simulation/agreements.js:respondAgreement Acceptance: Acceptance creates exact payable debt from obligor to creditor with stated maturity.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: One obligation primitive; existing terms carry explicit due day.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **2-6.2.1.3 — Title, custody and access** (verified, 3 units) — src/simulation/agreements.js:respondAgreement Acceptance: Acceptance applies access permissions, custody and title in declared order; correct recipient owns and holds asset.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs`. Weight rationale: Three separate asset operations.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **2-6.2.2 — Trial-state atomic acceptance** (verified, 5 units) — src/simulation/agreements.js:respondAgreement Acceptance: If a later offer term fails after an earlier valid transfer, original state is byte-identical and no partial settlement persists.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/agreements.test.cjs`. Weight rationale: Cross-system all-or-nothing trial state.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **2-6.3 — Persisted agreement validation** (verified, 3 units) — src/simulation/agreements.js:validAgreements Acceptance: Accepted, rejected, countered and expired records persist exactly; malformed agreement state rejects migration.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: Multiple terminal statuses and malformed persisted term rejection.
  - Source: [src/simulation/agreements.js:validAgreements](../src/simulation/agreements.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **2-6.4 — Current revision regression** (verified, 3 units) — Native verification pending Acceptance: Current revision agreement suite and focused offer/settlement test cases pass natively.
  - Verification: pass (native contract/regression, source e38e41eb); `node --test tests/agreements.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Regression across multiple settlement kinds.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/agreements.test.cjs](../tests/agreements.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

## 3-1 Markets


### Exchange


#### Preflight


- **3-1.1.1.1 — Counterparty and account separation** (verified, 2 units) — src/simulation/markets.js:tradeCommodity Acceptance: Same party or same underlying account rejects before stock or funds change.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/commodity-atomic.test.cjs`. Weight rationale: Two identity/account exclusion conditions.
  - Source: [src/simulation/markets.js:tradeCommodity](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs)

- **3-1.1.1.2 — Commodity, quantity and price validation** (verified, 2 units) — src/simulation/markets.js:tradeCommodity Acceptance: Require registered commodity and positive integer quantity and price; reject invalid inputs unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Catalog membership and money/quantity validity.
  - Source: [src/simulation/markets.js:tradeCommodity](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-1.1.1.3 — Stock, cash and capacity checks** (verified, 3 units) — src/simulation/markets.js:tradeCommodity Acceptance: Seller stock, buyer funds and destination capacity cover transaction; failure leaves both unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/commodity-atomic.test.cjs`. Weight rationale: Three stock/cash/capacity bounds.
  - Source: [src/simulation/markets.js:tradeCommodity](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs)

- **3-1.1.1.4 — Counter and journal validation** (verified, 2 units) — src/simulation/markets.js:tradeCommodity Acceptance: Malformed journal, invalid counters, unsafe seller balance or inventory shape reject before mutation.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/commodity-atomic.test.cjs`. Weight rationale: Journal and counter preflight checks.
  - Source: [src/simulation/markets.js:tradeCommodity](../src/simulation/markets.js)
  - Tests: [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs)

#### Settlement


- **3-1.1.2.1 — Conserved stock and cash** (verified, 3 units) — src/simulation/markets.js:tradeCommodity Acceptance: Successful trade preserves combined commodity units and exact total money; debit and credit quantity×price.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Transactional stock and cash invariants.
  - Source: [src/simulation/markets.js:tradeCommodity](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-1.1.2.2 — Sales, purchases and journal** (verified, 2 units) — src/simulation/markets.js:tradeCommodity Acceptance: Record exactly one matching trade row and increment seller sales and buyer purchases by cost.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Counters and audit row.
  - Source: [src/simulation/markets.js:tradeCommodity](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

### Price formation


- **3-1.2.1 — Recipe-derived demand and producer supply** (verified, 3 units) — src/simulation/markets.js:updatePrices Acceptance: Constrained producer supply and recipe input demand drive price upward or downward when other factors fixed.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Supply/demand matching and price effects.
  - Source: [src/simulation/markets.js:updatePrices](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-1.2.2 — Bounded price target and gradual movement** (verified, 2 units) — src/simulation/markets.js:updatePrices Acceptance: Price moves at most one penny per update and target remains base×0.8..3 in valid starting state.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Bounded update math and progression.
  - Source: [src/simulation/markets.js:updatePrices](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-1.2.3 — Base price fallback** (verified, 1 units) — src/simulation/markets.js:marketPrice Acceptance: Missing explicit market price falls back to catalog base price.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Single fallback.
  - Source: [src/simulation/markets.js:marketPrice](../src/simulation/markets.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-1.2.4 — Daily market integration and dynamic demand** (integrated, 5 units) — Funded profile daily clearing purchases real supplier output within existing receipts, alongside regional orders and household price feedback. Broader customer/sector demand and residual generic cash concentration remain open. Acceptance: Daily turn invokes actual market feedback, domestic and explicit regional counterparty demand change sales/stock/prices, and no artificial funding persists.
  - Verification: not-run (Funded profile daily clearing purchases real supplier output within existing receipts, alongside regional orders and household price feedback. Broader customer/sector demand and residual generic cash concentration remain open., source 336757b4); `node --test tests/commerce-clearing.test.cjs tests/household-market.test.cjs`. Weight rationale: Cross-system settlement, price feedback and still-unfunded world market.
  - Source: [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/markets.js:updatePrices](../src/simulation/markets.js), [src/simulation/regional.js:worldDay](../src/simulation/regional.js), [src/simulation/commerce-clearing.js](../src/simulation/commerce-clearing.js)
  - Tests: [tests/commerce-clearing.test.cjs](../tests/commerce-clearing.test.cjs), [tests/household-market.test.cjs](../tests/household-market.test.cjs)

## 3-2 Property & equipment


- **3-2.1 — Asset registration** (verified, 3 units) — entities.js registerAsset validates kind, quantity, identity and unique ID Acceptance: Register property/equipment assets with real owners and valid IDs/quantity; reject duplicate and invalid asset records.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/assets.test.cjs tests/foundation-acceptance.test.cjs tests/facilities.test.cjs`. Weight rationale: Shared foundation primitive 1-3.1; property and equipment use context, weight overlap needs review.
  - Source: [src/simulation/entities.js:registerAsset](../src/simulation/entities.js)
  - Tests: [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/facilities.test.cjs](../tests/facilities.test.cjs)

- **3-2.2 — Title and custody** (verified, 4 units) — entities.js transferTitle and transferCustody separate ownership from possession Acceptance: Property/equipment owner and custodian can differ; authorized transfer changes only intended title/custody.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/assets.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared 1-3.2 primitives; no separate lifecycle proof.
  - Source: [src/simulation/entities.js:transferTitle](../src/simulation/entities.js), [src/simulation/entities.js:transferCustody](../src/simulation/entities.js)
  - Tests: [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **3-2.3 — Access permissions** (verified, 3 units) — entities.js grantAssetAccess and revokeAssetAccess enforce owner authority Acceptance: Owner may grant and revoke access; unauthorized party cannot grant; custody retained on revocation.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/assets.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shares 1-3.2.1 contracts; review overlapping area.
  - Source: [src/simulation/entities.js:grantAssetAccess](../src/simulation/entities.js), [src/simulation/entities.js:revokeAssetAccess](../src/simulation/entities.js)
  - Tests: [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **3-2.4 — Asset validation** (verified, 2 units) — entities.js validAssets checks references and quantities Acceptance: Valid asset records round-trip; corrupted owner/custodian/permissions/quantity reject.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Shared validation primitive 1-3.3.1.
  - Source: [src/simulation/entities.js:validAssets](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

- **3-2.5 — Property purchase and sale** (unassessed, 5 units) — Asset API inspected; transaction integration not established Acceptance: Player can offer and purchase/sell actual property at defined prices with atomic cash/title change and no invalid transfer.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Cross-system gameplay transaction, asset API alone not proof.
  - Source: [src/simulation/entities.js:transferTitle](../src/simulation/entities.js), [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)

- **3-2.6 — Equipment use and depreciation** (unassessed, 4 units) — Asset API inspected; lifecycle behavior not established Acceptance: Equipment service use/depreciation and replacement affect capabilities over time with explicit cost/condition persistence.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Lifecycle requires condition/use/failure integration.
  - Source: [src/simulation/entities.js:registerAsset](../src/simulation/entities.js), [src/simulation/infrastructure.js](../src/simulation/infrastructure.js)

## 3-3 Activity resolver


### Eligibility


- **3-3.1.1 — Energy, cash and location gates** (verified, 2 units) — src/simulation/simulation.js:available Acceptance: Actions reject insufficient energy or cash and wrong district; eligible state passes.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Three eligibility constraints.
  - Source: [src/simulation/simulation.js:available](../src/simulation/simulation.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-3.1.2 — Employer funding and suspension checks** (verified, 2 units) — src/simulation/simulation.js:available Acceptance: Paid action fails if assigned employer lacks wage funds or suspended; restoring conditions permits action.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Two employer-state checks.
  - Source: [src/simulation/simulation.js:available](../src/simulation/simulation.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-3.1.3 — Skill or referral qualification** (verified, 2 units) — src/simulation/simulation.js:available Acceptance: Insufficient skill blocks work unless explicit eligible referral grants access.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Qualification or referral logic.
  - Source: [src/simulation/simulation.js:available](../src/simulation/simulation.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

### Execution


- **3-3.2.1 — Seeded outcome and incident recording** (implemented, 3 units) — src/simulation/simulation.js:act Acceptance: Identical valid seeded action sequence produces identical outcomes, incident record exactly once and persisted seed update.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Seed, action outcome and event linkage; targeted incident proof not yet run.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)

- **3-3.2.2 — Pay and enterprise production coupling** (verified, 3 units) — src/simulation/simulation.js:act Acceptance: Eligible paid work credits worker, debits actual employer, records wages and creates configured output.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Wage and production coupling.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/enterprises.js:wageAccount](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-3.2.3 — Rest, shelter and social effects** (verified, 3 units) — src/simulation/simulation.js:act Acceptance: Paid rest, shelter and social actions update money/energy/time appropriately and preserve accounting.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/simulation.long.test.cjs tests/population.test.cjs tests/simulation.test.cjs`. Weight rationale: Three activity paths with state and economy consequences.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs), [tests/population.test.cjs](../tests/population.test.cjs), [tests/simulation.test.cjs](../tests/simulation.test.cjs)

- **3-3.2.4 — Daily scheduler invocation** (verified, 2 units) — src/simulation/simulation.js:act Acceptance: Player rest/shelter invokes daily and monthly systems exactly at configured intervals and conserves money.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs tests/simulation.long.test.cjs`. Weight rationale: Shared 1-6 daily/monthly scheduler proof.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

### Movement


- **3-3.3.1 — Destination and energy validation** (verified, 2 units) — src/simulation/simulation.js:travel Acceptance: Unknown person, invalid destination and insufficient energy reject unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Three travel preconditions.
  - Source: [src/simulation/simulation.js:travel](../src/simulation/simulation.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-3.3.2 — Location change and energy debit** (verified, 1 units) — src/simulation/simulation.js:travel Acceptance: Moving to new valid district costs five energy; requesting current district does not charge again.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: One state change with idempotent same-district behavior.
  - Source: [src/simulation/simulation.js:travel](../src/simulation/simulation.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-3.3.3 — Campaign cutoff enforcement for travel** (verified, 2 units) — Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run. Acceptance: After campaign end, travel must fail without any position or energy mutation.
  - Verification: pass (Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run., source c022c9fc); `node --test tests/campaign-cutoff.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Shared 1-6.1.3 reproduced cutoff failure; no runtime change.
  - Source: [src/simulation/simulation.js:travel](../src/simulation/simulation.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/transport.js:purchaseJourney](../src/simulation/transport.js), [src/ui/views.js:render](../src/ui/views.js)
  - Tests: [tests/campaign-cutoff.test.cjs](../tests/campaign-cutoff.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

## 3-4 Employment


- **3-4.1 — Employer initialization** (verified, 3 units) — enterprises.js initializeEnterprises creates six employers and funded accounts Acceptance: Fresh economy contains six funded employers with unique business accounts and initialized inventory.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Seeded catalog and funded account initialization.
  - Source: [src/simulation/enterprises.js:initializeEnterprises](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-4.2 — Job matching** (verified, 2 units) — enterprises.js employerFor matches district and job Acceptance: Job and district determine matching employer; unmatched action resolves no employer.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: One district/job match.
  - Source: [src/simulation/enterprises.js:employerFor](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-4.3 — Wage account routing** (verified, 2 units) — enterprises.js wageAccount resolves employer account or fallback Acceptance: Eligible wage debit routes to matching employer account; unmatched wage route uses employer fallback.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: One routing rule.
  - Source: [src/simulation/enterprises.js:wageAccount](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-4.4 — Operating expenses** (verified, 3 units) — enterprises.js operatingCosts settles costs and records unpaid expenses Acceptance: Operating base cost plus incremental shifts debits enterprise, credits market, records paid and unpaid amounts.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Costs, funding bounds and journal counters.
  - Source: [src/simulation/enterprises.js:operatingCosts](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-4.5 — Employer distress** (verified, 3 units) — enterprises.js assessEnterprises transitions trading/distressed/suspended Acceptance: Three low-reserve assessments distress employer; fourteen suspend it, and replenishment restores trading.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Timed state transitions and recovery.
  - Source: [src/simulation/enterprises.js:assessEnterprises](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-4.6 — Hiring and dismissal** (unassessed, 5 units) — Employer module inspected; employment lifecycle not established Acceptance: Hiring/dismissal changes employment relationship, role/availability and funded payroll on subsequent turn.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Employment lifecycle beyond static matching.
  - Source: [src/simulation/enterprises.js:employerFor](../src/simulation/enterprises.js), [src/simulation/workforce.js](../src/simulation/workforce.js)

- **3-4.7 — Employment acceptance** (unassessed, 3 units) — End-to-end wage and employment regression not run Acceptance: Actual full job application, hiring, work, pay, employer collapse or dismissal and recovery loop passes as player-facing acceptance.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: End-to-end gameplay, static wage test insufficient.
  - Source: [index.html](../index.html), [src/simulation/enterprises.js](../src/simulation/enterprises.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/ui/storage.js](../src/ui/storage.js)

## 3-5 Delegation


- **3-5.1 — Asset access delegation** (verified, 3 units) — entities.js grantAssetAccess and revokeAssetAccess enforce owner authority Acceptance: Asset owner grants/revokes delegated access; invalid actor cannot and repeat grant is rejected.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Shared 1-3.2.1 and 3-2.3; this is permission, not general delegation.
  - Source: [src/simulation/entities.js:grantAssetAccess](../src/simulation/entities.js), [src/simulation/entities.js:revokeAssetAccess](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

- **3-5.2 — Custody delegation** (verified, 3 units) — transferCustody requires current custodian and authorized recipient Acceptance: Authorized delegate receives custody without gaining automatic title.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs tests/assets.test.cjs`. Weight rationale: Shared 1-3.2.2 and 3-2.2; no task authority claimed.
  - Source: [src/simulation/entities.js:transferCustody](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs)

- **3-5.3 — Delegated contractual access** (verified, 3 units) — agreements.js respondAgreement supports access and custody terms Acceptance: Accepted offer conveys explicit access and custody terms in order, with atomic settlement.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: Shared 2-6.2.1.3 agreement primitive.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **3-5.4 — Task assignment and execution** (planned, 6 units) — Asset permission APIs do not establish task delegation Acceptance: Assigned task records actor/authority/goal, executes under valid delegation and returns persisted outcome with failure path.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Cross-system task assignment and execution not established.
  - Source: [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **3-5.5 — Delegated spending and reporting** (planned, 5 units) — No delegated budget or reporting established in inspected APIs Acceptance: Delegate has explicit spending budget/permissions, funded transactional spend, and traceable report to principal.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Multi-system organizational action and reporting.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/agreements.js](../src/simulation/agreements.js)

## 3-6 Organization authority


- **3-6.1 — Organization identity** (verified, 3 units) — entities.js resolves enterprise and crew references Acceptance: Resolve stable enterprise and crew refs and reject missing or malformed records.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs`. Weight rationale: Shares 1-1.1.2; organization-specific context.
  - Source: [src/simulation/entities.js:resolveEntity](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **3-6.2 — Crew leadership and membership** (verified, 3 units) — validIdentities validates crew leader and member references Acceptance: Crew leader belongs to unique valid member list; invalid persisted membership/leader rejects.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs tests/entities.test.cjs`. Weight rationale: Shares 1-1.2.2; static leadership only.
  - Source: [src/simulation/entities.js:validIdentities](../src/simulation/entities.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/entities.test.cjs](../tests/entities.test.cjs)

- **3-6.3 — Organization assets and accounts** (verified, 4 units) — registerAsset accepts organization owner; enterprises.js initializes business accounts Acceptance: Organization can own an asset and has dedicated valid funded wallet with no balance creation.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/assets.test.cjs tests/foundation-acceptance.test.cjs tests/market-acceptance.test.cjs`. Weight rationale: Joint shared ownership and accounting contracts.
  - Source: [src/simulation/entities.js:registerAsset](../src/simulation/entities.js), [src/simulation/finance.js:wallet](../src/simulation/finance.js), [src/simulation/enterprises.js:initializeEnterprises](../src/simulation/enterprises.js)
  - Tests: [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-6.4 — Role-based decision authority** (planned, 6 units) — Entity and enterprise APIs do not establish role-specific authority Acceptance: Distinct role permissions constrain which people can perform organization actions; unauthorized attempts reject unchanged.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Role-specific organization authority across actions.
  - Source: [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **3-6.5 — Appointment and removal** (planned, 5 units) — Leadership transitions not established in inspected APIs Acceptance: Valid appointment/dismissal changes actual role/leadership authority and persists across migration.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Organization lifecycle and authority transition.
  - Source: [src/simulation/entities.js:validIdentities](../src/simulation/entities.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

## 3-7 Commodity registry (198)


### Catalog


- **3-7.1.1 — Frozen commodity records and lookup** (verified, 2 units) — src/simulation/commodities.js:commodityRegistry/commodities Acceptance: Catalog record array and each commodity record are frozen, every ID maps to its base price.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Immutable registry record and lookup.
  - Source: [src/simulation/commodities.js:commodityRegistry](../src/simulation/commodities.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-7.1.2 — Sector, market and base-price metadata** (verified, 2 units) — src/simulation/commodities.js:commodityRegistry Acceptance: All 198 records contain sector, market category and positive integer base price.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Three metadata fields across records.
  - Source: [src/simulation/commodities.js:commodityRegistry](../src/simulation/commodities.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-7.1.3 — Uniqueness and catalog acceptance tests** (verified, 2 units) — Current revision not verified Acceptance: All catalog IDs unique, price table matches counts, recipe keys registered and positive quantities.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/economy.test.cjs tests/commodity-law.test.cjs`. Weight rationale: Catalog and recipe acceptance regression.
  - Source: [src/simulation/commodities.js:commodityRegistry](../src/simulation/commodities.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/economy.test.cjs](../tests/economy.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs)

### Inventory


- **3-7.2.1 — Initialize inventory and counters** (verified, 1 units) — src/simulation/commodities.js:initializeInventory Acceptance: Initialize missing inventory, production and consumption counters and shifts; preserve existing stock.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Single initialization contract.
  - Source: [src/simulation/commodities.js:initializeInventory](../src/simulation/commodities.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-7.2.2 — Recipe input and output validation** (verified, 3 units) — src/simulation/commodities.js:produce Acceptance: Reject unknown recipe, insufficient inputs, output cap or invalid counter without partial mutation.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/commodity-atomic.test.cjs`. Weight rationale: Input/output and counter preflight.
  - Source: [src/simulation/commodities.js:produce](../src/simulation/commodities.js)
  - Tests: [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs)

- **3-7.2.3 — Atomic production and consumption** (verified, 3 units) — src/simulation/commodities.js:produce Acceptance: Valid batch consumes exact input, produces expected output and increments counters exactly once; subsequent unfunded batch unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/commodity-atomic.test.cjs tests/economy.test.cjs`. Weight rationale: Atomic transformation and counters.
  - Source: [src/simulation/commodities.js:produce](../src/simulation/commodities.js)
  - Tests: [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs), [tests/economy.test.cjs](../tests/economy.test.cjs)

- **3-7.2.4 — Catalog-wide economic participation** (unassessed, 8 units) — Only six recipes in commodities.js; other producers require audit Acceptance: Each catalog commodity has an authored legitimate source/demand/transaction route (or explicitly tagged future content) with scenario acceptance.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Catalog-wide content mapping beyond six recipes; no invented breadth.
  - Source: [src/simulation/commodities.js:recipes](../src/simulation/commodities.js), [src/simulation/markets.js](../src/simulation/markets.js), [src/simulation/regional.js](../src/simulation/regional.js)

## 3-8 Workforce & procurement


### Cohorts


- **3-8.1.1 — Population, labor and housing bounds** (verified, 2 units) — src/simulation/workforce.js:configureCohort Acceptance: Reject invalid districts, negative/noninteger population/labor/housing, labor beyond population or below existing employment.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/cohorts.test.cjs`. Weight rationale: Multiple demographic and employment bounds.
  - Source: [src/simulation/workforce.js:configureCohort](../src/simulation/workforce.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-8.1.2 — Household account initialization** (verified, 1 units) — src/simulation/workforce.js:configureCohort Acceptance: New district cohort initializes an empty household funds account.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: One new-account initialization.
  - Source: [src/simulation/workforce.js:configureCohort](../src/simulation/workforce.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-8.1.3 — Employment totals and labor cap** (verified, 3 units) — src/simulation/workforce.js:aggregateEmployment/setStaffing Acceptance: Aggregate staffing counts workers correctly and rejects staffing beyond cohort labor.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/cohorts.test.cjs`. Weight rationale: Employment aggregation and cap.
  - Source: [src/simulation/workforce.js:aggregateEmployment](../src/simulation/workforce.js), [src/simulation/workforce.js:setStaffing](../src/simulation/workforce.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-8.1.4 — Wage and enterprise eligibility** (verified, 2 units) — src/simulation/workforce.js:setStaffing Acceptance: Require valid matching district enterprise, positive integer wage and safe wage bill; wrong or missing entity rejects.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Identity and wage validation.
  - Source: [src/simulation/workforce.js:setStaffing](../src/simulation/workforce.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

### Daily production


- **3-8.2.1 — Once per day production guard** (verified, 1 units) — src/simulation/workforce.js:produceWorkforce Acceptance: Second production call on same day completes zero additional workforce batches.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/workforce-production.test.cjs`. Weight rationale: One daily guard.
  - Source: [src/simulation/workforce.js:produceWorkforce](../src/simulation/workforce.js)
  - Tests: [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs)

- **3-8.2.2 — Paid worker and project reservation bounds** (verified, 3 units) — src/simulation/workforce.js:produceWorkforce Acceptance: Worker production cannot exceed paid workers minus building-project labor reservation, resumes after project completes.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/workforce-production.test.cjs`. Weight rationale: Two labor limits and reservation lifecycle.
  - Source: [src/simulation/workforce.js:produceWorkforce](../src/simulation/workforce.js)
  - Tests: [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs)

- **3-8.2.3 — Recipe batch and shift accounting** (verified, 2 units) — src/simulation/workforce.js:produceWorkforce Acceptance: Each completed worker batch produces configured inventory and increments shift count exactly once; subsequent same-day call returns zero and leaves shifts unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Recipe batch and shift counter agreement.
  - Source: [src/simulation/workforce.js:produceWorkforce](../src/simulation/workforce.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

### Settlement


- **3-8.3.1 — Affordable wage allocation** (verified, 3 units) — src/simulation/workforce.js:settleCohorts Acceptance: Affordable funded employees receive exact wage bill; insufficient employer balance pays only affordable whole workers.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs`. Weight rationale: Enterprise funding, worker cap and precise transfer.
  - Source: [src/simulation/workforce.js:settleCohorts](../src/simulation/workforce.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-8.3.2 — Household income and aggregate spending** (verified, 2 units) — src/simulation/workforce.js:settleCohorts Acceptance: Households receive wage income, spend 80% (floored up to balance) and retain savings; market credited exact money.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs`. Weight rationale: Wage, spend and savings loop.
  - Source: [src/simulation/workforce.js:settleCohorts](../src/simulation/workforce.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-8.3.3 — Employment and housing metrics** (verified, 2 units) — src/simulation/workforce.js:cohortMetrics Acceptance: Metrics compute employed/unemployed, housing shortfall and household savings from cohort and staffing records.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs`. Weight rationale: Four derived metrics.
  - Source: [src/simulation/workforce.js:cohortMetrics](../src/simulation/workforce.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-8.3.4 — Persisted cohort and staffing integrity** (verified, 3 units) — src/simulation/workforce.js:validCohorts Acceptance: Valid cohorts/staffing round-trip; a staffing total exceeding labor rejects migration.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs`. Weight rationale: Persisted employment and account constraints.
  - Source: [src/simulation/workforce.js:validCohorts](../src/simulation/workforce.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-8.4 — Delivered procurement** (verified, 5 units) — procureInputs requires separate source audit Acceptance: Procurement without a route fills zero; available route capacity bounds partial delivery, source/destination stock and funds reconcile, repeat exhausted route fills zero.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/procurement.test.cjs tests/delivered-trade.test.cjs`. Weight rationale: Cross-system freight route, funds, capacities and stock.
  - Source: [src/simulation/transport.js:procureInputs](../src/simulation/transport.js), [src/simulation/transport.js:tradeDelivered](../src/simulation/transport.js)
  - Tests: [tests/procurement.test.cjs](../tests/procurement.test.cjs), [tests/delivered-trade.test.cjs](../tests/delivered-trade.test.cjs)

## 3-9 Production breadth


- **3-9.1 — Recipe definitions** (verified, 3 units) — commodities.js defines six enterprise recipes Acceptance: Six configured recipes reference registered positive input/output quantities, exact definitions remain testable.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/economy.test.cjs tests/market-acceptance.test.cjs`. Weight rationale: Current recipe set, not all catalog participation.
  - Source: [src/simulation/commodities.js:recipes](../src/simulation/commodities.js)
  - Tests: [tests/economy.test.cjs](../tests/economy.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-9.2 — Input and output validation** (verified, 4 units) — produce preflights inventory and counters before mutation Acceptance: Invalid recipe, inventory, insufficient inputs, stock cap or unsafe counters reject before mutation.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/commodity-atomic.test.cjs`. Weight rationale: Shared 3-7.2.2 production preflight; scope overlap.
  - Source: [src/simulation/commodities.js:produce](../src/simulation/commodities.js)
  - Tests: [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs)

- **3-9.3 — Stock and production accounting** (verified, 3 units) — produce consumes inputs and records output with stock cap Acceptance: Production consumes exact inputs and creates/counts outputs, repeated impossible production leaves state unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/commodity-atomic.test.cjs`. Weight rationale: Shared 3-7.2.3 transformation and accounting.
  - Source: [src/simulation/commodities.js:produce](../src/simulation/commodities.js)
  - Tests: [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs)

- **3-9.4 — Paid workforce production** (verified, 4 units) — workforce.js produceWorkforce limits batches by paid workers and reserved project labor Acceptance: Paid workers make capacity-bounded batches with reserved project labor excluded, once per day.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/workforce-production.test.cjs`. Weight rationale: Shared 3-8.2 workforce production; overlap needs weight review.
  - Source: [src/simulation/workforce.js:produceWorkforce](../src/simulation/workforce.js)
  - Tests: [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs)

- **3-9.5 — Expanded production chains** (unassessed, 8 units) — Commodity registry is broader than six existing recipes; additional chains require assessment Acceptance: Author expanded multi-step production chains beyond seed recipes, each mapped to source inputs, output demand and funded trade with isolated acceptance.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Broad production content and feedback scope, no invented chain claims.
  - Source: [src/simulation/commodities.js:recipes](../src/simulation/commodities.js), [src/simulation/markets.js](../src/simulation/markets.js), [src/simulation/transport.js](../src/simulation/transport.js)

- **3-9.6 — Production acceptance** (verified, 4 units) — No runtime tests performed in this pass Acceptance: Representative supplied, constrained and exhausted production batches and paid-worker production pass current native acceptance tests.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/economy.test.cjs tests/commodity-atomic.test.cjs tests/workforce-production.test.cjs`. Weight rationale: Native prototype production gate, not catalog-wide or player UI completion.
  - Source: [src/simulation/commodities.js:produce](../src/simulation/commodities.js), [src/simulation/workforce.js:produceWorkforce](../src/simulation/workforce.js)
  - Tests: [tests/economy.test.cjs](../tests/economy.test.cjs), [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs), [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs)

## 3-10 Household demand


- **3-10.1 — Household cohort accounts** (verified, 3 units) — workforce.js configureCohort creates district household account Acceptance: Every configured district cohort has a valid funded household account initially set to zero.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/cohorts.test.cjs`. Weight rationale: Shared 3-8.1.2 account initialization, overlap.
  - Source: [src/simulation/workforce.js:configureCohort](../src/simulation/workforce.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-10.2 — Funded household wages** (verified, 4 units) — settleCohorts transfers affordable wages into household accounts Acceptance: Actual enterprise balances fund affordable household wages; insufficient cash reduces paid workers and retains nonnegative employer balance.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs`. Weight rationale: Shared 3-8.3.1 wage settlement.
  - Source: [src/simulation/workforce.js:settleCohorts](../src/simulation/workforce.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-10.3 — Aggregate household expenditure** (verified, 3 units) — settleCohorts spends up to 80% of current income into market fund Acceptance: Monthly consumption transfers exact 80% floored wage income into market, does not create money.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared 3-8.3.2 plus monthly scheduling.
  - Source: [src/simulation/workforce.js:settleCohorts](../src/simulation/workforce.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **3-10.4 — Household savings and housing metrics** (verified, 2 units) — cohortMetrics exposes savings and housing shortfall Acceptance: Savings balance and housing shortfall are derived accurately from real cohort records.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/cohorts.test.cjs`. Weight rationale: Shared 3-8.3.3 metric contract.
  - Source: [src/simulation/workforce.js:cohortMetrics](../src/simulation/workforce.js)
  - Tests: [tests/cohorts.test.cjs](../tests/cohorts.test.cjs)

- **3-10.5 — Commodity-specific household demand** (verified, 5 units) — Provisional monthly bread/coal/tea basket scales by population and shares; paid wages, stock and price limit actual purchases; unmet demand and price response tested. Class-specific tuning remains open. Acceptance: Household population and preferences produce commodity-specific affordable purchase quantities, stock/price feedback, and unmet demand rather than aggregate cash-only spending.
  - Verification: pass (Provisional monthly bread/coal/tea basket scales by population and shares; paid wages, stock and price limit actual purchases; unmet demand and price response tested. Class-specific tuning remains open., source 1c2915b5); `node --test tests/household-market.test.cjs tests/funded-regional.test.cjs tests/browser-entry.test.cjs`. Weight rationale: Demand basket and market feedback across subsystems; current aggregate expenditure not proof.
  - Source: [src/simulation/workforce.js:settleCohorts](../src/simulation/workforce.js), [src/simulation/markets.js:updatePrices](../src/simulation/markets.js), [src/simulation/household-market.js](../src/simulation/household-market.js)
  - Tests: [tests/household-market.test.cjs](../tests/household-market.test.cjs), [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs), [tests/browser-entry.test.cjs](../tests/browser-entry.test.cjs)

- **3-10.6 — Household consumption acceptance** (integrated, 4 units) — Native five focused tests and actual UI script VM show affordable purchases/unmet demand, monthly cycle and regional balances. Actual browser, living-condition feedback and class differentiation remain open. Acceptance: Native and player-facing scenarios distinguish household wages, savings, commodity purchases, unmet demand, prices and living conditions across cycles.
  - Verification: not-run (Native five focused tests and actual UI script VM show affordable purchases/unmet demand, monthly cycle and regional balances. Actual browser, living-condition feedback and class differentiation remain open., source 1c2915b5); `node --test tests/household-market.test.cjs tests/funded-regional.test.cjs tests/browser-entry.test.cjs`. Weight rationale: Gameplay household consumption gate, aggregate wage tests insufficient.
  - Source: [src/simulation/workforce.js](../src/simulation/workforce.js), [src/simulation/markets.js](../src/simulation/markets.js), [index.html](../index.html), [src/simulation/household-market.js](../src/simulation/household-market.js)
  - Tests: [tests/household-market.test.cjs](../tests/household-market.test.cjs), [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs), [tests/browser-entry.test.cjs](../tests/browser-entry.test.cjs)

## 4-1 Criminal operations


- **4-1.1 — Crew formation and accounts** (verified, 4 units) — simulation.js initializeUnderworld creates district crews with members, leader and funded accounts Acceptance: Synthetic game initialization creates uniquely identified crew records, valid leadership/membership, funded accounts and idempotent repeat initialization.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/entities.test.cjs`. Weight rationale: Shared organization identity and account proofs; no separate real-world operation.
  - Source: [src/simulation/simulation.js:initializeUnderworld](../src/simulation/simulation.js), [src/simulation/entities.js:validIdentities](../src/simulation/entities.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/entities.test.cjs](../tests/entities.test.cjs)

- **4-1.2 — Crew operating expenses** (verified, 3 units) — underworldDay pays members from crew funds Acceptance: During seeded game advancement, crew expenses are recorded and crew wallets remain nonnegative with total currency conserved.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Simulated expense and aggregate accounting invariants.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-1.3 — Enterprise disputes** (verified, 4 units) — underworldDay creates persistent crew-enterprise disputes and pressure state Acceptance: Fictional dispute records reference existing organizations, have unique IDs, and persist through migration.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Persistent relationships and state records; no tactical behavior specified.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-1.4 — Dispute financial settlement** (verified, 4 units) — underworldDay records balanced transfers and ledger entries Acceptance: A simulated dispute settlement produces a balanced debit/credit journal pair matching recorded receipts; total money stays conserved.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Accounting-only acceptance for existing fictional state.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-1.5 — Player-directed crew operations** (unassessed, 6 units) — NPC crew routine inspected; player command integration not established Acceptance: Player can issue authorized abstract organization commands in the game, with bounded resources, documented outcome/denial and saved state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Player-facing organization controls and persistence not demonstrated.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

- **4-1.6 — Justice and evidence integration** (unassessed, 5 units) — Crew routine inspected; enforcement linkage not established Acceptance: Fictional organization outcomes generate relevant rule/evidence events and enforcement consequences through shared simulation interfaces.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Cross-domain legal and event integration remains open.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js), [src/simulation/law.js](../src/simulation/law.js)

- **4-1.7 — Criminal operation regression** (verified, 3 units) — No runtime acceptance test performed in this audit Acceptance: Seeded 30-day fictional crew simulation passes conservation, record integrity and migration checks without changing actual gameplay design.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Bounded native prototype regression only.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

## 4-2 Justice & evidence


- **4-2.1 — Incident recording** (verified, 3 units) — simulation.js act records district actor and action for risky activities Acceptance: Seeded risky game action records exact actor ID, district, day, action and updated deterministic seed with conserved currency.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Abstract incident data and deterministic state.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-2.2 — Incident map presentation** (integrated, 2 units) — city.js districtMetrics counts recent incidents; index.html displays crime mode Acceptance: Recent incident metrics respect district and 30-day boundary; actual in-game map mode renders matching labels/counts.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Native metric test exists; real browser presentation unrun.
  - Source: [src/world/city.js:districtMetrics](../src/world/city.js), [src/ui/views.js:render](../src/ui/views.js)

- **4-2.3 — Evidence collection and provenance** (planned, 5 units) — Incident records do not themselves establish evidence handling Acceptance: Evidence records have stable case/source IDs, provenance, confidence and visibility rules stored in fictional case state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Distinct case/evidence contract, not incident count alone.
  - Source: [src/simulation/social.js:recordKnowledge](../src/simulation/social.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js)

- **4-2.4 — Investigation and adjudication** (planned, 6 units) — No investigation or adjudication linkage established in inspected action routine Acceptance: Fictional case transitions invoke documented rules, jurisdiction and evidence, produce deterministic consequences or denial, and preserve save state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Shared abstract adjudication system, no implementation established.
  - Source: [src/simulation/law.js](../src/simulation/law.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **4-2.5 — Justice acceptance** (unassessed, 4 units) — No runtime acceptance performed Acceptance: End-to-end game case scenario exercises incident, evidence, rule selection, adjudication and persisted result, including rejection.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Cross-system justice acceptance.
  - Source: [src/simulation/simulation.js](../src/simulation/simulation.js), [src/simulation/law.js](../src/simulation/law.js), [index.html](../index.html)

## 4-3 Institutional power


- **4-3.1 — Institutional enterprise representation** (verified, 3 units) — enterprises.js defines Borough Services and other employers Acceptance: Institutional enterprise resolves by typed ID and has a valid distinct account in founding simulation.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/market-acceptance.test.cjs`. Weight rationale: Shared seed enterprise/organization identity proofs.
  - Source: [src/simulation/enterprises.js:initializeEnterprises](../src/simulation/enterprises.js), [src/simulation/entities.js:resolveEntity](../src/simulation/entities.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **4-3.2 — Institutional resources** (verified, 3 units) — enterprise accounts and typed ownership support institutional assets Acceptance: Institution can hold a typed property asset and resolve funded wallet without creating money.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared asset and funding contracts, not institutional lifecycle.
  - Source: [src/simulation/entities.js:registerAsset](../src/simulation/entities.js), [src/simulation/finance.js:wallet](../src/simulation/finance.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **4-3.3 — Audience-specific standing** (verified, 3 units) — social.js assessStanding records audience-specific assessments Acceptance: Audience-specific standing requires relevant known claim, keeps independent scores for distinct audiences and rejects duplicates.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/social-state.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Shared 2-3 audience reputation contract.
  - Source: [src/simulation/social.js:assessStanding](../src/simulation/social.js)
  - Tests: [tests/social-state.test.cjs](../tests/social-state.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **4-3.4 — Political offices and authority** (planned, 6 units) — No office or appointment system established in inspected APIs Acceptance: Fictional institutional offices have explicit appointment, eligibility, scoped role authority and persisted office-holder state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Office lifecycle and access rules not established.
  - Source: [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **4-3.5 — Institutional decisions and influence** (planned, 6 units) — No institutional decision integration established Acceptance: Institutional decisions respond to documented role, authority, relevant known claims and resources with observable fictional outcomes.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Cross-system institution agency, not mere ledger identity.
  - Source: [src/simulation/social.js](../src/simulation/social.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

## 4-4 Rivalries


- **4-4.1 — Directional rivalry state** (verified, 3 units) — social.js attitudeAxes includes rivalry with bounded directional updates Acceptance: Directional rivalry can change independently of inverse relationship and clamps at both bounds.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Shared directional axes contract, rivalry-specific behavior separate.
  - Source: [src/simulation/social.js:changeAttitude](../src/simulation/social.js), [src/simulation/social.js:attitude](../src/simulation/social.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **4-4.2 — Crew-enterprise dispute state** (verified, 3 units) — simulation.js act calls underworldDay which maintains disputes Acceptance: Daily game entrypoint updates persistent fictional dispute state with valid participants and conserved currency.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Shared 4-1.3 model and daily integration.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-4.3 — Rival-specific decisions** (planned, 5 units) — citizenTurn uses pay risk and trust; rivalry-specific utility not established Acceptance: NPC action selection responds to rivalry state in a controlled game fixture rather than ignoring directional axes.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Shared social decision gap 2-2.3.3, not an additional implementation claim.
  - Source: [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js), [src/simulation/social.js:attitude](../src/simulation/social.js)

- **4-4.4 — Rival escalation and resolution** (unassessed, 5 units) — Dispute routine maintains open pressure; resolution behavior not established Acceptance: Fictional rivalry has explicit bounded escalation/de-escalation and terminal resolution states with durable outcomes.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Broader rival lifecycle, current open disputes insufficient.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js), [src/simulation/social.js](../src/simulation/social.js)

- **4-4.5 — Rivalry acceptance** (unassessed, 3 units) — No runtime acceptance performed Acceptance: Actual game scenario demonstrates a rival starting, changing and resolving a dispute with persistent consequences.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: End-to-end rivalry acceptance.
  - Source: [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html)

## 4-5 Bankruptcy


- **4-5.1 — Financial position calculation** (verified, 3 units) — finance.js financialPosition computes cash receivables liabilities and overdue amounts Acceptance: Financial position reports exact cash, receivables, liabilities, overdue and net position from valid claims.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/obligations.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared 1-4 financial aggregation.
  - Source: [src/simulation/finance.js:financialPosition](../src/simulation/finance.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **4-5.2 — Obligation default** (verified, 3 units) — simulation.js act calls assessObligations daily Acceptance: Daily entrypoint marks overdue unpaid obligation defaulted, computes overdue total and allows valid subsequent repayment.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/obligations.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared 1-4 default path and daily integration.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/finance.js:assessObligations](../src/simulation/finance.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **4-5.3 — Enterprise distress and suspension** (verified, 4 units) — act calls assessEnterprises; available rejects suspended employers Acceptance: Low-reserve enterprise progresses through distress to suspension, restoring funding restores trading, suspended employer blocks wage action.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Shared 3-4.5 and 3-3.1.2; prototype distress not liquidation.
  - Source: [src/simulation/enterprises.js:assessEnterprises](../src/simulation/enterprises.js), [src/simulation/simulation.js:available](../src/simulation/simulation.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **4-5.4 — Insolvency proceedings and liquidation** (planned, 6 units) — Distress and default routines do not establish liquidation proceedings Acceptance: Explicit fictional insolvency proceeding resolves claims and titles in a funded, deterministic rule order and records each disposition without double settlement.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Cross-system formal insolvency, distress flag insufficient.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/enterprises.js](../src/simulation/enterprises.js)

- **4-5.5 — Bankruptcy acceptance** (unassessed, 4 units) — No runtime acceptance performed Acceptance: Actual gameplay scenario includes insolvency trigger, claim resolution, asset disposition, continued play or terminal outcome and save round-trip.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Full bankruptcy acceptance, not just cash distress.
  - Source: [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

## 4-6 Terminal failure


- **4-6.1 — Campaign cutoff** (verified, 3 units) — simulation.js act rejects actions after campaignFinished Acceptance: At configured final day, campaignFinished becomes true and ordinary action resolver stops advancing the campaign.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/family.test.cjs`. Weight rationale: Shared campaign gate at action entrypoint.
  - Source: [src/simulation/population.js:campaignFinished](../src/simulation/population.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

- **4-6.2 — Subsistence fallback** (verified, 2 units) — shelter action restores partial energy without lodging cost Acceptance: Unaffordable paid rest fails; shelter restores partial energy and advances time without lodging debit.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/simulation.long.test.cjs`. Weight rationale: Shared 2-5.1 deterministic subsistence fallback.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

- **4-6.3 — Consistent terminal action gating** (verified, 3 units) — Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run. Acceptance: All terminal player mutations including travel reject and preserve the final state exactly.
  - Verification: pass (Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run., source c022c9fc); `node --test tests/campaign-cutoff.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Known failure shared 1-6.1.3 and 3-3.3.3; not another distinct bug.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:travel](../src/simulation/simulation.js), [src/simulation/transport.js:purchaseJourney](../src/simulation/transport.js), [src/ui/views.js:render](../src/ui/views.js)
  - Tests: [tests/campaign-cutoff.test.cjs](../tests/campaign-cutoff.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **4-6.4 — Terminal failure and succession** (unassessed, 6 units) — Failure transitions and succession not established in inspected routines Acceptance: Terminal failure and succession transition through explicit game state per accepted design, preserving lawful inherited assets/claims and finality when required.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Cross-generation state and terminal conditions not established.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **4-6.5 — Terminal-state acceptance** (unassessed, 4 units) — No runtime acceptance performed Acceptance: Scenario verifies success/failure cutoff, consistent terminal state, succession policy and cold save/reload of terminal outcome.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Integrated terminal acceptance with known travel defect.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

## 4-7 Jurisdictional laws


### Rule model


- **4-7.1.1 — Jurisdiction, commodity and activity validation** (verified, 2 units) — src/simulation/law.js:validLaw Acceptance: Dated fictional law record requires nonempty jurisdiction, known commodity and supported activity; invalid record rejects unchanged.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Identifier and enum validation.
  - Source: [src/simulation/law.js:enactLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-7.1.2 — Status, effective date and duty validation** (verified, 2 units) — src/simulation/law.js:validLaw Acceptance: Law accepts defined statuses and nonnegative integer duty/effective day; invalid status or fractional/negative value rejects.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Status, date and amount bounds.
  - Source: [src/simulation/law.js:enactLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-7.1.3 — Duplicate rule and date-slot rejection** (verified, 2 units) — src/simulation/law.js:enactLaw Acceptance: Duplicate law ID or jurisdiction/commodity/activity/effective-date slot rejects without mutation.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/commodity-law.test.cjs`. Weight rationale: Record and compound-key uniqueness.
  - Source: [src/simulation/law.js:enactLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs)

### Resolution


- **4-7.2.1 — Latest applicable dated rule** (verified, 3 units) — src/simulation/law.js:commodityLaw Acceptance: Lookup selects latest applicable dated law at boundary day, ignoring future rules.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/commodity-law.test.cjs`. Weight rationale: Date selection plus boundary cases.
  - Source: [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs)

- **4-7.2.2 — Legal default and invalid query handling** (verified, 2 units) — src/simulation/law.js:commodityLaw Acceptance: Unknown commodity/activity returns null, unset valid law scope defaults to legal with no duty.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Two query guards and default rule.
  - Source: [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-7.2.3 — Copied rule result** (verified, 1 units) — src/simulation/law.js:commodityLaw Acceptance: Returned record is a copy; edits cannot change stored rule.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: One copy invariant.
  - Source: [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-7.3 — Persisted rule integrity** (verified, 2 units) — src/simulation/law.js:validLaws Acceptance: Valid law state round-trips; negative duties and duplicate ID/date slot reject migration.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Persistent rule and uniqueness validation.
  - Source: [src/simulation/law.js:validLaws](../src/simulation/law.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-7.4 — Current revision boundary and date tests** (verified, 2 units) — Execution evidence pending Acceptance: Native law validation, date-change and distinct jurisdiction/activity regression pass at source pin.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/commodity-law.test.cjs`. Weight rationale: Focused native boundary regression.
  - Source: [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs)

## 4-8 Criminal services


- **4-8.1 — Abstract illicit service actions** (integrated, 3 units) — simulation.js actions defines fence fraud vice and errand; act resolves risk and payment Acceptance: Abstract fictional service resolver records seeded outcome and funded results without real-world operational detail; dedicated service contract flow remains separate.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Generic action resolver present; not fully verified across service variants.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:actions](../src/simulation/simulation.js)

- **4-8.2 — Recurring crew receipts** (verified, 4 units) — underworldDay records crew disputes and transfers enterprise payments Acceptance: Seeded game crew receipt records match balanced journal entries and conserve money.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Shared 4-1.4 accounting contract, not complete service gameplay.
  - Source: [src/simulation/simulation.js:underworldDay](../src/simulation/simulation.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-8.3 — Service contract delivery** (planned, 6 units) — economic-architecture.md requires service contracts and delivery settlement Acceptance: Abstract service contract has authorized parties, defined performance outcome, funding, expiry, atomic settlement and failure state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Shared general settlement extension 3-13.4; no real-world service tactics.
  - Source: [src/simulation/agreements.js](../src/simulation/agreements.js), [src/simulation/finance.js](../src/simulation/finance.js)

- **4-8.4 — Recurring and disputed obligations** (planned, 5 units) — economic-architecture.md specifies compliance refusal expiry and disputed legitimacy Acceptance: Recurring or disputed fictional claim follows explicit status/date rules, funding and resolution with duplicate settlement prevention.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Abstract obligations and dispute lifecycle.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/agreements.js](../src/simulation/agreements.js)

- **4-8.5 — Information and contingent services** (planned, 6 units) — economic-architecture.md specifies information and contingent settlement Acceptance: Information/contingent fictional services require authorized claim access and explicit trigger/expiry/funded resolution.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Shared contingent and information settlement 3-13.5.
  - Source: [src/simulation/social.js](../src/simulation/social.js), [src/simulation/agreements.js](../src/simulation/agreements.js)

- **4-8.6 — Service career acceptance** (unassessed, 4 units) — No current cross-domain acceptance run Acceptance: End-to-end abstract service career scenario demonstrates eligible contract, simulated outcome, funded result, refusal/failure and persistent consequences.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Player-facing cross-model acceptance.
  - Source: [src/simulation/simulation.js](../src/simulation/simulation.js), [src/simulation/agreements.js](../src/simulation/agreements.js), [index.html](../index.html)

## 4-9 Gambling settlement & games


- **4-9.1 — Abstract gambling activity** (integrated, 2 units) — simulation.js gamble action uses generic risk and employer payout; no wager debit Acceptance: Current abstract in-game activity has an eligible action and deterministic funded result; distinguish generic wage/risk resolver from actual stake settlement.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Generic placeholder; no real wagering and actual staking not implemented.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:actions](../src/simulation/simulation.js)

- **4-9.2 — Wager and payout accounting** (planned, 5 units) — economic-architecture.md requires actual stakes and funded payouts Acceptance: Fictional minigame uses explicitly funded virtual stake/payout, conservation and duplicate-prevention; never actual currency.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Game-only settlement interface and integer bookkeeping.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/agreements.js](../src/simulation/agreements.js)

- **4-9.3 — Venue bankroll and insolvency** (planned, 5 units) — economic-architecture.md specifies venue bankroll capacity and insolvency Acceptance: Fictional venue capacity and virtual bankroll bound play; inability to pay prevents settlement and records a game insolvency outcome.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Abstract venue resource model, no real gambling functionality.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/enterprises.js](../src/simulation/enterprises.js)

- **4-9.4 — Aggregate NPC play** (planned, 5 units) — economic-architecture.md requires aggregate play sharing settlement Acceptance: Aggregate fictional NPC play uses same virtual settlement constraints and bounded simulation workload, with seeded outcomes.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Abstract aggregate simulation and shared transactional model.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/workforce.js](../src/simulation/workforce.js)

- **4-9.5 — Settlement acceptance** (unassessed, 4 units) — No gambling settlement test established Acceptance: Native fictional-currency tests cover invalid stake, exact balance conservation, insufficient funds, duplication and reload; UI verified separately.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Dedicated game settlement acceptance absent.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

## 5-1 Canonical city


- **5-1.1 — Districts and streets** (verified, 3 units) — city.js createCity defines eight districts and 64 streets Acceptance: Canonical city generation returns the same map each run, with eight districts and 64 stable streets.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/city.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: District/street topology and deterministic identity.
  - Source: [src/world/city.js:createCity](../src/world/city.js)
  - Tests: [tests/city.test.cjs](../tests/city.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-1.2 — Parcel and building identity** (verified, 4 units) — city.js createCity defines 1152 parcels and stable building IDs Acceptance: All 1152 parcel IDs are unique, occupied parcels have unique nonempty building IDs, and repeat generation matches.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Parcel/building distinct identities; empty lots may lack building.
  - Source: [src/world/city.js:createCity](../src/world/city.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-1.3 — Landmark placement** (verified, 3 units) — city.js createCity assigns landmark IDs and occupied parcels Acceptance: 82 landmarks occupy distinct valid parcels with matching building IDs and authored institutional types.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/city.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Landmark placement and parcel linkage.
  - Source: [src/world/city.js:createCity](../src/world/city.js)
  - Tests: [tests/city.test.cjs](../tests/city.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-1.4 — River coast and transport geography** (verified, 4 units) — city.js createCity defines river, coast, bridges and railway Acceptance: Canonical river, eastern coast, three bridges and railway are present consistently.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Fixed geography and transport features; no country named.
  - Source: [src/world/city.js:createCity](../src/world/city.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-1.5 — Geographic reference validation** (verified, 3 units) — city.js validateCity checks unique IDs and parcel/landmark references Acceptance: Duplicate parcel, unresolved street/district or invalid landmark reference fails map validation.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Several referential constraints.
  - Source: [src/world/city.js:validateCity](../src/world/city.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-1.6 — District metrics** (verified, 3 units) — city.js districtMetrics counts residents, presence, cash and recent incidents Acceptance: District resident, presence, cash and recent incident metrics match reference implementation, including exact boundary dates.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/city-metrics.test.cjs`. Weight rationale: Combined spatial metrics and temporal window.
  - Source: [src/world/city.js:districtMetrics](../src/world/city.js)
  - Tests: [tests/city-metrics.test.cjs](../tests/city-metrics.test.cjs)

- **5-1.7 — Address assignment** (verified, 4 units) — city.js assignAddresses assigns available homes and occupation-linked workplaces Acceptance: Assigned home/work IDs resolve to occupied parcels in home district; homes unique, repeat assignment deterministic.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/city-metrics.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Native address assignment and reference integrity, not full coverage.
  - Source: [src/world/city.js:assignAddresses](../src/world/city.js)
  - Tests: [tests/city-metrics.test.cjs](../tests/city-metrics.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-1.8 — Address coverage and geographic acceptance** (unassessed, 4 units) — No end-to-end validation run; assignment can leave unmatched addresses Acceptance: All eligible occupants have valid home/work placement or explicit unmatched cause; actual map selection and save/reopen preserve references.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Coverage and browser interaction across geography.
  - Source: [src/world/city.js:assignAddresses](../src/world/city.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js), [src/ui/map.js](../src/ui/map.js)

## 5-2 Regional trade


### Offer projection


- **5-2.1.1 — Domestic and foreign counterparty initialization** (verified, 2 units) — src/simulation/regional.js:initializeWorld/initializeForeign Acceptance: Initialize four domestic and three foreign named counterparties, without duplicate region IDs.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Two sets of region definitions.
  - Source: [src/simulation/regional.js:initializeWorld](../src/simulation/regional.js), [src/simulation/regional.js:initializeForeign](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-2.1.2 — Active condition composition** (verified, 3 units) — src/simulation/regional.js:regionOfferRows Acceptance: Overlapping active dated conditions compound activity/transport and expire at boundary day.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Composition of concurrent conditions and expiry.
  - Source: [src/simulation/regional.js:regionOfferRows](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-2.1.3 — Season and shock demand scaling** (verified, 2 units) — src/simulation/regional.js:regionOfferRows Acceptance: Season and explicit demand shock change projected regional demand deterministically at selected day.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Two demand scaling inputs.
  - Source: [src/simulation/regional.js:regionOfferRows](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-2.1.4 — Tariff and access adjustment** (verified, 2 units) — src/simulation/regional.js:regionOfferRows Acceptance: Tariff and access modify projected foreign offer units, with same aggregate outcome.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Two policy inputs in projection.
  - Source: [src/simulation/regional.js:regionOfferRows](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-2.1.5 — Nonmutating offer query** (verified, 2 units) — src/simulation/regional.js:regionalTradeOffers Acceptance: Repeated named offers are deterministic, preserve live snapshot and do not initialize missing foreign state in source.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Pure projection and backward compatibility.
  - Source: [src/simulation/regional.js:regionalTradeOffers](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

### Daily aggregation


- **5-2.2.1 — Per-region activity and transport updates** (verified, 2 units) — src/simulation/regional.js:worldDay Acceptance: worldDay writes per-region activity and transport from projected rows and returns to neutral when conditions expire.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: State update and boundary.
  - Source: [src/simulation/regional.js:worldDay](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-2.2.2 — Commodity supply and demand aggregation** (verified, 2 units) — src/simulation/regional.js:worldDay Acceptance: Aggregate supply and demand equal sums of named offer rows at identical conditions.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Exact aggregation parity.
  - Source: [src/simulation/regional.js:worldDay](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-2.2.3 — Live trade integration** (planned, 4 units) — Simulation settlement audit pending; funded settlement tracked separately Acceptance: Live market settles attributed offers under explicit funded wallets and changes subsequent inventory/demand/price for unfilled requests.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Shared 3-11 live funding/feedback gap; projection already verified.
  - Source: [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/regional-budget-plan.js](../src/simulation/regional-budget-plan.js)

## 5-3 Foreign influence


### Foreign policy


- **5-3.1.1 — Foreign counterparty definitions** (verified, 1 units) — src/simulation/regional.js:initializeForeign Acceptance: Three unique foreign counterparty definitions initialize with explicit policy fields.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: One catalog initialization.
  - Source: [src/simulation/regional.js:initializeForeign](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-3.1.2 — Relations, tariff and access bounds** (verified, 2 units) — src/simulation/regional.js:setForeignPolicy Acceptance: Relations, tariff and access accept integer 0–100 only; invalid field/value rejects unchanged.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Policy enum and bounds.
  - Source: [src/simulation/regional.js:setForeignPolicy](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-3.1.3 — Policy change event and news** (verified, 2 units) — src/simulation/regional.js:setForeignPolicy Acceptance: Valid policy change writes matching dated news and general event record.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Two synchronized event streams.
  - Source: [src/simulation/regional.js:setForeignPolicy](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

### World conditions


- **5-3.2.1 — Region, date and modifier validation** (verified, 3 units) — src/simulation/regional.js:addWorldCondition Acceptance: Condition requires existing region, increasing integer start/end and valid 0–200 numeric modifiers; bad request rejects after world initialized.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Reference, date and modifier validity.
  - Source: [src/simulation/regional.js:addWorldCondition](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-3.2.2 — Start and end announcements** (verified, 2 units) — src/simulation/regional.js:worldNews Acceptance: Actual daily game turn emits condition beginning and ending on exact dates once in normal advancement.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Two time events through live scheduler.
  - Source: [src/simulation/regional.js:worldNews](../src/simulation/regional.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-3.2.3 — Historical policy generation and NPC consequences** (unassessed, 6 units) — Requires simulation audit Acceptance: Policy evolves from authored history or actor decisions with explicit regional and local consequences over time.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Historical policy and NPC decision integration.
  - Source: [src/simulation/regional.js:setForeignPolicy](../src/simulation/regional.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

## 5-4 Urban evolution


- **5-4.1 — Canonical parcel identity and land use** (verified, 3 units) — city.js createCity assigns stable parcels and initial land uses Acceptance: Canonical parcel identity and initial land-use data remain stable across repeated city creation.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/city.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Shared fixed geography 5-1.2; not persistent changes.
  - Source: [src/world/city.js:createCity](../src/world/city.js)
  - Tests: [tests/city.test.cjs](../tests/city.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-4.2 — Address and occupancy baseline** (verified, 3 units) — assignAddresses maps residents and workers to occupied parcels Acceptance: Assigned home/work parcels reference occupied property and correct district, deterministic across repeat assignment.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs tests/city-metrics.test.cjs`. Weight rationale: Shared 5-1.7 initial occupancy baseline.
  - Source: [src/world/city.js:assignAddresses](../src/world/city.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs), [tests/city-metrics.test.cjs](../tests/city-metrics.test.cjs)

- **5-4.3 — Capital project foundation** (verified, 4 units) — infrastructure.js advanceProjects handles funded stages and facility activation Acceptance: Funded staged construction advances through resource checks and activates facility once at due day.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/projects.test.cjs tests/project-activation.test.cjs tests/project-resources.test.cjs`. Weight rationale: Shared project/facility primitive 5-7; parcel transformation separate.
  - Source: [src/simulation/infrastructure.js:advanceProjects](../src/simulation/infrastructure.js)
  - Tests: [tests/projects.test.cjs](../tests/projects.test.cjs), [tests/project-activation.test.cjs](../tests/project-activation.test.cjs), [tests/project-resources.test.cjs](../tests/project-resources.test.cjs)

- **5-4.4 — Persistent parcel transformations** (planned, 6 units) — ROADMAP requires ten transformations; city.js exposes no transformation API Acceptance: At least ten authored persistent parcel transformations alter land use, ownership or building condition through game events, without changing canonical IDs.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Persistent urban development schema and content.
  - Source: [src/world/city.js](../src/world/city.js), [docs/simulation-reorientation.md](../docs/simulation-reorientation.md)

- **5-4.5 — Urban prosperity and decline acceptance** (planned, 6 units) — ROADMAP requires distinct prosperous static declining 20-year runs Acceptance: Distinct 20-year prosperous/static/declining fixtures demonstrate persistent differing parcels, occupancy and economic states, with deterministic replay.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Broad urban evolution acceptance.
  - Source: [src/world/city.js](../src/world/city.js), [tools/audit-campaign.cjs](../tools/audit-campaign.cjs)

## 5-5 Family & succession


### Kinship


- **5-5.1.1 — Age calculation** (verified, 1 units) — src/simulation/population.js:personAge Acceptance: Age is floor of days since birth in 365-day years; boundary date increments age and invalid ref returns null.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs tests/family.test.cjs`. Weight rationale: One calendar formula and lookup.
  - Source: [src/simulation/population.js:personAge](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs), [tests/family.test.cjs](../tests/family.test.cjs)

- **5-5.1.2 — Biological and adoptive links** (verified, 2 units) — src/simulation/population.js:linkParent Acceptance: Valid distinct biological/adoptive parent links produce matching stored graph relations.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs`. Weight rationale: Two relationship types.
  - Source: [src/simulation/population.js:linkParent](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

- **5-5.1.3 — Age and cycle rejection** (verified, 3 units) — src/simulation/population.js:linkParent Acceptance: Reject underage parent, insufficient parent-child age gap, duplicate/cyclic parent references.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Age constraints and cycle prevention.
  - Source: [src/simulation/population.js:linkParent](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-5.1.4 — Ancestor and descendant traversal** (verified, 3 units) — src/simulation/population.js:ancestors/descendants Acceptance: Traverse multigeneration ancestor and descendant graph in stable expected order.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs`. Weight rationale: Two graph traversals.
  - Source: [src/simulation/population.js:ancestors](../src/simulation/population.js), [src/simulation/population.js:descendants](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

### Marriage


- **5-5.2.1 — Mutual consent and adulthood** (verified, 2 units) — src/simulation/population.js:marry Acceptance: Marriage requires both explicit consents and adult parties; underage or unilateral request rejects.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs tests/family.test.cjs`. Weight rationale: Eligibility and mutual consent.
  - Source: [src/simulation/population.js:marry](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs), [tests/family.test.cjs](../tests/family.test.cjs)

- **5-5.2.2 — Kinship and existing marriage exclusion** (verified, 3 units) — src/simulation/population.js:marry Acceptance: Reject existing marriage, ancestor/descendant and shared-ancestor pairs.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Graph exclusions and current marital status, partial native coverage.
  - Source: [src/simulation/population.js:marry](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-5.2.3 — Marriage termination lifecycle** (planned, 3 units) — No termination API in population.js; integration audit pending Acceptance: Marriage termination records effective date and mutual/legal outcome under agreed game rules; new eligible marriage possible and persisted.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Lifecycle API beyond current marriage creation.
  - Source: [src/simulation/population.js:validFamily](../src/simulation/population.js)

- **5-5.3 — Family graph persistence validation** (verified, 3 units) — src/simulation/population.js:validFamily Acceptance: Kinship/marriage survive valid migration; cyclic graph rejects persisted state.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs`. Weight rationale: Graph and save invariant.
  - Source: [src/simulation/population.js:validFamily](../src/simulation/population.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

## 5-6 Historical change


- **5-6.1 — Dated world conditions** (verified, 3 units) — regional.js addWorldCondition validates dated regional conditions Acceptance: Dated world condition validates named region, start/end and allowed modifiers.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-3.2.1 condition primitive.
  - Source: [src/simulation/regional.js:addWorldCondition](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-6.2 — Historical condition announcements** (verified, 2 units) — worldNews emits start and end notices Acceptance: Daily advancement announces both dated boundaries in world/news journal once for normal progression.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-3.2.2 scheduling.
  - Source: [src/simulation/regional.js:worldNews](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-6.3 — Dated law changes** (verified, 3 units) — law.js commodityLaw selects effective rule Acceptance: Latest applicable dated law selected at boundary; future rules and alternate jurisdiction do not leak.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/institutions-acceptance.test.cjs tests/commodity-law.test.cjs`. Weight rationale: Shared 4-7 date lookup; historical content separate.
  - Source: [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs)

- **5-6.4 — Historical event content** (planned, 6 units) — ROADMAP targets 30 historical events; authored event coverage not established Acceptance: At least 30 authored historical events have distinct dates/conditions, documented effects and reproducible outcome entries.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Content breadth and integration require authored evidence.
  - Source: [docs/simulation-reorientation.md](../docs/simulation-reorientation.md), [src/simulation/regional.js](../src/simulation/regional.js)

- **5-6.5 — Technology and institutional evolution** (planned, 6 units) — ROADMAP specifies technology diffusion and historical continuity Acceptance: Technology and institutional evolution follows persistent dated progression and affects appropriate sectors and choices while retaining Victorian setting.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Cross-system authored long-horizon progression.
  - Source: [src/simulation/regional.js](../src/simulation/regional.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **5-6.6 — Long-horizon historical acceptance** (unassessed, 5 units) — No current historical acceptance run Acceptance: Long-horizon historical scenario shows required dated events, continuity and persistent outcomes through save/reload across generations.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: 200-year content acceptance not exercised.
  - Source: [tools/audit-campaign.cjs](../tools/audit-campaign.cjs), [src/simulation/population.js](../src/simulation/population.js), [src/simulation/regional.js](../src/simulation/regional.js)

## 5-7 Facilities & construction


### Facilities


- **5-7.1.1 — Property and unique facility registration** (verified, 3 units) — src/simulation/infrastructure.js:registerFacility Acceptance: Register facility only with property asset, unique facility/asset mapping, positive capacity and valid upkeep.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/facilities.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Asset linkage and registration validity.
  - Source: [src/simulation/infrastructure.js:registerFacility](../src/simulation/infrastructure.js)
  - Tests: [tests/facilities.test.cjs](../tests/facilities.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.1.2 — Condition-adjusted monthly capacity** (verified, 2 units) — src/simulation/infrastructure.js:facilityAvailable Acceptance: Available capacity reflects condition and monthly used units, and resets at period boundary.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/facilities.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Capacity formula and time period.
  - Source: [src/simulation/infrastructure.js:facilityAvailable](../src/simulation/infrastructure.js)
  - Tests: [tests/facilities.test.cjs](../tests/facilities.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.1.3 — Usage and conserved fees** (verified, 3 units) — src/simulation/infrastructure.js:useFacility Acceptance: Valid use consumes requested capacity, transfers exactly funded fee while conserving total; excess or unfunded requests fail unchanged.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/facilities.test.cjs`. Weight rationale: Capacity and money transfer invariants.
  - Source: [src/simulation/infrastructure.js:useFacility](../src/simulation/infrastructure.js)
  - Tests: [tests/facilities.test.cjs](../tests/facilities.test.cjs)

#### Maintenance


- **5-7.1.4.1 — Provider eligibility** (verified, 2 units) — src/simulation/infrastructure.js:setFacilityMaintenance Acceptance: Maintenance requires existing funded provider distinct from asset owner; invalid/self provider rejects unchanged.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Provider identity and separation.
  - Source: [src/simulation/infrastructure.js:setFacilityMaintenance](../src/simulation/infrastructure.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.1.4.2 — Once-per-period payment** (verified, 2 units) — src/simulation/infrastructure.js:settleFacilityMaintenance Acceptance: One paid maintenance transfer per period; repeat call same period leaves state identical.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Funding and idempotent period guard.
  - Source: [src/simulation/infrastructure.js:settleFacilityMaintenance](../src/simulation/infrastructure.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **5-7.1.4.3 — Condition recovery and deterioration** (verified, 2 units) — src/simulation/infrastructure.js:settleFacilityMaintenance Acceptance: Missed upkeep reduces condition/capacity and increments unpaid; later funded upkeep improves condition and clears unpaid.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Condition degradation/recovery and persisted unpaid.
  - Source: [src/simulation/infrastructure.js:settleFacilityMaintenance](../src/simulation/infrastructure.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.1.5 — Persisted facility integrity** (verified, 3 units) — src/simulation/infrastructure.js:validFacilities Acceptance: Valid facility records round-trip; invalid condition rejects migration.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/facilities.test.cjs`. Weight rationale: Persisted facility invariant.
  - Source: [src/simulation/infrastructure.js:validFacilities](../src/simulation/infrastructure.js)
  - Tests: [tests/facilities.test.cjs](../tests/facilities.test.cjs)

### Capital projects


#### Initiation


- **5-7.2.1.1 — Ownership and counterparty eligibility** (verified, 3 units) — src/simulation/infrastructure.js:startProject Acceptance: Only property owner sponsor with valid distinct funded counterparty may start project; wrong owner/asset/party rejects.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Property/counterparty permission.
  - Source: [src/simulation/infrastructure.js:startProject](../src/simulation/infrastructure.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.2.1.2 — Stage and facility validation** (verified, 3 units) — src/simulation/infrastructure.js:startProject Acceptance: Require valid nonempty funded-stage/facility specs; invalid stage cost/duration/material/worker/facility or duplicate project rejects.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Several project-stage constraints beyond tested examples.
  - Source: [src/simulation/infrastructure.js:startProject](../src/simulation/infrastructure.js), [src/simulation/infrastructure.js:validStageResources](../src/simulation/infrastructure.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

#### Construction


- **5-7.2.2.1 — Materials and paid labor availability** (verified, 4 units) — src/simulation/infrastructure.js:projectResourcesReady Acceptance: Project stays pending if paid labor or materials insufficient; competing projects cannot overallocate same worker pool.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/project-resources.test.cjs tests/workforce-production.test.cjs`. Weight rationale: Materials, funded labor and reservation capacity.
  - Source: [src/simulation/infrastructure.js:projectResourcesReady](../src/simulation/infrastructure.js)
  - Tests: [tests/project-resources.test.cjs](../tests/project-resources.test.cjs), [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs)

- **5-7.2.2.2 — Conserved stage funding and material consumption** (verified, 4 units) — src/simulation/infrastructure.js:advanceProjects/consumeProjectMaterials Acceptance: Starting stage transfers defined cost, consumes exact materials once and conserves money; blocked stage retains stock.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/project-resources.test.cjs tests/projects.test.cjs`. Weight rationale: Compound resource/payment transaction.
  - Source: [src/simulation/infrastructure.js:advanceProjects](../src/simulation/infrastructure.js), [src/simulation/infrastructure.js:consumeProjectMaterials](../src/simulation/infrastructure.js)
  - Tests: [tests/project-resources.test.cjs](../tests/project-resources.test.cjs), [tests/projects.test.cjs](../tests/projects.test.cjs)

- **5-7.2.2.3 — Timed progression and activation retry** (verified, 3 units) — src/simulation/infrastructure.js:advanceProjects Acceptance: Timed stages progress only at due day, activation waits on conflict and retries without extra stage charge.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/projects.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Timed state and retry behavior.
  - Source: [src/simulation/infrastructure.js:advanceProjects](../src/simulation/infrastructure.js)
  - Tests: [tests/projects.test.cjs](../tests/projects.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.2.3 — Facility activation and completion event** (verified, 2 units) — src/simulation/infrastructure.js:activateProject Acceptance: Completed project activates declared facility and emits completion event once; repeated advance does not duplicate facility.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/project-activation.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Facility and event idempotence.
  - Source: [src/simulation/infrastructure.js:activateProject](../src/simulation/infrastructure.js)
  - Tests: [tests/project-activation.test.cjs](../tests/project-activation.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.2.4 — Persisted project lifecycle integrity** (verified, 4 units) — src/simulation/infrastructure.js:validProjects Acceptance: Valid project lifecycle round-trips; corrupted spent amount rejects migration.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/project-activation.test.cjs tests/projects.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: State, stage and spending invariants.
  - Source: [src/simulation/infrastructure.js:validProjects](../src/simulation/infrastructure.js)
  - Tests: [tests/project-activation.test.cjs](../tests/project-activation.test.cjs), [tests/projects.test.cjs](../tests/projects.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-7.3 — Live scheduling and player-facing construction** (unassessed, 5 units) — Integration audit pending Acceptance: Actual game UI allows valid construction with ownership, affordability and resource gates, timed progress, facility completion and cold reload.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Combined UI and scheduler acceptance, no browser proof.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/infrastructure.js](../src/simulation/infrastructure.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

## 5-8 Bounded cast & cohorts


### Named cast


- **5-8.1.1 — Active and background filtering** (verified, 1 units) — src/simulation/population.js:activeCast/backgroundCast Acceptance: Active and background cast queries return respective tiers and exclude archived people from active.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Two filtered cast views.
  - Source: [src/simulation/population.js:activeCast](../src/simulation/population.js), [src/simulation/population.js:backgroundCast](../src/simulation/population.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

#### Generation


- **5-8.1.2.1 — Name, birth date and district bounds** (verified, 2 units) — src/simulation/population.js:addBackgroundPerson Acceptance: Adding background person rejects blank/overlong name, future/fractional birth day and invalid district without state change.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Identity/date/location input bounds.
  - Source: [src/simulation/population.js:addBackgroundPerson](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-8.1.2.2 — Unique generated identity** (verified, 2 units) — src/simulation/population.js:addBackgroundPerson Acceptance: Successive generated people receive distinct stable IDs and new IDs remain distinct after save migration.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Generated identity and persistence.
  - Source: [src/simulation/population.js:addBackgroundPerson](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-8.1.2.3 — 300 background limit** (verified, 2 units) — src/simulation/population.js:addBackgroundPerson Acceptance: At 300 background people, further background addition returns null and count stays at cap.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs`. Weight rationale: One background budget cap.
  - Source: [src/simulation/population.js:addBackgroundPerson](../src/simulation/population.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs)

#### Promotion


- **5-8.1.3.1 — Adult background eligibility** (verified, 2 units) — src/simulation/population.js:promotePerson Acceptance: Underage background person cannot promote; eligible adult can promote.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Age/tier eligibility.
  - Source: [src/simulation/population.js:promotePerson](../src/simulation/population.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-8.1.3.2 — 50 active limit and replacement** (verified, 3 units) — src/simulation/population.js:promotePerson Acceptance: At 50 active people, promotion requires valid replacement and preserves active cap.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs`. Weight rationale: Cap and replacement contract.
  - Source: [src/simulation/population.js:promotePerson](../src/simulation/population.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs)

- **5-8.1.3.3 — Player protection** (verified, 1 units) — src/simulation/population.js:promotePerson Acceptance: Promotion cannot replace or demote player at active cap.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs`. Weight rationale: One protected role.
  - Source: [src/simulation/population.js:promotePerson](../src/simulation/population.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs)

### Runtime integration


- **5-8.2.1 — Tier-specific update scheduling** (integrated, 5 units) — src/simulation/simulation.js:act excludes background/archive from citizenTurn; other loops still need tier audit Acceptance: Adult active routine runs while child/background/archive routine does not; all other daily system scans must also respect tier budget before lifecycle acceptance.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Native routine proof exists, known separate detailed event scan gap.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:evaluateEvents](../src/simulation/simulation.js)

- **5-8.2.2 — Bounded workload endurance** (unassessed, 4 units) — Requires long-run verification Acceptance: Bounded 200-year scenario enforces named budgets and stable detailed work units, tracks actual heap/runtime/history over time with no runaway processing.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Long-horizon workload and storage acceptance not yet proved.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [tools/audit-campaign.cjs](../tools/audit-campaign.cjs)

- **5-8.2.3 — Tier-aware household and social scans** (verified, 4 units) — Native tier tests: daily active turns and event evaluation, background monthly notices and actual named household purchases; archived people excluded; 300 detailed monthly relationship accesses instead of 9,000. Promotion resumes daily eligibility. Acceptance: Background and archive actors do not enter every daily social/economic detailed scan; tier-relevant events use explicit scheduling.
  - Verification: pass (Native tier tests: daily active turns and event evaluation, background monthly notices and actual named household purchases; archived people excluded; 300 detailed monthly relationship accesses instead of 9,000. Promotion resumes daily eligibility., source 36495668); `node --test tests/tier-events.test.cjs`. Weight rationale: Known failure shared 1-6.2.4; background daily event observed.
  - Source: [src/simulation/simulation.js:evaluateEvents](../src/simulation/simulation.js), [src/simulation/simulation.js:meetLocal](../src/simulation/simulation.js), [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/population.js:isDetailedPerson](../src/simulation/population.js), [src/simulation/simulation.js:citizenTurn](../src/simulation/simulation.js), [src/simulation/simulation.js:scheduledNamedDetail](../src/simulation/simulation.js)
  - Tests: [tests/tier-events.test.cjs](../tests/tier-events.test.cjs)

- **5-8.3 — Cast persistence invariants** (verified, 2 units) — src/simulation/population.js:validCast Acceptance: Valid bounded cast survives migration with correct active/background tiers and unique generated IDs.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Persisted cast budget and identity.
  - Source: [src/simulation/population.js:validCast](../src/simulation/population.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

## 5-9 Long-run economic stability


- **5-9.1 — Regional supply and demand projection** (verified, 4 units) — regional.js regionOfferRows computes seasonal, policy and condition-adjusted offers Acceptance: Named regional offers equal expected season/shock/policy/condition outputs and reject source-state mutation.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Shared 5-2 regional projection, not funded trade.
  - Source: [src/simulation/regional.js:regionOfferRows](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-9.2 — Aggregate regional activity** (verified, 3 units) — worldDay aggregates offers and updates activity and transport Acceptance: Aggregate offer output matches all named-region sums and corresponding transport/activity updates.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/regional-offers.test.cjs`. Weight rationale: Shared 5-2 aggregation and state update.
  - Source: [src/simulation/regional.js:worldDay](../src/simulation/regional.js)
  - Tests: [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs)

- **5-9.3 — Monetary total** (verified, 3 units) — simulation.js total sums person cash, funds and external balance Acceptance: Daily synthetic accounting sums exact person cash, funds and external balance and conserves total over year-long sequence.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/simulation.long.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared accounting invariant; negative external balance masks domestic growth.
  - Source: [src/simulation/simulation.js:total](../src/simulation/simulation.js)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **5-9.4 — Funded regional settlement** (verified, 5 units) — Opt-in live market: explicit finite regional purses; same-day named supply/demand reservations, partial fills, exact atomic inventory/wallet changes; rejected orders preserve snapshot; annual native conservation and save reload. No default budgets or long-run equilibrium claimed. Acceptance: Actual market settles funded named counterparties with nonnegative regional wallets and exact domestic/region conservation, not unfunded external balance.
  - Verification: pass (Opt-in live market: explicit finite regional purses; same-day named supply/demand reservations, partial fills, exact atomic inventory/wallet changes; rejected orders preserve snapshot; annual native conservation and save reload. No default budgets or long-run equilibrium claimed., source 36495668); `node --test tests/funded-regional.test.cjs`. Weight rationale: Shared live funding gap 3-11; pure planner insufficient.
  - Source: [src/simulation/regional-budget-plan.js](../src/simulation/regional-budget-plan.js), [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/funded-regional.js:settleRegionalTrade](../src/simulation/funded-regional.js)
  - Tests: [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs)

- **5-9.5 — Long-horizon economic stability** (integrated, 8 units) — Funded ten-year replay exact and conserved; after clearing 10 aggregate workers remain paid and one firm has positive cash, regional cash only 566d. 200-year stability unverified. Acceptance: Multi-generation funded-world simulation sustains reviewed population, production, monetary circulation and affordability targets over 200 years, accounting for failures.
  - Verification: not-run (Funded ten-year replay exact and conserved; after clearing 10 aggregate workers remain paid and one firm has positive cash, regional cash only 566d. 200-year stability unverified., source 336757b4); `node --test tests/commerce-clearing.test.cjs tests/household-market.test.cjs`. Weight rationale: 10-year monetary conservation alone does not prove balance or 200-year readiness.
  - Source: [tools/audit-campaign.cjs](../tools/audit-campaign.cjs), [src/simulation/regional.js](../src/simulation/regional.js), [src/simulation/population.js](../src/simulation/population.js), [src/simulation/commerce-clearing.js](../src/simulation/commerce-clearing.js)
  - Tests: [tests/commerce-clearing.test.cjs](../tests/commerce-clearing.test.cjs), [tests/household-market.test.cjs](../tests/household-market.test.cjs)

## 5-10 Historical compaction


### Retention policy


- **5-10.1.1 — Routine event classification** (planned, 3 units) — Live retention requirement Acceptance: Classify each routine history row by documented non-destructive retention policy; distinguish consequential rows and warn on unknown type.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: History classification and retention rules, not just row age.
  - Source: [src/persistence/history-archive.js](../src/persistence/history-archive.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **5-10.1.2 — Consequential event preservation** (verified, 4 units) — Native exact full-state roundtrip after incremental validated ledger/event archive segments, continued simulation, primary save/export/load, and failure rollback; all other family, identity, financial and world state preserved unchanged. Ten-year native diagnostic exact. Real browser unverified. Acceptance: Preserve consequential transactions, family/identity and world events with durable retrieval and exact linkage after archive.
  - Verification: pass (Native exact full-state roundtrip after incremental validated ledger/event archive segments, continued simulation, primary save/export/load, and failure rollback; all other family, identity, financial and world state preserved unchanged. Ten-year native diagnostic exact. Real browser unverified., source c11edcda); `node --test tests/history-session.test.cjs tests/history-archive-store.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Cross-domain durable history contract and retrieval; no pruning approved.
  - Source: [src/persistence/history-archive.js](../src/persistence/history-archive.js), [src/persistence/history-archive-store.js](../src/persistence/history-archive-store.js), [src/persistence/history-session.js:materialize](../src/persistence/history-session.js), [src/ui/storage.js](../src/ui/storage.js)
  - Tests: [tests/history-session.test.cjs](../tests/history-session.test.cjs), [tests/history-archive-store.test.cjs](../tests/history-archive-store.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

### Runtime compaction


- **5-10.2.1 — Bounded hot history** (integrated, 5 units) — Opt-in manual live compaction keeps 30-day ledger and event suffix, restores all segments for primary save and backup. Ten-year native audit: hot 3.805 MB vs full 56.242 MB; other logs and total disk retention still grow; real browser unverified. Automatic bounded workload remains open. Acceptance: Live hot state retains bounded recent data while detached complete archives remain queryable/restorable without losing any consequential record.
  - Verification: not-run (Opt-in manual live compaction keeps 30-day ledger and event suffix, restores all segments for primary save and backup. Ten-year native audit: hot 3.805 MB vs full 56.242 MB; other logs and total disk retention still grow; real browser unverified. Automatic bounded workload remains open., source c11edcda); `node --test tests/history-session.test.cjs tests/history-archive-store.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Live integration, bounded working memory and query lifecycle.
  - Source: [src/persistence/history-archive.js](../src/persistence/history-archive.js), [src/persistence/history-archive-store.js](../src/persistence/history-archive-store.js), [src/persistence/history-session.js](../src/persistence/history-session.js)
  - Tests: [tests/history-session.test.cjs](../tests/history-session.test.cjs), [tests/history-archive-store.test.cjs](../tests/history-archive-store.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **5-10.2.2 — Archive scheduling and failure recovery** (integrated, 5 units) — Native automatic cadence, transactional archive and full restore tests pass; real browser and cross-session retention unverified. Acceptance: Archive scheduling commits current manifest/chunks atomically and handles failed write/reload by retaining recoverable prior data.
  - Verification: not-run (Opt-in 30-day cadence on actual player action handlers, atomic verified archive writes and bounded retries pass native VM/transaction tests. Failed attempts preserve records and re-enable play. Real browser write/reload and cross-session retention remain open., source 3fb6c6e3); `node --test tests/history-session.test.cjs tests/history-archive-store.test.cjs tests/history-scheduling.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Live cadence and recovery; detached adapter tests not production integration.
  - Source: [src/persistence/history-archive-store.js](../src/persistence/history-archive-store.js), [src/persistence/save-store.js](../src/persistence/save-store.js), [src/persistence/history-session.js](../src/persistence/history-session.js), [src/ui/storage.js:compactSessionHistory](../src/ui/storage.js)
  - Tests: [tests/history-session.test.cjs](../tests/history-session.test.cjs), [tests/history-archive-store.test.cjs](../tests/history-archive-store.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/history-scheduling.test.cjs](../tests/history-scheduling.test.cjs)

- **5-10.3 — 200-year retention verification** (planned, 5 units) — Roadmap endurance requirement Acceptance: 200-year campaign under reviewed retention policies demonstrates bounded hot history, durable complete archive and exact restoration at checkpoints.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Long-term retention/verification unmet.
  - Source: [tools/audit-campaign.cjs](../tools/audit-campaign.cjs), [src/persistence/history-archive.js](../src/persistence/history-archive.js)

## 6-1 Prototype integration


- **6-1.1 — Storage operation locking** (verified, 3 units) — index.html withStorage prevents concurrent operations and sets main inert and aria-busy Acceptance: Actual storage handler refuses concurrent operation, sets inert/aria-busy and clears both after success or thrown error in native VM fixture.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: State locking and cleanup; actual browser separate.
  - Source: [src/ui/storage.js:withStorage](../src/ui/storage.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-1.2 — Campaign migration and rollback** (verified, 4 units) — replaceCampaign migrates JSON and restores previous state if rendering fails Acceptance: Actual replace/load handler validates migration, keeps old session after invalid input or render exception, and restores previously loaded state.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/market-save-validation.test.cjs`. Weight rationale: Session state, validation and rendering rollback in mock DOM.
  - Source: [src/ui/storage.js:replaceCampaign](../src/ui/storage.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/market-save-validation.test.cjs](../tests/market-save-validation.test.cjs)

- **6-1.3 — Save and load controls** (verified, 3 units) — save/load handlers call saves.write/read and report errors Acceptance: Actual save/load buttons send exact encoded campaign to storage adapter, restore it and show success/invalid-load notices in native VM.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/save-store.test.cjs`. Weight rationale: Handler and adapter contracts, not real browser persistence.
  - Source: [index.html](../index.html), [src/persistence/save-store.js:createSaveStore](../src/persistence/save-store.js), [src/ui/storage.js](../src/ui/storage.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **6-1.4 — Backup import and export** (verified, 4 units) — handlers call BlackLedgerBackups encode/decode; import requires confirmation Acceptance: Actual backup handler exports exact session, respects cancel, imports valid backup without changing stored slot and rejects damaged input in VM.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/save-backup.test.cjs`. Weight rationale: Consent, current session and stored-slot separation.
  - Source: [index.html](../index.html), [src/persistence/save-backup.js:encode](../src/persistence/save-backup.js), [src/persistence/save-backup.js:decode](../src/persistence/save-backup.js), [src/ui/storage.js](../src/ui/storage.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/save-backup.test.cjs](../tests/save-backup.test.cjs)

- **6-1.5 — Character creation** (verified, 3 units) — profile submit calls freshCampaign or fresh and renders Acceptance: Creation handler uses selected background/name and intended seeded or unseeded initializer; seeded backgrounds round-trip valid.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/seeded-ui.test.cjs`. Weight rationale: Actual handler VM and model contract.
  - Source: [index.html](../index.html), [src/simulation/simulation.js:freshCampaign](../src/simulation/simulation.js), [src/ui/app.js](../src/ui/app.js)
  - Tests: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs)

- **6-1.6 — Prototype end-to-end acceptance** (unassessed, 5 units) — Browser runtime not tested in this audit Acceptance: Actual browser new game, save/reload/load/export/import on disposable origins and normal play controls pass end-to-end with exact state.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Browser and real storage lifecycle distinct from native mocks.
  - Source: [index.html](../index.html), [tools/browser-save-smoke.html](../tools/browser-save-smoke.html), [src/ui/storage.js](../src/ui/storage.js)

## 6-2 Regression suites


- **6-2.1 — Deterministic accounting regression** (verified, 4 units) — simulation.long.test.cjs asserts 365-day conservation and repeat equality Acceptance: 365-day accounting total remains constant per day, wallet bounds hold and repeated seeded run produces identical state.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/simulation.long.test.cjs`. Weight rationale: Long native reproducibility and accounting.
  - Source: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs), [src/simulation/simulation.js:total](../src/simulation/simulation.js)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

- **6-2.2 — Poverty recovery regression** (verified, 2 units) — simulation.long.test.cjs asserts shelter and return to work Acceptance: Poor player cannot afford paid rest, can shelter then return to work with intended energy/money behavior.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/simulation.long.test.cjs`. Weight rationale: Specific early poverty recovery path.
  - Source: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs), [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

- **6-2.3 — Seeded creation and migration tests** (verified, 3 units) — seeded-ui.test.cjs exercises both creation modes and all backgrounds Acceptance: Both profile modes and all five seeded backgrounds initialize, advance and migrate valid states.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/seeded-ui.test.cjs`. Weight rationale: Creation and save migration contract.
  - Source: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs), [src/simulation/simulation.js:freshCampaign](../src/simulation/simulation.js)
  - Tests: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs)

- **6-2.4 — Domain regression inventory** (verified, 4 units) — Root contains dedicated tests for assets finance law transport workforce archives and saves Acceptance: Root-discovered regression files cover identity, finance, social, markets, institutions, world, archive, saves and tracker checks, with cases discoverable in current test command.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Native inventory and workflow discovery, not all behavior covered.
  - Source: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [.github/workflows/ci.yml](../.github/workflows/ci.yml)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-2.5 — Current full-suite execution** (verified, 4 units) — Current branch full suite not executed in this audit Acceptance: All current root .test.cjs execute natively without failures at the assessed composed source revision with this candidate test suite; generated tracker consistency passes.
  - Verification: pass (integrated native root suite and tracker verification, Node 24.24.0; latest-main legal documents unchanged, source bcb97158); `node --test *.test.cjs && node tools/render-development-ledger.cjs --check`. Weight rationale: Final native suite result to be recorded after this change.
  - Source: [.github/workflows/ci.yml](../.github/workflows/ci.yml)
  - Tests: [tests/agreements.test.cjs](../tests/agreements.test.cjs), [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/campaign-seed.test.cjs](../tests/campaign-seed.test.cjs), [tests/cast.test.cjs](../tests/cast.test.cjs), [tests/character.test.cjs](../tests/character.test.cjs), [tests/city-metrics.test.cjs](../tests/city-metrics.test.cjs), [tests/city.test.cjs](../tests/city.test.cjs), [tests/cohorts.test.cjs](../tests/cohorts.test.cjs), [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs), [tests/delivered-trade.test.cjs](../tests/delivered-trade.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/economy.test.cjs](../tests/economy.test.cjs), [tests/entities.test.cjs](../tests/entities.test.cjs), [tests/facilities.test.cjs](../tests/facilities.test.cjs), [tests/family.test.cjs](../tests/family.test.cjs), [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/history-archive-store.test.cjs](../tests/history-archive-store.test.cjs), [tests/history-archive.test.cjs](../tests/history-archive.test.cjs), [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/journeys.test.cjs](../tests/journeys.test.cjs), [tests/knowledge.test.cjs](../tests/knowledge.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/market-save-validation.test.cjs](../tests/market-save-validation.test.cjs), [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/occupations.test.cjs](../tests/occupations.test.cjs), [tests/population.test.cjs](../tests/population.test.cjs), [tests/procurement.test.cjs](../tests/procurement.test.cjs), [tests/project-activation.test.cjs](../tests/project-activation.test.cjs), [tests/project-resources.test.cjs](../tests/project-resources.test.cjs), [tests/projects.test.cjs](../tests/projects.test.cjs), [tests/recent-ledger.test.cjs](../tests/recent-ledger.test.cjs), [tests/region-budget-audit.test.cjs](../tests/region-budget-audit.test.cjs), [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs), [tests/regional-offers.test.cjs](../tests/regional-offers.test.cjs), [tests/relationship-key.test.cjs](../tests/relationship-key.test.cjs), [tests/release-docs.test.cjs](../tests/release-docs.test.cjs), [tests/repay-atomic.test.cjs](../tests/repay-atomic.test.cjs), [tests/save-backup.test.cjs](../tests/save-backup.test.cjs), [tests/save-store.test.cjs](../tests/save-store.test.cjs), [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs), [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs), [tests/simulation.test.cjs](../tests/simulation.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/social-state.test.cjs](../tests/social-state.test.cjs), [tests/strategy-regression.test.cjs](../tests/strategy-regression.test.cjs), [tests/tracker-contract.test.cjs](../tests/tracker-contract.test.cjs), [tests/transport-atomic.test.cjs](../tests/transport-atomic.test.cjs), [tests/transport.test.cjs](../tests/transport.test.cjs), [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **6-2.6 — 200-year acceptance** (planned, 7 units) — ROADMAP requires 1/10/50/200-year acceptance; current inspected long test covers one year Acceptance: Reproducible 1/10/50/200-year scenarios validate all declared invariants, workload, history, demographic and funded-economic acceptance at each checkpoint.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Large multi-generation release gate, 10-year accounting alone insufficient.
  - Source: [tools/audit-campaign.cjs](../tools/audit-campaign.cjs), [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

## 6-3 Native CI


- **6-3.1 — Hosted workflow definition** (verified, 3 units) — .github/workflows/ci.yml declares Ubuntu Node 22 push and PR regression Acceptance: Workflow declares push/PR triggers, Ubuntu and Node 22 setup, source and generated tracker checks.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Actual workflow definition syntax/structure, not hosted execution.
  - Source: [.github/workflows/ci.yml](../.github/workflows/ci.yml)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-3.2 — Regression command wiring** (verified, 3 units) — CI workflow invokes 27 explicit test scripts Acceptance: Workflow invokes root test discovery and generated tracker check; semantically same native commands run in cloud, no explicit stale script list.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Correction to older explicit 27-file list; hosted runner not exercised.
  - Source: [.github/workflows/ci.yml](../.github/workflows/ci.yml), [tools/render-development-ledger.cjs](../tools/render-development-ledger.cjs)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-3.3 — Complete test discovery** (verified, 3 units) — Workflow explicit list omits seeded-ui.test.cjs and newer atomic/save tests present at root Acceptance: Root regression glob includes new acceptance tests and all current root .test.cjs; no manual allow-list maintenance.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Workflow discovery contract, explicit list already replaced in #27.
  - Source: [.github/workflows/ci.yml](../.github/workflows/ci.yml)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-3.4 — Hosted execution** (unassessed, 4 units) — Hosted allowance previously blocked; current run not verified Acceptance: Hosted Node 22 push/PR regression and tracker validation complete successfully with job logs for exact revision.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: CI compute/billing external blocker; native Node 24 not substitute.
  - Source: [.github/workflows/ci.yml](../.github/workflows/ci.yml)

## 6-4 Browser QA


- **6-4.1 — Isolated browser save smoke** (verified, 4 units) — tools/browser-save-smoke.html exercises real IndexedDB abort and backup roundtrip Acceptance: Disposable browser smoke page loads all local scripts without syntax errors and visibly declares isolated real storage fixture; actual execution separate.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Static harness availability/syntax only, no actual browser tests.
  - Source: [tools/browser-save-smoke.html](../tools/browser-save-smoke.html)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-4.2 — Isolated browser archive smoke** (verified, 3 units) — tools/browser-archive-smoke.html tests generation restoration and duplicate abort Acceptance: Disposable archive smoke page references all local scripts and inline script parses; actual execution separate.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Static harness presence/syntax, not browser proof.
  - Source: [tools/browser-archive-smoke.html](../tools/browser-archive-smoke.html)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-4.3 — Creation handler test** (verified, 2 units) — seeded-ui.test.cjs executes actual handler in VM, not browser Acceptance: VM executes actual profile submit handler with both seeded and unseeded inputs, correct initializer and entered character.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/seeded-ui.test.cjs`. Weight rationale: Actual handler under native DOM fixture.
  - Source: [index.html](../index.html), [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs), [src/ui/app.js](../src/ui/app.js)
  - Tests: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs)

- **6-4.4 — Live browser smoke execution** (unassessed, 4 units) — No actual browser run in this audit Acceptance: Real browser on disposable origin runs both smoke pages and actual normal save/load/export/import, records browser version, errors and precise pin.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Chromium missing in cloud and prior browser origin inaccessible.
  - Source: [tools/browser-save-smoke.html](../tools/browser-save-smoke.html), [tools/browser-archive-smoke.html](../tools/browser-archive-smoke.html), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

- **6-4.5 — Full interaction and accessibility QA** (planned, 6 units) — ROADMAP explicitly lists browser QA and accessibility pending Acceptance: Real browser QA covers full interaction, keyboard navigation, focus, contrast, assistive technology and responsive layout on exact release candidate.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Cross-interface accessibility and presentation acceptance.
  - Source: [index.html](../index.html), [src/ui/views.js](../src/ui/views.js)

## 6-5 Contextual UI


- **6-5.1 — City map and district metrics** (verified, 4 units) — index.html renderCity calls districtMetrics and draws geography and district metrics Acceptance: Actual native map render function uses district metric mode labels and generates canonical district markup from city data.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/city-metrics.test.cjs`. Weight rationale: Map renderer VM and metric reference tests, real browser separate.
  - Source: [src/ui/map.js:renderCity](../src/ui/map.js), [src/world/city.js:districtMetrics](../src/world/city.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/city-metrics.test.cjs](../tests/city-metrics.test.cjs)

- **6-5.2 — Parcel inspection** (verified, 3 units) — renderCity parcel click displays address, occupancy, residents and workers Acceptance: Actual parcel click handler stops propagation and displays occupancy/address/relevant parcel details.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Native handler fixture, not browser visual layout.
  - Source: [src/ui/map.js:renderCity](../src/ui/map.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-5.3 — District travel controls** (verified, 3 units) — renderCity binds click and keyboard travel to simulation and rerender Acceptance: Actual click and Enter keyboard district handlers invoke travel and apply one energy charge for movement in native fixture.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Two input paths; terminal travel gap separately recorded.
  - Source: [src/ui/map.js:renderCity](../src/ui/map.js), [src/simulation/simulation.js:travel](../src/simulation/simulation.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-5.4 — Available action controls** (verified, 4 units) — render binds available and act to action buttons Acceptance: Actual action controls render availability and calling eligible shelter handler updates player day in native fixture.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: UI-model wiring native check.
  - Source: [src/ui/views.js:render](../src/ui/views.js), [src/simulation/simulation.js:act](../src/simulation/simulation.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-5.5 — Social interaction controls** (integrated, 4 units) — renderSocial binds socialAvailable, socialAct and repay Acceptance: Actual social details render local contacts and buttons, conversation updates relationship and journal; direct repay UI and browser interaction still need target test.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Partial native evidence; complete social action controls not proved.
  - Source: [src/ui/views.js:renderSocial](../src/ui/views.js), [src/simulation/simulation.js:socialAct](../src/simulation/simulation.js)

- **6-5.6 — Personal event notices** (verified, 3 units) — renderEvents binds resolvePersonalEvent Acceptance: Actual personal notice button acknowledges an open event and removes open status in native fixture.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: UI-to-model event transition.
  - Source: [src/ui/views.js:renderEvents](../src/ui/views.js), [src/simulation/simulation.js:resolvePersonalEvent](../src/simulation/simulation.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-5.7 — Enterprise account display** (integrated, 2 units) — renderEnterprises displays local reserves and wages Acceptance: Local enterprise panel includes accurate reserves/wages amounts and empty state; native fixture confirms panel, exact monetary text still requires targeted assertion.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Partial native render evidence.
  - Source: [src/ui/views.js:renderEnterprises](../src/ui/views.js)

- **6-5.8 — Journal and account display** (verified, 2 units) — render displays recent events and ledger rows Acceptance: Journal displays recent event text and recent account rows in newest-first order, no missing relevant debit/credit entries.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/recent-ledger.test.cjs`. Weight rationale: Native journal and exact ledger query coverage.
  - Source: [src/ui/views.js:render](../src/ui/views.js), [src/ui/views.js:recentLedgerRows](../src/ui/views.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/recent-ledger.test.cjs](../tests/recent-ledger.test.cjs)

- **6-5.9 — Parcel map mode styling** (verified, 2 units) — Native VM actual map renderer: every occupied and unoccupied polygon uses exact green/ochre fill at full opacity, land use retains all original fills/opacity, metric mode neutral parcel fill, parcel selection intact. Real browser unverified. Acceptance: Occupancy mode assigns distinct occupied/unoccupied polygon fills matching its legend, and land-use mode retains original coloring.
  - Verification: pass (Native VM actual map renderer: every occupied and unoccupied polygon uses exact green/ochre fill at full opacity, land use retains all original fills/opacity, metric mode neutral parcel fill, parcel selection intact. Real browser unverified., source 5dcef378); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Known native render defect: parcelColor is bypassed; distinct issue from terminal and tier gates.
  - Source: [src/ui/map.js:renderCity](../src/ui/map.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-5.10 — Full browser and accessibility acceptance** (unassessed, 5 units) — UI source inspected; browser interaction not tested Acceptance: Actual browser full map/social/actions/journal controls and keyboard/screen reader behavior verified across sizes and storage locks.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Full accessibility and browser interaction gate.
  - Source: [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js), [src/ui/map.js](../src/ui/map.js), [src/ui/views.js](../src/ui/views.js)

## 6-6 Content breadth


- **6-6.1 — Founding backgrounds** (verified, 3 units) — simulation.js defines five backgrounds Acceptance: Each of five authored backgrounds initializes matching name, cash, district and skill context; seeded state validates on migration.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/seeded-ui.test.cjs tests/character.test.cjs`. Weight rationale: Five profile choices, not expanded careers.
  - Source: [src/simulation/simulation.js:backgrounds](../src/simulation/simulation.js), [src/simulation/simulation.js:fresh](../src/simulation/simulation.js)
  - Tests: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs), [tests/character.test.cjs](../tests/character.test.cjs)

- **6-6.2 — Occupation and action catalog** (verified, 5 units) — simulation.js defines 16 general actions and six social actions; roadmap targets broader catalogs Acceptance: Existing authored action catalog and social types are enumerable, wage actions and skill eligibility pass native tests; broader roadmap count remains separate.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/occupations.test.cjs tests/social-acceptance.test.cjs`. Weight rationale: Prototype action catalog acceptance only.
  - Source: [src/simulation/simulation.js:actions](../src/simulation/simulation.js), [src/simulation/simulation.js:socialActions](../src/simulation/simulation.js)
  - Tests: [tests/occupations.test.cjs](../tests/occupations.test.cjs), [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs)

- **6-6.3 — Commodity catalog** (verified, 4 units) — README records 198 registered goods/services Acceptance: 198 catalog IDs are unique with valid metadata, mapped base prices and registered recipe keys.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/market-acceptance.test.cjs tests/economy.test.cjs`. Weight rationale: Shared 3-7 catalog proof, not full production integration.
  - Source: [src/simulation/commodities.js:commodityRegistry](../src/simulation/commodities.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/economy.test.cjs](../tests/economy.test.cjs)

- **6-6.4 — Career and event expansion** (planned, 9 units) — ROADMAP targets 12 career families 200 actions and 300 events Acceptance: Authored 12 career families/200 actions/300 events meet stated design, with progression, prerequisites and failure paths tested.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Broad actual content work beyond prototype.
  - Source: [ROADMAP.md](../ROADMAP.md), [docs/simulation-reorientation.md](../docs/simulation-reorientation.md)

- **6-6.5 — Presentation and portrait breadth** (planned, 5 units) — ROADMAP requires asset-independent portraits and presentation polish Acceptance: Asset-independent portraits and accessible coherent UI presentation provide required content breadth with no unlicensed assets.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Presentation production and rights/visual acceptance.
  - Source: [ROADMAP.md](../ROADMAP.md), [index.html](../index.html)

## 3-11 Funded regional settlement


### Diagnostic allocator


#### Validation


- **3-11.1.1.1 — Request bounds** (verified, 2 units) — src/simulation/regional-budget-plan.js:planRegionalTrade Acceptance: Detached allocator rejects invalid direction, empty key, nonpositive/noninteger quantity/price and unsafe order cost.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/regional-budget-plan.test.cjs`. Weight rationale: Request shape and safe arithmetic.
  - Source: [src/simulation/regional-budget-plan.js:planRegionalTrade](../src/simulation/regional-budget-plan.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs)

- **3-11.1.1.2 — Counterparty and inventory validation** (verified, 3 units) — src/simulation/regional-budget-plan.js:planRegionalTrade Acceptance: Require unique region IDs, exact balance ownership and nonnegative integer offer inventory/cash; invalid request rejects.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/regional-budget-plan.test.cjs`. Weight rationale: Offer and counterparty funding invariants.
  - Source: [src/simulation/regional-budget-plan.js:planRegionalTrade](../src/simulation/regional-budget-plan.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs)

#### Allocation


- **3-11.1.2.1 — Export affordability** (verified, 3 units) — src/simulation/regional-budget-plan.js:planRegionalTrade Acceptance: Export fills no more than remaining buyer demand and funded wallet; successive calls cannot overspend, domestic delta equals wallet deduction.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/regional-budget-plan.test.cjs`. Weight rationale: Per-region budget, demand and conservation.
  - Source: [src/simulation/regional-budget-plan.js:planRegionalTrade](../src/simulation/regional-budget-plan.js)
  - Tests: [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs)

- **3-11.1.2.2 — Import buyer budget** (verified, 3 units) — src/simulation/regional-budget-plan.js:planRegionalTrade Acceptance: Import fills no more than buyer budget, supply and safe counterparty receipt; credit regions exactly and report remaining buyer cash.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/regional-budget-plan.test.cjs`. Weight rationale: Buyer cap, supplier stock and receipt overflow.
  - Source: [src/simulation/regional-budget-plan.js:planRegionalTrade](../src/simulation/regional-budget-plan.js)
  - Tests: [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs)

- **3-11.1.2.3 — Partial fills and copied state** (verified, 3 units) — src/simulation/regional-budget-plan.js:planRegionalTrade Acceptance: Detached partial fills report filled/unfilled lots, copied remaining offers and balances, never mutate inputs.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/regional-budget-plan.test.cjs tests/market-acceptance.test.cjs`. Weight rationale: Pure copy and deterministic partial fill.
  - Source: [src/simulation/regional-budget-plan.js:planRegionalTrade](../src/simulation/regional-budget-plan.js)
  - Tests: [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

### Live economy


- **3-11.2.1 — Persistent regional wallets** (verified, 5 units) — Opt-in funded household profile authors starting regional balances at 30 days base-price day-zero demand; saved exact nonnegative wallets, receipts and version-1 migration pass. Not production calibration. Acceptance: Live persisted world has explicit funded region wallets with authored start rules, nonnegative cash and version-compatible migration.
  - Verification: pass (Opt-in funded household profile authors starting regional balances at 30 days base-price day-zero demand; saved exact nonnegative wallets, receipts and version-1 migration pass. Not production calibration., source 1c2915b5); `node --test tests/household-market.test.cjs tests/funded-regional.test.cjs tests/browser-entry.test.cjs`. Weight rationale: Cross-domain saved schema and reviewed endowments.
  - Source: [src/simulation/regional.js:initializeWorld](../src/simulation/regional.js), [src/simulation/regional-budget-plan.js](../src/simulation/regional-budget-plan.js), [src/simulation/funded-regional.js](../src/simulation/funded-regional.js), [src/simulation/household-market.js](../src/simulation/household-market.js)
  - Tests: [tests/household-market.test.cjs](../tests/household-market.test.cjs), [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs), [tests/browser-entry.test.cjs](../tests/browser-entry.test.cjs)

#### Settlement


- **3-11.2.2.1 — Reserve offers** (verified, 3 units) — Opt-in live market: explicit finite regional purses; same-day named supply/demand reservations, partial fills, exact atomic inventory/wallet changes; rejected orders preserve snapshot; annual native conservation and save reload. No default budgets or long-run equilibrium claimed. Acceptance: Live accepted trade atomically reserves remaining region supply/demand against concurrent orders; rejected orders preserve capacity.
  - Verification: pass (Opt-in live market: explicit finite regional purses; same-day named supply/demand reservations, partial fills, exact atomic inventory/wallet changes; rejected orders preserve snapshot; annual native conservation and save reload. No default budgets or long-run equilibrium claimed., source 36495668); `node --test tests/funded-regional.test.cjs`. Weight rationale: Live order reservation bridge; pure copied plan not integration.
  - Source: [src/simulation/regional.js:worldDay](../src/simulation/regional.js), [src/simulation/regional-budget-plan.js](../src/simulation/regional-budget-plan.js), [src/simulation/funded-regional.js:settleRegionalTrade](../src/simulation/funded-regional.js), [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js)
  - Tests: [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs)

- **3-11.2.2.2 — Atomic domestic and regional posting** (verified, 5 units) — Opt-in live market: explicit finite regional purses; same-day named supply/demand reservations, partial fills, exact atomic inventory/wallet changes; rejected orders preserve snapshot; annual native conservation and save reload. No default budgets or long-run equilibrium claimed. Acceptance: Live transfer posts stock and exact domestic/region cash entries atomically; failure cannot partially mutate either account.
  - Verification: pass (Opt-in live market: explicit finite regional purses; same-day named supply/demand reservations, partial fills, exact atomic inventory/wallet changes; rejected orders preserve snapshot; annual native conservation and save reload. No default budgets or long-run equilibrium claimed., source 36495668); `node --test tests/funded-regional.test.cjs`. Weight rationale: Shared transaction across live world and local enterprises.
  - Source: [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/regional-budget-plan.js](../src/simulation/regional-budget-plan.js), [src/simulation/funded-regional.js:settleRegionalTrade](../src/simulation/funded-regional.js)
  - Tests: [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs)

- **3-11.2.3 — Funded replenishment** (integrated, 5 units) — Direct funded aggregate coal/tea imports replenish named producers by real household payments (1,056d by year one). Autonomous regional production/wages/consumption and full sustainable circulation remain open. Acceptance: Regional wages, consumption, production and other justified flows replenish wallets through explicit conserved sources/sinks, not unlimited regeneration.
  - Verification: not-run (Direct funded aggregate coal/tea imports replenish named producers by real household payments (1,056d by year one). Autonomous regional production/wages/consumption and full sustainable circulation remain open., source 1c2915b5); `node --test tests/household-market.test.cjs tests/funded-regional.test.cjs tests/browser-entry.test.cjs`. Weight rationale: Broad region economy feedback and funded circulation.
  - Source: [src/simulation/regional.js](../src/simulation/regional.js), [src/simulation/workforce.js](../src/simulation/workforce.js), [src/simulation/household-market.js](../src/simulation/household-market.js)
  - Tests: [tests/household-market.test.cjs](../tests/household-market.test.cjs), [tests/funded-regional.test.cjs](../tests/funded-regional.test.cjs), [tests/browser-entry.test.cjs](../tests/browser-entry.test.cjs)

- **3-11.2.4 — Market-day integration** (integrated, 4 units) — Live funded regional orders, household purchase/price feedback and domestic stock clearing integrated. Broader sustainable production and autonomous regional flows remain open. Acceptance: Daily market sends real orders to funded allocators, unfilled demand changes stock/production/price feedback and accounts reconcile.
  - Verification: not-run (Live funded regional orders, household purchase/price feedback and domestic stock clearing integrated. Broader sustainable production and autonomous regional flows remain open., source 336757b4); `node --test tests/commerce-clearing.test.cjs tests/household-market.test.cjs`. Weight rationale: Actual market plumbing plus economic feedback; detached planner only.
  - Source: [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/regional-budget-plan.js](../src/simulation/regional-budget-plan.js), [src/simulation/funded-regional.js](../src/simulation/funded-regional.js), [src/simulation/household-market.js](../src/simulation/household-market.js), [src/simulation/commerce-clearing.js](../src/simulation/commerce-clearing.js)
  - Tests: [tests/commerce-clearing.test.cjs](../tests/commerce-clearing.test.cjs), [tests/household-market.test.cjs](../tests/household-market.test.cjs)

### Assurance


- **3-11.3.1 — Allocator regression on current revision** (verified, 2 units) — Native suite pending Acceptance: Pure regional allocator and hypothetical historical replay native suites pass on assessed revision; no live budget claim.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/regional-budget-plan.test.cjs tests/region-budget-audit.test.cjs tests/market-acceptance.test.cjs`. Weight rationale: Detached regression and exact reconciliation.
  - Source: [src/simulation/regional-budget-plan.js:planRegionalTrade](../src/simulation/regional-budget-plan.js), [tools/audit-region-budgets.cjs](../tools/audit-region-budgets.cjs)
  - Tests: [tests/regional-budget-plan.test.cjs](../tests/regional-budget-plan.test.cjs), [tests/region-budget-audit.test.cjs](../tests/region-budget-audit.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-11.3.2 — Annual conservation** (integrated, 5 units) — 365/3650-day same-profile comparisons conserve 138,922d and restore exactly. Domestic clearing retains five firms with positive cash at year one and one at year ten, but equilibrium still fails. Acceptance: Actual funded regional market runs annual/multi-year scenarios with explicit nonnegative region balances and closed accounting, demonstrating stable feedback rather than historical replay.
  - Verification: not-run (365/3650-day same-profile comparisons conserve 138,922d and restore exactly. Domestic clearing retains five firms with positive cash at year one and one at year ten, but equilibrium still fails., source 336757b4); `node --test tests/commerce-clearing.test.cjs tests/household-market.test.cjs`. Weight rationale: Cross-system long-run acceptance; previous 76.6× domestic growth identifies gap.
  - Source: [tools/audit-campaign.cjs](../tools/audit-campaign.cjs), [src/simulation/simulation.js:marketDay](../src/simulation/simulation.js), [src/simulation/funded-regional.js](../src/simulation/funded-regional.js), [src/simulation/household-market.js](../src/simulation/household-market.js), [src/simulation/commerce-clearing.js](../src/simulation/commerce-clearing.js)
  - Tests: [tests/commerce-clearing.test.cjs](../tests/commerce-clearing.test.cjs), [tests/household-market.test.cjs](../tests/household-market.test.cjs)

## 5-11 Archive storage and reconstruction


### Archive codec


#### Partition


- **5-11.1.1.1 — Input and row validation** (verified, 2 units) — src/persistence/history-archive.js:partitionHistory Acceptance: Partition rejects invalid archive parameters or negative history row date and accepts empty histories.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive.test.cjs`. Weight rationale: Input shape and date validation of detached prototype.
  - Source: [src/persistence/history-archive.js:partitionHistory](../src/persistence/history-archive.js)
  - Tests: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs)

- **5-11.1.1.2 — Contiguous prefix retention** (verified, 3 units) — src/persistence/history-archive.js:partitionHistory Acceptance: Archive removes only contiguous old prefix from detached hot envelope and retains original order, including out-of-order later old rows.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive.test.cjs`. Weight rationale: Exact retention boundary and order.
  - Source: [src/persistence/history-archive.js:partitionHistory](../src/persistence/history-archive.js)
  - Tests: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs)

- **5-11.1.1.3 — Bounded chunks and manifest** (verified, 4 units) — src/persistence/history-archive.js:partitionHistory Acceptance: Bound chunks by configured row count, record manifest archived/hot/total counts and restore every row.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive.test.cjs`. Weight rationale: Chunking, per-field manifest and exact reconstruction.
  - Source: [src/persistence/history-archive.js:partitionHistory](../src/persistence/history-archive.js)
  - Tests: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs)

#### Reconstruction


- **5-11.1.2.1 — Manifest and count validation** (verified, 3 units) — src/persistence/history-archive.js:restoreHistory Acceptance: Missing manifest fields, chunks or incorrect counts reject restoration without returning damaged snapshot.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive.test.cjs`. Weight rationale: Manifest/record consistency failures.
  - Source: [src/persistence/history-archive.js:restoreHistory](../src/persistence/history-archive.js)
  - Tests: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs)

- **5-11.1.2.2 — Chunk ordering and integrity** (verified, 4 units) — src/persistence/history-archive.js:restoreHistory Acceptance: Reordered or modified chunk rows reject SHA/integrity validation.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive.test.cjs`. Weight rationale: Chunk order and hash verification.
  - Source: [src/persistence/history-archive.js:restoreHistory](../src/persistence/history-archive.js)
  - Tests: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs)

- **5-11.1.2.3 — Exact snapshot hash** (verified, 3 units) — src/persistence/history-archive.js:restoreHistory Acceptance: Valid restoration yields exact original JSON; damaged hot state or dropped prefix fails full hash check.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive.test.cjs`. Weight rationale: Whole snapshot integrity, not live save.
  - Source: [src/persistence/history-archive.js:restoreHistory](../src/persistence/history-archive.js)
  - Tests: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs)

### Persistence


- **5-11.2.1 — Archive storage adapter** (verified, 4 units) — history-archive-store.js requires audit Acceptance: Detached storage adapter commits complete generation/chunks and pointer or retains prior generation on abort; old explicit generations read exactly and corruption rejects in native contract double.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/history-archive-store.test.cjs`. Weight rationale: Separate archive generation transaction, actual browser not verified.
  - Source: [src/persistence/history-archive-store.js:createHistoryArchiveStore](../src/persistence/history-archive-store.js)
  - Tests: [tests/history-archive-store.test.cjs](../tests/history-archive-store.test.cjs)

- **5-11.2.2 — Live save and restore integration** (planned, 5 units) — Archive explicitly not drop-in save Acceptance: Approved live save path integrates durable archive and reconstructs full validated campaign after cold reload, preserving old good data during failure.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Shared 5-10 live integration; detached hot envelope not drop-in save.
  - Source: [src/persistence/history-archive-store.js](../src/persistence/history-archive-store.js), [src/persistence/save-store.js](../src/persistence/save-store.js)

- **5-11.3 — Current revision recovery regression** (unassessed, 3 units) — Native and browser tests pending Acceptance: Current native pure archive and storage contract tests plus actual browser IndexedDB cold reopen, abort, integrity and quota scenarios all pass.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Native prototype passes, actual browser recovery still unavailable.
  - Source: [tests/history-archive.test.cjs](../tests/history-archive.test.cjs), [tests/history-archive-store.test.cjs](../tests/history-archive-store.test.cjs), [tools/browser-archive-smoke.html](../tools/browser-archive-smoke.html)

## 6-7 Portable save backup


### Portable codec


#### Encode


- **6-7.1.1.1 — Input and size validation** (verified, 2 units) — src/persistence/save-backup.js:encode Acceptance: Encode rejects nontext input, invalid byte limit or oversized uncompressed payload.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/save-backup.test.cjs`. Weight rationale: Type and size bounds.
  - Source: [src/persistence/save-backup.js:encode](../src/persistence/save-backup.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/save-backup.test.cjs](../tests/save-backup.test.cjs)

- **6-7.1.1.2 — Gzip and plain fallback** (verified, 3 units) — src/persistence/save-backup.js:encode Acceptance: Gzip native encode-decode is exact; unavailable or failed compression returns plain portable JSON.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/save-backup.test.cjs`. Weight rationale: Two lossless format paths and fallback.
  - Source: [src/persistence/save-backup.js:encode](../src/persistence/save-backup.js)
  - Tests: [tests/save-backup.test.cjs](../tests/save-backup.test.cjs)

#### Decode


- **6-7.1.2.1 — Compressed input bound** (verified, 2 units) — src/persistence/save-backup.js:decode Acceptance: Decode rejects input blob larger than explicit maximum before streaming.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/save-backup.test.cjs`. Weight rationale: One compressed input bound.
  - Source: [src/persistence/save-backup.js:decode](../src/persistence/save-backup.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/save-backup.test.cjs](../tests/save-backup.test.cjs)

- **6-7.1.2.2 — Format detection** (verified, 1 units) — src/persistence/save-backup.js:decode Acceptance: Gzip header selects decompression, ordinary JSON remains plain, corrupt gzip rejects.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/save-backup.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Header-based format detection.
  - Source: [src/persistence/save-backup.js:decode](../src/persistence/save-backup.js)
  - Tests: [tests/save-backup.test.cjs](../tests/save-backup.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-7.1.2.3 — Streaming expansion bound** (verified, 4 units) — src/persistence/save-backup.js:readText Acceptance: Small compressed input expanding beyond permitted uncompressed byte limit rejects, preserving old current state in caller.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/save-backup.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Streaming byte bound and caller rollback.
  - Source: [src/persistence/save-backup.js:readText](../src/persistence/save-backup.js), [src/ui/storage.js:replaceCampaign](../src/ui/storage.js)
  - Tests: [tests/save-backup.test.cjs](../tests/save-backup.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-7.1.2.4 — Strict UTF-8 decoding** (verified, 2 units) — src/persistence/save-backup.js:readText Acceptance: Invalid UTF-8 rejects rather than silently replacing malformed bytes; valid exact text roundtrips.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/save-backup.test.cjs`. Weight rationale: Strict decoder and exact text.
  - Source: [src/persistence/save-backup.js:readText](../src/persistence/save-backup.js)
  - Tests: [tests/save-backup.test.cjs](../tests/save-backup.test.cjs)

### Primary compression


- **6-7.2.1 — Capability detection and size benefit** (verified, 3 units) — src/persistence/save-backup.js:createPrimaryCodec Acceptance: Primary codec unavailable without both stream capabilities; tiny or unsupported compression falls back to text; useful compression tagged losslessly.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/save-store.test.cjs`. Weight rationale: Capability and benefit gating.
  - Source: [src/persistence/save-backup.js:createPrimaryCodec](../src/persistence/save-backup.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **6-7.2.2 — Tagged record validation** (verified, 2 units) — src/persistence/save-backup.js:createPrimaryCodec Acceptance: Invalid/non-gzip tagged primary records reject and never load stale legacy value.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs tests/save-store.test.cjs`. Weight rationale: Header and record integrity.
  - Source: [src/persistence/save-backup.js:createPrimaryCodec](../src/persistence/save-backup.js), [src/persistence/save-store.js:createSaveStore](../src/persistence/save-store.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs), [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **6-7.2.3 — Storage adapter integration** (verified, 3 units) — src/persistence/save-store.js:createSaveStore Acceptance: Primary adapter reads old text, writes useful gzip, exact roundtrip and preserves prior value after failed overwrite in contract double.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/save-store.test.cjs`. Weight rationale: Native compression plus storage transaction contracts, real IDB separate.
  - Source: [src/persistence/save-store.js:createSaveStore](../src/persistence/save-store.js)
  - Tests: [tests/save-store.test.cjs](../tests/save-store.test.cjs)

- **6-7.3 — Browser import/export recovery verification** (unassessed, 5 units) — Browser execution pending Acceptance: Real browser exports and imports gzip/plain backup, handles damaged/oversized file and preserves prior slot and loaded state on cold restart.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Actual file and browser storage acceptance.
  - Source: [tools/browser-save-smoke.html](../tools/browser-save-smoke.html), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

## 6-8 Desktop packaging and accessibility


- **6-8.1 — Local browser launch** (implemented, 2 units) — README documents local static server launch Acceptance: Static local browser entrypoint and local script references work without remote dependencies; documented server launch and real browser runtime remain to verify.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Static script check passed; actual browser not available.
  - Source: [README.md](../README.md), [index.html](../index.html)

- **6-8.2 — Basic accessible controls** (verified, 3 units) — index.html uses labeled map selector and aria-busy storage state Acceptance: Labeled controls, role/tabindex, busy indication and keyboard action bindings present and exercise in native fixture; comprehensive accessibility separate.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Basic semantics and handler wiring only.
  - Source: [index.html](../index.html), [src/ui/views.js](../src/ui/views.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-8.3 — Offline desktop package** (planned, 6 units) — ROADMAP requires desktop packaging; root inventory contains no package manifest Acceptance: Offline desktop build installs and launches on target OS with a reproducible package and local save storage, no internet dependency.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Packaging and platform release work.
  - Source: [ROADMAP.md](../ROADMAP.md), [README.md](../README.md)

- **6-8.4 — Keyboard and assistive technology acceptance** (unassessed, 5 units) — No accessibility runtime audit performed Acceptance: Keyboard-only navigation, focus restoration and assistive technology complete representative game flows in actual runtime.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Accessibility acceptance real browser/desktop required.
  - Source: [index.html](../index.html)

- **6-8.5 — Desktop installation and offline acceptance** (unassessed, 4 units) — No desktop build tested Acceptance: Fresh desktop install, offline launch, save/reopen/export and clean reinstall verify packaging on target OS without touching user saves.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Desktop runtime release acceptance.
  - Source: [ROADMAP.md](../ROADMAP.md)

## 6-9 Security and release approval


- **6-9.1 — Governance documentation** (verified, 2 units) — Integrated latest private main e9bf73c contributor docs and alias-only public credit; old governance removed. Legal approval is a separate gate. Acceptance: Integrated README and contributor guidelines retain the current main owner alias and voluntary participation links; removed governance file is not reintroduced.
  - Verification: pass (native documentation structure and exact integration blob check; not legal approval, source e9bf73c1); `node --test tests/release-docs.test.cjs`. Weight rationale: Main e9bf73c streamlined legal docs; stale branch governance reference must reconcile before release.
  - Source: [README.md](../README.md), [CONTRIBUTING.md](../CONTRIBUTING.md)
  - Tests: [tests/release-docs.test.cjs](../tests/release-docs.test.cjs)

- **6-9.2 — License and contribution drafts** (verified, 3 units) — Integrated latest private main e9bf73c contributor docs and alias-only public credit; old governance removed. Legal approval is a separate gate. Acceptance: Integrated candidate preserves main license and contributor agreement byte-for-byte, links them from README, retains Atlas Indeed credit; no legal sufficiency certification.
  - Verification: pass (native documentation structure and exact integration blob check; not legal approval, source e9bf73c1); `node --test tests/release-docs.test.cjs`. Weight rationale: Main e9bf73c has alias-only current license/CLA; older branch drafts not authoritative, no legal conclusion.
  - Source: [README.md](../README.md), [LICENSE.md](../LICENSE.md), [CONTRIBUTOR_AGREEMENT.md](../CONTRIBUTOR_AGREEMENT.md)
  - Tests: [tests/release-docs.test.cjs](../tests/release-docs.test.cjs)

- **6-9.3 — Legal approval and execution process** (planned, 4 units) — Contributor agreement draft prohibits execution pending review Acceptance: Owner and appropriate counsel approve contributor/ownership terms before execution or publication; public-facing release uses chosen alias only.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: External review/owner decision; assistant does not certify legal terms.
  - Source: [README.md](../README.md), [ROADMAP.md](../ROADMAP.md)

- **6-9.4 — Security review** (planned, 5 units) — ROADMAP requires separate security approval Acceptance: Perform source and history privacy, credential, dependency/provenance and security review of exact intended public snapshot; preserve private history separate.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: 100 current-main files previously scanned, final integrated snapshot re-audit required, historical identity link private.
  - Source: [AGENTS.md](../AGENTS.md), [ROADMAP.md](../ROADMAP.md)

- **6-9.5 — Owner release authorization** (planned, 3 units) — ROADMAP requires owner approval; no release certification Acceptance: Owner explicitly authorizes exact reviewed public snapshot/release and visibility decision; no automatic publishing.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Owner-only release decision, private main unchanged.
  - Source: [README.md](../README.md), [ROADMAP.md](../ROADMAP.md)

## 3-12 Enterprise archetypes


- **3-12.1 — Commodity and sector definitions** (verified, 3 units) — commodities.js registry supplies sector and base-price definitions Acceptance: Commodity records carry valid sector and positive base prices linked to registry lookup.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs`. Weight rationale: Shared 3-7 metadata; distinct archetype behavior not established.
  - Source: [src/simulation/commodities.js:commodityRegistry](../src/simulation/commodities.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-12.2 — Enterprise recipe binding** (verified, 3 units) — produce resolves recipe by enterprise ID Acceptance: Production selects recipe by configured enterprise ID and rejects unknown recipe without mutation.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/commodity-atomic.test.cjs tests/economy.test.cjs`. Weight rationale: Shared seed production recipe binding.
  - Source: [src/simulation/commodities.js:produce](../src/simulation/commodities.js), [src/simulation/commodities.js:recipes](../src/simulation/commodities.js)
  - Tests: [tests/commodity-atomic.test.cjs](../tests/commodity-atomic.test.cjs), [tests/economy.test.cjs](../tests/economy.test.cjs)

- **3-12.3 — Initial enterprise archetypes** (verified, 3 units) — enterprises.js initializeEnterprises creates six predefined employers Acceptance: Six initial employers exist with unique valid accounts and defined district/job/recipe binding.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/market-acceptance.test.cjs tests/economy.test.cjs`. Weight rationale: Shared 3-4.1 funded seed, not configurable archetypes.
  - Source: [src/simulation/enterprises.js:initializeEnterprises](../src/simulation/enterprises.js)
  - Tests: [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs), [tests/economy.test.cjs](../tests/economy.test.cjs)

- **3-12.4 — Player enterprise founding** (unassessed, 6 units) — Inspected initialization uses fixed enterprise definitions; founding workflow not established Acceptance: Player can found enterprise under an authored archetype with funded startup cost, location, ownership/role and failure conditions persisted.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Cross-system player founding and asset integration.
  - Source: [src/simulation/enterprises.js:initializeEnterprises](../src/simulation/enterprises.js), [src/simulation/entities.js:registerAsset](../src/simulation/entities.js)

- **3-12.5 — Ownership and configurable archetypes** (unassessed, 6 units) — Archetype configuration and founding ownership not established in inspected modules Acceptance: Configurable archetype definitions drive ownership, jobs, stock, production, costs and market behavior beyond fixed six employers.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Broader authored content and configuration schema.
  - Source: [src/simulation/enterprises.js](../src/simulation/enterprises.js), [src/simulation/commodities.js](../src/simulation/commodities.js)

- **3-12.6 — Archetype acceptance** (unassessed, 4 units) — No runtime acceptance performed Acceptance: Actual player creates, funds, operates and changes an enterprise of more than one archetype, including bankrupt/failure case.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Player-facing multi-system acceptance.
  - Source: [src/simulation/enterprises.js](../src/simulation/enterprises.js), [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/views.js](../src/ui/views.js)

## 4-10 Transaction law enforcement


- **4-10.1 — Dated jurisdiction lookup** (verified, 3 units) — law.js commodityLaw resolves applicable dated rule Acceptance: Fictional jurisdiction/date/activity lookup selects applicable specific rule at query time.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs tests/commodity-law.test.cjs`. Weight rationale: Shared 4-7.2 dated lookup, not enforcement.
  - Source: [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs), [tests/commodity-law.test.cjs](../tests/commodity-law.test.cjs)

- **4-10.2 — Duty and license rule representation** (verified, 3 units) — validLaw stores duty and legal/licensed/restricted/prohibited status Acceptance: Law records preserve nonnegative integer duty and configured statuses including licensed/restricted/prohibited.
  - Verification: pass (native contract/regression, source 76a526b6); `node --test tests/institutions-acceptance.test.cjs`. Weight rationale: Shared 4-7 validation and representation.
  - Source: [src/simulation/law.js:enactLaw](../src/simulation/law.js), [src/simulation/law.js:commodityLaw](../src/simulation/law.js)
  - Tests: [tests/institutions-acceptance.test.cjs](../tests/institutions-acceptance.test.cjs)

- **4-10.3 — Settlement enforcement** (unassessed, 5 units) — Law and finance APIs inspected; transaction enforcement linkage not established Acceptance: Actual fictional transaction uses applicable rule before commit, enforcing configured restrictions and exact funded duty settlement without partial mutation.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Cross-domain transactional legality not established.
  - Source: [src/simulation/law.js](../src/simulation/law.js), [src/simulation/markets.js](../src/simulation/markets.js), [src/simulation/finance.js](../src/simulation/finance.js)

- **4-10.4 — Evidence and adjudication linkage** (unassessed, 5 units) — Law module contains no evidence or adjudication interface Acceptance: Fictional law outcome is linked to case/evidence record and deterministic adjudication, with documented provenance.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Shared justice interface gap 4-2.
  - Source: [src/simulation/law.js](../src/simulation/law.js), [src/simulation/social.js](../src/simulation/social.js), [src/simulation/simulation.js](../src/simulation/simulation.js)

- **4-10.5 — Cross-jurisdiction acceptance** (unassessed, 4 units) — No runtime enforcement tests performed Acceptance: Representative transactions across two fictional jurisdictions and dated rule changes verify permitted/denied outcomes, funded duties and unchanged failed state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Integrated rule and economic acceptance.
  - Source: [src/simulation/law.js](../src/simulation/law.js), [src/simulation/markets.js](../src/simulation/markets.js), [src/simulation/finance.js](../src/simulation/finance.js)

## 4-11 Playable gambling minigames


- **4-11.1 — Shared minigame settlement interface** (planned, 5 units) — economic-architecture.md separates minigame interface from aggregate resolution Acceptance: Dedicated fictional minigame interface invokes shared virtual-funds settlement exactly once with deterministic result and recoverable state.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Broad game UI/settlement interface, no real wagers.
  - Source: [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html)

- **4-11.2 — Card games** (planned, 8 units) — Roadmap specifies faro brag poker vingt-et-un baccarat and three-card monte Acceptance: Authored card-themed minigames use the shared virtual-currency interface, valid game state and documented deterministic result, tested without real funds.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Multiple distinct playable content modules, no real-world instruction.
  - Source: [index.html](../index.html), [src/simulation/finance.js](../src/simulation/finance.js)

- **4-11.3 — Dice and wheel games** (planned, 6 units) — Roadmap specifies hazard and roulette Acceptance: Authored dice/wheel-themed fictional minigames use the same virtual settlement and bounded state contract, including cancel/resume.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Multiple player-facing content modules with common bookkeeping.
  - Source: [index.html](../index.html), [src/simulation/finance.js](../src/simulation/finance.js)

- **4-11.4 — Sport and lottery games** (planned, 7 units) — Roadmap specifies racing prizefighting billiards and lotteries Acceptance: Authored sport/lottery-themed fictional side games accept virtual choices only, share settlement and have deterministic game-state outcomes.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Multiple simulation and content pathways.
  - Source: [index.html](../index.html), [src/simulation/finance.js](../src/simulation/finance.js)

- **4-11.5 — Playable game acceptance** (unassessed, 5 units) — No dedicated minigame implementation in root inventory Acceptance: Actual game UI provides playable selected fictional minigames, virtual stake conservation, reliable cancel/reopen and saved results without real money.
  - Verification: not-run (open or partial acceptance gate, source 76a526b6). Weight rationale: Full playable content/browser acceptance absent.
  - Source: [index.html](../index.html), [src/simulation/finance.js](../src/simulation/finance.js), [src/ui/storage.js](../src/ui/storage.js)

## 5-12 Demographic turnover


- **5-12.1 — Age calculation** (verified, 2 units) — population.js personAge uses fixed 365-day years Acceptance: Fixed 365-day age formula increments exactly on birthday boundaries; lookup invalid ref returns null.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs tests/family.test.cjs`. Weight rationale: Shared 5-5.1.1 age primitive.
  - Source: [src/simulation/population.js:personAge](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs), [tests/family.test.cjs](../tests/family.test.cjs)

- **5-12.2 — Bounded background additions** (verified, 4 units) — addBackgroundPerson validates identity inputs and enforces 300-person cap Acceptance: Validated background addition generates distinct IDs, never exceeds 300 and round-trips tiers.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs tests/cast.test.cjs`. Weight rationale: Shared 5-8 background budget and identity.
  - Source: [src/simulation/population.js:addBackgroundPerson](../src/simulation/population.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs), [tests/cast.test.cjs](../tests/cast.test.cjs)

- **5-12.3 — Promotion and active replacement** (verified, 4 units) — promotePerson enforces adult eligibility and 50-person active cap Acceptance: Adult eligible promotion enforces 50 active cap, valid replacement, and player protection.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/cast.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-8 promotion and replacement.
  - Source: [src/simulation/population.js:promotePerson](../src/simulation/population.js)
  - Tests: [tests/cast.test.cjs](../tests/cast.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-12.4 — Birth scheduling** (planned, 5 units) — Population API inspected; automatic birth scheduling not established Acceptance: Authored birth schedule creates justified population changes, new background actors only under named budget, persistent family links and aggregate count balance.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Cross-generation demographic simulation not established.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/workforce.js](../src/simulation/workforce.js)

- **5-12.5 — Death and retirement scheduling** (planned, 5 units) — Population API inspected; automatic mortality not established Acceptance: Scheduled death/retirement transitions actor out of detailed simulation, preserves identity/history and resolves relevant title/claims per design.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Shared estate and archival lifecycle.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/finance.js](../src/simulation/finance.js)

- **5-12.6 — Migration and demographic balance** (planned, 6 units) — Population API inspected; aggregate turnover not established Acceptance: Migration/birth/death and cohorts maintain coherent district population, labor and housing over generations with bounded active workloads.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Broad demographic feedback and scheduling.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/workforce.js](../src/simulation/workforce.js)

- **5-12.7 — Multi-generation acceptance** (unassessed, 5 units) — No demographic lifecycle regression performed Acceptance: Multi-generation fixture exercises births, deaths, succession, promotion and migration with valid saves and bounded population budgets across 200 years.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Full demographic lifecycle acceptance.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [tools/audit-campaign.cjs](../tools/audit-campaign.cjs)

## 5-13 Estates and succession settlement


- **5-13.1 — Family and descendant references** (verified, 3 units) — population.js descendants and ancestors traverse kinship Acceptance: Family graph ancestor/descendant traversal resolves stable beneficiary candidates without invalid cycles.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs`. Weight rationale: Shared 5-5 family relations; beneficiary selection separate.
  - Source: [src/simulation/population.js:ancestors](../src/simulation/population.js), [src/simulation/population.js:descendants](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

- **5-13.2 — Transferable property title** (verified, 3 units) — entities.js transferTitle changes ownership with validation Acceptance: Title transfer changes verified owner without changing independent asset custody.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/assets.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared 1-3 property primitive, estate transfer not implemented.
  - Source: [src/simulation/entities.js:transferTitle](../src/simulation/entities.js)
  - Tests: [tests/assets.test.cjs](../tests/assets.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **5-13.3 — Financial obligations** (verified, 3 units) — finance.js tracks debtor creditor and outstanding amount Acceptance: Persisted financial claim tracks valid debtor, creditor and integer outstanding amount, including partial repayment/default.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/obligations.test.cjs tests/foundation-acceptance.test.cjs`. Weight rationale: Shared 1-4 liability primitive.
  - Source: [src/simulation/finance.js:createObligation](../src/simulation/finance.js), [src/simulation/finance.js:settleObligation](../src/simulation/finance.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs)

- **5-13.4 — Estate formation and beneficiary selection** (planned, 6 units) — Family and asset APIs do not establish estate formation Acceptance: Explicit fictional estate formation selects valid beneficiaries under accepted design, snapshots assets/claims and records eligibility/denial.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Cross-system death and beneficiary selection workflow.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/finance.js](../src/simulation/finance.js)

- **5-13.5 — Estate distribution and liability settlement** (planned, 7 units) — No estate-specific settlement established in inspected APIs Acceptance: Estate settlement resolves liabilities and distributes property/funds exactly once, conserving currency/title and preventing duplicate claims across migration.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Multi-party estate transaction and persistence.
  - Source: [src/simulation/population.js](../src/simulation/population.js), [src/simulation/entities.js](../src/simulation/entities.js), [src/simulation/finance.js](../src/simulation/finance.js)

## 6-10 Gazette and information careers


- **6-10.1 — Foreign policy news** (verified, 3 units) — regional.js setForeignPolicy writes world news and events Acceptance: Valid policy change emits matching dated regional news and general event entry.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-3.1.3 news producer contract.
  - Source: [src/simulation/regional.js:setForeignPolicy](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **6-10.2 — World condition news** (verified, 3 units) — worldNews emits start/end condition notices Acceptance: Daily advancement emits start/end condition announcements at configured boundary.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-3.2.2 event producer contract.
  - Source: [src/simulation/regional.js:worldNews](../src/simulation/regional.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **6-10.3 — Player journal display** (verified, 2 units) — index.html render displays recent event text Acceptance: Actual native journal render exposes recent event text and action notice changes as expected.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/delivery-acceptance.test.cjs`. Weight rationale: Shared 6-5.8 journal presentation, no publication economy.
  - Source: [src/ui/views.js:render](../src/ui/views.js)
  - Tests: [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **6-10.4 — Gazette publication and circulation** (planned, 5 units) — News producers and journal inspected; publication mechanics not established Acceptance: Fictional gazette creates authored issue/publication state with audience/circulation, information provenance and funded economics when applicable.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Distinct publication gameplay beyond news feed.
  - Source: [src/simulation/regional.js](../src/simulation/regional.js), [src/simulation/social.js](../src/simulation/social.js), [index.html](../index.html)

- **6-10.5 — Information career actions and compensation** (unassessed, 6 units) — Playable information work not established in inspected modules Acceptance: Information career actions publish, deliver or research documented abstract claims, with explicit compensation and outcome/failure under fictional rules.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Career content and settlement workflow not established.
  - Source: [src/simulation/simulation.js](../src/simulation/simulation.js), [src/simulation/social.js](../src/simulation/social.js)

## 6-11 Career and content acceptance


- **6-11.1 — Character creation regression** (verified, 3 units) — seeded-ui.test.cjs covers all backgrounds and both creation modes Acceptance: Native actual creation-handler fixture and all five profile validations pass seeded/unseeded regression.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/seeded-ui.test.cjs tests/character.test.cjs`. Weight rationale: Shared 6-2.3 creation acceptance.
  - Source: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs)
  - Tests: [tests/seeded-ui.test.cjs](../tests/seeded-ui.test.cjs), [tests/character.test.cjs](../tests/character.test.cjs)

- **6-11.2 — Basic work and poverty scenario** (verified, 3 units) — simulation.long.test.cjs covers work rest and poverty recovery Acceptance: Deterministic baseline work/rest/poverty recovery scenario preserves money and viable next action.
  - Verification: pass (native contract/regression, source c6a4bd07); `node --test tests/simulation.long.test.cjs`. Weight rationale: Shared 6-2.1/2.2 native scenario only.
  - Source: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)
  - Tests: [tests/simulation.long.test.cjs](../tests/simulation.long.test.cjs)

- **6-11.3 — Cross-domain career scenarios** (planned, 8 units) — ROADMAP requires retail transport professional entertainment criminal public and family scenarios Acceptance: Representative authored career families satisfy stated entry, progression, funding, consequences and failure criteria through actual game scenarios.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Cross-domain career breadth, not generic action count.
  - Source: [ROADMAP.md](../ROADMAP.md), [docs/simulation-reorientation.md](../docs/simulation-reorientation.md)

- **6-11.4 — Independent competition and failure scenarios** (planned, 6 units) — ROADMAP requires insolvency succession and permanent loss of agency Acceptance: Independent rivals, business insolvency, succession and permanent loss of agency yield reviewed failure outcomes without automatic rescue.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Cross-system independent competition and terminal agency.
  - Source: [ROADMAP.md](../ROADMAP.md), [docs/simulation-reorientation.md](../docs/simulation-reorientation.md)

- **6-11.5 — Current integrated acceptance** (unassessed, 5 units) — No full current runtime acceptance performed Acceptance: Exact integrated release candidate passes native and actual browser/desktop, career and prolonged-campaign acceptance; owner reviews remaining blockers before release.
  - Verification: not-run (open or partial acceptance gate, source c6a4bd07). Weight rationale: Native verification distinct from full player/runtime acceptance.
  - Source: [ROADMAP.md](../ROADMAP.md), [.github/workflows/ci.yml](../.github/workflows/ci.yml), [index.html](../index.html)

## 3-13 General settlement models


- **3-13.1 — Direct counterparty settlement** (verified, 3 units) — finance.js moveMoney validates and commits funded transfers Acceptance: Direct counterparty transfers post exact funded debit/credit and a settlement record; malformed requests reject unchanged.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/foundation-acceptance.test.cjs tests/financial-atomic.test.cjs`. Weight rationale: Shared 1-2 accounting primitive; economic settlement use.
  - Source: [src/simulation/finance.js:moveMoney](../src/simulation/finance.js)
  - Tests: [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs)

- **3-13.2 — Deferred obligations** (verified, 4 units) — createObligation and settleObligation support invoices loans rent wages Acceptance: Deferred invoices/loans/rent/wages create valid claims, fund loans, partially repay and default only after due date.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/obligations.test.cjs tests/financial-atomic.test.cjs tests/foundation-acceptance.test.cjs tests/market-acceptance.test.cjs`. Weight rationale: Shared 1-4 obligations model; no separate new implementation.
  - Source: [src/simulation/finance.js:createObligation](../src/simulation/finance.js), [src/simulation/finance.js:settleObligation](../src/simulation/finance.js)
  - Tests: [tests/obligations.test.cjs](../tests/obligations.test.cjs), [tests/financial-atomic.test.cjs](../tests/financial-atomic.test.cjs), [tests/foundation-acceptance.test.cjs](../tests/foundation-acceptance.test.cjs), [tests/market-acceptance.test.cjs](../tests/market-acceptance.test.cjs)

- **3-13.3 — Atomic mixed consideration** (verified, 5 units) — agreements.js respondAgreement applies cash debt title custody access on trial state Acceptance: Mixed cash, debt, title, custody and access accept all-or-nothing; failed later term preserves original state.
  - Verification: pass (native contract/regression, source 354a389e); `node --test tests/social-acceptance.test.cjs tests/agreements.test.cjs`. Weight rationale: Shared 2-6 atomic mixed-contract primitive.
  - Source: [src/simulation/agreements.js:respondAgreement](../src/simulation/agreements.js)
  - Tests: [tests/social-acceptance.test.cjs](../tests/social-acceptance.test.cjs), [tests/agreements.test.cjs](../tests/agreements.test.cjs)

- **3-13.4 — Service delivery acceptance** (planned, 5 units) — Agreement term types do not include service performance Acceptance: Service consideration supports explicit performance, acceptance/failure and funded settlement with persisted outcome and no duplicate pay.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Cross-system service fulfillment, not present in current terms.
  - Source: [src/simulation/agreements.js](../src/simulation/agreements.js), [src/simulation/finance.js](../src/simulation/finance.js)

- **3-13.5 — Contingent and information settlement** (planned, 6 units) — Agreement term types do not include contingent or information delivery Acceptance: Contingent and information contracts specify verifiable triggers, rights, funding and failure/expiry with private knowledge boundaries.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Broad contingent settlement and knowledge model integration.
  - Source: [src/simulation/agreements.js](../src/simulation/agreements.js), [src/simulation/social.js](../src/simulation/social.js)

- **3-13.6 — Cross-model acceptance** (unassessed, 4 units) — No runtime verification performed Acceptance: End-to-end scenario across funded cash, deferred claims, asset/service/information consideration and failure verifies accounting and title/knowledge consequences.
  - Verification: not-run (open or partial acceptance gate, source 354a389e). Weight rationale: Cross-model player-facing acceptance; native primitive tests not enough.
  - Source: [src/simulation/agreements.js](../src/simulation/agreements.js), [src/simulation/finance.js](../src/simulation/finance.js), [src/simulation/social.js](../src/simulation/social.js), [index.html](../index.html), [src/ui/views.js](../src/ui/views.js)

## 5-14 Monuments and infrastructure concessions


- **5-14.1 — Property-backed facility ownership** (verified, 3 units) — infrastructure.js registerFacility requires unique property asset Acceptance: Facility registers uniquely against owned property asset and rejects invalid/duplicate facility-property links.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/facilities.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-7.1 registration.
  - Source: [src/simulation/infrastructure.js:registerFacility](../src/simulation/infrastructure.js)
  - Tests: [tests/facilities.test.cjs](../tests/facilities.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-14.2 — Capacity and paid use** (verified, 4 units) — facilityAvailable and useFacility enforce condition-adjusted capacity and fees Acceptance: Condition-adjusted monthly capacity and paid use debit/credit exact funds, reject overcapacity and update used count.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/facilities.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-7 capacity and fee contracts.
  - Source: [src/simulation/infrastructure.js:facilityAvailable](../src/simulation/infrastructure.js), [src/simulation/infrastructure.js:useFacility](../src/simulation/infrastructure.js)
  - Tests: [tests/facilities.test.cjs](../tests/facilities.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-14.3 — Maintenance and deterioration** (verified, 4 units) — settleFacilityMaintenance pays provider or reduces condition Acceptance: Eligible maintenance provider paid once per period, failed upkeep deteriorates and restored funding recovers condition.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-7 upkeep lifecycle.
  - Source: [src/simulation/infrastructure.js:settleFacilityMaintenance](../src/simulation/infrastructure.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-14.4 — Capital project staging** (verified, 5 units) — startProject and advanceProjects handle funded timed stages Acceptance: Owned property project stages progress on funded discrete dates, hold pending when insufficient and complete once.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/projects.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-7 capital stage primitive, not monument-specific systems.
  - Source: [src/simulation/infrastructure.js:startProject](../src/simulation/infrastructure.js), [src/simulation/infrastructure.js:advanceProjects](../src/simulation/infrastructure.js)
  - Tests: [tests/projects.test.cjs](../tests/projects.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-14.5 — Material and labor procurement** (verified, 5 units) — projectResourcesReady checks inventory and staffing; consumeProjectMaterials deducts materials Acceptance: Project checks paid labor and material stock, reserves labor and deducts exact inputs on start, no overallocation/duplicate consumption.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/project-resources.test.cjs tests/workforce-production.test.cjs`. Weight rationale: Shared 5-7 material/labor gate.
  - Source: [src/simulation/infrastructure.js:projectResourcesReady](../src/simulation/infrastructure.js), [src/simulation/infrastructure.js:consumeProjectMaterials](../src/simulation/infrastructure.js)
  - Tests: [tests/project-resources.test.cjs](../tests/project-resources.test.cjs), [tests/workforce-production.test.cjs](../tests/workforce-production.test.cjs)

- **5-14.6 — Facility activation** (verified, 3 units) — activateProject registers completed facility and emits event Acceptance: Completed project creates promised facility once, records completion and supports capacity usage.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/project-activation.test.cjs tests/world-acceptance.test.cjs`. Weight rationale: Shared 5-7 activation.
  - Source: [src/simulation/infrastructure.js:activateProject](../src/simulation/infrastructure.js)
  - Tests: [tests/project-activation.test.cjs](../tests/project-activation.test.cjs), [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-14.7 — Concession contracts and public authority** (unassessed, 5 units) — Infrastructure and agreement APIs inspected; concession-specific authority not established Acceptance: Fictional concession contract records legitimate scoped public authority, funding and service rights, expiry/failure and persisted outcomes.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Public concession behavior beyond asset and agreement primitives.
  - Source: [src/simulation/infrastructure.js](../src/simulation/infrastructure.js), [src/simulation/agreements.js](../src/simulation/agreements.js)

- **5-14.8 — Monument and concession acceptance** (unassessed, 4 units) — No runtime acceptance performed Acceptance: Actual game demonstrates authored monument construction and concession use, funding, maintenance, public authority/state consequences and cold reload.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Player-facing end-to-end monument/concession acceptance.
  - Source: [src/simulation/infrastructure.js](../src/simulation/infrastructure.js), [src/simulation/simulation.js](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/storage.js](../src/ui/storage.js)

## 5-15 200-year campaign cutoff and legacy


- **5-15.1 — Default 73000-day cutoff** (verified, 1 units) — src/simulation/population.js:campaignEnd Acceptance: Default campaign end exactly 73,000 days unless valid configured cutoff supplied.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs`. Weight rationale: One calendar constant.
  - Source: [src/simulation/population.js:campaignEnd](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

- **5-15.2 — Finished-state predicate** (verified, 1 units) — src/simulation/population.js:campaignFinished Acceptance: Finished predicate true once configured cutoff reached and normal action cannot advance another day.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/family.test.cjs`. Weight rationale: Shared terminal predicate.
  - Source: [src/simulation/population.js:campaignFinished](../src/simulation/population.js)
  - Tests: [tests/family.test.cjs](../tests/family.test.cjs)

- **5-15.3 — Saved day bounded by campaign end** (verified, 2 units) — src/simulation/population.js:validFamily Acceptance: Persisted day greater than campaign end rejects validFamily and migration.
  - Verification: pass (native contract/regression, source 4e7a0333); `node --test tests/world-acceptance.test.cjs`. Weight rationale: One persisted cutoff invariant.
  - Source: [src/simulation/population.js:validFamily](../src/simulation/population.js), [src/simulation/simulation.js:migrateSave](../src/simulation/simulation.js)
  - Tests: [tests/world-acceptance.test.cjs](../tests/world-acceptance.test.cjs)

- **5-15.4 — Prevent actions after cutoff** (verified, 3 units) — Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run. Acceptance: Every player mutating action, travel and UI control respects finished state and leaves snapshot unchanged.
  - Verification: pass (Native regression: terminal saved snapshot rejects travel, action, social, repayment, notice and personal transport commands; VM map and UI controls preserve finished state. Pre-cutoff travel and journey remain valid. Actual browser not run., source c022c9fc); `node --test tests/campaign-cutoff.test.cjs tests/delivery-acceptance.test.cjs`. Weight rationale: Known travel cutoff failure, shared 1-6.1.3 / 3-3.3.3 / 4-6.3.
  - Source: [src/simulation/simulation.js:act](../src/simulation/simulation.js), [src/simulation/simulation.js:travel](../src/simulation/simulation.js), [index.html](../index.html), [src/ui/map.js](../src/ui/map.js), [src/ui/views.js](../src/ui/views.js), [src/simulation/transport.js:purchaseJourney](../src/simulation/transport.js), [src/ui/views.js:render](../src/ui/views.js)
  - Tests: [tests/campaign-cutoff.test.cjs](../tests/campaign-cutoff.test.cjs), [tests/delivery-acceptance.test.cjs](../tests/delivery-acceptance.test.cjs)

- **5-15.5 — Legacy summary and final presentation** (unassessed, 5 units) — Requires UI and design audit Acceptance: Final game presentation shows legacy summary from actual persistent family/assets/standing and ends in read-only state, with cold load matching displayed result.
  - Verification: not-run (open or partial acceptance gate, source 4e7a0333). Weight rationale: Player-facing final presentation and legacy continuity.
  - Source: [index.html](../index.html), [src/simulation/population.js](../src/simulation/population.js), [src/simulation/simulation.js](../src/simulation/simulation.js), [src/ui/storage.js](../src/ui/storage.js)
