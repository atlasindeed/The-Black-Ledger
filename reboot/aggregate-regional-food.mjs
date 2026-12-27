import {aggregateHouseholdPayer,isAggregateHouseholdPayer,cohortHouseholdsEnabled} from './ward-household-wallet.mjs';
import {planPooledFoodProcurement,planCohortFoodProcurement} from './pooled-food-procurement.mjs';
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
 if(!s.aggregateRegionalFood){if(s.aggregateRegionalFoodMarket||s.aggregateRegionalFoodProcurement===true)throw Error('Pooled or saved regional food policy requires the finite regional market');return null;}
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
 if(s.aggregateRegionalFoodProcurement===true){
  const gross=s.wards.reduce((n,w)=>n+w.workers,0),offered=stock(s)+Math.min(m.productionCapacityPortions,remainingPortionStorage(s));
  if(!whole(gross)||!whole(offered))throw Error('Invalid municipal provision planning notice');
  if(cohortHouseholdsEnabled(s)||offered<gross||s.town.cash<gross*PRICE)current.procurement={status:'collecting',gross,offered,openingTownCash:s.town.cash,reason:cohortHouseholdsEnabled(s)?'independent household funded orders':offered<gross?'regional capacity below planned gross need':'opening town budget below planned gross need',requests:s.wards.map(()=>null)};
 }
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
// One existing pooled public buyer, not a levy or transfer between private
// households. In a constrained settlement, local purchases and independent
// household payments clear before the town consolidates its import orders.
export function deferAggregateRegionalFood(s,ward,wanted){
 const p=s.aggregateRegionalFoodMarket?.current?.procurement;
 if(!p)return false;
 if(p.status!=='collecting'||ward<0||ward>=p.requests.length||!whole(wanted)||p.requests[ward]!==null)throw Error('Invalid or repeated pooled food request');
 p.requests[ward]=wanted;return true;
}
export function beginPooledRegionalFoodOrders(s){
 const m=s.aggregateRegionalFoodMarket,c=m?.current,p=c?.procurement;
 if(!p)return null;
 if(p.status!=='collecting'||p.requests.some(q=>!whole(q)))throw Error('Pooled regional food orders incomplete');
 const available=stock(s)+Math.min(m.productionCapacityPortions-c.freshProduced,remainingPortionStorage(s));
 const budgets=cohortHouseholdsEnabled(s)?s.wards.map((_,i)=>aggregateHouseholdPayer(s,i).cash):null;
 const plan=budgets?planCohortFoodProcurement(p.requests,budgets,available,PRICE,s.week):planPooledFoodProcurement(p.requests,s.town.cash,available,PRICE,s.week);
 Object.assign(p,plan,{status:'settling',available,settlementTownCash:s.town.cash,settlementRegionCash:s.region.cash,...(budgets?{cohortBudgets:budgets}:{})});
 return p;
}
export function closePooledRegionalFoodOrders(s){
 const p=s.aggregateRegionalFoodMarket?.current?.procurement;
 if(!p||p.status!=='settling'||p.orders.some(r=>!r.settled||r.sold!==r.allocated||r.paid!==r.sold*PRICE))throw Error('Incomplete pooled regional food purchase');
 const sold=sum(p.orders,'sold'),paid=sum(p.orders,'paid');
 if(sold!==p.allocated||(p.cohortBudgets?s.town.cash!==p.settlementTownCash||p.orders.some(o=>aggregateHouseholdPayer(s,o.ward).cash!==p.cohortBudgets[o.ward]-o.paid):s.town.cash!==p.settlementTownCash-paid)||s.region.cash!==p.settlementRegionCash+paid)throw Error('Pooled regional food receipts do not reconcile');
 Object.assign(p,{status:'complete',sold,paid,closingTownCash:s.town.cash,closingRegionCash:s.region.cash});
 return p;
}
function foodQuoteTerms(s,payer,wanted,ward,cash){
 const m=s.aggregateRegionalFoodMarket,c=m.current,p=isAggregateHouseholdPayer(s,payer,ward)?c.procurement:null;
 const order=p?.orders?.[ward];
 if(p&&(p.status!=='settling'||!order||order.settled||order.wanted!==wanted))throw Error('Actual pooled food order allocation required');
 const payable=Math.min(wanted,Math.floor(cash/PRICE)),fundable=order?order.fundable:payable;
 if(!whole(fundable)||fundable>payable)throw Error('Pooled food order exceeds actual funded request');
 const target=order?order.allocated:fundable,remainingCapacity=m.productionCapacityPortions-c.freshProduced;
 if(!whole(target)||target>fundable||!whole(remainingCapacity))throw Error('Invalid regional food production balance');
 const fromCarry=Math.min(target,stock(s)),freshProduced=Math.min(target-fromCarry,remainingCapacity,remainingPortionStorage(s));
 const quantity=fromCarry+freshProduced;
 if(order&&quantity!==order.allocated)throw Error('Pooled regional food allocation exceeds physical offer');
 return {fundable,fromCarry,freshProduced,quantity,order};
}
// Read-only stock/capacity witness for an actual named resident's potential
// funded portion. Cash remains with its owners until the ordinary payment.
export function namedRegionalPortionOffered(s,p,ward){
 if(!p||s.people[p.id]!==p||!s.wards[ward])return false;
 if(!s.aggregateRegionalFood)return stock(s)>0;
 const c=s.aggregateRegionalFoodMarket?.current;
 if(c?.week!==s.week||!c.byWard[ward])return false;
 return foodQuoteTerms(s,p,1,ward,PRICE).quantity===1;
}
// Read-only quote used by the existing shared provision payment boundary.
// This is a purchase attempt (including a later genuine wage-funded retry),
// not a count of unique household needs. Closing ward records show those.
export function quoteAggregateRegionalFood(s,payer,wanted,ward){
 if(!s.aggregateRegionalFood)return null;
 const m=s.aggregateRegionalFoodMarket,c=m?.current;
 if(!c||c.week!==s.week||!c.byWard[ward]||!whole(wanted)||!whole(payer?.cash)||!whole(stock(s))||!isAggregateHouseholdPayer(s,payer,ward)&&s.people[payer.id]!==payer)throw Error('Invalid regional food purchase request');
 const {fundable,fromCarry,freshProduced,quantity}=foodQuoteTerms(s,payer,wanted,ward,payer.cash);
 return {payer,payerCash:payer.cash,regionCash:s.region.cash,stockBefore:stock(s),previousProduction:c.freshProduced,ward,side:isAggregateHouseholdPayer(s,payer,ward)?'aggregate':'named',requested:wanted,fundable,fromCarry,freshProduced,quantity,paid:quantity*PRICE};
}
// Commit the exact paid delivery. Current stock is incremented only for the
// newly paid portions; the existing ward boundary immediately consumes them
// and advances the established import counters.
export function recordAggregateRegionalFoodSale(s,q){
 const m=s.aggregateRegionalFoodMarket,c=m?.current;
 if(!c||!q||!q.payer||!c.byWard[q.ward]||!whole(q.requested)||!whole(q.payerCash)||!whole(q.paid)||stock(s)!==q.stockBefore||c.freshProduced!==q.previousProduction||q.payer.cash!==q.payerCash-q.paid||s.region.cash!==q.regionCash+q.paid||!isAggregateHouseholdPayer(s,q.payer,q.ward)&&s.people[q.payer.id]!==q.payer||q.side!==(isAggregateHouseholdPayer(s,q.payer,q.ward)?'aggregate':'named'))throw Error('Regional food delivery requires the exact paid transfer');
 const {fundable,fromCarry,freshProduced,quantity,order}=foodQuoteTerms(s,q.payer,q.requested,q.ward,q.payerCash);
 if(q.fundable!==fundable||q.fromCarry!==fromCarry||q.freshProduced!==freshProduced||q.quantity!==quantity||q.paid!==q.quantity*PRICE)throw Error('Regional food delivery quote mismatch');
 const values={requested:q.requested,fundable:q.fundable,sold:q.quantity,fromCarry:q.fromCarry,freshProduced:q.freshProduced,paid:q.paid,unfunded:q.requested-q.fundable,fundedUnfilled:q.fundable-q.quantity,attempts:q.requested?1:0};
 for(const r of [c,c[q.side],c.byWard[q.ward][q.side]])for(const k of columns)r[k]+=values[k];
 if(order)Object.assign(order,{settled:true,sold:q.quantity,paid:q.paid});
 if(q.freshProduced)s.region.foodPortions+=q.freshProduced;
 // Newly produced portions are exactly the purchased shortfall. Every fresh
 // portion is consumed immediately, so only the actual aged opening surplus
 // can still be on hand between periods.
 if(q.fromCarry===q.stockBefore)m.stockWeek=null;
}
export function closeAggregateRegionalFood(s){
 if(!s.aggregateRegionalFood)return null;
 const m=s.aggregateRegionalFoodMarket,c=m?.current;
 if(!c||c.week!==s.week||c.procurement&&c.procurement.status!=='complete')throw Error('Regional food closure requires current settlement');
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
