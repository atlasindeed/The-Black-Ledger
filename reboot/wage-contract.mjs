// Shared definition of per-worker full-week wage terms. No employment, money
// or attendance is created here; actual employers consume the accepted rate.
const valid=n=>Number.isSafeInteger(n)&&n>=0;
export function contractedWage(employer,worker,settlementWeek,fallback){
 const row=employer.wageContracts?.[worker];if(!row||row.closedWeek)return fallback;
 const accepted=row.terms.filter(t=>!t.closedWeek&&t.effectiveSettlementWeek<=settlementWeek).at(-1);return accepted?.fullWeek??fallback;
}
export function activeWageContract(employer,worker,settlementWeek){const row=employer.wageContracts?.[worker];return !!row&&!row.closedWeek&&row.terms.some(t=>!t.closedWeek&&t.effectiveSettlementWeek<=settlementWeek);}
export function wageOfferBudget({receipts,reserve,cash,unpaidClaims=0,otherCosts=0,plannedPayroll}){
 if(![receipts,reserve,cash,unpaidClaims,otherCosts,plannedPayroll].every(valid))throw Error('Invalid real wage-contract budget');
 return {affordable:plannedPayroll+otherCosts<=receipts&&plannedPayroll+unpaidClaims+reserve<=cash,receipts,reserve,cash,unpaidClaims,otherCosts,plannedPayroll,operatingResidual:receipts-plannedPayroll-otherCosts};
}
export function recordAgreedWage(employer,worker,{fullWeek,approvedWeek,unit,owner,effectiveSettlementWeek,budget,proposal}){
 if(!valid(fullWeek)||!fullWeek||!valid(approvedWeek)||!valid(unit)||effectiveSettlementWeek!==approvedWeek+2||!budget.affordable||proposal?.rate!==fullWeek||proposal?.worker!==worker)throw Error('Invalid actual accepted wage terms');
 const records=employer.wageContracts??={},old=records[worker];if(old?.terms.some(t=>t.approvedWeek===approvedWeek))throw Error('Duplicate wage agreement');
 const row=old??{terms:[]};delete row.closedWeek;row.terms.push({fullWeek,approvedWeek,unit,owner,effectiveSettlementWeek,budget,proposal});records[worker]=row;return row.terms.at(-1);
}
export function closeWageContract(employer,worker,week){const r=employer.wageContracts?.[worker];if(r&&!r.closedWeek){r.closedWeek=week;for(const t of r.terms)if(!t.closedWeek)t.closedWeek=week;}}
