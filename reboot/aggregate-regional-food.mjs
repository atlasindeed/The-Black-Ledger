// Optional representative regional food delivery. Existing physical portions
// carry between settlements subject to expiry; fresh outside supply is made
// available only when a real funded purchase clears, within a finite weekly
// capacity. No named external farm, labour account or new cash is asserted.
const PRICE=4,PORTIONS_PER_LOT=50;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const columns=['requested','fundable','sold','fromCarry','freshProduced','paid','unfunded','fundedUnfilled','attempts'];
const blank=()=>Object.fromEntries(columns.map(k=>[k,0]));
const sum=(rows,key)=>rows.reduce((n,r)=>n+(r[key]??0),0);
const stock=s=>s.region.foodPortions;
const lotStock=s=>s.region.stock.food??0;
function priorPaidImports(s){
 const prior=s.region.poolLedger?.last;
 if(prior?.week!==s.week-1)throw Error('Regional food policy requires a prior actual import settlement');
 const paid=(prior.received['aggregate food imports']??0)+(prior.received['named food imports']??0);
 if(!whole(paid)||paid%PRICE)throw Error('Invalid prior paid regional food settlement');
 return paid/PRICE;
}
function initialize(s){
 const cfg=s.aggregateRegionalFood===true?{}:s.aggregateRegionalFood;
 if(!cfg||typeof cfg!=='object'||Array.isArray(cfg))throw Error('Invalid regional food supply policy');
 const priorPaidPortions=priorPaidImports(s),productionCapacityPortions=cfg.productionCapacityPortions??priorPaidPortions,carryWeeks=cfg.carryWeeks??1;
 if(!whole(productionCapacityPortions)||!whole(carryWeeks))throw Error('Invalid regional food production or storage capacity');
 return s.aggregateRegionalFoodMarket={firstWeek:s.week,calibratedPriorPaidPortions:priorPaidPortions,productionCapacityPortions,carryWeeks,firstStock:stock(s),firstImported:s.importedFoodPortions,stockWeek:stock(s)?s.week-1:null,totals:{...blank(),expired:0}};
}
export function beginAggregateRegionalFood(s){
 if(!s.aggregateRegionalFood){if(s.aggregateRegionalFoodMarket)throw Error('Saved regional food market cannot silently revert to legacy restock');return null;}
 // This option is a playable settlement boundary. Keep original opening
 // settlement migration intact and calibrate from its actual receipts.
 if(!s.clock)throw Error('Regional food policy requires the playable calendar');
 if(!whole(stock(s))||lotStock(s)!==Math.ceil(stock(s)/PORTIONS_PER_LOT)||!whole(s.importedFoodPortions))throw Error('Regional food opening inventory mismatch');
 const m=s.aggregateRegionalFoodMarket??initialize(s);
 if(m.current||m.last&&m.last.week!==s.week-1)throw Error('Regional food period mismatch');
 const opening=stock(s);
 if(opening&&!whole(m.stockWeek))throw Error('Invalid regional food carry age');
 const expired=opening&&s.week-m.stockWeek>m.carryWeeks?opening:0;
 if(expired){s.region.foodPortions-=expired;s.region.stock.food=Math.ceil(stock(s)/PORTIONS_PER_LOT);m.stockWeek=null;}
 const prior=s.region.poolLedger?.pending?.received??{};
 const current={week:s.week,opening,expired,openingImportCounter:s.importedFoodPortions,openingCashReceipts:{aggregate:prior['aggregate food imports']??0,named:prior['named food imports']??0},named:blank(),aggregate:blank(),byWard:s.wards.map((w,ward)=>({ward,named:blank(),aggregate:blank()})),...blank()};
 m.current=current;return current;
}
function remainingPortionStorage(s){
 const other=Object.entries(s.region.stock).filter(([k])=>k!=='food').reduce((n,[,v])=>n+v,0);
 // Food portions share the regional warehouse. Fresh output is delivered in
 // response to paid requests; the physical capacity is still enforced.
 const capacity=Math.max(0,s.region.capacity-other)*PORTIONS_PER_LOT;
 if(!whole(capacity)||!whole(other))throw Error('Invalid regional food storage');
 return Math.max(0,capacity-stock(s));
}
// Read-only quote used by the existing shared provision payment boundary.
// This is a purchase attempt (including a later genuine wage-funded retry),
// not a count of unique household needs. Closing ward records show those.
export function quoteAggregateRegionalFood(s,payer,wanted,ward){
 if(!s.aggregateRegionalFood)return null;
 const m=s.aggregateRegionalFoodMarket,c=m?.current;
 if(!c||c.week!==s.week||!c.byWard[ward]||!whole(wanted)||!whole(payer?.cash)||!whole(stock(s))||payer!==s.town&&s.people[payer.id]!==payer)throw Error('Invalid regional food purchase request');
 const fundable=Math.min(wanted,Math.floor(payer.cash/PRICE));
 const remainingCapacity=m.productionCapacityPortions-c.freshProduced;
 if(!whole(remainingCapacity))throw Error('Invalid regional food production balance');
 const fromCarry=Math.min(fundable,stock(s)),freshProduced=Math.min(fundable-fromCarry,remainingCapacity,remainingPortionStorage(s));
 const quantity=fromCarry+freshProduced;
 return {payer,payerCash:payer.cash,regionCash:s.region.cash,stockBefore:stock(s),previousProduction:c.freshProduced,ward,side:payer===s.town?'aggregate':'named',requested:wanted,fundable,fromCarry,freshProduced,quantity,paid:quantity*PRICE};
}
// Commit the exact paid delivery. Current stock is incremented only for the
// newly paid portions; the existing ward boundary immediately consumes them
// and advances the established import counters.
export function recordAggregateRegionalFoodSale(s,q){
 const m=s.aggregateRegionalFoodMarket,c=m?.current;
 if(!c||!q||!q.payer||!c.byWard[q.ward]||!whole(q.requested)||!whole(q.payerCash)||!whole(q.paid)||stock(s)!==q.stockBefore||c.freshProduced!==q.previousProduction||q.payer.cash!==q.payerCash-q.paid||s.region.cash!==q.regionCash+q.paid||q.payer!==s.town&&s.people[q.payer.id]!==q.payer||q.side!==(q.payer===s.town?'aggregate':'named'))throw Error('Regional food delivery requires the exact paid transfer');
 const fundable=Math.min(q.requested,Math.floor(q.payerCash/PRICE)),fromCarry=Math.min(fundable,stock(s)),freshProduced=Math.min(fundable-fromCarry,m.productionCapacityPortions-c.freshProduced,remainingPortionStorage(s));
 if(q.fundable!==fundable||q.fromCarry!==fromCarry||q.freshProduced!==freshProduced||q.quantity!==fromCarry+freshProduced||q.paid!==q.quantity*PRICE)throw Error('Regional food delivery quote mismatch');
 const values={requested:q.requested,fundable:q.fundable,sold:q.quantity,fromCarry:q.fromCarry,freshProduced:q.freshProduced,paid:q.paid,unfunded:q.requested-q.fundable,fundedUnfilled:q.fundable-q.quantity,attempts:q.requested?1:0};
 for(const r of [c,c[q.side],c.byWard[q.ward][q.side]])for(const k of columns)r[k]+=values[k];
 if(q.freshProduced)s.region.foodPortions+=q.freshProduced;
 // Newly produced portions are exactly the purchased shortfall. Every fresh
 // portion is consumed immediately, so only the actual aged opening surplus
 // can still be on hand between periods.
 if(q.fromCarry===q.stockBefore)m.stockWeek=null;
}
export function closeAggregateRegionalFood(s){
 if(!s.aggregateRegionalFood)return null;
 const m=s.aggregateRegionalFoodMarket,c=m?.current;
 if(!c||c.week!==s.week)throw Error('Regional food closure requires current settlement');
 const closing=stock(s),paid=s.region.poolLedger?.pending?.received??{};
 const wardFlows=s.wards.map(w=>w.production?.last);
 if(wardFlows.some(r=>r?.week!==s.week))throw Error('Regional food closure requires settled ward provision records');
 const actualAggregate=sum(wardFlows,'regionalAggregate'),actualNamed=sum(wardFlows,'regionalNamed');
 if(c.opening-c.expired+c.freshProduced-c.sold!==closing||lotStock(s)!==Math.ceil(closing/PORTIONS_PER_LOT)||s.importedFoodPortions-c.openingImportCounter!==c.sold||c.sold!==actualNamed+actualAggregate||c.named.sold!==actualNamed||c.aggregate.sold!==actualAggregate||c.paid!==c.sold*PRICE||
  (paid['aggregate food imports']??0)-c.openingCashReceipts.aggregate!==c.aggregate.paid||(paid['named food imports']??0)-c.openingCashReceipts.named!==c.named.paid||c.freshProduced>m.productionCapacityPortions||
  c.byWard.some((r,i)=>r.named.sold!==wardFlows[i].regionalNamed||r.aggregate.sold!==wardFlows[i].regionalAggregate)||columns.some(k=>c[k]!==c.named[k]+c.aggregate[k]||c[k]!==sum(c.byWard.map(r=>r.named),k)+sum(c.byWard.map(r=>r.aggregate),k)))throw Error('Regional food physical inventory, import, cash or ward reconciliation failed');
 for(const k of columns)m.totals[k]+=c[k];m.totals.expired+=c.expired;
 if(m.firstStock+m.totals.freshProduced-m.totals.sold-m.totals.expired!==closing||s.importedFoodPortions-m.firstImported!==m.totals.sold)throw Error('Cumulative regional food balance mismatch');
 // A dated aggregate observation suitable for later ordinary local producer
 // decisions, without exposing personal wallets or claiming unpaid demand
 // guarantees a sale.
 m.last={...c,closing,remainingProductionCapacity:m.productionCapacityPortions-c.freshProduced,unmetNamed:sum(wardFlows,'unmetNamed'),unmetAggregate:sum(wardFlows,'unmetAggregate')};
 delete m.current;return m.last;
}
export function regionalFoodNotice(s,ward){
 const r=s.aggregateRegionalFoodMarket?.last;if(!r||r.week!==s.week-1&&r.week!==s.week||!r.byWard[ward])return null;
 const {named,aggregate}=r.byWard[ward];
 return {week:r.week,price:PRICE,ward,paidRegionalPortions:named.sold+aggregate.sold,fundedUnfilledRegionalAttempts:named.fundedUnfilled+aggregate.fundedUnfilled};
}
