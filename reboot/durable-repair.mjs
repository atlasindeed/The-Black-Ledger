import {readFileSync} from 'node:fs';
import {clockUnits,forced,isOccupied} from './action-time.mjs';
import {facilityWard} from './information.mjs';
import {garmentCondition} from './wardrobe.mjs';
import {durableUseDue} from './durable-use.mjs';
import {pay} from './market.mjs';
import {transfer} from './custody.mjs';
const services=Object.freeze(JSON.parse(readFileSync(new URL('./durable-repair-catalog.json',import.meta.url),'utf8')).services);
const live=p=>p&&!p.dead&&!p.departed;
const definition=x=>Object.values(services).find(d=>d.products.includes(x?.item));
const held=(p,id)=>p.durables?.find(x=>x.id===id&&x.owner===p.id&&x.type==='person'&&x.holder===p.id);
const deposited=(p,id,f)=>p.durables?.find(x=>x.id===id&&x.owner===p.id&&x.type==='repair'&&x.holder===f.id);
const local=(s,p,f)=>live(p)&&p.locationWard===facilityWard(f);
function terms(s,x){
 const d=definition(x);if(!d||!Number.isSafeInteger(x.serviceWeeks)||!Number.isSafeInteger(x.replaceWeek)||x.replaceWeek<=x.boughtWeek||x.repairs?.length>=d.maximumRepairs)return null;
 const condition=garmentCondition(s,x);if(condition==null||condition>d.minimumCondition)return null;
 const extension=Math.max(1,Math.floor(x.serviceWeeks/d.extensionDivisor));
 const repaired={...x,replaceWeek:x.replaceWeek+extension};
 const after=garmentCondition(s,repaired);if(repaired.replaceWeek<=s.week||durableUseDue(s,repaired)||after<=condition)return null;
 return {d,condition,after,extension};
}
export function durableRepairQuote(s,p,id,facility=null){
 if(s.ordinaryDurableRepair!==true||s.people[p?.id]!==p||!live(p)||p.age<18)return null;
 const x=held(p,id),t=x&&terms(s,x);if(!t)return null;
 const f=s.industry.facilities.find(f=>f.chain===t.d.sellerChain&&!f.closed&&local(s,p,f)&&(facility==null||f.id===facility));if(!f)return null;
 return {item:x.id,facility:f.id,seller:f.name,price:t.d.price,condition:t.condition,possibleCondition:t.after,extension:t.extension,units:t.d.visitUnits,available:p.cash>=t.d.price&&!p.sick&&(!p.schedule||!forced(p))&&!isOccupied(p,clockUnits(s))&&!(p.restrictedUntil>clockUnits(s))&&!p.repairRequest,existingRequest:p.repairRequest?.item===x.id};
}
export function repairRequests(s,p){return (p.durables??[]).map(x=>durableRepairQuote(s,p,x.id)).filter(Boolean);}
export function repairOffers(s,p){if(s.ordinaryDurableRepair!==true||!s.industry)return [];return (p.durables??[]).flatMap(x=>s.industry.facilities.map(f=>durableRepairQuote(s,p,x.id,f.id)).filter(Boolean));}
function acceptRepairRequest(s,p,id,q,kind){
 const current=durableRepairQuote(s,p,id,q.facility);
 if(!current?.available||current.price!==q.price)return {status:'interrupted'};
 const x=held(p,id);x.equipped=false;x.ward=facilityWard(s.industry.facilities[q.facility]);transfer(s,x,'repair',q.facility);
 return p.repairRequest={item:id,facility:q.facility,price:q.price,requestedWeek:s.week,unit:clockUnits(s),kind};
}
export function requestDurableRepair(s,p,id,advance,facility=null){
 const q=durableRepairQuote(s,p,id,facility);if(!q?.available)throw Error('Need a local open workshop, own repairable garment, funds and available time');
 const start=clockUnits(s),temporary=!p.rep&&!p.schedule;advance(p,{action:'requestrepair'},q.units);
 if(temporary&&!p.schedule?.current)delete p.schedule;
 if(clockUnits(s)!==start+q.units)return {status:'interrupted'};
 return acceptRepairRequest(s,p,id,q,'timed local request');
}
export function requestCoarseDurableRepair(s,p,id,facility,spend){
 if(p?.rep||p?.id===s.playerId)throw Error('Detailed actor uses the timed repair request');
 const q=durableRepairQuote(s,p,id,facility);
 if(!q?.available)throw Error('Need a local funded repair quote');
 spend(s,p,q.units);
 return acceptRepairRequest(s,p,id,q,'weekly local request');
}
export function eligibleRepairOrders(s,f){
 if(s.ordinaryDurableRepair!==true||f.closed)return [];
 return s.people.flatMap(p=>{
  const q=p.repairRequest;if(!q||q.facility!==f.id||q.requestedWeek!==s.week-1||!live(p)||p.age<18||p.cash<q.price)return [];
  const x=deposited(p,q.item,f),t=x&&terms(s,x);if(!t||t.d.price!==q.price||t.d.sellerChain!==f.chain)return [];
  return [{p,x,q,t}];
 }).sort((a,b)=>a.q.unit-b.q.unit||a.p.id-b.p.id);
}
// Called only inside one real fully paid conversion batch. The second unit
// is either another actual paid repair or the original new-garment product.
// No detached/storable repair credit, no new item, cumulative wear untouched.
export function performDurableRepair(s,f,order,workers,material){
 const {p,x,q,t}=order;if(!workers.length||f.weeklyWeek!==s.week||workers.some(id=>!f.weekly.includes(id)||s.people[id]?.lastLawfulPay?.week!==s.week||s.people[id]?.lastLawfulPay?.facility!==f.id)||workers.reduce((n,id)=>n+s.people[id].lastLawfulPay.amount,0)<6||material!==t.d.material||p.repairRequest!==q||!deposited(p,x.id,f)||p.cash<q.price)throw Error('Invalid paid repair performance');
 const old={replaceWeek:x.replaceWeek,condition:garmentCondition(s,x),weightedUnits:x.wearUse?.weightedUnits??0};
 pay(p,f,q.price,'garment repair service');x.replaceWeek+=t.extension;
 const row={week:s.week,unit:clockUnits(s),facility:f.id,owner:p.id,item:x.id,paid:q.price,material,workers:[...workers],previousReplaceWeek:old.replaceWeek,replaceWeek:x.replaceWeek,batch:f.footwear.converted,conditionBefore:old.condition,conditionAfter:garmentCondition(s,x),weightedUnits:old.weightedUnits,requestUnit:q.unit};
 (x.repairs??=[]).push(row);p.lastDurableRepair=row;delete p.repairRequest;
 const a=f.durableRepair??={performed:0,receipts:0,lastBatch:[]};a.performed++;a.receipts+=q.price;a.lastBatch.push(row);return row;
}
export function expireRepairRequests(s){if(s.ordinaryDurableRepair!==true)return;for(const p of s.people){if(p.repairRequest?.requestedWeek<s.week){p.lastRepairRequestOutcome={...p.repairRequest,status:'expired uncharged',week:s.week};delete p.repairRequest;}}}

export function verifyRepairHistory(s,x){
 const rows=x.repairs;if(rows==null)return true;const d=definition(x);
 if(!d||!Array.isArray(rows)||rows.length>d.maximumRepairs)throw Error('Invalid repair history');
 let prior=null;for(const r of rows){if(r.item!==x.id||r.paid!==d.price||r.material!==d.material||!Number.isSafeInteger(r.week)||r.week<x.boughtWeek||r.week>s.week||!Number.isSafeInteger(r.previousReplaceWeek)||!Number.isSafeInteger(r.replaceWeek)||r.replaceWeek-r.previousReplaceWeek!==Math.max(1,Math.floor(x.serviceWeeks/d.extensionDivisor))||!Number.isSafeInteger(r.batch)||r.batch<=0||r.conditionAfter<=r.conditionBefore||!Number.isSafeInteger(r.weightedUnits)||r.weightedUnits<0||!Array.isArray(r.workers)||!r.workers.length||!s.industry?.facilities[r.facility]||r.week<(prior?.week??0)||prior&&r.previousReplaceWeek!==prior.replaceWeek)throw Error('Invalid repair receipt');prior=r;}
 if(prior&&x.replaceWeek!==prior.replaceWeek)throw Error('Repair lifecycle mismatch');return true;
}
