# Historical source preview (Engine107)

The active source player has moved to [Living Plates](../living/README.md). Use its current `prepare.py` and Godot project. The previous downloadable source preview and its original manifest below are preserved as historical evidence, not the current recommended build.

<details><summary>Original Engine107 source preview instructions</summary>

# The Black Ledger — Development Preview
**Atlas Indeed**

A simulation-first Victorian city RPG. Start a life with six pennies in Blackwater, earn wages, meet people and build a household, pursue education and legal work, or acquire businesses and transport interests. The deterministic simulation drives the presentation: time, money, family state, inventory, wages, and ownership are engine records rather than decorative counters.

## Play
Use Godot 4.8 and Node.js 22+ (install separately). Extract to a new writable directory. Keep Blackwater-Player and Blackwater-Runtime side by side, open Blackwater-Player/project.godot, and press F5. The verified sibling engine is prefilled; explicitly select **Trust local code**, then **New life**. The included runtime, not a separate repository clone, is sufficient. Keep campaign IDs to resume; new campaigns are saved in separate project-local directories. See START-HERE.txt for details.

## Current scope
- City travel, paid shifts, food, rent and a real time budget
- Acquaintances, independent relationship choices, household and authorized family information
- Education and an actual attorney career path
- Lawful enterprise ownership, funded works, real inventory and receipts
- Public omnibus terms, actual own share and fare records
- Deterministic modular artwork and original stylized city/room plates

This is a development preview, not a finished commercial game. The simulator has broader systems than this player-facing demonstration. Economic sustainability, wider industry coverage, parcel-level geography and UI depth remain in development. Artwork depicts state and atmosphere; it is not an exact surveyed map, physical asset placement or third-party private ledger. Player-visible information is scoped to known, public and own records.

## Preview images
The six images in docs/previews are annotated compositions of authored scene renders and actual recorded gameplay state from verified replays, **not screenshots of the Windows game interface**.

| City / household | Society / family |
|---|---|
| ![Home and daily travel](../../docs/previews/blackwater-home-day.jpg) | ![Society](../../docs/previews/blackwater-society.jpg) |
| ![Family](../../docs/previews/blackwater-family.jpg) | ![Career](../../docs/previews/blackwater-career.jpg) |
| ![Enterprise](../../docs/previews/blackwater-enterprise.jpg) | ![Stock book](../../docs/previews/blackwater-inventory.jpg) |

## Verification and source
The source project and exact accepted runtime are included. Linux headless Godot and ordinary Node terminal paths are verified; Windows graphical startup/export is not verified. The bundle includes no external executables, music, personal saves or credentials. Use Verify-kit.mjs to check shipped file hashes, and START-HERE.txt for launch. See LICENSE.md, licenses/ and the font-license files for terms, attribution and notices. The project is licensed under PolyForm Noncommercial 1.0.0, with third-party components under their accompanying licenses.

### Reconstruct the portable source archive
This repository directory stores bounded binary parts of the exact development preview. Download or clone this directory with its parts folder intact. From any terminal with Node.js 22 or newer, run:

```sh
node reconstruct-preview.mjs Blackwater-Development-Preview.zip
```

The script checks each part SHA-256 and the complete archive SHA-256 from parts-manifest.json, refuses an existing output file, and does not run the game. Extract the verified ZIP to a new directory and follow START-HERE.txt inside it.


</details>
