import {pendingMonthlyProvision} from './monthly-provision.mjs';
// A remembered public food destination, not a query of remote stock.
// The same ordinary walking legs, home return and purchase/meal durations
// bound this optional after-work journey. Actual availability is discovered
// only upon reaching the destination.
import {homeWard,wardRoundTripUnits,travelPlan} from './mobility.mjs';
import {actionUnits,PUBLIC_VENUES} from './action-time.mjs';
export function provisionTrip(s,p,t,{daytime=false}={}){
 if(!(p.hungry||pendingMonthlyProvision(p))||p.cash<3||t.dayUnit<(daytime?32:68)||t.dayUnit>=88||p.restrictedUntil>s.clock.units)return null;
 const here=p.locationWard??homeWard(s,p),home=homeWard(s,p);
 const remembered=Object.values(p.knownSigns??{}).filter(x=>x.type==='bakery'&&x.open&&Number.isSafeInteger(x.ward)&&s.wards[x.ward]).map(x=>x.ward);
 const wards=[...new Set([...remembered,PUBLIC_VENUES.market])];
 const prior=p.mealTrip?.day===t.day?p.mealTrip:null;
 if(prior?.ward===here)return null;
 const plausible=(ward)=>ward!==here&&t.dayUnit+wardRoundTripUnits(here,ward)/2+wardRoundTripUnits(ward,home)/2+actionUnits('buybread')+actionUnits('eat')<=88;
 const dest=prior?(plausible(prior.ward)?prior.ward:null):wards.filter(plausible).sort((a,b)=>wardRoundTripUnits(here,a)-wardRoundTripUnits(here,b)||a-b)[0];
 if(dest==null)return null;
 const trip=travelPlan(s,p,dest,'walk');
 if(!trip)return null;
 return {...trip,mealDestination:dest,mealDay:t.day,...(daytime?{mealDaytime:true}:{})};
}
