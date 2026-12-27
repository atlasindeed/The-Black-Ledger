// Optional named fiscal review of the existing rent appropriation mechanism.
// Current actual records only. No new tax base or spending power.
import {publicPayrollReserve} from './civic.mjs';
import {clockUnits} from './action-time.mjs';
export const MUNICIPAL_RENT_BUDGET='municipal-rent-budget';
export const MUNICIPAL_RENT_TERM=26;
export const municipalBudgetCharter=s=>s.civicPolicyCharter===true&&s.municipalBudgetCharter===true;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const sum=(r,filter=()=>true)=>Object.entries(r??{}).filter(([k])=>filter(k)).reduce((n,[,v])=>n+v,0);
const nonrecurring=k=>['municipal loan receipt','omnibus title transfer','historical productive land right','municipal productive land right'].includes(k)||k.includes('capital');
export function municipalBudgetEvidence(s){
 const g=s.government,l=g.poolLedger,t=s.town.poolLedger,p=g.publicSalaryLiability;
 if(!l?.last||!t?.last||l.last.week!==t.last.week||l.firstWeek!==t.firstWeek||!whole(l.periods)||!l.periods)return null;
 const received=sum(l.received),spent=sum(l.spent),salaryPaid=sum(l.spent,k=>k.startsWith('public salary:')),nonSalarySpent=spent-salaryPaid;
 if(l.firstCash+received-spent!==l.last.closing||t.firstCash+sum(t.received)-sum(t.spent)!==t.last.closing)return null;
 const comparable=!!p&&p.firstWeek===l.firstWeek&&p.lastWeek===l.last.week&&p.paid===salaryPaid&&p.earned===p.paid+p.outstanding;
 const ordinaryReceipts=sum(l.received,k=>!nonrecurring(k)),eligibleRent=t.received.rent??0;
 const serviceBurden=nonSalarySpent+(comparable?p.earned:salaryPaid),reserve=publicPayrollReserve(s);
 const deficit=serviceBurden-ordinaryReceipts;
 return {firstWeek:l.firstWeek,throughWeek:l.last.week,periods:l.periods,recordedTreasury:l.last.closing,reserve,loans:g.loans,ordinaryReceipts,recordedNonrecurringReceipts:received-ordinaryReceipts,courtReceipts:l.received['court receipts']??0,municipalTaxes:l.received['municipal tax']??0,salaryPaid,earnedSalary:comparable?p.earned:null,outstanding:comparable?p.outstanding:null,nonSalarySpent,serviceBurden,deficit,eligibleRent,latestRent:t.last.received.rent??0,comparable,needed:l.last.closing<reserve||comparable&&p.outstanding>0||deficit>0,
  proposedRateNumerator:1,proposedRateDenominator:4,term:MUNICIPAL_RENT_TERM};
}
export function municipalRentBudgetAvailable(s){const p=s.government.rentPolicy;return municipalBudgetCharter(s)&&(!p||p.until<s.week);}
export function municipalRentBudgetProposal(s){const evidence=municipalBudgetEvidence(s);return {kind:MUNICIPAL_RENT_BUDGET,valid:municipalRentBudgetAvailable(s)&&!!evidence?.needed&&evidence.eligibleRent>0,evidence,rateNumerator:1,rateDenominator:4,term:MUNICIPAL_RENT_TERM,source:'actual recorded Town rent receipts only; existing firm charges unchanged'};}
export function approveMunicipalRentBudget(s,c,reviews){
 if(!municipalRentBudgetProposal(s).valid||c?.kind!==MUNICIPAL_RENT_BUDGET||!s.government.civicPolicyDocket?.cases.includes(c)||!['pending','deferred'].includes(c.status))return null;
 const snapshot=municipalRentBudgetProposal(s);
 const approved=reviews.filter(r=>r.caseId===c.id&&r.role==='councilor'&&r.stage==='proposal'&&r.week===s.week&&r.vote==='approve'&&whole(r.start)&&whole(r.unit)&&r.unit-r.start===4&&r.unit<=clockUnits(s)&&c.reviews.includes(r)&&JSON.stringify(r.budget)===JSON.stringify(snapshot)&&r.budget?.kind===MUNICIPAL_RENT_BUDGET&&r.budget.valid&&r.budget.evidence?.needed&&r.budget.evidence.eligibleRent>0&&r.budget.rateNumerator===1&&r.budget.rateDenominator===4&&r.budget.term===MUNICIPAL_RENT_TERM&&s.people[r.actor]?.civicJob==='councilor'&&s.people[r.actor]?.qualifications?.commerce===true).map(r=>r.actor);
 if(new Set(approved).size!==2)return null;
 // Next close covers work already underway before the vote. Skip it;
 // first paid appropriation is from a fully prospective settlement.
 const effective=s.week+2,law={id:'civic-proclamation:'+c.id,caseId:c.id,kind:MUNICIPAL_RENT_BUDGET,approvedBy:approved,decisionWeek:s.week,decisionUnit:clockUnits(s),effectiveWeek:effective,until:effective+MUNICIPAL_RENT_TERM-1,rateNumerator:1,rateDenominator:4,term:MUNICIPAL_RENT_TERM,basis:'one quarter of actual Town rent receipts'};
 s.government.rentPolicy={kind:'municipal rent appropriation',authority:law.id,caseId:c.id,approvedBy:[...approved],since:s.week,effective,until:law.until,rateNumerator:1,rateDenominator:4};
 return law;
}

export function validMunicipalRentBudgetAuthority(s,p){
 const d=s.government.civicPolicyDocket,c=d?.cases.find(x=>x.id===p.caseId),law=d?.proclamations.find(x=>x.id===p.authority);
 if(!c||!law||c.kind!==MUNICIPAL_RENT_BUDGET||c.status!=='approved'||c.proclamation!==law?.id||law.kind!==MUNICIPAL_RENT_BUDGET||law.caseId!==c.id||law.decisionWeek!==c.resolvedWeek||law.decisionUnit!==c.resolvedUnit||p.since!==law.decisionWeek||p.effective!==law.effectiveWeek||p.until!==law.until||law.effectiveWeek!==law.decisionWeek+2||law.until!==law.effectiveWeek+MUNICIPAL_RENT_TERM-1||p.rateNumerator!==1||p.rateDenominator!==4||law.rateNumerator!==1||law.rateDenominator!==4||law.term!==MUNICIPAL_RENT_TERM||!Array.isArray(p.approvedBy)||p.approvedBy.length!==2||new Set(p.approvedBy).size!==2||JSON.stringify(p.approvedBy)!==JSON.stringify(law.approvedBy))return false;
 return p.approvedBy.every(id=>s.people[id]&&c.reviews.some(r=>r.actor===id&&r.caseId===c.id&&r.role==='councilor'&&r.stage==='proposal'&&r.week===law.decisionWeek&&r.vote==='approve'&&whole(r.start)&&whole(r.unit)&&r.unit-r.start===4&&r.unit<=law.decisionUnit&&r.budget?.kind===MUNICIPAL_RENT_BUDGET&&r.budget.valid===true&&r.budget.evidence?.needed===true&&r.budget.evidence.eligibleRent>0&&r.budget.rateNumerator===1&&r.budget.rateDenominator===4&&r.budget.term===MUNICIPAL_RENT_TERM));
}
