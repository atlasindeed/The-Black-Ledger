# From the room to the street and back

[Project](../../README.md) · [Development status](../development-status.md) · [Roadmap](../../ROADMAP.md)

The player moves through a connected sequence of menus and illustrated scenes. Blackwater is a real simulated society underneath that interface, not a second walkable game with its own conflicting rules. Each camera view is a presentation of an authoritative state, and each action goes through the same command, time, knowledge and accounting rules as an equivalent NPC action.

The first complete sequence is one ordinary day, in a continuous save with no granted funds or position. The character first earns the prerequisites through ordinary play (including a room, employment and enough fare). A fictional vice-venue employment shift is the intended crime-first route if an ordinary in-game role is available; this game abstracts the work into a shift and the actual wages, with no depiction of real-world criminal procedures. If the necessary role is not yet playable, show that gap and use an ordinary lawful shift as the control replay. Do not invent an action response to complete the storyboard.

## Shot and screen checklist

| Frame | Scene and camera | Visible interface / next choice | Acceptance evidence |
|---|---|---|---|
| 01 | Opening room, morning light; resident in bed or at washstand | Date, clock, cash, condition; get ready | Actual current room and renter/owner relation; time advances only with game actions |
| 02 | Home door / landing | Inspect home; leave for street | Same authoritative home/site, no teleport or hidden location information |
| 03 | Street outside lodging | Click building signs, local stops, public notices; select destination | Recognizable storefronts and only observed public facts; discovery logged by the actual rule |
| 04 | Street-side omnibus stop | Routes, visible fare, trip duration, confirm or walk | Actual locally available route, fare, time, no instant travel |
| 05 | Omnibus interior or side view | Journey progress; destination | Actual boarding, fare transaction and travel time |
| 06 | Arrival at workplace street | Clock, current location, observed entrance; work | Actual arrival, accessible venue and authority to enter |
| 07 | Workplace interior | Work shift / available duties, time remaining | Real generic in-game shift, same eligibility and duration for NPC/player; no invented earnings |
| 08 | Clock-out view | Pay and daily ledger | Show actual credited amounts and payment timing; never imply instant wages when settlement is later |
| 09 | Market street and a bakery/shop interior | Stock or availability known to the player, price, quantity | Physical goods purchased only from available stock, genuine price and inventory changes |
| 10 | Bag/household ledger | What was purchased, cash remaining, go home | Named inventory, actual receipts, no fake contents |
| 11 | Return stop / route, then street near home | Ride or walk | Remaining time/funds sufficient for actual travel; repeat payment only when real |
| 12 | Home, evening light | Eat / prepare for sleep; review day | Food held and consumed by actual game action; recorded condition/state |
| 13 | Bedroom, lamps out | Rest; advance to next period | Genuine sleep/rest action, correct day rollover and time budget |
| 14 | Next morning | Daily recap, family / work / affairs shortcuts | Compare state, receipts, time, and saved reload against the terminal replay |

### Initial menu language

- **Persistent top bar:** time and date, current place, cash, condition. A choice previews its actual time and cost before confirmation.
- **Main view:** authored isometric or close scene camera; visible actors and object anchors have stable IDs. Hover or select reveals known facts only: a bakery sign says bakery, not hidden owner finances.
- **Place panel:** access and observable names, opening status, contextual actions. Public signs and direct observation can establish new knowledge through ordinary rules.
- **Travel panel:** walk or actual transit, destination and fare; distinguish previewing a camera from traveling.
- **Work panel:** actual job/shift, eligibility, time reserved, paid/pending settlement, and plain-language blockers. The player cannot perform multiple overlapping activities.
- **Inventory and transactions:** actual available items, receipt, owned quantities; use a public product listing without exposing concealed stock.
- **Evening and journal:** recap actual actions and outcomes; ledger and relationship views are links to the facts the character knows.
- No permanent split between player and NPC rules. Coarse simulation can summarize routine activity, but cannot create extra time, information, money, or goods.

