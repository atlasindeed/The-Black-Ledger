> Historical development evidence. Current public baseline and limits: [release verification](../../docs/release-consolidation.md).

# Blackwater • The visual atelier

A stand-alone Godot fitting room and architectural cabinet. The project reads its own exhibition catalog and never opens a life save. All scenes are illustrations. The names on signs carry no claim about businesses, medical services, inventory or occupants in the simulator.

## Run the preview

From the repository root with Python 3, Node 22+ and the Godot 4.7.2 editor on PATH, run

```sh
cd presentation/atelier
python3 prepare.py
./check.sh
godot
```

The restore step checks the archive and individual part hashes offline. Godot imports the GLBs on first use. Left and right browse plates. On the people plates **O** cycles clothes on the existing skeletons, **H** removes and restores headwear, **G** alternates rest and conversation over 0.48 seconds, and **A/D** turn the models in 15-degree increments. Flora North and Roosevelt Norman wear their archived outfits in the group study.

| Kit Finch | Ruth Hart |
| --- | --- |
| ![Kit in three outfits](../../docs/previews/atelier-kit.png) | ![Ruth in three outfits](../../docs/previews/atelier-ruth.png) |

[Portrait detail](../../docs/previews/atelier-portraits.png) · [Different angles](../../docs/previews/atelier-turn.png) · [Four people](../../docs/previews/atelier-company.png)

| Waiting room and reception | Consulting room |
| --- | --- |
| ![Waiting room](../../docs/previews/atelier-waiting.png) | ![Consulting room](../../docs/previews/atelier-consultation.png) |
| **Clothier** | **Mill Court lodging** |
| ![Outfitter](../../docs/previews/atelier-outfitter.png) | ![Lodging](../../docs/previews/atelier-tenement.png) |

[Practice frontage](../../docs/previews/atelier-practice.png) · [Draper](../../docs/previews/atelier-draper.png) · [Lodgings](../../docs/previews/atelier-lodgings.png)

## Authoring and export

Use Blender 4.3.2 from this directory. No add-on is required. Keep the original archive inputs unchanged. The generated local source and model directories are ignored.

```sh
python3 prepare.py --source-only
blender -b --python-exit-code 1 -P wardrobe.py
blender -b --python-exit-code 1 -P premises.py
./check.sh
godot -- --plates
```

The last command needs a display and refreshes the actual Godot screenshots in docs/previews. For a subset add `--people` or `--rooms`. On a deliberate library revision, run `python3 package_models.py` after inspecting the output. It writes the 700 kB archive chunks and integrity records under ../asset-library. The bundle contains nine new GLBs. Existing group models and the weighted pose adapter come directly from the original archives.

### Fitting

- [catalog.json](catalog.json) maps each body to its source actor, parts, staged look combinations and named material swatches. Use the pair of body and mesh name as the stable ID. Apply the catalog on load because the raw GLBs include alternative parts together. Each visible mesh retains its own skin. Instance overrides keep the palettes independent.
- [bindings.json](bindings.json) groups parts by slot. Each array begins with its anatomical landmark. Skinning remains authoritative, including both feet. Product references are integration hints only. No wardrobe purchases or automatic wealth inference run in this project.
- [people.py](people.py) preserves head shapes, hair identities and the 53-bone rig. It adjusts the profile of the fingers, wrist bands, brows and crown while keeping skin weights, and reduces small eye and chignon meshes. [heritage.py](heritage.py) checks rest landmarks before recovering weighted accessories from the alternate outfits.
- [wardrobe.py](wardrobe.py) extracts connected garment panels, cuts new sections from measured profiles and places the belt and ordinary hat relative to spine and head landmarks. Kit retains his original trousers, sleeves and dress coat panels. Ruth retains the skirt, blouse and bodice. Their work layers include separate aprons and low shoes. The fitted waistcoats use different chest sections. Formal pieces include a frock skirt, watch chain, jacket, mantle, bonnet and embroidered overskirt.
- The cast has masked anatomy. Keep a covering garment in place. Only the staged combinations are supported. New bodies need their own fitting profiles, panel checks and render review. There is no automatic fitting guarantee across the whole cast. The shoes derive from shortened boot uppers. The two boot finishes share geometry. The supplied wardrobe records identify the belt and waistcoat, but no discrete fitted mesh for either was located in the pinned inputs. Both were fitted afresh.

### Building kit

[premises.json](premises.json) lists each scene ID, independently movable assemblies, paint swatches, camera position, target and vertical field of view. [premises.py](premises.py) uses metres and Blender Z-up. Camera vectors use Godot Y-up after glTF conversion. New props have local origins on their supports. Each assembly batches adjacent geometry and keeps paint groups. Move the ledger, bell, parcels, seats, screen leaves, mirror and cabinet as separate nodes. Move dependent objects with their supports when restaging. The mirror uses tinted glass without live reflections. The exteriors share one shell and footprint.

## Evidence and limits

The headless checks exercise six looks on two persistent skeletons, headwear removal, slot membership, skeleton references, wrist movement and recovery. The key rehearsal cycles Kit's outfit, removes the hat, turns, plays a gesture and returns through the page controls. Seven environment imports check mesh counts, named new parts and floor bounds for sixteen major furnishings, including pairwise overlap within each room. These checks cover the selected furniture and two staged poses. They cannot certify every cloth fold, contact, wall, intermediate animation frame or arbitrary outfit mix. The rendered plates are the visual acceptance record.

## Provenance

The repository [license](../../LICENSE.md) applies to original project contributions. Preserve upstream notices. The original packs and digests are indexed in the [asset manifest](../asset-library/asset-manifest.json).

- **player-weighted-actors** supplies Kit, Ruth and weighted_pose.gd. Its authoring/FINAL-SOURCES.md documents the CC0 MakeHuman/MPFB mesh, targets and rig, Margaret Toigo's suits, dress, ankle boots and curled bob, and the culturalibre / swift502 hair asset. MPFB itself is a separate tool. It is not bundled.
- **player-expanded-cast-wardrobes** supplies the comparison actors, patched apron, cap, kerchief, shawl, frock tails, watch chain, formal hats, trim and overskirt. The original face and family recipes remain intact.
- **career-venue-atelier** supplies the room shell, sash windows, door, table group, lamp, bench and sconce. **career-venue-silhouettes-ii** supplies the narrow shop and street base. The new pieces, joinery and signs are scripted Blender geometry. No external art downloads or generated image plates are needed.

## Additional fitted cast

The [cast accessory fitting kit](cast-fit/README.md) fits fourteen independently skinned parts across six more existing actors. The original rigs and identities are preserved; Mat's covered shoulder clipping is corrected in a separate dressed variant. [Full-body gallery](../../docs/previews/atelier-cast-accessories.jpg) · [Portrait gallery](../../docs/previews/atelier-cast-portraits.jpg). All six imports and five limited pose checks per actor passed. These are further art candidates, not claimed live wardrobe integration.
