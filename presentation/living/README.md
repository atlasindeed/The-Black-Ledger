# Living City

Use Python 3, Node.js 22+ and Godot 4.8 on PATH. Run PLAY-PROTOTYPE.cmd on Windows or bash PLAY-PROTOTYPE.sh on Linux. The launcher restores and imports the art, starts a unified campaign on first launch and resumes the same save thereafter.

You can also run node presentation/living/launch.mjs from the source root. Choose a working copy of an existing save with --life-save. The --legacy-itinerary option opens the separate reception career. See [prototype instructions](PROTOTYPE.md).

Open the Daybook for actions or the city map for navigation. The client reads the shared simulator and the art included in the split pack. For asset provenance, see provenance/*.md. Run prepare.py to restore the pack locally. Windows packaging and broader graphical coverage remain in development.

## Verify a replay

Generate a reference using node tools/replay-prototype-day.mjs REFERENCE_DIR, then run npm run test:ledger-unified -- NEW_OUTPUT_DIR REFERENCE_DIR. Use new output directories. For the reception itinerary, run npm run test:ledger-legacy -- NEW_LEGACY_DIR.

See [current verification](evidence/consolidated-ledger/README.md) and [capture instructions](PROTOTYPE.md).
