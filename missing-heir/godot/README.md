# The Missing Heir · Native Godot probate desk

This is a native presentation of the same working Missing Heir game. It is not a second estate engine. The original local Node archive delivers actual documented case files and validates the finding, and Godot presents them.

## Launch

Install Node.js 22+ and Godot 4.8 (or use your existing installation). From the repository root:

```
node missing-heir/godot/launch.mjs 1851 104
```

The launcher prepares the actual seeded city's archive, starts the local server on a free loopback port, and opens Godot. Set the `GODOT` environment variable to the executable if it isn't on PATH. Alternatively run `node missing-heir/server.mjs 1851 104 8765` and open the Godot project; the default server is localhost:8765.

The archive can search the already disclosed estate name, exact week (for example W53), or complexity; filter all, unsolved, or completed files; and reopen a unique search result with Enter. Filtering preserves the currently open estate and any pinned document; completion markings update immediately from local accepted verdicts. The desk supports choosing actual estates, documents, pinned comparison with a second document, the fictional law reference, identifying a claimant and rival, cash verification, and recorded progress per seed. Missing required evidence rejects a filing; the actual server determines whether a claim is correct. No future answer is embedded in the UI.

## Verification

```
node missing-heir/godot/proof.mjs
```

This imports a fresh copied Godot project and prepares the actual 104-week seeded archive on an ephemeral local port. It exercises the native controls, opens actual evidence, keeps the docket pinned during comparison, refuses a claim with insufficient documents, correctly resolves the actual estate and checks locally persisted progress, then reloads a fresh scene. It also exercises empty searches, real alternative estate selection through a filtered row, exact unique-result keyboard opening, and completion filters. The proof answer is supplied only in a temporary test file, never in the shipped game. Headless Godot 4.8 verified functionality; full desktop visual review and Windows packaging remain open.

The evidence-paper component is reusable: it displays explicitly opened document title, source, as-of week and rows. It can later be used in other Blackwater games without changing the simulation.

### Full probate audit

For an actual estate with at least two competing claimants and a model-supported comparative reason for every one, the native desk offers **Full probate audit**. The ordinary single-rival finding is still available. Select the beneficiary and cash transfer, then select each competing claimant, choose and record their comparative reason, and inspect every docket and vital record. The full-audit filing is accepted only if all independent comparisons and the underlying actual transfer agree with the recorded estate. Incorrect full audits reveal no partial answer. A completed full audit is recorded separately from ordinary findings, and unsupported cases never present the full-audit option. The existing browser game retains the ordinary route.
