import test from 'node:test';import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census,actOrdinaryTool} from './game.mjs';
import {toolOffers,settleOrdinaryToolDemand} from './ordinary-tool.mjs';
import {enableOrdinarySharedCounters} from './ordinary-counter.mjs';
import {durableUseLimit} from './durable-use.mjs';
import {verifyPossessions} from './possessions.mjs';
import {stapleAvailability} from './industry.mjs';
import {trade} from './market.mjs';
test('same-ward funded replacement shares actual paid outlet work without creating stock, money or a second wage',()=>{
 const s=startPrototype(1851);advanceWorld(s,3);
 const c=s.industry.chains.find(c=>c.durableRetail),source=s.industry.facilities[c.facilities.at(-1)];
 // Dormant supplier and worn tool fixture. Actual tills, physical stock,
 // named farm employment and paid outlet capacity come from the fresh run.
 source.weekly=[];
 const p=s.people.find(p=>p.selectedTool&&p.cash>=16&&p.homeWard===6&&p.lastLawfulPay.amount>0&&p.wardProvision.fulfilled);
 const old=p.durables.find(x=>x.id===p.selectedTool),limit=durableUseLimit(old);
 old.wearUse={workUnits:limit,weightedUnits:limit,travelUnits:0,otherUnits:0,lastObservedWeek:s.week};
 assert.ok(toolOffers(s,p).every(q=>!q.available));
 enableOrdinarySharedCounters(s);
 const q=toolOffers(s,p).filter(q=>q.source!=null&&q.available).sort((a,b)=>a.facility-b.facility)[0];
 assert.ok(q);
 const outlet=s.industry.facilities[q.facility],a=outlet.outlet,last=a.lastWork,remaining=a.remainingUnits,paid=last.wage;
 const cash=[p.cash,source.cash,outlet.cash],stock=source.stock[c.main],money=census(s).money;
 assert.ok(paid>0);
 // Insufficient absolute service time makes this quote unavailable.
 a.remainingUnits=0;assert.ok(!toolOffers(s,p).some(x=>x.facility===outlet.id&&x.available));a.remainingUnits=remaining;
 // Only the actual local supplier can authorize the wholesale release.
 const owner=s.people[source.owner],location=owner.locationWard;owner.locationWard=(location+1)%s.wards.length;
 assert.ok(!toolOffers(s,p).some(x=>x.source===source.id));owner.locationWard=location;
 settleOrdinaryToolDemand(s);
 const replacement=p.durables.find(x=>x.id===p.selectedTool);
 assert.equal(replacement.replaced,old.id);assert.equal(replacement.origin.facility,outlet.id);assert.equal(replacement.productionOrigin.facility,source.id);assert.equal(replacement.owner,p.id);
 assert.equal(p.cash,cash[0]-q.price);assert.equal(source.cash,cash[1]+q.wholesale);assert.equal(outlet.cash,cash[2]+q.price-q.wholesale);
 assert.equal(source.stock[c.main],stock-1);assert.equal(outlet.stock[c.main],0);
 assert.equal(a.remainingUnits,remaining-q.units);assert.equal(last.wage,paid);
 assert.equal(last.availableUnits,last.tripUnits+last.handlingUnits+last.serviceUnits+a.remainingUnits);
 assert.equal(a.durableCounter.sold,1);assert.equal(c.durableRetailSales.counterUnits,1);assert.equal(c.byGood[c.main],c.durableRetailSales.units+source.stock[c.main]);
 assert.equal(census(s).money,money);verifyPossessions(s);
});
test('real nonfood stock at a paid mixed counter never appears in the provision catalog',()=>{
 const s=startPrototype(1853);advanceWorld(s,3);
 const c=s.industry.chains.find(c=>c.durableRetail),source=s.industry.facilities[c.facilities.at(-1)],outlet=s.industry.facilities.find(f=>f.outlet&&f.ward===6&&f.weekly.length&&f.outlet.remainingUnits>=2);
 assert.ok(outlet);const p=s.people.find(p=>!p.dead&&!p.departed&&p.locationWard===6),money=census(s).money;
 // Controlled real stock transfer exposes the existing food-category filter.
 assert.equal(trade(source,outlet,c.main,4,1,'counter catalog regression'),1);assert.equal(outlet.stock[c.main],1);
 assert.ok(stapleAvailability(s,p).every(q=>q.item!==c.main));assert.equal(census(s).money,money);
});

test('explicit actor uses the same funded local quote and paid counter capacity with ordinary time',()=>{
 const s=startPrototype(1853);advanceWorld(s,3);const c=s.industry.chains.find(c=>c.durableRetail),source=s.industry.facilities[c.facilities.at(-1)];
 source.weekly=[];const p=s.people.find(p=>p.selectedTool&&p.cash>=16&&p.homeWard===6&&p.lastLawfulPay.amount>0);
 const x=p.durables.find(x=>x.id===p.selectedTool),limit=durableUseLimit(x);x.wearUse={workUnits:limit,weightedUnits:limit,travelUnits:0,otherUnits:0,lastObservedWeek:s.week};
 enableOrdinarySharedCounters(s);const offer=toolOffers(s,p).find(q=>q.source!=null&&q.available),outlet=s.industry.facilities[offer.facility],cash=p.cash,remaining=outlet.outlet.remainingUnits,time=s.clock.units,money=census(s).money;
 const sale=actOrdinaryTool(s,p,'buytool '+offer.facility+' '+offer.product);
 assert.equal(s.clock.units,time+2);assert.equal(sale.source,source.id);assert.equal(sale.replaced,x.id);assert.equal(p.cash,cash-offer.price);assert.equal(outlet.outlet.remainingUnits,remaining-offer.units);assert.equal(census(s).money,money);
 assert.ok(!p.selectedTool);const selection=actOrdinaryTool(s,p,'selecttool '+sale.item);
 assert.equal(selection.selected,true);assert.equal(p.selectedTool,sale.item);verifyPossessions(s);assert.equal(s.clock.units,time+3);
});
