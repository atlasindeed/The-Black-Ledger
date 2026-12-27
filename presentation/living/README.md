# Living City

Use Python 3, Node.js 22+ and Godot 4.8 on PATH. Run PLAY-PROTOTYPE.cmd on Windows or bash PLAY-PROTOTYPE.sh on Linux. The launcher restores and imports the art, starts a unified campaign on first launch and resumes the same save thereafter.

You can also run node presentation/living/launch.mjs from the source root. Choose a working copy of an existing save with --life-save. The --legacy-itinerary option opens the separate reception career. See [prototype instructions](PROTOTYPE.md).

Open the Daybook for actions or the city map for navigation. The client reads the shared simulator and the art included in the split pack. For asset provenance, see provenance/*.md. Run prepare.py to restore the pack locally. Windows packaging and broader graphical coverage remain in development.

## Optional etched view

Run `node presentation/living/launch.mjs --relief`. Choose People here or Local counters when available. Scroll over the scene to zoom, right-click to reset and press Escape to return. Add `--reduced-motion` to skip the transition. [Native captures, scopes and commands](evidence/relief-pass/README.md).

## Verify a replay

Open Accounts & payroll in the Daybook to review your actual industrial holdings, stock, workforce and dated receipts and disbursements. The terminal offers the same account statement through `industries ID`.

Run `npm run test:ledger-unified` or `npm run test:ledger-legacy` from the source root. Add `-- --smoke` for a headless Godot run after import.

See [current verification](evidence/consolidated-ledger/README.md) and [capture instructions](PROTOTYPE.md).
