# A Penny for Your Thoughts

    node penny/server.mjs 1851 104 8771

Open http://127.0.0.1:8771. Requires Node.js 22+.

Recover a resident's identity from anonymous work, education, family and support records. Compare civil and occupation dossiers and their date/category indices. Every case contains three distinct fragments from more than one life domain, one uniquely corroborated resident and at least two plausible alternatives. Wrong guesses show corroboration counts; identify the resident through matching evidence.

Launch the [native civil index](godot/README.md) with npm run play:penny:godot for pinned comparisons.

### Documentary cross-examination

For eligible cases, cite a distinct date/domain record for each fragment and identify a missing fragment for every alternative. The server verifies the complete proof against the recorded resident. Incorrect proofs receive a collective rejection; the successful proof is recorded separately. The original single-identity route remains available.

Local HTTP and client syntax tests have passed.
