# Frozen scene proof, December 25

These are actual player-view packet fixtures from the connected source client, not invented ambient people or developer-only stock. `bakery.json` and `market.json` share one continuous save. The five other fixtures are distinct ordinary career replays, each at its actual registered workplace. Source GLBs and cameras are already in the presentation archive library. The Blender preview uses corresponding mesh geometry, scene-local anchors, approximate pose conversion and a print-style screen-independent finish. It is not a Godot viewport screenshot.

After the living client preparation succeeds, reproduce an offline proof with Blender and the included packet:

```sh
blender -b --python evidence/connected/render_scene.py -- market
python evidence/connected/print_finish.py
```

The resulting PNGs stay local; do not treat these images as proof of unmodeled physical routes or exact stock placement. The original Godot graphical screenshots from PR 146 remain separate.
