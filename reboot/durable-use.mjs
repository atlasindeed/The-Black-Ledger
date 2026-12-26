// Fictional service-life weight profiles. Wear only uses recorded actual
// equipped activity; no inferred use from age, wealth, job title or appearance.
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('./durable-use-catalog.json',import.meta.url),'utf8'));
export function validateWearProfile(p){
 if(!p||Object.keys(p).some(k=>!['work','travel','other','unitsPerWeek'].includes(k))||!['work','travel','other'].every(k=>Number.isSafeInteger(p[k])&&p[k]>=0&&p[k]<=16)||!Number.isSafeInteger(p.unitsPerWeek)||p.unitsPerWeek<=0||p.unitsPerWeek>100000||!(p.work+p.travel+p.other))throw Error('Invalid durable wear profile');
 return p;
}
const profiles=Object.freeze(Object.fromEntries(Object.entries(catalog.profiles).map(([k,p])=>[k,Object.freeze(validateWearProfile(p))])));
export const durableWearProfile=x=>x?.wearProfile??profiles[x?.item??x?.product]??null;
const profile=durableWearProfile;
const serviceWeeks=x=>Number.isSafeInteger(x?.replaceWeek)&&x.replaceWeek>x.boughtWeek?x.replaceWeek-x.boughtWeek:Number.isSafeInteger(x?.serviceWeeks)&&x.serviceWeeks>0?x.serviceWeeks:null;
export function durableUseLimit(x){
 const p=profile(x),weeks=serviceWeeks(x);return p&&weeks?p.unitsPerWeek*weeks:null;
}
export function durableUsePercent(s,x){
 if(s.ordinaryDurableUse!==true)return null;
 const limit=durableUseLimit(x);return limit?Math.max(0,Math.min(100,Math.round((limit-(x.wearUse?.weightedUnits||0))*100/limit))):null;
}
export function durableUseDue(s,x){const limit=durableUseLimit(x);return s.ordinaryDurableUse===true&&limit!=null&&(x.wearUse?.weightedUnits||0)>=limit;}
export function recordDurableActivity(s,p,activity,units,{settlement=null}={}){
 if(s.ordinaryDurableUse!==true||s.people[p?.id]!==p||!Number.isSafeInteger(units)||units<=0||['sleep','forced rest','recovery'].includes(activity))return;
 const kind=activity==='work'?'work':activity==='travel'?'travel':'other';
 for(const x of p.durables??[]){
  const design=profile(x);if(!design||!design[kind]||!x.equipped||x.type!=='person'||x.holder!==p.id||x.owner!==p.id)continue;
  recordDurableItemUse(s,p,x,kind,units,settlement);
 }
}
export function recordDurableItemUse(s,p,x,kind,units,settlement=null){
 const design=profile(x);if(s.ordinaryDurableUse!==true||s.people[p?.id]!==p||!p.durables?.includes(x)||x.type!=="person"||x.holder!==p.id||x.owner!==p.id||!design?.[kind]||!Number.isSafeInteger(units)||units<=0)return;
  x.wearProfile??={...design};
  const row=x.wearUse??={workUnits:0,travelUnits:0,otherUnits:0,weightedUnits:0};
  if(settlement){if(row.settlement?.week!==s.week)row.settlement={week:s.week,keys:[]};if(row.settlement.keys.includes(settlement))return;row.settlement.keys.push(settlement);}
  row[kind+'Units']+=units;row.weightedUnits+=units*design[kind];row.lastObservedWeek=s.week;
}

export function verifyDurableWear(x){
 if(x.wearProfile!=null)validateWearProfile(x.wearProfile);
 const r=x.wearUse;if(r==null)return true;
 const p=profile(x);
 if(!p||!['workUnits','travelUnits','otherUnits','weightedUnits','lastObservedWeek'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0)||r.weightedUnits!==r.workUnits*p.work+r.travelUnits*p.travel+r.otherUnits*p.other||r.settlement&&(!Number.isSafeInteger(r.settlement.week)||!Array.isArray(r.settlement.keys)||r.settlement.keys.some(k=>typeof k!=='string')||new Set(r.settlement.keys).size!==r.settlement.keys.length))throw Error('Invalid recorded durable wear');
 return true;
}
