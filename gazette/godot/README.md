# The Gazette · Native Godot newsroom

Choose actual public Blackwater correspondence and compose a real front page. Your first selection is the lead headline; the remaining limited slots form the lower columns. Use the weekly archive search (for example W43) and completion filters without discarding an active unpublished draft. Enter opens a single matching week. No invented article body or future information is added. Publishing submits the same selected record IDs to the original editorial validator, reveals the actual retrospective score, and saves completed issue progress locally.

Choose a week eligible for **Start 3-week editor run** for the continuous editorial desk. Each of three consecutive crowded issues has the same scarce page capacity. A later issue can cite a previous printed story as related to a current article; the claim is checked against shared recorded person/firm metadata, not reader sentiment. Unsupported citations may be corrected in a later issue, using one visible front-page slot and forfeiting that slot's story-scoring opportunity. Results update only through the currently open public week, with actual related public headlines in the review ledger. After all three are committed, a separate final archive review reveals the full thirteen-week windows. The original one-week archive still works. Completed runs persist locally; in-progress runs live on the current local server. Neither publication nor correction changes the underlying city.

From the repository root, with Node.js 22+ and Godot installed:

```
node gazette/godot/launch.mjs 1851 104
```

Set GODOT to the Godot executable if needed. The shared native-demo launcher prepares the normal city, opens the existing loopback API, and closes it when the game closes. The native probate desk uses the same reusable host mechanism.

```
node gazette/godot/proof.mjs
```

Fresh Godot 4.8 proof uses actual recorded news, verifies newspaper lead/columns, slot limit, absence of future score before publishing, actual retrospective grade and persisted progress. No invented stories or second simulation; full desktop visual inspection and Windows packaging remain open.
