# The Auctioneer

A local appraisal game using actual lawful firm accounts.

    node auctioneer/server.mjs 1851 65 8770

Open http://127.0.0.1:8770 after startup. Select a lot; inspect four actual preceding weekly statements, current stock, recorded cash, repairs owed, rent, premises, named employees, and title-holder. Estimate the total distributions made to all owners over the next 13 weeks. Submit to reveal the actual weekly results.

The scoring benchmark is deliberately a precisely defined realized return, not a price for the property or a guaranteed return on investment. Score is 100 for exact, falling linearly to zero as absolute error reaches the actually observed total (if zero, only zero earns full score). The chosen valuation does not alter ownership or the underlying city. The initial dossier has no future data. All future distributions come from ordinary recorded firm statements; actual closed or missing weeks are labelled. No fabricated auction, purchaser, price or cash transfer.

Node.js 22+; run `node --test auctioneer/auctioneer.test.mjs`. Local HTTP tested, browser rendering not independently verified.

The [native Godot appraisal office](godot/README.md) uses actual firm records and the same history chart as Oracle. Launch with `npm run play:auctioneer:godot`.

The native comparative mode uses three simultaneous recorded firms, chosen by current trade diversity and stable firm ID, never by sealed future outcomes. Each estimate is graded against actual later distributions, with separate pairwise ordering and mean appraisal scores. No new valuations or simulated trades are generated.
