import {matchingDurableFamily,qualityServiceWeeks} from './maker-quality.mjs';
import {durableUseDue} from './durable-use.mjs';
// Data-driven calendar service interval; no invented usage or free repair.
// Existing actual object IDs and custody survive expiration and replacement.
const ordinaryHouseholdLife=Object.freeze({earthenware:156});
export function durableServiceWeeks(d){
 const value=d?.serviceWeeks??qualityServiceWeeks(d?.product)??ordinaryHouseholdLife[d?.product];
 return Number.isSafeInteger(value)&&value>0?value:null;
}
export function durableReplacementDue(s,p,d){
 const held=(p.durables??[]).filter(x=>matchingDurableFamily(s,x.item,d.product)&&x.owner===p.id);
 if(!held.length)return true;
 const weeks=durableServiceWeeks(d);if(!weeks)return false;
 return held.every(x=>durableUseDue(s,x)||s.week>=(x.replaceWeek??(x.boughtWeek+(durableServiceWeeks({product:x.item,serviceWeeks:x.serviceWeeks})??weeks))));
}
export function durableExpiry(s,d,explicit){
 const weeks=durableServiceWeeks(d);
 return explicit??(s.ordinaryDurableLifecycle===true&&weeks?s.week+weeks:null);
}
