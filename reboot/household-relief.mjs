// Local, bounded evidence of genuinely unfunded named household provision.
// Older saves begin measuring at their first actual completed week.
import {pay} from './market.mjs';
import {event} from './actor-records.mjs';
import {savingsBalance} from './savings.mjs';
import {visitDesk} from './public-desk.mjs';
import {clockUnits} from './action-time.mjs';
const alive=p=>!!p&&!p.dead&&!p.departed;
const WINDOW=4, MIN_MISSED=3, PORTION_COST=4, MEANS_LIMIT=24;
const liquid=(s,p)=>p.cash+savingsBalance(s,p);
const localResident=(s,p)=>alive(p)&&Number.isSafeInteger(p.homeWard)&&!!s.wards[p.homeWard];
const localKin=(s,p,q)=>localResident(s,p)&&localResident(s,q)&&p.homeWard===q.homeWard;
function guardCandidates(s,p){
 if(p.age>=18)return [];
 const ids=[p.residence?.kind==='family'?p.residence.host:null,...(p.parents||[])].filter(id=>id!=null);
 return [...new Set(ids)].map(id=>s.people[id]).filter(q=>q?.age>=18&&localKin(s,p,q));
}
function householdMeans(s,p){
 if(p.age<18)return liquid(s,p)+guardCandidates(s,p).reduce((n,q)=>n+liquid(s,q),0);
 const mate=s.people[p.partner];return liquid(s,p)+(localKin(s,p,mate)?liquid(s,mate):0);
}
function needObservation(s,p){
 const v=p.wardProvision,current=v?.week===s.week;
 if(current&&v.fulfilled)return null;
 if(!current&&(!p.rep||!p.hungry))return null;
 if(current&&v.fulfilled!==false)return null;
 if(!p.hungry||(p.foodStock||0)>0||householdMeans(s,p)>=PORTION_COST)return null;
 return {week:s.week,ward:p.homeWard,source:current?'failed household provision':'recorded detailed hunger',payer:current?v.payer:p.id};
}
export function observeHouseholdNeed(s){
 if(!s.clock||!s.government)return;
 for(const p of s.people){
  if(!localResident(s,p)){if(p.householdNeed)delete p.householdNeed;continue;}
  const recent=(p.householdNeed||[]).filter(x=>x.week>s.week-WINDOW&&x.week<s.week);
  const observation=needObservation(s,p);if(observation)recent.push(observation);
  if(recent.length)p.householdNeed=recent;else delete p.householdNeed;
 }
}
function claimant(s,p){
 if(p.age>=18)return p;
 const guardians=guardCandidates(s,p);
 return guardians.find(q=>p.residence?.host===q.id)??guardians.find(q=>p.wardProvision?.payer===q.id)??guardians[0]??null;
}
const persistent=(s,p)=>p.householdNeed?.filter(x=>x.week>s.week-WINDOW&&x.week<=s.week&&x.ward===p.homeWard).length>=MIN_MISSED&&p.householdNeed.some(x=>x.week===s.week);
export function targetedReliefClaims(s){
 const grouped=new Map();
 for(const p of s.people){
  if(!localResident(s,p)||!persistent(s,p)||!needObservation(s,p))continue;
  const q=claimant(s,p);if(!q||q.age<18||!localKin(s,p,q)||liquid(s,q)>=PORTION_COST||householdMeans(s,q)>=PORTION_COST)continue;
  const mate=s.people[q.partner],group=localKin(s,q,mate)&&mate.age>=18?Math.min(q.id,mate.id):q.id;
  const rec=grouped.get(group)??{recipient:q.id,ward:q.homeWard,people:[],misses:0,observations:[]};
  const observed=p.householdNeed.filter(x=>x.week>s.week-WINDOW&&x.week<=s.week&&x.ward===p.homeWard);
  rec.people.push(p.id);rec.misses+=observed.length;rec.observations.push({person:p.id,weeks:observed.map(x=>x.week)});grouped.set(group,rec);
 }
 return [...grouped.values()].sort((a,b)=>b.misses-a.misses||liquid(s,s.people[a.recipient])-liquid(s,s.people[b.recipient])||a.recipient-b.recipient);
}
export function targetedReliefLimit(s,claim){
 const q=s.people[claim.recipient];if(q.lastHouseholdRelief?.week===s.week||householdMeans(s,q)>=PORTION_COST)return 0;
 return Math.max(0,Math.min(MEANS_LIMIT-householdMeans(s,q),PORTION_COST*claim.misses));
}
export function settleTargetedRelief(s,budget,allocations=null){
 if(!Number.isSafeInteger(budget)||budget<0||budget>s.government.cash)throw Error('Invalid household relief appropriation');
 const claims=targetedReliefClaims(s);
 const requested=new Map();
 if(allocations!==null){
  if(!Array.isArray(allocations))throw Error("Invalid relief allocation");
  let total=0;for(const row of allocations){const claim=claims.find(c=>c.recipient===row?.recipient);if(!claim||requested.has(row.recipient)||!Number.isSafeInteger(row.amount)||row.amount<1||row.amount>targetedReliefLimit(s,claim))throw Error("Invalid relief allocation");requested.set(row.recipient,row.amount);total+=row.amount;}
  if(total>budget)throw Error("Relief budget exceeded");
 }
 const receipts=[];
 for(const claim of claims){
  if(allocations!==null&&!requested.has(claim.recipient))continue;
  const q=s.people[claim.recipient];if(q.lastHouseholdRelief?.week===s.week||householdMeans(s,q)>=PORTION_COST)continue;
  const grant=Math.min(targetedReliefLimit(s,claim),budget,allocations===null?Infinity:requested.get(claim.recipient));
  if(grant<=0)break;
  pay(s.government,q,grant,'household relief');budget-=grant;
  s.government.relief=(s.government.relief||0)+grant;
  s.government.targetedRelief=(s.government.targetedRelief||0)+grant;
  const row={week:s.week,amount:grant,...claim,reason:'documented persistent unfunded household provision',type:'targeted'};
  q.lastHouseholdRelief=row;receipts.push(row);
  event(s,'Council funded documented persistent household need','household relief',[q.id,...claim.people.filter(id=>id!==q.id)],row);
 }
 return {receipts,remaining:budget};
}
// The actual staffed desk documents a request for the same quarterly review.
// It does not accelerate payment, waive the means test or guarantee aid.
export function requestHouseholdRelief(s,p,advance){
 const claim=targetedReliefClaims(s).find(x=>x.recipient===p.id);
 if(!claim||p.lastHouseholdReliefRequest?.week===s.week)throw Error('No documented current household need eligible for review');
 const clerk=visitDesk(s,p,advance);
 const receipt={week:s.week,unit:clockUnits(s),clerk:clerk.id,ward:0,recipient:p.id,people:[...claim.people],status:'submitted for quarterly review'};
 p.lastHouseholdReliefRequest=receipt;
 event(s,p.name+' submitted a household relief request','household relief request',[p.id,clerk.id],receipt);
 return receipt;
}
export function recordHouseholdReliefReview(s){
 const rows=s.events.filter(e=>e[0]===s.week&&e[2].kind==='household relief');
 for(const p of s.people){
  const r=p.lastHouseholdReliefRequest;if(r?.status!=='submitted for quarterly review')continue;
  const award=rows.find(e=>e[2].actors?.[0]===p.id);
  r.reviewedWeek=s.week;r.status=award?'reviewed and paid':'reviewed without award';r.paid=award?.[2].amount??0;
 }
}
