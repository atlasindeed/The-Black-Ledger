// Ordinary local wage bargaining, explicitly enabled for authored trials.
// A worker uses their own recent wage, household hardship and known costs.
// A private controlling owner may read a local public notice and decide
// using their own books. Both choices execute existing timed commands.
import {actionUnits,budget,clockUnits,timeOf,isOccupied} from './action-time.mjs';
import {homeWard} from './mobility.mjs';
import {disposition} from './disposition.mjs';
import {prepareTransitWage,routeWageBudget} from './transit-wage.mjs';
import {transitFullWage} from './employment-exit.mjs';
import {STAPLE_RETAIL_PRICE} from './industry-production-terms.mjs';
const active=(s,p)=>p&&p.id!==s.playerId&&!p.dead&&!p.departed&&!p.sick&&p.age>=18&&!(p.restrictedUntil>clockUnits(s))&&!isOccupied(p,clockUnits(s));
const ownRecentPay=(s,p,r)=>p.namedWageEvidence?.filter(x=>x.week>=s.week-1&&x.week<=s.week).flatMap(x=>x.sources.filter(q=>q.channel==='omnibus'&&q.employer===r.id&&q.paid>0).map(q=>({week:x.week,paid:q.paid}))).at(-1);
function prepared(s,p,line,witness,coarse=false){
 const original=p.schedule;
 try{const a=prepareTransitWage(s,p,line);return {...a,transitDecision:{...witness,mode:coarse?'coarse':'detailed',source:'actual local ordinary wage notice',unit:clockUnits(s),temporarySchedule:coarse&&!original}};}
 catch{if(!original)delete p.schedule;return null;}
}
function request(s,p,coarse){
 const r=s.transport?.routes[p.transitJob];
 if(!r?.workers.includes(p.id)||!r.wards.includes(p.locationWard)||!p.hungry)return null;
 const ownPay=ownRecentPay(s,p,r),current=transitFullWage(r,p,s.week+2),prev=r.wageRequests?.[p.id];
 if(!ownPay||ownPay.paid>=STAPLE_RETAIL_PRICE||current>=STAPLE_RETAIL_PRICE||prev?.week===s.week||prev?.week>=s.week-4&&prev.status!=='approved')return null;
 // A bounded demand based on the character's actual basic household need,
 // not employer cash or an unobserved vacancy. Past personally paid fares
 // are included at most once; this is requested terms, never assured wages.
 const fare=p.lastCommute?.week>=s.week-1&&p.lastCommute.week<=s.week?p.lastCommute.paid||0:0;
 const rate=STAPLE_RETAIL_PRICE+fare;
 const d=disposition(p);if(!(d.traits.sloth<.8||d.virtue==='diligence'))return null;
 return prepared(s,p,'transitwagerequest '+rate,{kind:'employee request',ownPay,current,requested:rate,hungry:true,knownFare:fare,sloth:d.traits.sloth},coarse);
}
function ownerDecision(s,p,coarse){
 for(const r of s.transport?.routes||[]){
  if(r.owner!==p.id||!(r.shares?.[p.id]>0)||!r.wards.includes(p.locationWard))continue;
  // Presence of a current public notice is observable at the actual stop.
  // Terms may only be used after the timed examination has completed.
  const local=Object.values(r.wageRequests||{}).filter(q=>q.week===s.week&&q.status==='requested'&&q.ward===p.locationWard);
  if(!local.length)continue;
  const unread=local.find(q=>{const n=p.knownTransitWageRequests?.[r.id+':'+q.worker];return n?.week!==s.week||n.ward!==p.locationWard;});
  if(unread)return prepared(s,p,'transitwages',{kind:'owner observation',route:r.id,ward:p.locationWard},coarse);
  for(const q of local){
   const n=p.knownTransitWageRequests?.[r.id+':'+q.worker];
   if(n?.week!==s.week||n.ward!==p.locationWard||n.rate!==q.rate)continue;
   const books=routeWageBudget(s,r,q.worker,n.rate),d=disposition(p);
   // Current owner chooses to retain a worker if the actual budget is
   // affordable and the owner's individual disposition favors continuity.
   // Greedy owners may refuse even profitable terms; there is no forced raise.
   const willing=books.affordable&&(d.virtue==='diligence'||d.traits.greed<.55);
   const a=prepared(s,p,`transitwage${willing?'approve':'refuse'} ${r.id} ${q.worker}`,{kind:'owner decision',acquired:{...n},books,greed:d.traits.greed,virtue:d.virtue,willing},coarse);if(a)return a;
  }
 }return null;
}
export function chooseDetailedTransitWage(s,p){if(!p.rep||!active(s,p))return null;const t=timeOf(clockUnits(s));
 if((t.weekday<=5?t.dayUnit<68:t.dayUnit<32)||t.dayUnit+actionUnits('transitwagerequest')>80)return null;
 return ownerDecision(s,p,false)||request(s,p,false);
}
export function chooseCoarseTransitWage(s,p){
 if(p.rep||p.civicJob||p.schedule?.current||!active(s,p)||p.locationWard!==homeWard(s,p))return null;
 const t=timeOf(clockUnits(s));
 // Saturday, a genuine non-work period, at the actual home route stop.
 // All recorded daily needs still fit; no coarse employer or work slot is
 // replaced. A later detailed owner may examine the public notice normally.
 if(t.weekday!==6||t.dayUnit!==32||budget(['sleep','eat','prepare','shop',actionUnits('transitwagerequest')])>96)return null;
 return request(s,p,true);
}
