import {aggregateHouseholdPayer,cohortHouseholdsEnabled} from './ward-household-wallet.mjs';
// A bounded domestic durable-goods order against actual local textile lots.
// Explicit scenario assumption: one 50-person textile allotment per lot per
// year; unmet replacement requests are capped at one allotment per person.
// Spend only documented previous aggregate wage surplus after fulfilled food
// and current city-wide food cash reserve. No named person is charged here.
import {pay} from './market.mjs';
import {planPhysicalDenomination} from './physical-denomination.mjs';
const PEOPLE_PER_LOT=50, WEEKS_PER_REPLACEMENT=52, LOT_PRICE=300;
const PERSON_PRICE=LOT_PRICE/PEOPLE_PER_LOT;
const BREAD_PORTION_PRICE=3,STAPLE_PORTION_PRICE=4;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const alive=p=>!p.dead&&!p.departed;
export function localTextileDemand(s,i){
 const w=s.wards[i],aggregate=Math.max(0,w.residents-s.people.filter(p=>alive(p)&&p.homeWard===i).length);
 const old=w.localTextile??{remainder:0,waiting:0,lots:0,paid:0,allotments:0};
 const accrual=old.remainder+aggregate,requested=Math.floor(accrual/WEEKS_PER_REPLACEMENT);
 const waiting=Math.min(aggregate,old.waiting+requested);
 const last=w.production?.last;
 // Existing food accounting: bread is 3d/portion, ordinary staple and
 // regional servings 4d. Never infer discretionary money from unmet hunger.
 const actualFood=last?.localAggregate!=null&&last?.regionalAggregate!=null?
 ((last.localAggregate-(last.localStapleAggregate||0))*BREAD_PORTION_PRICE+(last.localStapleAggregate||0)*STAPLE_PORTION_PRICE+last.regionalAggregate*STAPLE_PORTION_PRICE):null;
 const fed=actualFood!==null&&last.unmetAggregate===0;
 const partial=s.aggregateTextilePartialProvision===true&&actualFood!==null&&whole(last.unmetAggregate)&&last.unmetAggregate>0;
 let needReserve=0,eligibleWaiting=fed?waiting:0,eligibility;
 if(partial){
  const fulfilled=last.localAggregate+last.regionalAggregate,unmet=last.unmetAggregate,needs=fulfilled+unmet;
  if(![fulfilled,needs,actualFood,last.aggregateWages,waiting*fulfilled,unmet*STAPLE_PORTION_PRICE].every(whole)||last.aggregateConsumed!==fulfilled)throw Error('Partial aggregate textile eligibility needs reconciled provision observations');
  // Existing aggregate wardrobe demand is representative, not a list of
  // identified people. Limit the eligible share to the observed proportion
  // of fulfilled aggregate provision slots; previously unserved wardrobe
  // requests remain in the original waiting counter until actual sale.
  eligibleWaiting=Math.floor(waiting*fulfilled/needs);
  // Missed food purchases are not discretionary income. Reserve the actual
  // unfilled serving slots at the existing ordinary regional/staple price
  // before treating any recorded wages as saved wardrobe funds.
  needReserve=unmet*STAPLE_PORTION_PRICE;
  eligibility={fulfilled,unmet,needs,eligibleWaiting,needReserve};
 }
 const net=actualFood!==null?last.aggregateWages-actualFood-needReserve:0;
 const budget=fed||partial&&eligibility.fulfilled>0?Math.max(0,net):0;
 const reserve=s.wards.reduce((n,v)=>n+v.workers*STAPLE_PORTION_PRICE,0);
 return {old,remainder:accrual%WEEKS_PER_REPLACEMENT,waiting,requested,aggregate,budget,foodNet:net,sourceWeek:last?.week??null,reserve,fed,eligibleWaiting,...(eligibility?{eligibility}:{})};
}
export function prepareLocalTextileOrders(s){
 const rows=s.wards.map((_,i)=>({...localTextileDemand(s,i),i,orderLots:0}));
 if(cohortHouseholdsEnabled(s)){
  // Use only the actual retained cohort cash from paid earnings and real
  // previous provision. No city-wide cross-ward allocation; the observed surplus ceiling is not cash.
  const prepared=rows.map(x=>{
   const payer=aggregateHouseholdPayer(s,x.i),last=s.wards[x.i].production?.last;
   const reserve=whole(last?.unmetAggregate)?last.unmetAggregate*STAPLE_PORTION_PRICE:0;
   // Physical cash can include wages left unspent because food was
   // unavailable. Do not turn unmet food into discretionary clothing money.
   // Track only the dated prior provision surplus as an allocation ceiling;
   // actual cash remains the sole payment source.
   const previous=x.old.cohortFunding,observed=x.sourceWeek!=null&&x.sourceWeek!==previous?.sourceWeek;
   const opening=previous?.unspent??0,additions=observed?x.budget:0,deficits=observed?Math.max(0,-x.foodNet):0,available=Math.max(0,opening+additions-deficits);
   const funded=Math.max(0,payer.cash-reserve),allowed=(x.fed||x.eligibility?.fulfilled>0)?Math.min(funded,available):0;
   const cohortFunding={sourceWeek:x.sourceWeek??previous?.sourceWeek??null,opening,additions,deficits,available};
   const orderUnits=Math.min(x.eligibleWaiting,Math.floor(allowed/PERSON_PRICE)),orderLots=Math.min(Math.floor(x.eligibleWaiting/PEOPLE_PER_LOT),Math.floor(allowed/LOT_PRICE));
   return {...x,budget:allowed,cityResidual:allowed,reserve,orderUnits,orderLots,cohortOpeningCash:payer.cash,cohortFunding};
  });
  return prepared;
 }

 // Previously unspent *observed* aggregate wage residual may be retained
 // for a durable purchase. This is a memorandum on the existing pooled
 // town wallet, not another cash account or a guarantee it holds the funds.
 // The actual settlement below continues to require cash above food reserve.
 const prior=s.aggregateTextileBudget;
 const sourceWeek=rows[0]?.sourceWeek??null;
 const genuine=sourceWeek!=null&&rows.every(x=>x.sourceWeek===sourceWeek);
 const newlyObserved=genuine&&sourceWeek!==(prior?.sourceWeek??null);
 const opening=prior?.unspent??0;
 const additions=newlyObserved?rows.reduce((n,x)=>n+x.budget,0):0;
 const deficits=newlyObserved?rows.reduce((n,x)=>n+Math.max(0,-x.foodNet),0):0;
 const funded=Math.max(0,opening+additions-deficits);
 const observedNeedReserve=newlyObserved?rows.reduce((n,x)=>n+(x.eligibility?.needReserve||0),0):0;
 const budgetRecord={sourceWeek:genuine?sourceWeek:prior?.sourceWeek??null,opening,additions,deficits,available:funded,...(observedNeedReserve?{observedNeedReserve}:{})};
 if(s.aggregateTextileDenomination===true){
  let remaining=Math.min(Math.floor(funded/PERSON_PRICE),Math.max(0,Math.floor((s.town.cash-rows[0].reserve)/PERSON_PRICE)));
  for(const x of rows)x.orderUnits=0;
  // Same existing funded annual replacement need; a full physical lot can
  // be denominated into its fifty explicitly defined person-allotments.
  while(remaining>0){const x=rows.filter(x=>x.eligibleWaiting>x.orderUnits).sort((a,b)=>(b.eligibleWaiting-b.orderUnits)-(a.eligibleWaiting-a.orderUnits)||a.i-b.i)[0];if(!x)break;x.orderUnits++;remaining--;}
  return rows.map(x=>({...x,cityResidual:funded,budgetRecord}));
 }
 let remaining=Math.min(Math.floor(funded/LOT_PRICE),Math.max(0,Math.floor((s.town.cash-rows[0].reserve)/LOT_PRICE)));
 // Largest documented unfunded replacement need receives the next lot.
 // Selection is deterministic and does not change the ward settlement order.
 while(remaining>0){
  const x=rows.filter(x=>x.eligibleWaiting-(x.orderLots*PEOPLE_PER_LOT)>=PEOPLE_PER_LOT).sort((a,b)=>(b.eligibleWaiting-b.orderLots*PEOPLE_PER_LOT)-(a.eligibleWaiting-a.orderLots*PEOPLE_PER_LOT)||a.i-b.i)[0];
  if(!x)break;x.orderLots++;remaining--;
 }
 return rows.map(x=>({...x,cityResidual:funded,budgetRecord}));
}
export function settleLocalTextile(s,i,d){
 const w=s.wards[i];
 const opening=w.stock.textiles||0,payer=aggregateHouseholdPayer(s,i);
 if(s.aggregateTextileDenomination===true){
  const remainder=d.old.denomination?.closing??0;
  if(!Number.isSafeInteger(remainder)||remainder<0||remainder>=PEOPLE_PER_LOT||d.old.lots*PEOPLE_PER_LOT!==d.old.allotments+remainder)throw Error('Previously denominated textile inventory mismatch');
  const plan=planPhysicalDenomination({openedStock:opening,retained:remainder,unitsPerLot:PEOPLE_PER_LOT,lotPrice:LOT_PRICE,wanted:Math.min(d.waiting,d.eligibleWaiting??d.waiting,d.orderUnits),cash:Math.max(0,payer.cash-d.reserve)}),allotments=plan.sold,lots=plan.opened,amount=plan.paid,closing=plan.closing;
  if(lots)w.stock.textiles-=lots;
  if(amount)pay(payer,w,amount,'aggregate textile replacement');
  const denomination={...plan,ordered:d.orderUnits};
  const receipt={week:s.week,aggregate:d.aggregate,requested:d.requested,waitingBefore:d.waiting,waitingAfter:d.waiting-allotments,priorFoodResidual:d.budget,cityResidual:d.cityResidual,orderedLots:0,foodReserve:d.reserve,openingLots:opening,lots,paid:amount,allotments,closingLots:opening-lots,denomination,...(d.eligibility?{eligibility:d.eligibility}:{})};
  w.localTextile={remainder:d.remainder,waiting:receipt.waitingAfter,lots:d.old.lots+lots,paid:d.old.paid+amount,allotments:d.old.allotments+allotments,denomination,last:receipt,...(d.cohortFunding?{cohortFunding:{...d.cohortFunding,paid:amount,unspent:d.cohortFunding.available-amount}}:{})};
  if(w.localTextile.lots*PEOPLE_PER_LOT!==w.localTextile.allotments+closing||w.localTextile.paid!==w.localTextile.allotments*PERSON_PRICE)throw Error('Denominated physical allotments do not reconcile');
  return receipt;
 }
 if(d.old.denomination?.closing>0)throw Error('Retained textile allotments require saved denomination profile');
 const lots=Math.min(opening,Math.floor(Math.min(d.waiting,d.eligibleWaiting??d.waiting)/PEOPLE_PER_LOT),d.orderLots,Math.max(0,Math.floor((payer.cash-d.reserve)/LOT_PRICE)));
 const amount=lots*LOT_PRICE,allotments=lots*PEOPLE_PER_LOT;
 if(lots){pay(payer,w,amount,'aggregate textile replacement');w.stock.textiles-=lots;}
 const receipt={week:s.week,aggregate:d.aggregate,requested:d.requested,waitingBefore:d.waiting,waitingAfter:d.waiting-allotments,priorFoodResidual:d.budget,cityResidual:d.cityResidual,orderedLots:d.orderLots,foodReserve:d.reserve,openingLots:opening,lots,paid:amount,allotments,closingLots:opening-lots,...(d.eligibility?{eligibility:d.eligibility}:{})};
 w.localTextile={remainder:d.remainder,waiting:receipt.waitingAfter,lots:d.old.lots+lots,paid:d.old.paid+amount,allotments:d.old.allotments+allotments,last:receipt,...(d.cohortFunding?{cohortFunding:{...d.cohortFunding,paid:amount,unspent:d.cohortFunding.available-amount}}:{})};
 return receipt;
}

