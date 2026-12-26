# Native Living Daybook — source preview

Use Python 3, Node.js 22+ and Godot 4.8 on PATH. From the hydrated checkout run PLAY-PROTOTYPE.cmd on Windows or bash PLAY-PROTOTYPE.sh on Linux; the launcher imports included assets, creates a new unified-profile save only when needed and resumes the existing file on later launches. Alternatively open presentation/living/project.godot after importing.

The client uses the real simulator bridge and shared action clock; scene context and registered city map come from acquired world records. Native headless replay executes actual controls and saved game actions; a headless run does not establish graphical appearance. Older demo lives and development projects are separate evidence, not guaranteed outcomes of the unified profile.

The restored GLBs and textures are originals and documented permissively licensed derivatives; see provenance/*.md. The included prepare.py reconstructs the exact checked-in split asset pack locally without networking. Do not overwrite existing saved lives. Windows desktop packaging and final graphical QA remain open.

The current ledger interface is the default native launcher view. Run node presentation/living/launch.mjs on Linux with Python 3 and Godot on PATH. Use --life-save with a working copy; explicit --legacy-itinerary creates/resumes the older separate documentary route. See [current prototype instructions](PROTOTYPE.md). Capture source is retained, not a finished trailer.

## Reproduce ledger proofs and native capture

Generate disposable reference saves using node tools/replay-prototype-day.mjs REFERENCE_DIR, then npm run test:ledger-unified -- NEW_OUTPUT_DIR REFERENCE_DIR. Both output directories must be new. For the explicit older reception itinerary, npm run test:ledger-legacy -- NEW_LEGACY_DIR. These are real actual actions on separate profiles. Do not mix them. Native replay/capture uses the scripts described in PROTOTYPE.md; see evidence/consolidated-ledger/README.md for verified outcomes.
