# The Missing Heir · Native Godot probate desk

Resolve estates in the native Godot probate desk using the local city archive.

## Launch

Install Node.js 22+ and Godot 4.8 (or use your existing installation). From the repository root:

```
node missing-heir/godot/launch.mjs 1851 104
```

The launcher prepares the seeded city archive, starts the local server on a free loopback port, and opens Godot. Set the `GODOT` environment variable to the executable if it isn't on PATH. Alternatively run `node missing-heir/server.mjs 1851 104 8765` and open the Godot project; the default server is localhost:8765.

The archive can search the already disclosed estate name, exact week (for example W53), or complexity; filter all, unsolved, or completed files; and reopen a unique search result with Enter. Filtering preserves the currently open estate and any pinned document; completion markings update immediately from local accepted verdicts. The desk supports choosing estates, documents, pinned comparison with a second document, the fictional law reference, identifying a claimant and rival, cash verification, and recorded progress per seed. The server grades filings against the recorded estate and requires supporting evidence.

## Verification

```
node missing-heir/godot/proof.mjs
```

This imports a fresh copied Godot project and prepares the 104-week seeded archive on an ephemeral local port. It exercises the native controls, opens evidence, keeps the docket pinned during comparison, refuses a claim with insufficient documents, resolves the estate and checks locally persisted progress, then reloads a fresh scene. It also exercises empty searches, alternative estate selection through a filtered row, exact unique-result keyboard opening, and completion filters. The test uses a temporary answer file. The Godot 4.8 headless proof passed; Windows packaging remains open.

The evidence-paper component is reusable: it displays explicitly opened document title, source, as-of week and rows. It can later be used in other Blackwater games without changing the simulation.

### Full probate audit

For an estate with at least two competing claimants and a recorded comparative reason for each, the native desk offers **Full probate audit**. The ordinary single-rival finding is still available. Select the beneficiary and cash transfer, then select each competing claimant, choose and record their comparative reason, and inspect every docket and vital record. The full-audit filing is accepted only if all independent comparisons and the recorded transfer agree with the recorded estate. The full proof is graded as a whole, with separate saved progress. The option appears on eligible cases. The existing browser game retains the ordinary route.
