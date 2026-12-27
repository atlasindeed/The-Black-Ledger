import {TRANSIT_RESTART_COMMANDS,prepareTransitRestart,finishTransitRestart} from './transit-restart.mjs';
import {TRANSIT_EXPANSION_COMMANDS,prepareTransitExpansion,finishTransitExpansion} from './transit-expansion.mjs';
import {TRANSIT_BASE_WAGE,TRANSIT_CASH_RESERVE} from './transit-terms.mjs';
// Ordinary route employee proposal and existing private controlling-owner
// approval/refusal. Public salary authority needs a separate actual mandate.
import {actionUnits,clockUnits,forced,isOccupied} from './action-time.mjs';import {event} from './actor-records.mjs';import {contractedWage,wageOfferBudget,recordAgreedWage} from './wage-contract.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
export const TRANSIT_WAGE_COMMANDS=new Set([...TRANSIT_EXPANSION_COMMANDS,...TRANSIT_RESTART_COMMANDS,'transitwages','transitwagerequest','transitwageapprove','transitwagerefuse']);
const local=(p,r)=>r?.wards.includes(p.locationWard),row=(s,p,r)=>p.namedWageEvidence?.filter(x=>x.week>=s.week-4&&x.week<=s.week).flatMap(x=>x.sources.filter(q=>q.channel==='omnibus'&&q.employer===r.id&&q.paid>0).map(q=>({...q,week:x.week}))).at(-1);
export function routeWageBudget(s,r,worker,rate){
 const effective=s.week+2,plannedPayroll=r.workers.reduce((n,id)=>n+(id===worker?rate:contractedWage(r,id,effective,TRANSIT_BASE_WAGE)),0),unpaidClaims=(r.formerWageClaims||[]).reduce((n,c)=>n+c.amount-c.paid,0);
 return wageOfferBudget({receipts:r.lastRevenue||0,reserve:TRANSIT_CASH_RESERVE,cash:r.cash,unpaidClaims,plannedPayroll});
}
function proposal(s,p,r,rate){
 if(r.restartTrial?.status==='active'&&r.restartTrial.worker===p.id)throw Error('Use the agreed fixed restart trial wage or voluntary exit until its term ends.');
 const last=row(s,p,r),alt=p.knownWardJobs?.[p.homeWard],current=contractedWage(r,p.id,s.week+2,TRANSIT_BASE_WAGE),existing=r.wageRequests?.[p.id];
 if(!last||!Number.isSafeInteger(rate)||rate<=current||rate>Math.max(current,r.lastRevenue||0)||existing?.week===s.week||r.wageContracts?.[p.id]?.terms.some(t=>t.approvedWeek===s.week))throw Error('Need a real recently paid appointment, proposed higher rate, and a new review period.');
 return {worker:p.id,route:r.id,rate,current,week:s.week,ward:p.locationWard,lastPay:{week:last.week,paid:last.paid},alternative:alt?.week===s.week&&p.age<65?{ward:alt.ward,rate:alt.rate,week:alt.week}:null};
}
export function prepareTransitWage(s,p,line){const [action,a,b,extra]=line.trim().split(/\s+/),now=clockUnits(s);if(!TRANSIT_WAGE_COMMANDS.has(action)||extra||!alive(p)||s.people[p.id]!==p||p.age<18||p.restrictedUntil>now||forced(p)||isOccupied(p,now))throw Error('Need an available adult for the actual local wage decision.');
 if(TRANSIT_RESTART_COMMANDS.has(action))return prepareTransitRestart(s,p,action,a,b);
 if(TRANSIT_EXPANSION_COMMANDS.has(action))return prepareTransitExpansion(s,p,action,a,b);
 if(action==='transitwages'){if(a||b||!s.transport.routes.some(r=>local(p,r)))throw Error('Visit an actual route stop.');return {action,ward:p.locationWard,week:s.week,units:actionUnits(action)};}
 if(action==='transitwagerequest'){const r=s.transport?.routes[p.transitJob];if(!/^\d+$/.test(a||'')||b||!r?.workers.includes(p.id)||!local(p,r))throw Error('Need a current route appointment at an actual stop.');const q=proposal(s,p,r,Number(a));return {action,...q,units:actionUnits(action)};}
 if(!/^\d+$/.test(a||'')||!/^\d+$/.test(b||''))throw Error('Choose route and worker from an actual current wage proposal.');const r=s.transport?.routes[Number(a)],id=Number(b),q=r?.wageRequests?.[id],notice=p.knownTransitWageRequests?.[r?.id+':'+id];
 if(!r||r.owner!==p.id||!(r.shares?.[p.id]>0)||!local(p,r)||q?.week!==s.week||q.status!=='requested'||notice?.week!==s.week||notice.rate!==q.rate||notice.ward!==p.locationWard||q.ward!==p.locationWard||!r.workers.includes(id)||s.people[id]?.transitJob!==r.id)throw Error('Need the actual private controlling owner at the local current proposal.');
 const budget=routeWageBudget(s,r,id,q.rate);if(action==='transitwageapprove'&&!budget.affordable)throw Error('Actual previous fares and remaining cash cannot support this proposed wage.');return {action,route:r.id,worker:id,rate:q.rate,week:q.week,ward:q.ward,owner:p.id,units:actionUnits(action)};
}
export function finishTransitWage(s,p,a){const r=s.transport?.routes[a.route],now=clockUnits(s);if(!TRANSIT_WAGE_COMMANDS.has(a.action)||!alive(p)||p.schedule?.current!==a||a.until!==now||a.until-a.start!==actionUnits(a)||p.locationWard!==a.ward||s.week!==a.week||(a.action!=='transitwages'&&!local(p,r)))return null;let outcome;
 if(TRANSIT_RESTART_COMMANDS.has(a.action))return finishTransitRestart(s,p,a);
 if(TRANSIT_EXPANSION_COMMANDS.has(a.action))return finishTransitExpansion(s,p,a);
 if(a.action==='transitwages'){
  if(!s.transport.routes.some(x=>local(p,x)))return null;const notices=[];for(const route of s.transport.routes.filter(x=>x.owner===p.id&&local(p,x))){for(const q of Object.values(route.wageRequests||{})){if(q.week!==s.week||q.ward!==a.ward||q.status!=='requested')continue;const n={route:route.id,worker:q.worker,rate:q.rate,week:q.week,ward:q.ward};(p.knownTransitWageRequests??={})[route.id+':'+q.worker]=n;notices.push(n);}}
  const ownRoute=s.transport.routes[p.transitJob],own=ownRoute?{route:ownRoute.id,currentRate:contractedWage(ownRoute,p.id,s.week+1,TRANSIT_BASE_WAGE),terms:ownRoute.wageContracts?.[p.id]?.terms.at(-1)??null}:null;outcome={status:'observed',week:s.week,ward:a.ward,unit:now,notices,own};p.lastTransitWageDecision=structuredClone(outcome);return outcome;
 }
 if(a.action==='transitwagerequest'){
  if(p.transitJob!==r.id||!r.workers.includes(p.id))return null;let q;try{q=proposal(s,p,r,a.rate);}catch{return null;}
  outcome={...q,status:'requested',unit:now,...(a.transitDecision?{autonomous:a.transitDecision}:{})};(r.wageRequests??={})[p.id]=outcome;event(s,p.name+' requested changed terms of ordinary route employment','omnibus wage request',[p.id],outcome);
 }else{const q=r.wageRequests?.[a.worker];if(r.owner!==p.id||!(r.shares?.[p.id]>0)||q?.status!=='requested'||q.week!==s.week||q.rate!==a.rate||q.ward!==p.locationWard||!r.workers.includes(a.worker)||s.people[a.worker]?.transitJob!==r.id)return null;
  const budget=routeWageBudget(s,r,a.worker,a.rate);if(a.action==='transitwageapprove'&&!budget.affordable)return null;
  q.status=a.action==='transitwageapprove'?'approved':'refused';q.decidedBy=p.id;q.decidedUnit=now;
  const terms=q.status==='approved'?recordAgreedWage(r,a.worker,{fullWeek:q.rate,approvedWeek:s.week,unit:now,owner:p.id,effectiveSettlementWeek:s.week+2,budget,proposal:{...q}}):null;
  if(terms)r.voluntaryHiring=true;
  outcome={route:r.id,worker:a.worker,owner:p.id,rate:q.rate,status:q.status,week:s.week,unit:now,budget,terms,...(a.transitDecision?{autonomous:a.transitDecision}:{})};event(s,p.name+' '+q.status+' a voluntary route wage proposal','omnibus wage decision',[p.id,a.worker],outcome);
 }
 p.lastTransitWageDecision=structuredClone(outcome);return outcome;
}
