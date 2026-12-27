import test from 'node:test';import assert from 'node:assert/strict';
import {payNamedWage} from './named-income.mjs';
import {wardFood,productionRecord,settleLateEstablishedKinProvision} from './ward-production.mjs';
import {pay} from './market.mjs';
function fixture({enabled=true,prior=true,priorRetry=false}={}){
 const p={id:0,age:70,homeWard:0,locationWard:0,cash:1,children:[1],wardProvision:{week:1,ward:0,fulfilled:true,source:'region',payer:prior?1:0,paid:4}},q={id:1,age:45,homeWard:1,locationWard:1,cash:7,parents:[0],children:[],wardProvision:{week:2,ward:1,fulfilled:true,payer:1,paid:4}},employer={cash:20},bakery={id:7,market:'bread',ward:'Home',cash:0,loaves:0};
 const s={week:2,clock:{units:672},lateEstablishedKinSupport:enabled,people:[p,q],playerId:-1,wards:[{name:'Home'},{name:'Other'}],firms:[bakery],town:{cash:0},region:{cash:0,stock:{food:1},foodPortions:2},transport:{routes:[]},imports:0};
 if(priorRetry)p.wardProvision.lateEstablishedKin={priorWeek:0};
 const total=()=>p.cash+q.cash+employer.cash+bakery.cash+s.town.cash+s.region.cash;
 productionRecord(s,0,{raw:0,produced:0,exported:0,wage:0,...wardFood(s,0,1)});
 assert.equal(p.wardProvision.fulfilled,false);return{s,p,q,employer,bakery,total,money:total(),w:s.wards[0].production};
}
test('actual newly paid wage permits existing reciprocal sponsor to complete one funded older household meal without new cash',()=>{
 const {s,p,q,employer,total,money,w}=fixture();
 assert.deepEqual(p.wardProvision.awaitingEstablishedKinWage,{sponsor:1,cash:7,wages:0,priorWeek:1,priorPaid:4});
 payNamedWage(s,employer,q,6,'named cooperative payroll','cooperative',1);
 settleLateEstablishedKinProvision(s);
 assert.equal(p.cash,1);assert.equal(q.cash,9);assert.equal(employer.cash,14);assert.equal(s.region.cash,4);assert.equal(s.region.foodPortions,1);assert.equal(total(),money);
 assert.equal(p.hungry,false);assert.equal(p.wardProvision.payer,1);assert.equal(p.wardProvision.paid,4);assert.deepEqual(p.wardProvision.lateEstablishedKin,{priorWeek:1,priorPaid:4,cashAtAssessment:7,wagesPaidAfterAssessment:6,unit:672});
 assert.equal(w.last.regionalNamed,1);assert.equal(w.last.unmetNamed,0);assert.equal(w.last.namedConsumed,1);assert.equal(w.last.paid,4);assert.equal(w.provision.regionalNamed,1);assert.equal(w.foodPayments,4);assert.deepEqual(w.last.customers,[{person:0,payer:1,source:'region',paid:4,lateEstablishedKin:true}]);
 const repeat=structuredClone(s);settleLateEstablishedKinProvision(s);assert.deepEqual(s,repeat);
});
test('existing direct sponsor pays a real later local bread seller before regional imports when bread is available',()=>{
 const {s,p,q,bakery,employer,total,money}=fixture();bakery.loaves=1;payNamedWage(s,employer,q,6,'public salary','public','clerk');settleLateEstablishedKinProvision(s);assert.equal(p.hungry,false);assert.equal(q.cash,10);assert.equal(bakery.cash,3);assert.equal(bakery.loaves,0);assert.equal(s.region.foodPortions,2);assert.equal(total(),money);
});
test('no fresh consent, repeat, forced asset sale, hypothetical or non-wage money, estrangement, dependent shortfall, or absent stock can trigger retry',()=>{
 for(const blocked of ['disabled','no prior','prior retry','no wage','capital','unfunded','estranged','nonreciprocal','minor unmet','sponsor unfed','recipient moved','sponsor detailed','player sponsor','no stock','pre-fed']){
 const {s,p,q,employer}=fixture({enabled:blocked!=='disabled',prior:blocked!=='no prior',priorRetry:blocked==='prior retry'});
 if(blocked==='capital')pay(employer,q,6,'other');
 else if(blocked!=='no wage')payNamedWage(s,employer,q,blocked==='unfunded'?0:6,'public salary','public','clerk');
 if(blocked==='estranged')q.estrangedFrom=[0];if(blocked==='nonreciprocal')q.parents=[];if(blocked==='minor unmet'){q.children=[2];s.people.push({id:2,age:8,hungry:true});}
 if(blocked==='sponsor unfed')q.hungry=true;if(blocked==='recipient moved')p.locationWard=1;if(blocked==='sponsor detailed')q.rep={};
 if(blocked==='player sponsor')s.playerId=1;if(blocked==='no stock'){s.region.foodPortions=0;s.region.stock.food=0;}if(blocked==='pre-fed')p.hungry=false;
 const before=structuredClone(s);settleLateEstablishedKinProvision(s);assert.deepEqual(s,before,blocked);
 }
});
test('ordinary seed1851 actual prior sponsorship and later named payroll settle old recipient 267; default option remains unchanged',async()=>{
 const {startCampaign}=await import('./campaign-start.mjs'),{advanceWorld,census}=await import('./game.mjs'),{save,load}=await import('./save.mjs'),{mkdtempSync,rmSync}=await import('node:fs'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
 const s=startCampaign(1851),money=census(s).money;advanceWorld(s,24);assert.equal(s.week,25);const baseline=structuredClone(s);s.lateEstablishedKinSupport=true;advanceWorld(s,1);advanceWorld(baseline,1);const p=s.people[267],q=s.people[270],r=p.wardProvision;
 assert.equal(s.week,26);assert.equal(p.hungry,false);assert.equal(baseline.people[267].hungry,true);assert.equal(r.payer,270);assert.equal(r.paid,4);assert.deepEqual(r.lateEstablishedKin,{priorWeek:25,priorPaid:4,cashAtAssessment:7,wagesPaidAfterAssessment:6,unit:16800});assert.equal(q.cash,baseline.people[270].cash-4);
 assert.equal(census(s).money,money);assert.equal(census(baseline).money,money);
 const d=mkdtempSync(join(tmpdir(),'established-family-'));try{save(s,join(d,'save'));let t=load(join(d,'save'));assert.deepEqual(s,t);advanceWorld(s,1);advanceWorld(t,1);assert.deepEqual(s,t);}finally{rmSync(d,{recursive:true,force:true});}
});
