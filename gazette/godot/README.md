# The Gazette · Native Godot newsroom

Choose Blackwater’s public correspondence and compose a front page. Your first selection is the lead headline; the remaining limited slots form the lower columns. Use the weekly archive search (for example W43) and completion filters without discarding an active unpublished draft. Enter opens a single matching week. Publish your selected stories to reveal the retrospective score and save completion locally.

Choose a week eligible for **Start 3-week editor run** for the continuous editorial desk. Each of three consecutive crowded issues has the same scarce page capacity. A later issue can cite a previous printed story as related to a current article; the claim is checked against shared recorded person/firm metadata, in the archive. Unsupported citations may be corrected in a later issue, using one visible front-page slot and forfeiting that slot's story-scoring opportunity. Results update only through the currently open public week, with related public headlines in the review ledger. After all three are committed, a separate final archive review reveals the full thirteen-week windows. The original one-week archive still works. Completed runs persist locally; in-progress runs live on the current local server. The city’s archive proceeds independently of publication.

From the repository root, with Node.js 22+ and Godot installed:

```
node gazette/godot/launch.mjs 1851 104
```

Set GODOT to the Godot executable if needed. The shared native-demo launcher prepares the normal city, opens the existing loopback API, and closes it when the game closes. The native probate desk uses the same reusable host mechanism.

```
node gazette/godot/proof.mjs
```

The Godot 4.8 proof verifies the lead, columns, slot limit, grades after publication and persisted progress. Windows packaging remains open.
