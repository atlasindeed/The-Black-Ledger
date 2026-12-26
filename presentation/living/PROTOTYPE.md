# The Black Ledger — Living City prototype
The Living City client uses the shared simulator. Start a unified life, or resume an existing save with its stored policy.

With Python 3, Node.js 22+ and Godot 4.8 installed, run from the source root:

    node presentation/living/launch.mjs

Choose Daybook or City map to explore available actions. Suggested Action offers a path from sixpence through venue work, lodging, a scheduled shift, food and rest. Choose any available action to follow your own plan.

An existing save can be opened with:

    node presentation/living/launch.mjs --life-save /absolute/path/to/working-copy.json

Use a working copy to preserve your original save. The older selectors and proofs are available by opening the Godot project without the ledger argument.

The previous recorded reception-desk itinerary remains available for documentary comparison:

    node presentation/living/launch.mjs --legacy-itinerary

This opens the separate reception-career profile used by the earlier recording tools. The unified ledger proof compares M31 reference saves, allowing only the additional acquired venue observation. The legacy proof replays the reception route and verifies its end state.

Asset licences and provenance are included with the source library.
