import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';
import {act,actMedical,census,advanceWorld,start} from './game.mjs';
import {medicalView,CLINIC_FEE,CLINIC_UNITS} from './medical.mjs';
import {clockUnits} from './action-time.mjs';
import {save,load} from './save.mjs';
import {projectPlayer} from '../presentation/player-slice/player_projection.mjs';
import {calendar} from './clock.mjs';
import {cityMapProjection} from '../presentation/living/city-map.mjs';
import {dayOrder} from '../presentation/living/bridge.mjs';

test('an ordinary sixpenny life earns wages and visits a paid staffed clinic after natural exhaustion',()=>{
 const s=startCampaign(),p=s.people[s.playerId],money=census(s).money,clinic=s.government.clinic;
 assert.equal(p.cash,6);assert.equal(p.sick,0);assert.equal(p.medicalReceipts,undefined);
 const mapped=cityMapProjection(s).plots.find(x=>x.siteId===clinic.addressId);assert.equal(mapped.observed.name,clinic.name);assert(!Object.hasOwn(mapped,'provider'));
 const q=s.people[clinic.provider];assert.ok(q.qualifications.medicine);assert.equal(q.civicJob,'physician');
 assert.equal(medicalView(s,p).available,false);assert.throws(()=>act(s,'consultclinic'));
 for(const c of ['work 0','work 0','sleep 8h','work 0','idle 40h','work 0','sleep 8h'])act(s,c);
 assert.equal(p.sick,2);assert.equal(p.cash,45);assert.equal(p.locationWard,1);
 const beforeRemote=clockUnits(s);assert.throws(()=>act(s,'consultclinic'),/actual clinic/);assert.equal(clockUnits(s),beforeRemote);assert.equal(p.cash,45);
 act(s,'walk 0');assert.equal(p.locationWard,clinic.ward);assert.equal(medicalView(s,p).available,false);
 act(s,'sleep 8h');assert.equal(medicalView(s,p).available,true);
 assert.equal(projectPlayer(s,calendar).medical.provider.name,q.name);
 const now=clockUnits(s),cash=p.cash,treasury=s.government.cash,fees=clinic.receipts;
 assert.match(dayOrder(s,'consultclinic'),/Consulted Forest Todd for 4d/);
 assert.equal(clockUnits(s),now+CLINIC_UNITS);assert.equal(p.cash,cash-CLINIC_FEE);
 assert.equal(s.government.cash,treasury+CLINIC_FEE);assert.equal(clinic.receipts,fees+CLINIC_FEE);
 assert.equal(p.sick,1);assert.equal(p.medicalReceipts.at(-1).provider,q.id);
 assert.throws(()=>act(s,'consultclinic'));assert.equal(census(s).money,money);
 const dir=mkdtempSync(join(tmpdir(),'clinic-'));try{const path=join(dir,'save.json');save(s,path);const again=load(path);assert.deepEqual(again.government.clinic,clinic);assert.deepEqual(again.people[p.id].medicalReceipts,p.medicalReceipts);assert.equal(census(again).money,money);assert.deepEqual(projectPlayer(again,calendar),projectPlayer(s,calendar));}finally{rmSync(dir,{recursive:true,force:true});}
});

test('clinic is additive; prior ordinary start does not silently establish one',()=>{
 const s=start(),p=s.people[s.playerId];assert.equal(s.government.clinic,undefined);assert.equal(projectPlayer(s,calendar).medical,undefined);assert.throws(()=>actMedical(s,p,'consultclinic'),/no established/);
});

test('unattended named NPC receives a real paid consultation and physician receives attendance wages',()=>{
 const s=startCampaign(),money=census(s).money;
 let found=null;
 for(let n=0;n<30&&!found;n++){advanceWorld(s,1);found=s.people.find(p=>p.id!==s.playerId&&p.medicalReceipts?.some(r=>r.status==='completed'));}
 assert.ok(found,'the seeded campaign produces a real autonomous patient');
 const r=found.medicalReceipts[0],q=s.people[r.provider];assert.equal(r.fee,CLINIC_FEE);assert.equal(r.site,s.government.clinic.id);assert.equal(q.qualifications.medicine,true);
 assert.ok(r.restAfter<r.restBefore||r.illnessAfter<r.illnessBefore);assert.ok(s.government.clinic.receipts>=r.fee);assert.ok(s.government.clinic.lastPayroll.wage>0);assert.equal(census(s).money,money);
});
