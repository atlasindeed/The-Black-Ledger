import {durableRepairQuote,requestCoarseDurableRepair} from './durable-repair.mjs';
import {coarsePossessionAction,possessionView} from './possessions.mjs';
import {durableUseDue,durableUseLimit} from './durable-use.mjs';
import {wardrobeDesign,fitMatches,conflicts} from './wardrobe.mjs';
import {offers,fundedRepairWorkshop,repairVisitFits,spendRepairVisit} from './workshops.mjs';
import {facilityWard} from './information.mjs';
const live=p=>!!p&&!p.dead&&!p.departed&&p.age>=18;
const provided=(s,p)=>[p,...(p.children??[]).map(id=>s.people[id]).filter(q=>q&&!q.dead&&!q.departed&&!q.rep&&q.age<18&&p.homeWard===q.homeWard)].every(q=>q.wardProvision?.week===s.week&&q.wardProvision.fulfilled);
export function enableAutonomousDurableRepair(s){
 if(!s.clock||s.ordinaryDurableRepair!==true||!s.workshops)throw Error('Autonomous repair choices require ordinary paid workshops');
 s.autonomousDurableRepair=true;return s;
}
// The existing request becomes eligible the next week. A two-week window
// therefore allows an already worn garment to be serviced and collected
// before forecast calendar/use expiry, using its recorded cumulative usage.
function serviceDueSoon(s,x){
 const calendar=x.replaceWeek-s.week;
 const limit=durableUseLimit(x),wear=x.wearUse?.weightedUnits??0,elapsed=Math.max(1,s.week-x.boughtWeek);
 const usage=limit&&wear>0?Math.max(0,Math.ceil((limit-wear)/(wear/elapsed))):Infinity;
 return Math.min(calendar,usage)<=2;
}
export function repairPreference(s,p,{coarse=!p?.rep}={}){
 if(s.autonomousDurableRepair!==true||!live(p)||p.sick||p.repairRequest||p.autonomousRepair||!provided(s,p)||coarse&&(p.locationWard!==p.homeWard||!repairVisitFits(s,p,2)))return null;
 for(const x of p.durables??[]){
  const d=wardrobeDesign(x.item);
  if(!d||!x.equipped||x.owner!==p.id||x.type!=='person'||x.holder!==p.id||!fitMatches(p,x)||!serviceDueSoon(s,x))continue;
  const reserve=d.householdDemand?.reserve??0;
  // If ordinary replacement is available and affordable, do not spend a
  // high repair price merely to increase the repair count.
  const replacements=offers(s,p,coarse).filter(q=>q.stock>0&&(d.category==='footwear'?wardrobeDesign(q.product)?.category==='footwear':q.product===x.item));
  if(replacements.some(q=>p.cash>=q.price+reserve))continue;
  for(const f of s.industry.facilities){
   if(!f.footwear||f.closed||facilityWard(f)!==p.locationWard||!fundedRepairWorkshop(s,f))continue;
   const q=durableRepairQuote(s,p,x.id,f.id);
   if(!q?.available||p.cash<q.price+reserve||q.possibleCondition<=q.condition)continue;
   return {item:x.id,facility:f.id,price:q.price,condition:q.condition,possibleCondition:q.possibleCondition,extension:q.extension,reason:replacements.length?'replacement not affordable':'replacement stock unavailable'};
  }
 }
 return null;
}
function collect(s,p){
 const record=p.autonomousRepair;if(!record)return;
 const x=p.durables?.find(x=>x.id===record.item&&x.owner===p.id);
 if(!x){delete p.autonomousRepair;return;}
 if(x.type==='repair'){
  if(p.repairRequest?.item===x.id||!repairVisitFits(s,p,1)||!possessionView(s,p).some(q=>q.id===x.id&&q.canCollect))return;
  coarsePossessionAction(s,p,'collectitem '+x.id,spendRepairVisit);
  record.collectedWeek=s.week;record.collectionUnits=1;
 }
 if(x.type!=='person')return;
 if(record.wasEquipped&&x.replaceWeek>s.week&&!durableUseDue(s,x)&&fitMatches(p,x)&&!(p.durables??[]).some(y=>y!==x&&y.equipped&&conflicts(y,x))){
  if(!x.equipped){
   if(!repairVisitFits(s,p,1)||!possessionView(s,p).some(q=>q.id===x.id&&q.canEquip))return;
   coarsePossessionAction(s,p,'equipitem '+x.id,spendRepairVisit);record.equipUnits=1;
  }
 }
 p.lastAutonomousRepair={...record,completedWeek:s.week,repaired:x.repairs?.some(r=>r.week>=record.requestedWeek+1)??false};
 delete p.autonomousRepair;
}
export function settleAutonomousRepairDemand(s){
 if(s.autonomousDurableRepair!==true||!s.clock)return;
 for(const p of s.people){
  if(!live(p)||p.id===s.playerId||p.rep||p.sick||p.locationWard!==p.homeWard)continue;
  collect(s,p);
  if(p.lastAutonomousRepair?.completedWeek===s.week)continue;
  const q=repairPreference(s,p);if(!q)continue;
  const x=p.durables.find(x=>x.id===q.item),wasEquipped=x.equipped;
  const result=requestCoarseDurableRepair(s,p,x.id,q.facility,spendRepairVisit);
  if(result?.item===x.id)p.autonomousRepair={...q,requestedWeek:s.week,wasEquipped,requestUnits:2,collectionUnits:0,equipUnits:0};
 }
}
