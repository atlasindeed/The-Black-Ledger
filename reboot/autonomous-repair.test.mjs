import test from 'node:test';import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census,actDurableRepair,actPossession} from './game.mjs';
import {enableAutonomousDurableRepair,repairPreference,settleAutonomousRepairDemand} from './autonomous-repair.mjs';
import {repairRequests,repairOffers} from './durable-repair.mjs';
import {repairVisitFits,fundedRepairWorkshop,offers} from './workshops.mjs';
import {durableUseLimit} from './durable-use.mjs';
import {verifyPossessions} from './possessions.mjs';
import {wardrobeDesign} from './wardrobe.mjs';
test('paid local repair is an alternative when a real fitting garment nears expiry and replacement stock is unavailable',()=>{
 const s=startPrototype(1851),money=census(s).money;advanceWorld(s,18);enableAutonomousDurableRepair(s);
 // The observed full-world shop is staffed and its material/cash path can
 // support a real repair. Bring a naturally worn existing garment close to
 // its limit in this controlled regression; no new stock or money.
 const p=s.people.find(p=>p.id!==s.playerId&&!p.rep&&!p.dead&&!p.departed&&p.age>=18&&p.wardProvision?.fulfilled&&p.cash>=12&&repairRequests(s,p).some(q=>q.available&&fundedRepairWorkshop(s,s.industry.facilities[q.facility])&&p.durables.find(x=>x.id===q.item)?.equipped&&p.durables.find(x=>x.id===q.item)?.item==='footwear')&&!offers(s,p,true).some(q=>q.stock>0&&wardrobeDesign(q.product)?.category==='footwear'&&p.cash>=q.price));
 assert.ok(p);const x=p.durables.find(x=>x.equipped&&x.item==='footwear'),limit=durableUseLimit(x);
 x.wearUse={workUnits:limit-160,travelUnits:0,otherUnits:0,weightedUnits:limit-160,lastObservedWeek:s.week};
 const q=repairPreference(s,p);assert.ok(q);assert.equal(q.price,6);assert.ok(repairOffers(s,p).some(o=>o.item===q.item&&o.facility===q.facility&&o.available));
 const priorTime=p.workshopTime?.week===s.week?p.workshopTime.units:0,priorCash=p.cash,priorWeek=x.replaceWeek,oldTime=p.workshopTime;
 p.workshopTime={week:s.week,units:96};assert.equal(repairVisitFits(s,p,2),false);assert.equal(repairPreference(s,p),null);p.workshopTime=oldTime;
 const balance=p.cash;p.cash=5;assert.equal(repairPreference(s,p),null);p.cash=balance;
 const explicit=structuredClone(s),ep=explicit.people[p.id],ex=ep.durables.find(y=>y.id===x.id);
 explicit.autonomousDurableRepair=false;
 const start=explicit.clock.units;const er=actDurableRepair(explicit,ep,'requestrepair '+ex.id+' '+q.facility);
 assert.equal(er.facility,q.facility);assert.equal(explicit.clock.units,start+2);assert.equal(ex.type,'repair');
 advanceWorld(explicit,1);assert.ok(ex.repairs?.length);assert.equal(ex.repairs.at(-1).paid,6);
 const pickup=explicit.clock.units;actPossession(explicit,ep,'collectitem '+ex.id);actPossession(explicit,ep,'equipitem '+ex.id);
 assert.equal(explicit.clock.units,pickup+2);assert.equal(ex.equipped,true);assert.equal(census(explicit).money,money);verifyPossessions(explicit);
 settleAutonomousRepairDemand(s);
 assert.equal(x.type,'repair');assert.equal(x.equipped,false);assert.equal(p.cash,priorCash);assert.equal(p.repairRequest.item,x.id);assert.equal(p.workshopTime.units,priorTime+2);assert.equal(p.autonomousRepair.requestUnits,2);
 const after=structuredClone(s);settleAutonomousRepairDemand(s);assert.deepEqual(s,after);assert.equal(census(s).money,money);
 advanceWorld(s,1);
 assert.equal(census(s).money,money);const repair=x.repairs?.at(-1);
 assert.ok(repair);assert.equal(repair.paid,6);assert.ok(repair.workers.length);assert.ok(repair.replaceWeek>priorWeek);
 assert.equal(x.type,'person');assert.equal(x.equipped,true);assert.equal(p.lastAutonomousRepair.repaired,true);assert.equal(p.lastAutonomousRepair.collectionUnits,1);assert.equal(p.lastAutonomousRepair.equipUnits,1);assert.ok(p.workshopTime.units>=2);
 verifyPossessions(s);
});
