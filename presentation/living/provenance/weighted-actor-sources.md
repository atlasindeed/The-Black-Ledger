# Blackwater MPFB anatomical fit and wardrobe study

A separate experimental art asset pipeline, not yet production-approved. It replaces the previous rigid disconnected body-part method with genuinely continuous whole-body parametric anatomy, a shared 53-bone weighted game-engine armature, independent fitted wardrobe/hair/boots, and poseable fingers. The adult female height is solved against a measured 1.635m target (actual baked height ~1.638m), and the adult male is ~1.726m. Ruth's age macro .52 and correct gender macro .025 (actual MPFB property definition 0=female, 1=male) are intentional, as are Kit's .49 and .965. Guide meshes are removed; exported anatomy is clothed and covered parts are deleted to prevent visible skirt/suit clipping.

## Reproduce
Blender 4.3.2 with official MPFB v2.0.18 enabled; Python Pillow and numpy are used for color adaptations. From this archive root, run:
```sh
python prepare-textures.py
blender -b --python accepted-study/make-study.py
blender -b accepted-study/output/Blackwater-MPFB-Portrait-Study.blend --python accepted-study/export-and-mask.py
blender -b accepted-study/output/Blackwater-MPFB-Portrait-Study.blend --python accepted-study/render-inspection.py
blender -b --python wardrobe-study/make-study.py
blender -b wardrobe-study/output/Blackwater-MPFB-Portrait-Study.blend --python wardrobe-study/export-and-mask.py
```
If running the isolated extension set, set BLENDER_USER_RESOURCES to that directory. Program not redistributed. For the two main presets, all parent/key rest anatomy comes from the same documented parametric target stack. Kit's alternate double-breasted suit uses the exact same Kit identity and rest rig as standard (verify export matrices and exposed head material/mesh), with only clothing fit changed. The full angle renders use actual geometry and rig transforms; no image-generation or copied reference image in results.

## Source and licensing
Core MPFB/MakeHuman 0.8-topology mesh, shape targets and rig data are CC0 graphical assets. MPFB is a separate GPL tool, not included. Official terms: https://static.makehumancommunity.org/about/license.html ; https://extensions.blender.org/add-ons/mpfb/ ; https://static.makehumancommunity.org/mpfb/docs/exporting.html .
Selected authored mesh assets from official CC0 asset packs (embedded MHCLO headers individually confirm CC0):
- Margaret Toigo (MRT): `toigo_suit_with_jacket_and_bowtie`, `toigo_male_double-breasted_suit` — actual independently rigged suits, trousers, ties, lapels. https://static.makehumancommunity.org/assets/assetpacks/suits01.html
- Margaret Toigo: `toigo_bodice_dress_with_lace_ruffle_skirt` — derivative ankle-length burgundy day dress, original modest sleeves, high collar, covered buttons and brooch fitted by this experiment. https://static.makehumancommunity.org/assets/assetpacks/dress01.html
- Margaret Toigo: `toigo_ankle_boots_female`, `toigo_ankle_boots_male` — genuine fitted boots; female material color adaptation. https://static.makehumancommunity.org/assets/assetpacks/shoes01.html
- Margaret Toigo: `toigo_curled_under_bob` — reshaped into swept-back hair with original chignon and darkened chestnut color. culturalibre / original swift502: `culturalibre_hair_05` — short textured style. https://static.makehumancommunity.org/assets/assetpacks/hair01.html
The official page describes all hair01 items as CC0, but some embedded hair headers claim AGPL3 or CC-BY with ambiguous version. Those specific assets (including pre-made buns) were EXCLUDED; only matching CC0 materials and asset files above are used/distributed. 
Stylistic reference: John Singer Sargent, *Lady with the Rose* (1882, Met, https://www.metmuseum.org/art/collection/search/12121), muted tailored silhouettes and concentration of light at the face; *Man in a Hat* (1880–82, Met, https://www.metmuseum.org/art/collection/search/12226), economical graphite marks. No reproduction/reference photographs copied into these assets.
Original studio lights, palette, geometry stage, dark cloth adaptation, high collar/buttons/brooch/cuffs, pigment/eyes and chignon are custom. 

## Recipe and pose authoring
- The existing four visual inheritance slots (eyes, face, nose, palette) select a modest MakeHuman target and pigment palette. The stable person ID and fixed per-feature hash add slight deterministic visual variation; surname, employment, wealth, reputation, possessions and costume never alter this appearance identity. Family resemblance comes from the simulation's existing artistic slot assignment, not a model of clinical/genetic ancestry. preset_recipe.py documents this optional deterministic handoff and validates repeatability against the current art roster. The two hero prototypes were explicitly artist-curated to demonstrate quality; mapping is not yet an integrated procedural cast builder.
- Actual artist controls: gender macro (0=female, 1=male per installed property), adult age, body weight/muscle, measured stature (binary search of evaluated mesh), face contour target, chin width, nose depth/hump, cheek volume, eye height and mouth corners; skin pigment RGB/vertex color, brows/lip mask; hairstyle asset ID, actual garment and boot MHCLO IDs, independent alternate wardrobe. Sample MPFB race macro values were visual authoring choices for two fictional models, not a simulation inheritance mapping. The optional adapter deliberately does not infer those values from names or family history.
- Pose: true bone axes; upperarm_l/r, lowerarm_l/r, hand_l/r, 15 finger joints per side, neck_01/head, spine_01–03, pelvis, thigh_l/r, calf_l/r, foot_l/r, ball_l/r. Use same rig and deterministic face/palette record for all outfits. The current body guide is baked after parametric authoring; rerun script from stable recipe to make new shapes.
