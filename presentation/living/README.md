# Living plates

Run the source client from a trusted checkout with Python 3, Node 22+ on PATH and Godot 4.7.2. From the repository root run

```sh
cd presentation/living
python3 prepare.py
godot --headless --import
godot
```

Preparation verifies the split public prepared-art pack and every included file, then restores locally generated art. It writes only ignored art files; it does not change saves. See the character mesh and wardrobe [source provenance](provenance/expanded-cast-sources.md). A first import can take a few minutes.

## Play
           
**Your life** is the default view. It begins at the same unmodified sixpenny full-world opening as the normal terminal. Existing saves retain their policy. The player can use the Daybook to walk to an observed business, ask for shifts, apply for a regular job, rent, buy food, eat, sleep and visit the market. Time is spent only through the common runtime. A four-hour or quarter-hour advance follows the actual schedule. Select a figure, or open **People** to select a present actor if they are obscured by another figure. Selection and camera changes do not advance time.
           
When a compatible registered site or venue has a real active reservation, the matching 3D plate appears automatically. There is no map teleport and no invented figure. If no matching plate is authored, the screen says so and the Daybook remains available. Cobb Bakery, Fen Railway, North Mill, the Market, Night Jar, Grey Packet and Crown Tables now have artwork. Private criminal workplaces are shown only in a player's own actual employment or ownership; nearby signs do not disclose them. The public railway and mill art has baked historical frontage labels, so those specific signs are checked. Generic bakery and private venue models use compatible actual occupied premises, not preselected IDs. Illustration is not a claim of literal location within a room.
           
To continue an existing ordinary terminal life, pass a trusted **existing** save path; the client updates that exact save, so make a copy if you want to preserve the earlier state:
           
```sh
godot -- --life-save /absolute/path/to/copy-of-existing-save.json
```
           
**Bakery demo** and **Sunday demo** switch between two separately saved lives. Each starts once with real commands from [plates.json](plates.json). Choosing a tab resumes that save. These are independent openings, not travel between districts. The files live under Godot's user data directory as bakery.json and market.json.

- **Bakery.** Kit took two ordinary shifts at Cobb Bakery, applied for a post and rested. At 09:15 on day two Kit and Flora North both have active work reservations at the bakery. Click Flora, return with Escape and try **Bread · 3d**. Kit pays the bakery, receives one portion and finishes the purchase at 09:45 with 28d left. Tap **15 min** to resume the schedule.
- **Sunday.** Kit worked, rented a room, rested and went to market. At 13:15 on day seven there are 40 staged people including Kit. Select the woman at the far left of the foreground group and **Introduce yourself**. Her name becomes known through the actual meeting. Continue for another quarter hour and look for Rose Morgan in the refreshed crowd. The clock and slot assignment can change during a conversation.
- Click architecture for the building composition. Wide and Room change the camera. **Daybook** opens the existing player-slice controls on the active save, including known signs, work, food, walks, home and sleep. Return without spending time. **Resume** reloads from disk. When the viewer loses their reservation the scene clears, even if the player is still in the district.

![Kit working with Flora](evidence/bakery.jpg)
![A Sunday reservation](evidence/market.jpg)
![A stranger before an introduction](evidence/market-focus.jpg)

## Reference studies

Launch with `godot -- proof` or `godot -- proof market`. These separate, read-only studies use the [documented reference paths](../../docs/scene-frame-contract.md). They never load or write a player's save. At 09:00 the occupied site site:3:01 and building:3:01 resolve Flora North alone and 16 portions of bread. The bread mesh represents positive stock, with the exact amount in the study caption. The Sunday study has 39 reservations. The market contract supplies a venue and ward, no building ID.

![Cobb Bakery study](evidence/bakery-proof.jpg)
![Sunday study](evidence/market-proof.jpg)

## Renderer boundary

The local bridge obtains a fresh blackwater.scene-frame.v1, checks actual reservation intervals, pose compatibility, slot membership, spatial separation and omitted IDs, then passes a display projection to Godot. Gameplay always uses the active viewer. The separate Daybook uses projectPlayer. Only the bridge reads the trusted save. No private profile, inventory or developer roster goes to gameplay. The observer's own supplies and recorded signs are available through Daybook.

The shared scheduler advances a quarter hour with advanceUnits, letting the simulation choose reservations. At the weekly boundary act('next') owns settlement. Purchases, introductions and Daybook orders use act. The compositor never creates a reservation. No simulation code or archived build changed.

Add compatible scene art in plates.json with a venue binding or registered-workplace market/sign/own-work binding, optional archived room placements, artwork transforms, light positions, optional prop anchors, three camera pairs and a portrait offset. The engine validates real current presence; the renderer verifies authored local placement separation and reports omitted figures instead of duplicating them. cast.json maps named art and fallback pools to archived weighted meshes. Pose rows hold yaw, forearm directions and spine pitch. Illustration uses the authored axes (x, height, -y) and a local offset. The print shader extracts edges from the shaded image and applies tonal hatch layers. Mesh lighting, shadows and fog precede the print pass.

## Verification

```sh
node --test bridge.test.mjs ../../reboot/scene-presence.test.mjs
godot --headless -- verify bakery
godot --headless -- verify market
godot --headless -- verify life
godot --headless -- verify life workplaces
# Imported terminal fixture, same existing save and real reservation:
# godot --headless -- verify life imported --life-save /absolute/path/to/fixture.json
godot --audio-driver Dummy -- capture bakery
godot --audio-driver Dummy -- capture market
godot --audio-driver Dummy -- capture proof bakery
godot --audio-driver Dummy -- capture proof market
```

The graphical checks write PNGs to /tmp on Linux. Compare /tmp/market.png and /tmp/market-resumed.png, and the bakery equivalents. Screenshots here are JPEG encodings of the Godot viewport. Verification uses separate test saves. The player tests send a projected mouse click through the selection handler, visit all camera modes, open the Daybook, reload the paused packet, execute a purchase or introduction, check loss of presence and advance back into a real reservation.

Limits include repeated bodies from eight rigged GLBs, static poses, screen-space figure picking and authored actor clearance rather than physical mesh collision. The surrounding facades are illustrative scenery. No transactions are inferred from stock art. Player stock remains hidden. The source client reuses the player slice and the held preview's assets, without repacking the archived Engine240 executable. The original two demonstrations and one connected sixpenny life were exercised alongside two genuine lawful-workplace openings and three separate ordinary terminal careers resumed in the source client. See [connected verification](connected-verification.md). No citywide canonical 3D street geometry, private home reservations, vehicle staging, full criminal action UI, or Windows packaged release is claimed. Local Node calls and scene reconstruction are synchronous.

### Connected preview studies

These are offline Blender renders from the verified player-facing packets, not new Godot screenshots. The scene-selection and player actions were independently replayed in Godot.

![One continuous life, bakery and Sunday market](evidence/connected/one-life-preview.jpg)
![Five additional registered workplaces](evidence/connected/workplaces-preview.jpg)

### City diagram

**City map** opens an interactive diagram representing actual registered commercial shell IDs and authored ward geography. Click any shell or district to inspect it without spending time. A fresh local public sign or current personally known workplace can identify a shell; remembered signs remain ward-level if no longer fresh. Adjacent ward travel uses the ordinary walking action. The player is identified at their actual ward only, not a guessed parcel position. The diagram is not yet a complete 3D city map.

```sh
godot --headless -- verify life map
node --test bridge.test.mjs city-map.test.mjs ../../reboot/scene-presence.test.mjs
```

![Public city diagram projection preview](evidence/connected/city-map-preview.jpg)
