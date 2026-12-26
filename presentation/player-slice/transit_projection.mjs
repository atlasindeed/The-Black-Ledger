// Daybook projections: actual local observed vacancies/proposals and own records.
// Never enumerate other workers' private proposals or display an employer's budget.
import { prepareTransitExit, TRANSIT_EXIT_COMMANDS } from '../../reboot/employment-exit.mjs';
import { prepareTransitWage, TRANSIT_WAGE_COMMANDS } from '../../reboot/transit-wage.mjs';
import { contractedWage } from '../../reboot/wage-contract.mjs';
import { TRANSIT_BASE_WAGE } from '../../reboot/transit-terms.mjs';
import { localRouteStatus } from '../../reboot/route-status.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const termsFor=t=>t?{rate:t.fullWeek,approvedWeek:t.approvedWeek,effectiveSettlementWeek:t.effectiveSettlementWeek,unit:t.unit}:null;
const exitReceipt=x=>x?{kind:x.kind,route:x.route,week:x.week,unit:x.unit,earnedWages:x.earnedWages}:null;
const applyReceipt=x=>x?{route:x.route,week:x.week,unit:x.unit,rate:x.rate}:null;
const actionQuote=a=>a?{durationUnits:a.units}:null;
function shadow(s,p){const viewer={...p,schedule:p.schedule?{...p.schedule}:undefined},world={...s,people:s.people.slice()};world.people[p.id]=viewer;return {world,viewer};}
export function transitPreparation(s,p,line){
 if(s.gameOver||!alive(p)||s.people[p.id]!==p)return null;
 const {world,viewer}=shadow(s,p),cmd=line.split(' ')[0];
 try{return TRANSIT_EXIT_COMMANDS.has(cmd)?prepareTransitExit(world,viewer,line):TRANSIT_WAGE_COMMANDS.has(cmd)?prepareTransitWage(world,viewer,line):null;}catch{return null;}
}
function recentWages(p){return (p.namedWageEvidence??[]).flatMap(x=>x.sources.filter(q=>q.channel==='omnibus'&&q.paid>0).map(q=>({week:x.week,route:q.employer,paid:q.paid})));}
export function transitEmploymentView(s,p){
 const route=s.transport?.routes[p.transitJob],active=route?.workers?.includes(p.id),own=active?route:null;
 const actions={};
 for(const cmd of ['transitjobs','transitwages','transitresign','transitretire']){
  const a=transitPreparation(s,p,cmd);if(a)actions[cmd]=actionQuote(a);
 }
 let appointment=null;
 if(own){
  const current=contractedWage(own,p.id,s.week+1,TRANSIT_BASE_WAGE),q=own.wageRequests?.[p.id],contract=own.wageContracts?.[p.id],term=contract&&!contract.closedWeek?contract.terms.filter(t=>!t.closedWeek).at(-1):null;
  // Propose the smallest integer above the CURRENT full-week terms; use
  // actual prepare to validate this baseline quote. A custom input is
  // revalidated server-side, not bounded by exposed private revenue.
  const proposed=Math.max(current,contractedWage(own,p.id,s.week+2,TRANSIT_BASE_WAGE))+1;
  const a=transitPreparation(s,p,'transitwagerequest '+proposed);
  if(a)actions.transitwagerequest={...actionQuote(a),suggestedRate:proposed};
  appointment={route:own.id,name:own.name,rate:current,contract:termsFor(term),ownProposal:q?.worker===p.id?{rate:q.rate,week:q.week,status:q.status,decidedUnit:q.decidedUnit??null}:null};
 }
 const vacancies=[];
 for(const n of Object.values(p.knownTransitJobs??{})){
  if(n.week!==s.week||n.ward!==p.locationWard)continue;
  const r=s.transport?.routes[n.route];if(!r)continue;
  const a=transitPreparation(s,p,'transitapply '+n.route);
  vacancies.push({route:n.route,name:r.name,week:n.week,rate:n.rate,action:actionQuote(a)});
 }
 const proposals=[];
 for(const n of Object.values(p.knownTransitWageRequests??{})){
  if(n.week!==s.week||n.ward!==p.locationWard)continue;
  const r=s.transport?.routes[n.route];if(!r||r.owner!==p.id)continue;
  const approve=transitPreparation(s,p,'transitwageapprove '+n.route+' '+n.worker),refuse=transitPreparation(s,p,'transitwagerefuse '+n.route+' '+n.worker);
  // An acquired proposal that has become unavailable is only a dated
  // remembered notice, not a new observation of the private live record.
  proposals.push({route:n.route,name:r.name,worker:n.worker,rate:n.rate,week:n.week,actions:{...(approve?{transitwageapprove:actionQuote(approve)}:{}),...(refuse?{transitwagerefuse:actionQuote(refuse)}:{})}});
 }
 const last=p.lastTransitWageDecision;
 const receipt=last?{status:last.status,week:last.week,unit:last.unit,...(last.route!=null?{route:last.route}:{}),...(last.rate!=null?{rate:last.rate}:{}),...(last.worker!=null?{worker:last.worker}:{}),...(last.terms?{terms:termsFor(last.terms)}:{})}:null;
 let service=null;
 if(!s.gameOver&&alive(p)&&s.people[p.id]===p){const {world,viewer}=shadow(s,p);service=localRouteStatus(world,viewer);}
 return {appointment,actions,vacancies,proposals,wages:recentWages(p),receipt,application:applyReceipt(p.transitApplication),exit:exitReceipt(p.transitExit),service};
}
