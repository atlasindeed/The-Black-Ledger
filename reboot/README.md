# Blackwater runtime

[Project home](../README.md) · [Architecture](../docs/architecture.md) · [Development status](../docs/development-status.md)

The active deterministic simulation runs with Node.js 22 or newer. Start a fresh campaign at an unused save path:

```sh
npm start -- blackwater-new.json
```

## Campaign profiles

`--prototype` selects the existing combined prototype. To start the integrated experimental simulator:

```sh
node reboot/play.mjs blackwater-experimental.json --seed 1851 --integrated-experimental
```

The named profile adds chronological and affordable commuting, service-window transit capacity, expansion and funded replacement hiring, finite regional food and textile markets with pooled food orders and partial provisions, autonomous external bids, shared retail counters, autonomous paid repairs, proprietor-authorized standing durable listings and net-income appointment choice. Employment status separates nominal roster counts from actual paid wage-equivalents. The current integrated profile also preserves earned cooperative, industrial and firm wages, including unpaid former-worker claims, keeps representative corporate title distinct from personal property, enables voluntary shared funded premise expansion, and records actual workshop maker provenance. Resume using the ordinary save path without a selector.

### Select additional experiments

The integrated experimental profile v3 includes the three verified enterprise policies. For a fresh save, other independently selectable add-ons use the same named registry:

```sh
node reboot/play.mjs blackwater-enterprise.json --integrated-experimental --experiment daytime-provision --experiment stock-aware-procurement --experiment inventory-reserve
```

| Experiment | Scope |
|---|---|
| standing-firm-wages | Actual unpaid enterprise wages (included in v3) |
| corporate-custody | Corporate title and personal estate separation (included in v3) |
| venture-expansion | Shared funded premise expansion action (included in v3) |
| stock-aware-procurement | Purchase against existing stock and actual work |
| inventory-reserve | Bounded reserve after actual supply shortfall; requires stock-aware-procurement |
| maker-workmanship | Paid production and service-life variants |
| late-family-support | Established family's newly paid senior support |
| early-shift-planning | Feasible earlier departure after completed home sleep |
| daytime-provision | Actual funded food journey during free daytime |
| joint-family-provision | Voluntary joint contributions by two actual eligible guardians |
| posted-work-offers | Physically posted and acquired written ordinary work offers |
| central-approach-works | Council-approved funded Central crossing approaches; built geometry only |
| coproduct-allocation | Allocate real paid processor output capacity to funded workshop input demand |
| exterior-bid-review | Accept an observed exterior ask within a profitable funded order |
| municipal-tenure | Authored North and Market single-room inventory, actual rent and occupancy |
| route-restart | Finite proprietor-authorized payroll trial for a dormant route; ordinary continuation still needs receipts |
| ward-household-wallets | Fresh ward cohort cash backed by actual wages, funding food and clothing without drawing from employer capital |
| reopening-evidence | Ordinary proprietor inspects current local inputs before repeating unsuccessful capital investment |
| municipal-budget-review | Named council approval of finite collected Town rent appropriations |
| storefront-assortments | Shared product-level stocking and actual sold-unit observations for grocers and clothiers |
| retail-premises | Voluntary fixed commercial lease after paid demand and reserve; requires outlet-portfolio-review |
| mobile-outlet-visits | Paid visiting carts buy supplemental goods after ordinary local sales; requires outlet-portfolio-review |
| outlet-portfolio-review | Review existing paid outlet capacity before further capital investment |
| outlet-payroll-review | Stocked outlet owner reviews viable funded payroll; requires outlet-portfolio-review |
| industrial-applications | Timed voluntary industrial applications and reciprocal cooperative transfers |
| industrial-wage-offers | Owners post truly funded competitive wage offers; requires industrial-applications |
| industrial-startup-offers | Funded startup payroll and upstream supply review; requires industrial-wage-offers |
| industrial-input-wage-offers | Local industrial input trading receipts can fund wage offers; requires industrial-wage-offers |
| recorded-enterprise-obligations | Require a valid recorded counterparty and current authority for fictional enterprise ledger transfers |

Resume the saved game without selectors. Annual observers and fresh prototype launchers accept the same repeated experiment names. The native client opens an existing selected campaign with `node presentation/living/launch.mjs --life-save /absolute/path/to/save.json`.

For unattended save creation: `node reboot/prototype-launch.mjs NEW_SAVE 1851 --integrated-experimental`. Add the same optional `--experiment NAME` switches when required.

Use `help`, `map`, `jobs`, contextual views, and ordinary game actions. The shared clock tracks 96 quarter-hour units/day, 672/week; older save calendars migrate once. Inspecting known information is free; actions and travel occupy time. Save files are persistent and backed by the same resolver used by native tests.

Begin with sixpence, find work, pursue education and relationships, manage businesses, buy shares, travel and support a family. Decisions shape the criminal and lawful worlds.

## Verify

```sh
npm test
npm run test:long
npm run audit:century
```

The [simulation integration report](simulation-integrations-report.md) records matched campaigns, actual wages and provision transactions, exact save continuations and focused test results. Separate historical reports cover the [shared clock](quarter-hour-report.md), [paid provision](lawful-food-corrected-report.md), [funded orders](funded-lawful-order-report.md) and [civic eligibility](civic-closed-school-report.md).

The [Godot source preview](../presentation/release-preview/README.md) uses the same runtime. Start fresh or use the documented supported save workflow; the historical browser prototypes are not interchangeable with this campaign.

### Resumable annual audit

Run any of `ordinary`, `full`, `prototype` or `experimental` with a fresh event output path and optional persistent checkpoint directory:

```sh
node reboot/resumable-century-observer.mjs experimental 20 1851 events-20.jsonl --checkpoint-dir checkpoints > years-20.jsonl
```

Continue with the exact same runtime, the final saved annual checkpoint, previous annual report and previous event log. Output names must be new.

```sh
node reboot/resumable-century-observer.mjs experimental 50 1851 events-50.jsonl checkpoints/experimental-1851-year-020.save years-20.jsonl events-20.jsonl --checkpoint-dir checkpoints > years-50.jsonl
```

Reports retain a runtime fingerprint, actual state and next-week replay hashes, closure/reopening evidence, named hungry-person-weeks, paid industry attendance, account reconciliation and checkpoint history.

### Author a new test city

Copy a three-stage or four-stage example (`industry-paper-example.json`) and edit node definitions and visual references, then run `node reboot/author-world.mjs DEFINITIONS.json NEW-SAVE.json 1851`. The builder creates a normal standalone save and prints its audit. Choose an unused save filename. Open with `npm start -- NEW-SAVE.json`. The [family-owned paper example](industry-paper-family-example.json) adds declarative ownership families and workforce-family preferences without naming individual people. The [bound-ledger recipe](industry-ledger-example.json) uses paid supplemental inputs, finite capacity and real wholesale receipts. Its `processorRecipe.supplemental` list supports multiple distinct ordinary materials. The same author-world command accepts each example. Use [authored-world-housing-example.json](authored-world-housing-example.json) for the same CLI with a rule-based opening household roster; its authored-world-v1 envelope accepts both industry definitions and optional housing units. The unit selector resolves actual eligible family members from each seeded city, without requiring person IDs. [Opening-family authoring instructions](industry-opening-family-authoring.md) describe the definition fields and generated audit; see also the [authoring contract](../docs/architecture.md#first-definition-only-industry-proof).
