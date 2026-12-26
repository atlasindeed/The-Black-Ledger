> Historical development evidence. Current public baseline and limits: [release verification](release-consolidation.md).

# Trading at a local counter

In **Your life**, go to Market Ward, sleep eight hours and open **Local counters**. Select Cobb Bakery and **Inspect offer**. Flora North quotes 3d per portion. Set the quantity to two and buy. Kit's sixpence is now in the bakery till. Sell one back for 2d and keep the other for a meal. Close the sheet to return to the same daybook.

![Kit's receipt at Cobb Bakery](previews/market-receipt.png)

## How a counter becomes available

The first slice connects a named business and a customer through one visit. A known sign, employment or acquaintance with the owner identifies the firm. It needs a registered occupied site in the customer's district and a different adult proprietor or employee actually working there. A new inspection costs 15 minutes and needs enough shift time left for a 30-minute trade. Walking, waiting and sleeping use the ordinary life clock. The simulation models access at district level.

Only the inspected counter shows posted quantities and prices. Changes to staff, shift, owner, goods, jurisdiction, quantities or prices invalidate the quote. Orders recheck before and after elapsed time. A rejected preflight costs nothing. The bridge writes only successful commands. A direct in-memory caller can see time elapse if interrupted during settlement.

- The firm sells its own product at its ask or quote. Its bid is the lower of wholesale cost and one penny below ask. Bread uses 3d and 2d. Each purchase or resale transfers cash directly and updates enterprise accounts. Bid volume respects till cash, storage and incoming freight.
- Loose commodities share space with unequipped gear. Tagged stolen goods are excluded from clean resale. Bread uses the existing provisions account and bakery loaves. Only identified bread can be resold. Old unidentified meals retain their meaning.
- Opium, hashish, bootleg liquor and laudanum use the existing retail law. Each unlicensed trade adds two exposure through the civic system. Laudanum is licensed in Old Borough and West End. Receipts show gross consideration. A separate court payment can change the net balance.
- The saved quote and last receipt belong to the acting person. Older lives need no backfill. The event history retains previous trades. No new autonomous shopping policy was added.

## Second journey

Kit worked three bakery shifts, rented a room and met Ada Shaw among the actual Sunday market attendees. Back in the Rookery on Monday, Kit bought one opium for 18d at Cloud Rooms and sold it back for 10d. The den recovered its stock, Kit lost 8d and gained four exposure, and total world money stayed constant.

![The offer and purchase at Cloud Rooms](previews/market-trade.png)

## Reproduction and coverage

After the normal living project asset preparation and Godot import, run `npm run test:market` with Godot on PATH or set GODOT_BIN. CAPTURE=1 uses a rendered display. Both modes passed with Godot 4.7.2. The first replay starts in Godot. The second uses ordinary bridge actions and a simulation introduction before Godot resumes the save. Both exercise the daybook controls and exact reload.

`node --test reboot/local-market.test.mjs` covers Kit and Ruth Hart separately using the same timed contract, unavailable and remote offers, invalid quantities, insufficient funds, conservation and exact disk replay. An alternative Cloud Rooms employment route triggered an 18d court payment. The Night Jar sold bootleg liquor from real stock. Only negative limit tests and isolated product tests vary state directly. Hashish and laudanum have no opening storefront in this seed. Their stock and jurisdiction tests use controlled substitutions, with no claim of an ordinary Godot journey for those two products.

Regression replays passed for life through Sunday, banking (5d cash and 1d deposited), footwear with an eligible earned save, and the wardrobe purchases and boot material swap. A fresh unprepared life lacks the footwear stock required by the possessions replay.

## Existing paths retained

The regional exchange in commerce.mjs and market report in guide.mjs remain legacy terminal paths. Regional supply and aggregate demand cannot establish local access. The daybook never dispatches those exchange orders. The quick bread action shares settlement in provisions.mjs and retains its old eligibility. Prepared staple servings in industry.mjs and individually owned wardrobe items in possessions.mjs keep their own existing controls. The archived browser is outside this runtime. Further work includes additional ordinary sellers and autonomous selection of these orders by residents.
