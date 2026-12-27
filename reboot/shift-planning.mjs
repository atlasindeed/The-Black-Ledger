import {WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {homeWard,wardRoundTripUnits} from './mobility.mjs';
import {employmentIdentity} from './employment.mjs';
import {pendingMonthlyProvision} from './monthly-provision.mjs';
import {disposition} from './disposition.mjs';
// An optional early bedtime, not a mandatory wake command. The worker must
// actually be home and sleep eight hours before their earlier departure.
function plan(s,p,t){
 if(s.ordinaryShiftPlanning!==true||s.chronologicalCommutes!==true||p.sick||p.restrictedUntil>s.clock.units)return null;
 const e=employmentIdentity(s,p),home=homeWard(s,p);if(!e?.active||e.ward==null||home===e.ward||p.age<18||disposition(p).traits.sloth>=.65)return null;
 const travel=wardRoundTripUnits(home,e.ward)/2;
 // Ward contracts require two complete four-hour work reservations by 16:00;
 // other existing shifts have the current 17:00 cutoff. Plan for ordinary
 // walking and an optional actual 1h meal window, never for guaranteed seats.
 const wake=Math.max(12,(e.kind==='ward'?32:36)-travel-4);
 if(wake>=24)return null;
 return {home,kind:e.kind,employer:e.id,wake,bedtime:64+wake};
}
export function earlyWorkSleep(s,p,t){
 const r=p.earlyWorkWake;if(s.ordinaryShiftPlanning!==true||!r||r.day!==t.day||t.dayUnit<r.wake||t.dayUnit>=24)return null;
 const e=employmentIdentity(s,p);if(!e?.active||e.kind!==r.kind||e.id!==r.employer)return null;
 // A planned wake is only materialized by an actually completed sleep
 // reservation, not merely saved intent. Interrupted sleep grants no wake.
 if(!r.completed||r.until>s.clock.units)return null;
 return {awake:true,wake:r.wake};
}
export function earlyWorkEvening(s,p,t){
 if(t.weekday>=WORK_DAYS_PER_WEEK||t.dayUnit<64||t.dayUnit>=88)return null;
 const q=plan(s,p,t);if(!q)return null;
 if((p.hungry||pendingMonthlyProvision(p)||p.foodStock>0)&&p.lastMealDay!==t.day)return null;
 const here=p.locationWard??q.home,homeTravel=wardRoundTripUnits(here,q.home)/2;
 if(t.dayUnit+homeTravel>q.bedtime)return null;
 if(here!==q.home)return {home:true};
 const remaining=96-t.dayUnit+q.wake;
 if(remaining<32)return null;
 return {sleep:{action:'sleep',units:remaining,earlyWorkWake:{day:t.day+1,wake:q.wake,until:s.clock.units+remaining,kind:q.kind,employer:q.employer}}};
}
