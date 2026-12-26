# Portable private simulation experiments

This additive tool runs the existing VCS Node simulation, not a second simulator. It is inspired by Courtyard Block's versioned input-and-command experiments (MIT, Christopher Smothers, 2026); no source was copied. It leaves the existing century observer and saves untouched.

Run from the repository root (Node 22+):

```sh
REV=$(git rev-parse HEAD)
printf '%s\n' '[{"kind":"action","line":"sleep 8h"},{"kind":"week","count":1}]' > /tmp/experiment-ops.json
node tools/experiment-bundle.mjs create "$REV" 1851 full /tmp/experiment-ops.json /tmp/experiment-a.json
node tools/experiment-bundle.mjs verify /tmp/experiment-a.json
printf '%s\n' '[{"kind":"week","count":1}]' > /tmp/experiment-more.json
node tools/experiment-bundle.mjs resume /tmp/experiment-a.json /tmp/experiment-more.json /tmp/experiment-b.json
node tools/experiment-bundle.mjs verify /tmp/experiment-b.json
node --test reboot/experiment-bundle.test.mjs
```

Each output is exclusive-create: it cannot overwrite a prior checkpoint or live game save. Full and ordinary policies use their underlying campaign entry point, never silently switch an existing policy. Format version 2 stores a canonical explicit full-world profile selection, from the existing current presentation/living/campaign-profiles.json. Add an optional positional selection such as full physical-provisions+voluntary-work before OPS and OUT; ordinary permits no optional profiles. Resume cannot change the selections. Old PR155 version1 was not integrated and is rejected rather than guessing missing profile settings. The bundle binds an exact revision, a deterministic SHA-256 fingerprint of local reboot .mjs/.json inputs (excluding test scripts), the exact shared campaign profile catalog and replay wrapper source, initial seed/policy, ordered actual runtime commands, snapshot bytes and its embedded event log. Explicitly allowlisted ordinary actions (rest/time, walking/social destinations, provisions, lawful work and savings) and weekly advances use the actual runtime; unknown commands are rejected; currency conservation is verified during every explicit week and after each action. The checkpoint is written with the existing save primitive and validated with its load primitive in a temporary directory before delivery.

**Trust boundary:** hashes catch accidental corruption/mixing, not forgery or authorship. For an externally provided bundle, run `verify` first: this validates the structural envelope and hashes as inert JSON, then replays the whole command sequence from the pinned starting inputs and compares the newly generated checkpoint bytes. It never loads the externally supplied snapshot through runtime upgrade or census before comparison, and never modifies the existing campaign. `resume` is intended for trusted local checkpoint continuation: it validates the bound hashes, source fingerprint, policy, week, event log and exact load before advancing without replaying the prior years. It does not prove that a recomputed malicious hash is authentic; full replay does. Experimental logs may include private actor state: do not publish these bundles or feed their contents into a game UI.

On a real Git checkout, the revision must match HEAD; without Git metadata (e.g. a verified source archive), the supplied revision is a label and the local file fingerprint is the actual byte-level witness, not a claim of Git ref equivalence. Run comparisons on an identical runtime file set. The fingerprint is conservative (includes additive audit sources and JSON fixtures under reboot, the profile catalog and replay wrapper), so even harmless changes may require a fresh bundle. The wrapper rejects unknown operation kinds, >4096 operations, >200 explicitly advanced years and oversized (256 MiB) inputs/outputs. Long full verification can take substantial time; these are limits, not a performance claim. No third-party code execution, automatic publishing, or century acceptance is provided. The additive reboot test entrypoint is auto-discovered by the existing native test runner; standalone tools tests remain usable. The existing resumable-century-observer can later consume an explicitly exported checkpoint and separately hash-bound observer logs; this tool does not claim to replace that research report or public bounty.

