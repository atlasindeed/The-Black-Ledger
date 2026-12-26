# The Auctioneer

An appraisal game built around Blackwater's commercial accounts.

    node auctioneer/server.mjs 1851 65 8770

Open http://127.0.0.1:8770. Choose a firm and inspect its four preceding weekly statements, stock, cash, repairs, rent, premises, employees and title-holder. Estimate total distributions to all owners over the next 13 weeks. Submit to reveal the weekly results.

The benchmark is owner distributions. An exact estimate earns 100; the score falls linearly to zero as the error reaches the observed total. If the total is zero, only a zero estimate earns full score. Appraisals leave the firm and its ownership unchanged. Closed or missing weeks are labelled.

Requires Node.js 22+. Run npm run play:auctioneer:godot for the [native appraisal office](godot/README.md), or node --test auctioneer/auctioneer.test.mjs for HTTP and grading tests.

### Comparative desk

Estimate distributions for three firms at the same recorded date. The archive chooses firms by their trade diversity and stable ID. Compare their four-week accounts, record all estimates, and submit for individual scores, pairwise ranking and ties.
