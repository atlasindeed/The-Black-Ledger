// Cooperative cash-flow witness. The ward wallet already exists; these
// statements do not create, transfer, or reserve any additional funds.
const columns=['inputCosts','exportReceipts','domesticReceipts','namedPayroll','aggregatePayroll','outsideSettlementChange','netOperatingCash'];
export function settleWardFinance(w,week,{opening,inputCosts,exportReceipts,namedPayroll,aggregatePayroll,rawLots,exportedLots,openingTextiles,domesticLots=0,domesticReceipts=0,domesticAllotments,domesticUnitRemainder,earnedDutyPayroll=0,earnedDutyBudgetApplied=0}){
 const previous=w.finance,closing=w.cash,netOperatingCash=exportReceipts+domesticReceipts-inputCosts-namedPayroll-aggregatePayroll-earnedDutyPayroll;
 if(!Number.isSafeInteger(earnedDutyPayroll)||earnedDutyPayroll<0||!Number.isSafeInteger(earnedDutyBudgetApplied)||earnedDutyBudgetApplied<0||earnedDutyBudgetApplied>earnedDutyPayroll)throw Error('Invalid earned duty finance');
 const outsideSettlementChange=previous?opening-previous.last.closing:0;
 const closingTextiles=w.stock.textiles||0;
 if(closing!==opening+netOperatingCash||closingTextiles!==openingTextiles+rawLots-exportedLots-domesticLots)throw Error('Cooperative settlement does not reconcile: '+w.name);
 const row={week,opening,closing,inputCosts,exportReceipts,domesticReceipts,namedPayroll,aggregatePayroll,netOperatingCash,outsideSettlementChange,rawLots,exportedLots,domesticLots,openingTextiles,closingTextiles,...(earnedDutyPayroll?{earnedDutyPayroll,earnedDutyBudgetApplied}:{}),...(domesticAllotments===undefined?{}:{domesticAllotments,domesticUnitRemainder})};
 const totals=previous?.totals??Object.fromEntries(columns.map(k=>[k,0]));
 for(const k of columns)totals[k]=(totals[k]||0)+row[k];
 if(earnedDutyPayroll)totals.earnedDutyPayroll=(totals.earnedDutyPayroll||0)+earnedDutyPayroll;
 w.finance={firstWeek:previous?.firstWeek??week,firstOpening:previous?.firstOpening??opening,settlements:(previous?.settlements??0)+1,totals,last:row};
 if(w.finance.firstOpening+totals.netOperatingCash+totals.outsideSettlementChange!==closing)throw Error('Cooperative reserve does not reconcile: '+w.name);
 return row;
}
