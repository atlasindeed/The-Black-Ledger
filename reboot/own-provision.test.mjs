import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {start,act,actSourceRetention,advanceWorld,census} from './game.mjs';
import {ownedProvisionOffers,takeOwnedProvision,observeOutletWholesale,sourceRetentionOffers} from './industry.mjs';
import {collectOwnProvision,provisionsView,nearbyStaples} from './provisions.mjs';
import {detail} from './lives.mjs';
import {forwardHeld,uncommittedFinished} from './forward-orders.mjs';
import {livelihoodView} from './livelihoods.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const total=6033006;
const stock=f=>Object.values(f.stock).reduce((n,v)=>n+v,0);
const verifyOutlet=f=>{
 const a=f.outlet;assert.equal(a.arrived,a.sold+(a.householdDrawn||0)+stock(f));assert.equal(a.receipts,a.sold*4);
 assert.equal(a.householdDrawn||0,Object.values(a.byGood).reduce((n,g)=>n+(g.householdDrawn||0),0));
 assert.equal(a.purchased,a.arrived+a.inTransit.reduce((n,x)=>n+x.quantity,0));
 assert.equal(f.cash,a.openingCapital+a.receipts-a.materialsPaid-a.wages-a.dividends-a.taxes-(a.forwardReserved||0));
};
test('opening sole-owned finished poultry producer provides one real egg to actual owner before paid ward purchases; one core, no cash sale',()=>{
 const s=startCampaign(),c=s.industry.chains.find(c=>c.id==='poultry'),f=s.industry.facilities[c.facilities.at(-1)],p=s.people[f.owner];assert.equal(p.id,93);assert.equal(p.homeWard,3);assert.equal(p.locationWard,3);assert.equal(f.shares[p.id],100);assert.equal(s.industry.facilities[c.facilities[0]].stock.eggs,undefined);
 advanceWorld(s,1);assert.equal(p.wardProvision.source,'own provision');assert.equal(p.wardProvision.item,'eggs');assert.equal(p.wardProvision.paid,0);assert.equal(p.wardProvision.week,s.week);assert.equal(p.lastOwnProvision.facility,f.id);assert.match(livelihoodView(s,p),/Recorded own provision: eggs/);
 const w=s.wards[3].production.last;assert.equal(w.localOwnProvision,w.ownProvisions.length);assert.ok(w.ownProvisions.some(x=>x.person===p.id&&x.facility===f.id));assert.ok(!w.customers.some(x=>x.person===p.id));
 assert.equal(w.paid,3*(w.localNamed-w.localStaple-w.localOwnProvision)+4*w.localStaple+4*w.regionalNamed);
 const row=s.industry.journal.find(x=>x.kind==='owner provision draw'&&x.consumer===p.id&&x.week===s.week);assert.equal(row.qty,1);assert.equal(row.amount,0);assert.equal(row.units,2);assert.equal(row.facility,f.id);assert.equal(c.ownProvisionFlow.core,1);
 const paid=f.statement.received['household staple core']||0;assert.equal(paid,s.industry.journal.filter(x=>x.week===s.week&&x.chain===c.id&&x.from===f.name&&x.purpose==='core').reduce((n,r)=>n+r.amount,0));
 const reserved=f.stock.eggs;assert.ok(reserved>0);const copy=structuredClone(s);assert.equal(takeOwnedProvision(s,p,f.id,'eggs','core'),null);assert.deepEqual(s,copy);assert.equal(f.stock.eggs,reserved);
 assert.equal(census(s).money,total);
});
function playerOutlet(){
 const s=startCampaign(),p=s.people[0],commands=[];let requestBefore=null;assert.equal(p.cash,6);
 const run=cmd=>{for(let i=0;i<20;i++){if(p.schedule.fatigue>=8||p.schedule.awake>=8){act(s,'sleep 8h');commands.push('sleep 8h');}commands.push(cmd);const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return;}throw Error('Blocked '+cmd);};
 for(let i=0;i<20&&p.cash<70;i++)run('work 10');run('next');
 while(p.locationWard!==3)run('walk 3');
 observeOutletWholesale(s,p);commands.push('wholesalenotices');
 while(p.locationWard!==2)run('walk 2');run('openstall');
 const f=s.industry.facilities.find(f=>f.outlet&&f.owner===p.id);assert.ok(f&&f.shares[p.id]===100);
 for(let i=0;i<30&&!(p.cash<4&&ownedProvisionOffers(s,p).length);i++){
  run('next');
  if(f.outlet.inTransit.length&&stock(f)===0){
   const item=f.outlet.inTransit[0].item,before=structuredClone(s);
   assert.throws(()=>act(s,'takeprovision '+f.id+' '+item),/Need sole title/);assert.deepEqual(s,before);
  }
  const request=sourceRetentionOffers(s,p).find(o=>o.facility===f.id&&o.kind==='outlet');
  if(p.cash<4&&request&&!ownedProvisionOffers(s,p).length){
   requestBefore=structuredClone(s);
   const cash=p.cash,firmCash=f.cash,quantity=stock(f),unit=s.clock.units;
   run('retainprovision '+f.id);
   assert.equal(s.clock.units,unit+2);assert.equal(p.cash,cash);assert.equal(f.cash,firmCash);assert.equal(stock(f),quantity);
   assert.equal(p.sourceProvisionRequest.status,'pending');assert.equal(p.sourceProvisionRequest.item,request.item);
  }
 }
 const offer=ownedProvisionOffers(s,p).find(o=>o.facility===f.id);assert.ok(offer,'actual funded stall holds unsold or explicitly retained paid inbound stock');assert.ok(f.stock[offer.item]>0);
 verifyOutlet(f);return {s,p,f,offer,commands,run,requestBefore};
}
test('sixpenny fresh player earns wages, invests in local stall, collects paid-for own finished goods with real time, eats and exactly replays terminal save',()=>{
 const {s,p,f,offer,commands,run,requestBefore}=playerOutlet();
 assert.ok(f.outlet.arrived>0&&f.outlet.materialsPaid>0&&f.outlet.wages>0);assert.ok(f.stock[offer.item]>0);
 if(f.outlet.householdReserve){
  assert.equal(f.outlet.householdReserve.item,offer.item);assert.equal(p.sourceProvisionRequest.status,'allocated');assert.equal(p.sourceProvisionRequest.kind,'outlet');
  if(f.stock[offer.item]===1)assert.ok(!nearbyStaples(s,p).some(o=>o.shop===f.name&&o.item===offer.item));
  assert.ok(requestBefore);
  const duplicate=structuredClone(s);assert.throws(()=>act(s,'retainprovision '+f.id),/Need a local sole source/);assert.deepEqual(s,duplicate);
  // Identical actual request boundary for the same independently played NPC.
  const npc=structuredClone(requestBefore),np=npc.people[p.id];npc.playerId=1;
  const at=npc.clock.units,npcCash=np.cash,npcFirmCash=npc.industry.facilities[f.id].cash;
  actSourceRetention(npc,np,'retainprovision '+f.id);
  assert.equal(npc.clock.units,at+2);assert.equal(np.cash,npcCash);assert.equal(npc.industry.facilities[f.id].cash,npcFirmCash);assert.equal(np.sourceProvisionRequest.item,offer.item);assert.equal(np.sourceProvisionRequest.requestedUnit,p.sourceProvisionRequest.requestedUnit);
  // The allocated lot is held for this week only; next week it returns to ordinary stock/sale.
  const release=structuredClone(s);act(release,'next');assert.equal(release.people[p.id].sourceProvisionRequest.status,'released');assert.equal(release.industry.facilities[f.id].outlet.householdReserve,undefined);verifyOutlet(release.industry.facilities[f.id]);assert.equal(census(release).money,total);
  // A pending request with actual absence at arrival cannot hold stock remotely.
  const away=structuredClone(requestBefore),ap=away.people[p.id];act(away,'retainprovision '+f.id);act(away,'walk 3');assert.notEqual(ap.locationWard,f.ward);const due=ap.sourceProvisionRequest.dueWeek;
  for(let i=0;i<10&&away.week<due;i++){act(away,'sleep 8h');if(away.week>=due)break;act(away,'idle 8h');if(away.week>=due)break;act(away,'idle 8h');}assert.equal(away.week,due);assert.notEqual(ap.locationWard,f.ward);
  assert.equal(ap.sourceProvisionRequest.status,'lapsed');assert.equal(away.industry.facilities[f.id].outlet.householdReserve,undefined);verifyOutlet(away.industry.facilities[f.id]);assert.equal(census(away).money,total);
 }
 assert.match(provisionsView(s,p),new RegExp('takeprovision '+f.id+' '+offer.item));
 const cash=p.cash,firmCash=f.cash,qty=f.stock[offer.item],unit=s.clock.units,held=p.foodStock||0,sales=f.outlet.sold,receipts=f.outlet.receipts;
 assert.ok(cash<4,'this proprietor cannot afford the ordinary posted 4d purchase at the demonstrated checkpoint');
 // Actual remote excursion and denied action preserve state at rejection.
 const remote=structuredClone(s),rp=remote.people[p.id];
 act(remote,'walk 3');assert.notEqual(rp.locationWard,f.ward);const remoteBefore=structuredClone(remote);
 assert.throws(()=>act(remote,'takeprovision '+f.id+' '+offer.item),/Need sole title/);assert.deepEqual(remote,remoteBefore);
 run('takeprovision '+f.id+' '+offer.item);assert.equal(s.clock.units,unit+2);assert.equal(p.cash,cash);assert.equal(f.cash,firmCash);assert.equal(f.stock[offer.item],qty-1);assert.equal(p.foodStock,held+1);assert.equal(p.foodStockKinds[offer.item],1);
 assert.equal(f.outlet.sold,sales);assert.equal(f.outlet.receipts,receipts);assert.equal(f.outlet.householdDrawn,1);if(p.sourceProvisionRequest?.kind==='outlet'){assert.equal(p.sourceProvisionRequest.status,'collected');assert.equal(f.outlet.householdReserve,undefined);}assert.equal(p.lastOwnProvision.unit,unit);assert.equal(p.lastOwnProvision.units,2);verifyOutlet(f);
 const after=structuredClone(s);assert.throws(()=>act(s,'takeprovision '+f.id+' '+offer.item),/Need sole title/);assert.deepEqual(s,after);
 run('eat');assert.equal(p.foodStock,held);assert.equal(p.foodStockKinds[offer.item],undefined);assert.equal(p.hungry,false);assert.equal(census(s).money,total);
 const d=mkdtempSync(tmpdir()+'/owner-provision-');try{
  const expected=d+'/expected';save(s,expected);assert.deepEqual(load(expected),s);
  const file=d+'/actual';const cli=spawnSync(process.execPath,['play.mjs','--full-world',file],{input:commands.join('\n')+'\nquit\n',encoding:'utf8',maxBuffer:32*1024*1024});
  assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/Rejected:/);assert.deepEqual(load(file),s);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('actual local stock cannot be drawn by an employee, minority title or insolvent/closed sole firm, and paid core cannot be repeated',()=>{
 const s=startCampaign();advanceWorld(s,1);
 const c=s.industry.chains.find(c=>c.id==='poultry'),f=s.industry.facilities[c.facilities.at(-1)],p=s.people[f.owner],item='eggs';assert.ok(f.stock[item]>0);const worker=s.people[f.workers[0]];
 // Controlled title/location/weekly-need counterfactuals over actual paid-for stock.
 const tryCase=(change,actorId=p.id)=>{
  const t=structuredClone(s),a=t.people[actorId],firm=t.industry.facilities[f.id];
  a.locationWard=3;a.homeWard=3;delete a.ownerProvisionWeek;delete a.wardProvision;change(t,a,firm);const before=structuredClone(t);
  assert.equal(takeOwnedProvision(t,a,firm.id,item,'core'),null);assert.deepEqual(t,before);
 };
 tryCase(()=>{},worker.id);
 tryCase((t,a,firm)=>{a.rep={};assert.throws(()=>collectOwnProvision(t,a,firm.id,item),/Need sole title/);},worker.id);
 const farm=s.industry.facilities[c.facilities[0]],farmer=s.people[farm.owner];
 assert.notEqual(f.owner,farm.owner);assert.equal(farm.stock[item],undefined);
 tryCase(()=>{},farmer.id);
 tryCase((t,a,firm)=>{firm.shares[a.id]=75;firm.shares[worker.id]=25;});
 tryCase((t,a,firm)=>{firm.closed=true;});
 tryCase((t,a,firm)=>pay(firm,t.bank,firm.cash,'QA unavailable payroll reserve'));
 tryCase((t,a,firm)=>{a.wardProvision={week:t.week,fulfilled:true,source:'region',paid:4};});
 tryCase((t,a,firm)=>{a.locationWard=2;});
 assert.equal(census(s).money,total);
});
test('detailed autonomous owner chooses the same two-unit local physical draw before buying and later consumes that held stock',()=>{
 const {s,p,f,offer}=playerOutlet();
 // Select this actual proprietor as the independent NPC at his ordinary local
 // meal decision. Controlled appetite/availability, no money/title/stock added.
 s.playerId=1;p.hungry=true;p.foodStock=0;delete p.foodStockKinds;p.lastMealDay=-1;p.mealAttempt=-1;p.schedule.current=null;p.schedule.busyUntil=s.clock.units;p.schedule.fatigue=0;p.schedule.awake=0;
 const cash=p.cash,fc=f.cash,qty=f.stock[offer.item],sold=f.outlet.sold,receipt=f.outlet.receipts;
 act(s,'idle 8h');
 assert.equal(p.cash,cash);assert.equal(f.cash,fc);assert.equal(f.stock[offer.item],qty-1);assert.equal(f.outlet.sold,sold);assert.equal(f.outlet.receipts,receipt);
 assert.equal(p.foodStock,0);assert.equal(p.hungry,false);assert.equal(p.lastOwnProvision.units,2);verifyOutlet(f);assert.equal(census(s).money,total);
});

test('paid forward stock still belonging to another buyer stays inaccessible to the actual processor proprietor',()=>{
 const s=start();for(let i=0;i<100&&!s.industry.forwardOrders?.length;i++)advanceWorld(s,1);
 const o=s.industry.forwardOrders?.[0];assert.ok(o&&o.status==='reserved');
 const cart=s.industry.facilities[o.buyer],f=s.industry.facilities[o.processor],p=s.people[f.owner];
 // A controlled inability to collect leaves a real previously funded and
 // fulfilled buyer-title contract waiting at its actual processor.
 pay(cart,s.town,cart.cash,'QA unrelated cart expense');advanceWorld(s,1);assert.equal(o.status,'ready');assert.equal(o.paid,24);assert.equal(forwardHeld(s,f,o.item),8);assert.equal(uncommittedFinished(s,f,o.item),0);assert.equal(f.stock[o.item],8);
 // Distinguish title protection from the unrelated payroll or locality
 // eligibility checks. This QA branch transfers existing finite funds only.
 pay(s.town,f,100,'QA funded processor payroll reserve');
 s.playerId=p.id;detail(p);p.residence??={kind:'unrecorded'};
 while(p.locationWard!==3)act(s,'walk 3');
 assert.equal(f.owner,p.id);assert.equal(f.shares[p.id],100);assert.ok(!f.closed&&!p.sick);assert.equal(p.locationWard,3);
 assert.ok(!ownedProvisionOffers(s,p).some(x=>x.facility===f.id&&x.item===o.item));
 const before=structuredClone(s);assert.throws(()=>act(s,'takeprovision '+f.id+' '+o.item),/Need sole title/);assert.deepEqual(s,before);assert.equal(o.held,8);assert.equal(f.stock[o.item],8);assert.equal(census(s).money,total);
});
