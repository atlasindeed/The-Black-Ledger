import {crew,resign} from './careers.mjs';
import {settleStandingPayroll} from './standing-payroll.mjs';
import {clockUnits} from './action-time.mjs';
import {event} from './actor-records.mjs';
export function enableCorporateTitleCustody(s){s.corporateTitleCustodyPolicy=true;return s;}
const enabled=s=>s.corporateTitleCustodyPolicy===true;
const actualUnits=(p,b)=>Math.round((p.schedule?.work?.[b.id]||0)*16);
const stopCrew=(s,b)=>{for(const p of crew(s,b))resign(s,p,'corporate title entered dormant custody');};
function stopFutureWork(s,b){
 for(const p of s.people){const a=p.schedule,c=a?.current;if(c?.action==='work'&&c.firm===b.id){a.lastInterrupted={action:c.action,unit:clockUnits(s),reason:'corporate title entered dormant custody'};delete a.current;a.busyUntil=clockUnits(s);}}
}
// Inactive corporate entity remains the beneficial account. Dissolution is
// not a gratuitous distribution of property to its historical representative.
export function freezeCorporateHoldings(s,g,holdings){
 const branches=holdings.filter(b=>b.corporate);
 if(!enabled(s)||!branches.length)return null;
 const unit=s.clock?clockUnits(s):null;
 const record={week:s.week,unit,treasuryAtClosure:g.cash,corporateBranches:branches.map(b=>b.id)};
 g.corporateCustody=record;
 for(const b of branches){
  const roster=crew(s,b),alreadySettled=!!s.clock&&b.payrollReceipt?.unit===unit,priorWork=roster.map(p=>({person:p.id,recordedWorkUnits:actualUnits(p,b)}));
  const pendingPayroll=!!s.clock&&!alreadySettled&&roster.length>0;
  b.corporateCustody={org:g.id,week:s.week,unit,representative:b.owner,shares:structuredClone(b.shares),cashAtClosure:b.cash,stockAtClosure:structuredClone(b.stock??{}),pendingPayroll,priorWork,...(alreadySettled?{finalPayrollWeek:b.payrollReceipt.week,finalPayrollPaid:b.payrollReceipt.paid}:{})};
  if(b.authority){b.corporateCustody.expiredAuthority=structuredClone(b.authority);delete b.authority;}
  if(b.plan){b.corporateCustody.expiredPlan=structuredClone(b.plan);delete b.plan;}
  if(b.deputy!=null){b.corporateCustody.formerDeputy=b.deputy;b.deputy=null;}
  b.closed=4;b.sales=0;b.closureReason='organization dissolved; corporate title retained';
  stopFutureWork(s,b);
  if(!pendingPayroll)stopCrew(s,b);
  event(s,b.name+' entered dormant corporate custody','corporate custody',[b.owner],{firm:b.id,org:g.id,pendingPayroll,cash:b.cash});
 }
 return record;
}
// Mid-period dissolution suspends new work immediately but retains standing
// appointments until the existing weekly wage settlement; no other business
// activity or automatic successor transfer takes place.
export function settleCorporateCustody(s,b){
 const r=b.corporateCustody;if(!r)return false;
 b.sales=0;
 if(r.pendingPayroll){
  const roster=crew(s,b),ids=new Set(roster.map(p=>p.id));
  const unresolved=r.priorWork.filter(x=>x.recordedWorkUnits>0&&!ids.has(x.person));
  settleStandingPayroll(s,b,roster);
  r.pendingPayroll=false;r.finalPayrollWeek=s.week;r.finalPayrollPaid=b.payrollReceipt.paid;
  if(unresolved.length)r.unresolvedPriorWork=unresolved;
  stopCrew(s,b);
 }
 return true;
}

export function verifyCorporateCustody(s){
 for(const g of (s.orgs??[]).filter(g=>g?.corporateCustody)){const r=g.corporateCustody;if(g.active||g.leader!=null||new Set(r.corporateBranches).size!==r.corporateBranches.length)throw Error('Invalid dormant organization account');for(const id of r.corporateBranches){const b=s.firms[id],c=b?.corporateCustody;if(!c||c.org!==g.id||b.org!==g.id||!b.corporate||!b.closed||b.owner!==c.representative||b.authority||b.plan||b.deputy!=null||JSON.stringify(b.shares)!==JSON.stringify(c.shares)||!c.pendingPayroll&&crew(s,b).length)throw Error('Invalid dormant corporate title');}}
 for(const b of s.firms??[])if(b.corporateCustody&&!s.orgs[b.org]?.corporateCustody?.corporateBranches.includes(b.id))throw Error('Unregistered dormant corporate branch');
 return true;
}