// Called once after every real ward transfer. No claiming the same dated
// payroll twice and no retroactive assertion of savings in old saves.
export function closeLocalTextileBudget(s,orders){
 if(cohortHouseholdsEnabled(s)){
  // No city-wide household savings memo; sums reconcile directly from
  // each wallet's payment categories and physical local textile records.
  for(const x of orders??[]){
   const p=aggregateHouseholdPayer(s,x.i),l=s.wards[x.i].localTextile?.last,paid=p.poolLedger?.pending?.spent?.['aggregate textile replacement']??0;
   const memo=s.wards[x.i].localTextile?.cohortFunding;
   if(l?.week!==s.week||paid!==l.paid||paid>x.budget||!whole(p.cash)||memo?.paid!==paid||memo.unspent!==memo.available-paid)throw Error('Ward household textile wallet mismatch');
   // Retained discretionary allocation cannot be larger than real cash
   // after the actual same-week food settlement. Future cash must be earned.
   const cashBacked=Math.min(memo.unspent,p.cash);
   memo.releasedAllocation=memo.unspent-cashBacked;memo.unspent=cashBacked;
  }
  return;
 }
 const r=orders?.[0]?.budgetRecord;if(!r)return;
 if(s.aggregateTextileBudget?.settledWeek===s.week)throw Error('Aggregate household textile budget already settled');
 const paid=s.wards.reduce((n,w)=>{const x=w.localTextile?.last;return n+(x?.week===s.week?x.paid:0);},0);
 if(!Number.isSafeInteger(paid)||paid<0||paid>r.available)throw Error('Aggregate textile receipts breach documented household budget');
 s.aggregateTextileBudget={...r,paid,unspent:r.available-paid,settledWeek:s.week};
}
