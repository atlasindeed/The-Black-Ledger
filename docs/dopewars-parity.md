> Historical development evidence. Current public baseline and limits: [release verification](release-consolidation.md).

# Functional acceptance: Dopewars → Black Ledger

Baseline: integrated runtime tree `[historical development source pin omitted]` (public source `[historical development source pin omitted]`). Reference: [classic client manual](https://dopewars.sourceforge.io/docs/clientplay.html), [current mobile presentation](https://dopewars.com/gameplay/). Audit functional equivalents, not copied code, branding or exact balancing. Game content is fictional; period-appropriate fictional Blackwater mechanics replace reference-specific names, places and rules. No practical criminal procedures.

This is a capability test: imagine the reference controls were drawn over Black Ledger. Every control must have a real simulation operation behind it, an actor-scoped visible state, and a reusable Godot interaction. No duplicated state, fixture-only shortcut, arbitrary money, invented stock or NPC-only privileges.

| Reference function | Baseline assessment | Shared acceptance |
|---|---|---|
| New game, player name, game date, location, turns | Shared startup and clock verified | Same world state from terminal and Godot; named actor and actual time/place; custom game modes evaluated separately. |
| Cash, reserves, debt and wealth display | Partial | Actor ledger, actual assets/liabilities, explicitly known values; no aggregate town balance represented as player's bank account. |
| Current market goods, prices and availability | [Local counters verified](local-market-verification.md) | Finite in-game stock and actual quoted terms from simulation; accessible through character's known market and shown in contextual HUD. |
| Select quantity, purchase and sale | [Verified for staffed local counters](local-market-verification.md) | Shared exchange validates a genuinely accessible counterparty, ownership, funds, quantities and carrying space; UI reads actual receipt and state. Existing personal commodity exchange uses aggregate regional stock, so a button alone would not meet the local-world contract. |
| Carried inventory and space | Verified shared loose-space and ownership foundation; storage still partial | Personal stock exists; generic durable possessions and containers, transfer, storage and lawful disposal require verification or extension. |
| Travel by destination | Runtime/Godot narrow pass | Actual time, fares, capacity, location updates and interruption; no teleportation. |
| Private loans, balance, due payments | Runtime partial | Shared creditor/debtor record, independently funded loans, payment and interest accounting; ordinary UI accepts equivalent payment commands. |
| Bank deposits, withdrawals, interest | Verified municipal savings-counter slice (extended banking baseline passed) | Individual deposit ownership and balanced transfers across accounts, public desk hours, accessible receipts and verified persistence. |
| Hiring, dismissing and managing employees | Runtime partial | Named consenting employees, wages, obligations, actual presence and persistent employment; staff member is an individual, not extra inventory or health. |
| Personal equipment ownership and outfitting | Verified real footwear and reusable possessions foundation; broader equipment catalog pending | Generic durable items, equipment slots, provenance, capacity, acquisition and disposal; fictional props/equipment appear consistently in inventory and scenes. |
| Health, injuries and paid medical attention | [One staffed medical service and funded workforce continuity verified](medical-service-verification.md); broader care partial | Recorded condition, time-based recovery, actual funded medical appointment/receipt and actor-visible status. No assumed medical service if unstaffed. |
| Confrontation, decline, disengagement and consequences | Partial | A shared fictional encounter state with both participants represented, coherent abstract outcome, time and persistent consequences; no procedural combat modeling. |
| Crime-related public events and market disruption | Partial | Real simulated incident and business state changes feed actor-scoped news and market views; no random event that invents inventory or money. |
| Other actors present, conversation and organizational orders | Partial | Real named people with acquired knowledge, current availability and ordinary assignments; no omniscient information or instantaneous execution. |
| Reporting, witnesses, justice and property recovery | Runtime partial | Persistent case record, actual public service, affected parties, property custody and dated results; no guaranteed outcome. |
| Death, loss and settlement | Runtime exists, broader parity partial | Existing succession and estates, no arbitrary transfer of all property to another actor; ownership and debt remain accounted for. |
| Results, end of run and records | Partial | Replayable benchmarks, campaign outcome and player-visible wealth/history summary; no need to force a 30-day campaign on a 200-year world. |
| Multiplayer chat, matchmaking, server leaderboard | Design decision | Record expressly as reference-only until multiplayer is approved. In-world NPC conversation, social presence and independent agency are still required. |

## First accepted slice: personal savings

[Internal development reference omitted from the public evidence copy.]

Actual sixpenny full-world life: slept eight hours, reached Old Borough at unit 40, deposited 3d at unit 44, withdrew 2d at unit 48, ended with 5d cash and 1d in a fully backed savings account. The same named salaried clerk, Forest Dye, and same four-unit service window served player and detailed NPC. Native tests check rejection before time, funded interest, estate transfer and terminal save/reload. Linux Godot daybook buttons reproduce the same sequence and exact resumed view. The bank has a separate operating account and deposit liabilities; the latter is counted once. Interest is paid from operating reserves. A separate actual 51-week continuation of player 3d plus named NPC 50d deposits reached week 52: NPC 51d, player 3d, vault 54d, total world money 6,033,006d. The exact banking runtime also passed the ordinary 200-year gate: week 10,401, 6,033,006d conserved, 38,782 reopenings, town 1,918,982d; matching the preceding published invariant run. That is not a later wardrobe audit. The municipal counter is a service pilot, not a newly modeled commercial bank building or autonomous savings demand.

## Second slice: durable possessions and equipment

Development acceptance: 294 ordinary native, 21 presentation and five map checks. Physical personal property now has an owner, stable ID, recorded source, paid acquisition, separate custody and optional equipped slot. Existing real cobbler stock becomes a physical possession on the same paid sale; the former isolated footwear field is migrated once when opening old saves. Finite stock and cash remain authoritative. Worn replacement retires the old object, inheritance changes title but leaves the object in estate custody at the actual ward; collecting it spends actor time at that ward. A real NPC who is present can use the same purchase, wear/remove and collect actions. The shared loose carrying budget counts actual commodity stock plus carried unequipped durable objects; worn items occupy their slots. Regional authored pottery now registers earthenware as household property using the same definition-based purchase rather than consuming it invisibly.

Actual sixpenny full-world life: ordinary railway work, business settlement, actual local cobbler availability at week eight with 12d, paid 7d, equipped item-12, took it off, wore it again, 15 minutes per change. Exact terminal and actual Godot daybook control replays, preserving the item on reload. NPC owner/estate test waits for the existing heir to arrive physically before collecting. Three unattended years exactly match the preceding banking source after removing only the new physical-property records and restoring the existing fitted-shoe projection; world money 6,033,006d throughout. This is not a fully rendered wardrobe or a complete equipment shop. In particular a club is not yet sold, and hand-held equipment catalog, shared authored durable retail, explicit resale/disposal and exact property-site custody remain open.

## Third slice: data-driven variant retail and real outfit controls

See [wardrobe and equipment authoring](equipment-authoring.md). The named funded cobbler now stocks differentiated footwear and leather apparel/accessories. An actual ordinary Godot life purchased both boot styles, waistcoat, belt and apron, retained the separate pieces, and rendered a material swap on the existing boot mesh after changing to another owned pair. Full shape/garment mesh binding, wider clothing catalog and equipment retail remain open. [Codex local-market handoff](codex-local-market-handoff.md).

## Order of work

1. Test a compact, ordinary single-character life across the existing exchange, clock and location operations. Inventory and finance receipts must reconcile across reload. Add a single shared actor-ledger/equipment contract for tangible items and bank balances; no separate minigame ledger.
2. Extend [staffed counters](local-market-verification.md) to more observed stock-backed markets with the same transaction boundary for players and NPCs, including authored durable gear and fictional vice goods. Then verify real medical care, named employment, and shared abstract opposed-encounter lifecycle (including decline and aftermath). Reuse appointment, time, event, law, health and ownership primitives.
3. Attach contextual player controls to the existing Godot scene frame, not a second simulation; apply the same knowledge and resource validations to NPCs. Match actual authored scenes and actor state.
4. Re-run a frozen seed with ordinary tests, actual Godot input and save/reload. Record functionality as verified only with exact evidence. Long-run issues remain independent acceptance gates.
5. Proceed to Torn's player-facing capability audit only after this smaller reference matrix is substantially verified; preserve useful shared primitives and explicitly document design differences.

A reference function marked partial is not accepted until a genuine ordinary player journey works. Check all rows again after each accepted slice.