### Visual presentation and evidence

Use actual Blender and imported 3D geometry: modular buildings, furnished interiors, physical stock layers, transport at useful camera angles, and articulated people with consistent identities. Preserve the illustrated ink style, but do not apply an artificial texture that obscures face or signage. Use camera cuts instead of forcing a walkable city. Exact street coordinates and actor staging may still be illustrative until authored site and location anchors are authoritative; label such shots appropriately. Age and names come from the actual save; outfit and appearance seed are art-only.

Reuse the six established gallery subjects (waterfront; home and travel; relationships; education and careers; enterprise/construction; inventory and goods) with current artwork and the same recorded evidence. Preserve previous images as archival stages until new matched renders exist. The day sequence becomes a visible acceptance template: label frames as verified replay, illustrative still, under-development menu, or missing gameplay. A staged or offline render is never presented as a live Godot screenshot. Publish the final collection with the actual source/replay pin and state-diff evidence.

**Implementation status:** This is the acceptance and art shot list. The earlier working-shop overlay already verifies real construction phases, stock and rented room scenes; standalone articulated 3D assets and headless model/shader import are backed. Connected 3D-character scene binding and the complete day/menu replay are in development.

## Second illustrated day: the boss's hired muscle

[![Planned duty-day, reusable screen templates](blackwater-duty-day-planned.jpg)](blackwater-duty-day-planned.jpg)

*Original planned scene sequence, retained as a reusable visual template.*

[![Actual duty day, 96-unit ordinary replay](blackwater-duty-day.jpg)](blackwater-duty-day.jpg)

[Actual acquired employment and independent refusal](blackwater-acquired-work.jpg). The separately verified development source now reproduces a continuous 96-unit established day from actual rented home, after genuinely acquired work. The employer's real funds pay once; the independent neutral workplace review is deferred, actual food and rent are paid, and terminal/Godot replay preserves the same ledger and knowledge. Travel uses the actual walking route because the offered bus route lacked capacity. This is a fictional abstract employment and incident timeline, not an implementation of operational offense or violent procedure. The general reusable role family and deeper organization/community context remain in development.

A second connected sequence follows an adult employee of a fictional local boss. Use the same underlying day planner, travel, condition, wage, shopping and home interfaces. The setting and role change, not the rules. A generic street-duty assignment and a tense, disputed shopfront encounter are narrative events resolved through the game’s existing abstract relationship, risk and legal-consequence systems. Do not invent a fulfilled task, payment, target or outcome where a real gameplay command is missing.

| Frame | Scene / contextual menu | Required authoritative evidence |
|---|---|---|
| 01 | Wake in the worker's room; prepare and step outside | Actual lodging, funds and time |
| 02 | Local street or public transport to the district | Actual chosen route, fare and time |
| 03 | Meet the fictional boss in a venue / check in | Actual known employer, presence and accepted role |
| 04 | Street-watch duty, view of occupied storefronts | Actual time-reserved abstract duty with known place; no fabricated work |
| 05 | Disputed shopfront encounter | Fictional event record, independent NPC reaction, abstract risk and legal/social consequences; no depiction of coercive procedures |
| 06 | Return to the boss / finish the shift | Actual outcome or pending result, no manufactured success |
| 07 | Review wage in the daily ledger | Actual credited amount and payment time, no duplicate pay |
| 08 | Purchase supper and household goods, then travel home | Genuine inventory, cost, and travel |
| 09 | Eat / rest and next morning's recap | Actual condition, clock, ledger and save/reload parity |

The separate abstract employment baseline is now verified through ordinary play; the broader career/territory/role depth is still a separate acceptance goal. Use lived-in street and shop scenes, anonymous observable crowds, expressive adult figures and coherent camera changes. If the existing game lacks an ordinary route into the role, show the missing screen explicitly and keep the other verified daily scenes intact.
