import test from 'node:test';import assert from 'node:assert/strict';
import {start,advanceWorld,act,census} from './game.mjs';
import {detail} from './lives.mjs';import {pay} from './market.mjs';
import {forwardOfferView,forwardOrderView,uncommittedFinished,forwardHeld} from './forward-orders.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
function first(){const s=start(),money=census(s).money;for(let i=0;i<100&&!s.industry.forwardOrders?.length;i++)advanceWorld(s,1);const o=s.industry.forwardOrders?.[0];assert.ok(o,'ordinary autonomous voluntary order');const b=s.industry.facilities[o.buyer],f=s.industry.facilities[o.processor],carrier=s.industry.facilities[o.carrier],p=s.people[b.owner];return {s,o,b,f,carrier,p,money};}
const stock=f=>Object.values(f.stock).reduce((n,v)=>n+v,0);
function check(s,money,fixtureDebits=new Map()){
 assert.equal(census(s).money,money);
 const list=s.industry.forwardOrders||[];
 for(const o of list){assert.equal(o.quantity,8);assert.equal(o.price,3);assert.ok(o.cash>=0);assert.equal(o.cash+o.paid+o.refunded,24);if(o.status==='reserved'){assert.equal(o.cash,24);assert.equal(o.held,0);assert.equal(s.industry.rootForwardReservation,o.id);}if(o.status==='ready'){assert.equal(o.held,8);assert.equal(o.wages,6);assert.equal(o.materials,16);assert.ok(s.industry.facilities[o.processor].forwardReadyIds.includes(o.id));}if(['arrived','dispatched'].includes(o.status)){assert.equal(o.held,0);assert.equal(o.wages,6);assert.equal(o.materials,16);assert.equal(o.pickupWorkers.length,1);}if(['default','cancelled'].includes(o.status)){assert.equal(o.refunded,24);assert.equal(o.materials,0);assert.equal(o.wages,0);assert.equal(o.held,0);}}
 for(const b of s.industry.facilities.filter(f=>f.outlet)){const a=b.outlet,transit=a.inTransit.reduce((n,x)=>n+x.quantity,0);assert.equal(a.purchased,a.arrived+transit);assert.equal(a.arrived,a.sold+(a.householdDrawn||0)+stock(b));assert.equal(a.materialsPaid,a.purchased*3);assert.equal(a.receipts,a.sold*4);assert.equal(a.forwardReserved||0,list.filter(o=>o.buyer===b.id&&['reserved','ready'].includes(o.status)).reduce((n,o)=>n+24,0));assert.equal(b.cash,a.openingCapital+a.receipts-a.materialsPaid-a.wages-a.dividends-a.taxes-(a.forwardReserved||0)-(fixtureDebits.get(b.id)||0));}
 for(const c of s.industry.chains){const fs=c.facilities.map(i=>s.industry.facilities[i]);assert.equal(c.opening+c.created,c.converted+fs.reduce((n,f)=>n+(f.stock[c.raw]||0),0));assert.equal(c.converted,c.delivered+(c.spoiled||0)+fs.reduce((n,f)=>n+c.goods.reduce((v,g)=>v+(f.stock[g]||0),0),0));}
 const workers=s.industry.facilities.flatMap(f=>f.workers);assert.equal(new Set(workers).size,workers.length);
}
test('first ordinary voluntary named cart forward order settles real stock and one actual worker, then physical paid pickup and arrival',()=>{
 const {s,o,b,f,carrier,p,money}=first();assert.equal(o.status,'reserved');assert.equal(o.cash,24);assert.equal(o.paid,0);assert.ok(carrier.stock[o.raw]>=8);assert.equal(b.owner,p.id);assert.ok(b.weekly.length>0);assert.ok(o.ownerVisit.travelUnits>0&&o.ownerVisit.orderUnits===4);assert.equal(p.locationWard,o.ownerVisit.origin);check(s,money);
 const worker=s.people[o.worker],priorPaid=b.outlet.materialsPaid,priorArrived=b.outlet.arrived;advanceWorld(s,1);assert.equal(o.status,'dispatched');assert.equal(o.cash,0);assert.equal(o.paid,24);assert.equal(o.materials,16);assert.equal(o.wages,6);assert.ok(f.weekly.includes(o.worker));assert.equal(f.weekly.filter(id=>id===o.worker).length,1);assert.ok(f.statement.received['staple forward sale']>=24);assert.ok(f.statement.spent['industrial payroll']>=6);assert.deepEqual(worker.lastLawfulPay,{week:s.week,facility:f.id,amount:6});assert.equal(f.statement.spent['industrial payroll'],f.weekly.reduce((paid,id)=>{const receipt=s.people[id].lastLawfulPay;assert.equal(receipt.week,s.week);assert.equal(receipt.facility,f.id);return paid+receipt.amount;},0));
 const shipment=b.outlet.inTransit.find(x=>x.forwardOrder===o.id);assert.ok(shipment);assert.equal(shipment.quantity,8);assert.equal(shipment.paid,24);assert.equal(shipment.arrives,s.week+1);assert.ok(b.outlet.materialsPaid>=priorPaid+24);assert.equal(o.held,0);check(s,money);
 advanceWorld(s,1);assert.equal(o.status,'arrived');assert.equal(o.arrivedWeek,s.week);assert.ok(b.outlet.arrived>=priorArrived+8);assert.ok(!b.outlet.inTransit.some(x=>x.forwardOrder===o.id));check(s,money);
});
test('actual named worker unavailable triggers complete refund before raw work, no fabricated inventory or pay',()=>{
 const {s,o,b,money}=first();const w=s.people[o.worker];w.sick=20;advanceWorld(s,1);assert.equal(o.status,'default');assert.equal(o.refunded,24);assert.equal(o.paid,0);assert.equal(o.materials,0);assert.equal(o.wages,0);assert.equal(o.held,0);assert.ok((b.statement.received['staple forward refund']||0)>=24);check(s,money);
});
test('paid title remains physically held at processor if buyer cannot pay cart; it cannot be offered to other buyers',()=>{
 const {s,o,b,f,money}=first();const held=b.cash;pay(b,s.town,held,'fixture surprise expense');advanceWorld(s,1);assert.equal(o.status,'ready');assert.equal(o.paid,24);assert.equal(o.held,8);assert.equal(forwardHeld(s,f,o.item),8);assert.equal(uncommittedFinished(s,f,o.item),f.stock[o.item]-8);assert.ok(!b.outlet.inTransit.some(x=>x.forwardOrder===o.id));assert.equal(b.outlet.forwardReserved,24);
 // The fixture expense is an actual external debit, outside the ordinary
 // outlet trading statement; verify chain and escrow independently here.
 check(s,money,new Map([[b.id,held]]));pay(s.town,b,held,'fixture original cash restored');
 advanceWorld(s,1);assert.ok(['ready','dispatched','arrived'].includes(o.status));check(s,money);
});
test('same existing actual buyer owner as player can cancel before work, physically learn offer and explicitly place with real escrow/time',()=>{
 const {s,o,b,p,money}=first();s.playerId=p.id;detail(p);p.residence??={kind:'unrecorded'};
 const run=cmd=>{for(let i=0;i<20;i++){if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 8h');const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return;}throw Error('Blocked '+cmd);};
 while(p.locationWard!==b.ward)run('walk '+b.ward);const cash=b.cash,clock=s.clock.units;run('forwardcancel '+b.id);assert.equal(s.clock.units-clock,2);assert.equal(o.status,'cancelled');assert.equal(b.cash,cash+24);assert.equal(o.refunded,24);
 assert.throws(()=>act(s,'forwardorder '+b.id+' '+o.processor),/local owner|current offer/);
 while(p.locationWard!==3)run('walk 3');assert.match(forwardOfferView(s,p),/8 potatoes at 3d/);
 const t=s.clock.units,amt=b.cash;run('forwardorder '+b.id+' '+o.processor);const next=s.industry.forwardOrders.at(-1);assert.equal(s.clock.units-t,4);assert.equal(next.buyer,b.id);assert.equal(next.cash,24);assert.equal(b.cash,amt-24);assert.match(forwardOrderView(s,p),/reserved/);check(s,money);
 const d=mkdtempSync(tmpdir()+'/forward-');try{save(s,d+'/s');const clone=load(d+'/s');assert.deepEqual(clone,s);advanceWorld(s,2);advanceWorld(clone,2);assert.deepEqual(clone,s);check(s,money);}finally{rmSync(d,{recursive:true,force:true});}
});
