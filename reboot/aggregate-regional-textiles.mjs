// Optional representative regional fibre production and textile replacement.
// The region's actual collective wallet still buys/sells; this boundary models
// finite physical outside capacity and replacement cohorts, not named outside
// firms, households, workers, wages, or an additional cash account.
import {trade} from './market.mjs';
const INPUT_PRICE=100,EXPORT_PRICE=300,CYCLE=52;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const sum=(rows,field)=>rows.reduce((n,r)=>n+(r[field]??0),0);
const room=a=>Math.max(0,a.capacity-Object.values(a.stock).reduce((n,x)=>n+x,0));
const stock=(a,k)=>a.stock[k]??0;
function initialize(s){
 const prior=s.wards.map(w=>w.finance?.last);
 if(prior.some(r=>!r||r.week!==s.week-1))throw Error('Aggregate regional textile market needs prior settled cooperative accounts');
 const cfg=s.aggregateRegionalTextiles===true?{}:s.aggregateRegionalTextiles;
 if(!cfg||typeof cfg!=='object'||Array.isArray(cfg))throw Error('Invalid aggregate regional textile policy');
 // Calibrate to the observed opening paid production and actual exports, not
 // arbitrary new customers. This defines an explicit outside scenario with
 // exactly fifty-two replacement cohorts, each initially due once per year.
 const productionCapacityLots=cfg.productionCapacityLots??sum(prior,'rawLots');
 const weeklyReplacementLots=cfg.weeklyReplacementLots??sum(prior,'exportedLots');
 const consumptionCapacityLots=cfg.consumptionCapacityLots??weeklyReplacementLots;
 if(![productionCapacityLots,weeklyReplacementLots,consumptionCapacityLots].every(whole)||!whole(weeklyReplacementLots*CYCLE))throw Error('Invalid aggregate regional textile capacity');
 const model={firstWeek:s.week,productionCapacityLots,consumptionCapacityLots,initialWeeklyReplacementLots:weeklyReplacementLots,cohortLots:weeklyReplacementLots*CYCLE,replacements:Array(CYCLE).fill(weeklyReplacementLots),overdue:0,
  firstFibre:stock(s.region,'fibre'),firstTextiles:stock(s.region,'textiles'),totals:{fibreProduced:0,fibrePurchased:0,fibrePaid:0,textilesPurchased:0,textilesPaid:0,textilesConsumed:0}};
 if(!whole(model.firstFibre)||!whole(model.firstTextiles))throw Error('Invalid opening regional aggregate stocks');
 return s.aggregateRegionalTextileMarket=model;
}
// Allocate scarce raw lots to actual locally funded orders rather than
// reserving everything for the first ward. Largest remainder with stable tie
// order; no allocation exceeds the submitted funded demand.
function allocate(rows,available){
 const total=sum(rows,'funded');
 if(total<=available){for(const row of rows)row.allocated=row.funded;return;}
 if(!total)return;
 const parts=rows.map(row=>{
  const n=row.funded*available;
  if(!Number.isSafeInteger(n))throw Error('Aggregate allocation overflow');
  row.allocated=Math.floor(n/total);return {row,remainder:n%total};
 }).sort((a,b)=>b.remainder-a.remainder||a.row.ward-b.row.ward);
 let left=available-sum(rows,'allocated');
 for(const {row} of parts)if(left&&row.allocated<row.funded){row.allocated++;left--;}
 if(left)throw Error('Unallocated funded regional fibre');
}
export function beginAggregateRegionalTextiles(s){
 if(!s.aggregateRegionalTextiles){if(s.aggregateRegionalTextileMarket)throw Error('Saved aggregate regional textile market cannot silently revert to legacy restock');return null;}
 const m=s.aggregateRegionalTextileMarket??initialize(s);
 if(m.current||m.last&&m.last.week!==s.week-1)throw Error('Aggregate regional textile period mismatch');
 const slot=(s.week-m.firstWeek)%CYCLE;
 const newlyDue=m.replacements[slot],priorOverdue=m.overdue;
 const due=priorOverdue+newlyDue;
 const openingFibre=stock(s.region,'fibre'),openingTextiles=stock(s.region,'textiles');
 const rows=s.wards.map((w,ward)=>{
  const requested=w.workers/50,cashBefore=w.cash,stockRoom=room(w);
  if(!whole(requested)||!whole(cashBefore)||!whole(stockRoom))throw Error('Invalid cooperative aggregate order');
  return {ward,requested,cashBefore,stockRoom,funded:Math.min(requested,stockRoom,Math.floor(cashBefore/INPUT_PRICE)),allocated:0,raw:0,rawPaid:0,exportOffered:0,exportEligible:0,exported:0,exportPaid:0};
 });
 // Production is capped by actual fundable current orders and available
 // storage, not a weekly stock reset. Reuse any unspent opening fibre first.
 // The representative external production boundary is physical only; the
 // real cash transfer occurs on delivery via the existing common ledger.
 const fibreProduced=Math.max(0,Math.min(m.productionCapacityLots,room(s.region),sum(rows,'funded')-openingFibre));
 if(fibreProduced)s.region.stock.fibre=openingFibre+fibreProduced;
 allocate(rows,openingFibre+fibreProduced);
 // One finite regional intake for all wards. The collective buyer purchases
 // only the gap not already in its warehouse, and actual available cash and
 // storage can reduce it further. Unsold goods stay on the seller's shelves.
 const textilePurchaseLimit=Math.max(0,Math.min(due,m.consumptionCapacityLots)-openingTextiles);
 const current={week:s.week,slot,openingFibre,openingTextiles,fibreProduced,priorOverdue,newlyDue,due,textilePurchaseLimit,remainingPurchaseLots:textilePurchaseLimit,rows};
 m.current=current;return current;
}
export function acquireAggregateFibre(s,i,current){
 const w=s.wards[i],r=current.rows[i];if(r.rawSettled)throw Error('Cooperative fibre already settled');
 const actual=trade(s.region,w,'fibre',INPUT_PRICE,r.allocated,'cooperative fibre inputs');
 // Other ward settlements cannot spend this ward's cash or room before its
 // turn. If a future shared process can, the common trade still enforces it.
 r.raw=actual;r.rawPaid=actual*INPUT_PRICE;r.rawSettled=true;return actual;
}
export function exportAggregateTextiles(s,i,current){
 const w=s.wards[i],r=current.rows[i];if(!r.rawSettled||r.exportSettled)throw Error('Cooperative regional textile export out of order');
 r.exportOffered=stock(w,'textiles');
 const eligible=Math.min(r.exportOffered,current.remainingPurchaseLots);
 r.exportEligible=eligible;
 const quantity=trade(w,s.region,'textiles',EXPORT_PRICE,eligible,'cooperative textile exports');
 r.exported=quantity;r.exportPaid=quantity*EXPORT_PRICE;r.exportSettled=true;current.remainingPurchaseLots-=quantity;return quantity;
}
export function closeAggregateRegionalTextiles(s,current){
 const m=s.aggregateRegionalTextileMarket;
 if(m?.current!==current||current.week!==s.week||current.rows.some(r=>!r.rawSettled||!r.exportSettled))throw Error('Invalid aggregate regional textile closure');
 const {rows}=current,fibrePurchased=sum(rows,'raw'),fibrePaid=sum(rows,'rawPaid'),textilesPurchased=sum(rows,'exported'),textilesPaid=sum(rows,'exportPaid');
 const textilesConsumed=Math.min(stock(s.region,'textiles'),current.due,m.consumptionCapacityLots);
 if(textilesConsumed)s.region.stock.textiles-=textilesConsumed;
 m.replacements[current.slot]=textilesConsumed;
 m.overdue=current.due-textilesConsumed;
 const closingFibre=stock(s.region,'fibre'),closingTextiles=stock(s.region,'textiles');
 const finance=s.wards.map(w=>w.finance?.last);
 if(current.openingFibre+current.fibreProduced-fibrePurchased!==closingFibre||current.openingTextiles+textilesPurchased-textilesConsumed!==closingTextiles||sum(finance,'inputCosts')!==fibrePaid||sum(finance,'exportReceipts')!==textilesPaid||m.overdue+m.replacements.reduce((n,v)=>n+v,0)!==m.cohortLots)throw Error('Regional aggregate physical, cash or cohort ledger does not reconcile');
 for(const [k,v] of Object.entries({fibreProduced:current.fibreProduced,fibrePurchased,fibrePaid,textilesPurchased,textilesPaid,textilesConsumed}))m.totals[k]+=v;
 if(m.firstFibre+m.totals.fibreProduced-m.totals.fibrePurchased!==closingFibre||m.firstTextiles+m.totals.textilesPurchased-m.totals.textilesConsumed!==closingTextiles)throw Error('Regional aggregate cumulative stock does not reconcile');
 m.last={...current,fibreRequested:sum(rows,'requested'),fibreFunded:sum(rows,'funded'),fibrePurchased,fibrePaid,closingFibre,textilesOffered:sum(rows,'exportOffered'),textilesPurchased,textilesPaid,textilesConsumed,closingTextiles,overdue:m.overdue};
 delete m.current;return m.last;
}
