# Blackwater runtime

[Project home](../README.md) · [Architecture](../docs/architecture.md) · [Development status](../docs/development-status.md)

The active deterministic simulation runs with Node.js 22 or newer. Start a fresh campaign at an unused save path:

```sh
npm start -- blackwater-new.json
```

Use `help`, `map`, `jobs`, contextual views, and ordinary game actions. The shared clock tracks 96 quarter-hour units/day, 672/week; older save calendars migrate once. Inspecting known information is free; actions and travel occupy time. Save files are persistent and backed by the same resolver used by native tests.

The city allows a six-penny character to find work, pursue education or relationships, create and manage enterprises, purchase shares, travel and support a family. Crime is a fictional gameplay component with consequences. Outcomes and social choices are not scripted.

## Verify

```sh
npm test
npm run test:long
npm run audit:century
```

The held Engine240 reference passed 240 ordinary tests and a separate 200-year extended run. Dev is undergoing a behavior-preserving refactor; see the current architecture and development status for the exact gates. Reports: [shared clock](quarter-hour-report.md), [paid provision](lawful-food-corrected-report.md), [funded orders](funded-lawful-order-report.md), [civic eligibility](civic-closed-school-report.md). These are measured scoped results, not a guarantee of economic stability.

The [Godot source preview](../presentation/release-preview/README.md) uses the same runtime. Start fresh or use the documented supported save workflow; the historical browser prototypes are not interchangeable with this campaign.

### Author a new test city

Copy a three-stage or four-stage example (`industry-paper-example.json`) and edit node definitions and visual references, then run `node reboot/author-world.mjs DEFINITIONS.json NEW-SAVE.json 1851`. The builder creates a normal standalone save and prints its audit. It refuses to overwrite a save. Open with `npm start -- NEW-SAVE.json`. See the [authoring contract](../docs/architecture.md#first-definition-only-industry-proof).
