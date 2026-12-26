import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,actDevelopment,actTravelForActor,advanceWorld,census} from './game.mjs';
import {enableDevelopmentParcels,developmentHolder} from './development-parcels.mjs';import {prepareConstruction,settleConstruction,finishConstruction} from './property.mjs';
import {prepareDevelopment} from './development-action.mjs';import {forced,isOccupied,clockUnits} from './action-time.mjs';
import {availableCommercialSite,claimCommercialSite} from './property-sites.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const id='development:4:01';
test('actual independently funded fresh NPC uses the same local offer and construction reservation, without player substitution',()=>{
 const s=startCampaign(1853),parcel=enableDevelopmentParcels(s).parcels[0],money=census(s).money,actor=s.people[14],original=actor.cash;
 assert.equal(actor.cash,116);advanceWorld(s,3);assert.equal(s.playerId,0);assert.ok(actor.cash>=200);assert.equal(actor.locationWard,3);
 const available=()=>{for(let i=0;i<96&&(forced(actor)||isOccupied(actor,clockUnits(s)));i++)act(s,'idle 15m');assert.ok(!forced(actor)&&!isOccupied(actor,clockUnits(s)));};
 available();while(actor.locationWard!==4){actTravelForActor(s,actor,4);available();}
 while(s.region.stock.timber<8){advanceWorld(s,1);available();while(actor.locationWard!==4){actTravelForActor(s,actor,4);available();}}
 const before=JSON.stringify(s);assert.throws(()=>actDevelopment(s,actor,'builddevelopment '+id));assert.equal(JSON.stringify(s),before);
 const at=clockUnits(s),notice=actDevelopment(s,actor,'readdevelopment '+id);assert.equal(clockUnits(s),at+2);assert.equal(notice.price,40);const cash=actor.cash;
 // Controlled negatives: each failed actual shared prepare must preserve every field.
 for(const mutate of [
  (x,p)=>{x.town.cash+=p.cash-199;p.cash=199;},
  x=>{x.region.stock.timber=7;},
  (x,p)=>{p.knownDevelopment[id].week--;},
  (x,p)=>{p.locationWard=3;},
  x=>{x.developmentParcels.parcels[0].bounds.maxY=-35;},
  x=>{x.developmentParcels.parcels[0].owner='other';}
 ]){const x=structuredClone(s);mutate(x,x.people[actor.id]);const snap=JSON.stringify(x);assert.throws(()=>prepareDevelopment(x,x.people[actor.id],'builddevelopment '+id));assert.equal(JSON.stringify(x),snap);}
 const dir=mkdtempSync(join(tmpdir(),'development-npc-'));try{
  save(s,join(dir,'a'));const mirror=load(join(dir,'a'));const result=actDevelopment(s,actor,'builddevelopment '+id),same=actDevelopment(mirror,mirror.people[actor.id],'builddevelopment '+id);assert.deepEqual(result,same);assert.deepEqual(s,mirror);assert.equal(s.playerId,0);assert.equal(actor.cash,cash-200);assert.equal(clockUnits(s),at+6);assert.equal(s.propertySites.sites.length,64);assert.equal(census(s).money,money);
  const f=s.industry.facilities[result.contract];assert.equal(f.cash,80);assert.equal(f.owner,actor.id);assert.equal(parcel.status,'building');
  const noWork=structuredClone(s),nf=noWork.industry.facilities[f.id];for(const p of noWork.people.filter(p=>p&&!p.dead&&!p.departed&&!p.rep&&p.age>=18&&p.age<65))p.sick=1;
  prepareConstruction(noWork);settleConstruction(noWork);finishConstruction(noWork);assert.equal(nf.cash,80);assert.equal(nf.construction.workerDays,0);assert.equal(noWork.propertySites.sites.length,64);
  // Controlled corruption case: a zeroed counter and escrow without real
  // named paid worker evidence cannot be interpreted as completed building.
  const invalid=structuredClone(s),badParcel=invalid.developmentParcels.parcels[0],badContract=invalid.industry.facilities[f.id];invalid.town.cash+=badContract.cash;badContract.cash=0;badContract.construction.remainingDays=0;
  finishConstruction(invalid);assert.equal(badParcel.status,'completion blocked');assert.equal(invalid.propertySites.sites.length,64);assert.equal(invalid.spatialLayout.plots[badParcel.siteId],undefined);assert.equal(badContract.construction.completed,null);assert.equal(census(invalid).money,money);
  for(let i=0;i<20&&parcel.status==='building';i++){advanceWorld(s,1);assert.equal(census(s).money,money);}
  assert.equal(parcel.status,'completed');assert.equal(s.propertySites.sites.length,65);assert.equal(s.propertySites.sites.at(-1).occupant,null);const site=s.propertySites.sites.at(-1);assert.equal(developmentHolder(s,site),actor.id);assert.equal(f.construction.paid,80);assert.equal(f.construction.workerDays,40);
  assert.throws(()=>claimCommercialSite(s,{id:s.firms.length,owner:s.playerId,ward:site.ward,house:0,illicit:false,corporate:false},site));assert.equal(site.occupant,null);
  // Existing save remains exact, no free operating firm or shares assigned.
  save(s,join(dir,'final'));assert.deepEqual(load(join(dir,'final')),s);console.log(JSON.stringify({actor:actor.name,original,priorCash:cash,afterCommission:cash-200,completed:s.week,workerDays:f.construction.workerDays,money,owner:developmentHolder(s,site),site:site.id}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
