# Current constructor audit — batch 004
Baseline: acbaf692c59ddd413a16e5caddaa884d93920250.

Inspected reboot/campaign-current.mjs, prototype-profile.mjs, campaign-experiments.mjs, test-runner.mjs and package.json. The current entry selects twelve predominantly lawful economy extensions. The integrated constructor delegates to startPrototype, which delegates to startHistoricalSources with fullWorld:true. Neither the inspected prototype nor the experiment registry explicitly activates the historical criminalMarkets or incidentResponsePolicy flags. Their effective values remain unknown until the upstream constructor and opening state are inspected. Absence from the selection list is not proof of disabled gameplay.

Added reboot/current-campaign-parity.test.mjs as a narrow opening-state persistence regression, using the same current constructor and save interface as existing tests. It does not establish criminal action availability or career progression. No production behavior changed. Syntax check only; runtime dependencies are not included in this archive.

Next: inspect historical-source-start.mjs and its constructor chain, then run the staged test in a full checkout. Do not change campaign authority or save policies on the basis of this audit alone.

## Batch 005 — resolved
At the pinned revision, historical-source-start.mjs forwards the campaign options to startCampaign. campaign-start.mjs explicitly sets criminalMarkets and incidentResponsePolicy true and calls enableAssociationWorld and enablePremiseWorld when fullWorld is true. The prototype supplies fullWorld:true. No initializer patch is justified. The new regression asserts inherited flags and premise enablement across save/reload for seeds 1851 and 1853. Runtime execution remains pending; this does not prove player-facing access.
