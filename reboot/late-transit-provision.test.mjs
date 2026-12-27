import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {payNamedWage} from './named-income.mjs';import {wardFood,productionRecord,settleLateTransitProvision} from './ward-production.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';

function fixture(cash=2){
 const p={id:0,age:30,homeWard:0,locationWard:0,cash,transitJob:0},route={id:0,cash:10},bakery={market:'bread',ward:'Home',loaves:0,cash:0};
 const s={week:2,clock:{units:672},people:[p],playerId:-1,wards:[{name:'Home'}],firms:[bakery],town:{cash:0},region:{cash:0,stock:{food:1},foodPortions:2},transport:{routes:[route]},imports:0};
 const total=()=>p.cash+route.cash+bakery.cash+s.town.cash+s.region.cash;
 productionRecord(s,0,{raw:0,produced:0,exported:0,wage:0,...wardFood(s,0,1)});
 assert.equal(p.wardProvision.fulfilled,false);assert.equal(s.wards[0].production.last.unmetNamed,1);
 return {s,p,route,bakery,total,money:total()};
}
test('late actual omnibus payroll clears exactly one earlier unfunded named regional portion and reconciles all counters',()=>{
 const {s,p,route,total,money}=fixture(),w=s.wards[0].production;
 payNamedWage(s,route,p,2,'omnibus payroll','omnibus',0);
 settleLateTransitProvision(s);
 assert.equal(p.cash,0);assert.equal(route.cash,8);assert.equal(s.region.cash,4);assert.equal(s.region.foodPortions,1);
 assert.equal(p.hungry,false);assert.deepEqual(p.wardProvision,{week:2,ward:0,fulfilled:true,source:'region',payer:0,paid:4,lateTransit:{cashAtAssessment:2,wagesPaidAfterAssessment:2,unit:672}});
 assert.equal(w.last.unmetNamed,0);assert.equal(w.last.namedConsumed,1);assert.equal(w.last.portions,1);assert.equal(w.last.regionalNamed,1);assert.equal(w.last.paid,4);
 assert.equal(w.provision.regionalNamed,1);assert.equal(w.provision.unmetNamed,0);assert.equal(w.food,1);assert.equal(w.namedFood,1);assert.equal(w.foodPayments,4);
 assert.deepEqual(w.last.customers,[{person:0,payer:0,source:'region',paid:4,lateTransit:true}]);assert.equal(total(),money);
 const after=structuredClone(s);settleLateTransitProvision(s);assert.deepEqual(s,after);
});
test('newly stocked local bakery takes the real payment instead of importing and never spends an earlier already sufficient wallet',()=>{
 const {s,p,route,bakery,total,money}=fixture();bakery.loaves=1;payNamedWage(s,route,p,1,'omnibus payroll','omnibus',0);
 settleLateTransitProvision(s);assert.equal(bakery.loaves,0);assert.equal(bakery.cash,3);assert.equal(s.region.foodPortions,2);assert.equal(p.cash,0);assert.equal(s.wards[0].production.last.localNamed,1);assert.equal(total(),money);
 const already=fixture(3);already.bakery.loaves=1;payNamedWage(already.s,already.route,already.p,2,'omnibus payroll','omnibus',0);const before=structuredClone(already.s);settleLateTransitProvision(already.s);assert.deepEqual(already.s,before);
});
test('no wage, merely other receipts, moved or detailed actor, exhausted region or existing local staple cannot trigger a duplicate or phantom provision',()=>{
 for(const block of ['no payment','other payroll','moved','detailed','empty','local staple']){
  const {s,p,route,total,money}=fixture();
  if(block==='other payroll')payNamedWage(s,route,p,2,'public salary','public','clerk');
  else if(block!=='no payment')payNamedWage(s,route,p,2,'omnibus payroll','omnibus',0);
  if(block==='moved')p.locationWard=1;if(block==='detailed')p.rep={};if(block==='empty'){s.region.foodPortions=0;s.region.stock.food=0;}
  if(block==='local staple')s.industry={chains:[{localRetail:true,facilities:[0],goods:['milk']}],facilities:[{id:0,name:'Local dairy',role:'dairy',ward:0,stock:{milk:1}}]};
  const before=structuredClone(s);settleLateTransitProvision(s);
  assert.deepEqual(s,before,block);assert.equal(total(),money);
 }
});
test('actual seed 1851 transit worker meets previously unfunded meal after the ordinary 2d payroll, exact continuation',()=>{
 const s=startCampaign(1851),money=census(s).money;advanceWorld(s,22);const p=s.people[105],r=p.wardProvision;
 assert.equal(s.week,23);assert.equal(p.cash,1);assert.equal(p.hungry,false);assert.equal(r.source,'region');assert.equal(r.paid,4);assert.deepEqual(r.lateTransit,{cashAtAssessment:3,wagesPaidAfterAssessment:2,unit:14784});
 const f=s.wards[r.ward].production.last;assert.equal(f.customers.filter(x=>x.person===p.id).length,1);assert.equal(f.demand,f.portions+f.unmetNamed+f.unmetAggregate);assert.equal(census(s).money,money);
 const d=mkdtempSync(join(tmpdir(),'late-transit-provision-'));try{save(s,join(d,'save'));const t=load(join(d,'save'));assert.deepEqual(s,t);advanceWorld(s,1);advanceWorld(t,1);assert.deepEqual(s,t);}finally{rmSync(d,{recursive:true,force:true});}
});
