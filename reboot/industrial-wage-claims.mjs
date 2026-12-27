import {WORK_DAYS_PER_WEEK,clockUnits} from './action-time.mjs';
import {pay} from './market.mjs';
import {payNamedWage} from './named-income.mjs';
import {eligibleRelation} from './estate-evidence.mjs';
const FULL_WEEK=WORK_DAYS_PER_WEEK*32;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const alive=p=>p&&!p.dead&&!p.departed;
// Same full-week rate used by ordinary industrial payroll. The chain is the
// actual employer's wage source; no guessed rate from a generic occupation.
export const industryPayrollRate=c=>c.wageRate??(c.localRetail?6:2);
export function industrialWageForUnits(rate,units){if(!valid(rate)||!valid(units))throw Error('Invalid actual industrial wage units');return Math.floor(rate*Math.min(FULL_WEEK,units)/FULL_WEEK);}
export function closedIndustrialWork(f,id,week){
 const rows=(f.formerWageClaims||[]).filter(x=>x.person===id&&x.earnedWeek===week);
 return {units:Math.max(0,...rows.map(x=>x.cumulativeWorkUnits)),amount:rows.reduce((n,x)=>n+x.amount,0),rows};
}
export function industrialEarnedExitPreview(s,p,f){
 if(s.industrialEarnedExit!==true||!s.clock||!alive(p)||s.people[p.id]!==p||!f||f.outside||f.construction||f.outlet||f.workshop||f.closed||p.industryJob!==f.id||!f.workers.includes(p.id))return null;
 const chain=s.industry.chains.find(c=>c.id===f.chain&&c.facilities.includes(f.id));
 // Conditional direct sources, workshop/outlet payroll, construction and
 // assigned forward-order work have different existing obligations. Keep
 // their accrued-work exit guard until their actual terms can be unified.
 if(!chain||chain.directSource||s.industry.forwardOrders?.some(o=>o.status==='reserved'&&o.worker===p.id&&o.processor===f.id))return null;
 const work=p.schedule?.work?.['industry:'+f.id]||0,units=work*16,rate=industryPayrollRate(chain);
 if(!valid(units)||units<=0||!valid(rate)||rate<=0)return null;
 const cumulativeWorkUnits=Math.min(FULL_WEEK,units),prior=closedIndustrialWork(f,p.id,s.week),amount=industrialWageForUnits(rate,cumulativeWorkUnits)-prior.amount;
 if(cumulativeWorkUnits<prior.units||!valid(amount))throw Error('Industrial earned wage claim does not reconcile');
 return {person:p.id,facility:f.id,chain:chain.id,earnedWeek:s.week,dueWeek:s.week+1,rate,workUnits:cumulativeWorkUnits-prior.units,cumulativeWorkUnits,amount,paid:0};
}
export function recordIndustrialEarnedExit(s,p,f,activity){
 if(p.schedule?.current!==activity||activity.action!=='industryresign'||activity.until!==clockUnits(s))return null;
 const claim=industrialEarnedExitPreview(s,p,f);if(!claim)return null;
 const rows=f.formerWageClaims??=[];const exitUnit=clockUnits(s);
 if(rows.some(x=>x.person===p.id&&x.earnedWeek===s.week&&x.exitUnit===exitUnit))throw Error('Duplicate industrial earned wage claim');
 claim.exitUnit=exitUnit;claim.payments=[];rows.push(claim);return claim;
}
function recipient(s,id){
 const p=s.people[id];if(alive(p))return {person:p,kind:'worker'};
 if(!p?.dead)return null;
 const estate=s.estateRegistry?.filter(e=>e.subject?.id===id).at(-1),heirId=estate?.settlement?.recipient;
 const candidate=estate?.candidates?.find(q=>q.id===heirId),heir=s.people[heirId];
 // Use only a recorded eligible legal recipient. No arbitrary fallback or
 // invented custody; unresolved obligations remain on the actual employer.
 if(candidate&&alive(heir)&&eligibleRelation(estate,candidate))return {person:heir,kind:'estate',estate:estate.id};
 return null;
}
function verifyClaims(f,c){
 const seen=new Set(),periods=new Map();
 for(const row of f.formerWageClaims){
  const key=[row.person,row.earnedWeek].join(':'),exit=[key,row.exitUnit].join(':'),prior=periods.get(key)??{units:0,amount:0,rate:row.rate};
  if(![row.person,row.amount,row.paid,row.dueWeek,row.earnedWeek,row.exitUnit,row.workUnits,row.cumulativeWorkUnits,row.rate].every(valid)||row.paid>row.amount||row.dueWeek!==row.earnedWeek+1||row.facility!==f.id||row.chain!==c.id||seen.has(exit)||row.rate!==prior.rate||row.cumulativeWorkUnits>FULL_WEEK||row.cumulativeWorkUnits-prior.units!==row.workUnits||industrialWageForUnits(row.rate,row.cumulativeWorkUnits)-prior.amount!==row.amount||!Array.isArray(row.payments)||row.payments.some(x=>![x.week,x.unit,x.amount,x.recipient].every(valid)||x.amount===0||x.week<row.dueWeek||!['worker','estate'].includes(x.kind))||row.payments.reduce((n,x)=>n+x.amount,0)!==row.paid)throw Error('Invalid industrial former wage ledger');
  seen.add(exit);periods.set(key,{units:row.cumulativeWorkUnits,amount:prior.amount+row.amount,rate:row.rate});
 }
}
export function settleIndustrialFormerClaims(s,f,c){
 if(!f.formerWageClaims?.length)return 0;verifyClaims(f,c);let total=0;
 for(const row of f.formerWageClaims){
  if(row.dueWeek>s.week||row.paid===row.amount)continue;
  if(!valid(f.cash))throw Error('Invalid industrial employer cash');
  const to=recipient(s,row.person),amount=Math.min(f.cash,row.amount-row.paid);if(!to||!amount)continue;
  if(to.kind==='worker')payNamedWage(s,f,to.person,amount,'industrial former payroll','industrial',f.id);
  else pay(f,to.person,amount,'industrial former wage estate');
  row.paid+=amount;row.payments.push({week:s.week,unit:clockUnits(s),amount,recipient:to.person.id,kind:to.kind,...(to.estate?{estate:to.estate}:{})});total+=amount;
 }
 c.wages+=total;return total;
}
