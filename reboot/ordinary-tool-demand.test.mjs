import test from 'node:test';
import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {settleOrdinaryToolDemand,toolView} from './ordinary-tool.mjs';
import {durableUseLimit} from './durable-use.mjs';
import {durablePurchaseSpace,verifyPossessions} from './possessions.mjs';
const toolChain=s=>s.industry.chains.find(c=>c.id==='farm-implements');
const seller=(s,c=toolChain(s))=>s.industry.facilities[c.facilities.at(-1)];
const tally=(s,c)=>assert.equal(c.byGood['farm-hoe'],(seller(s,c).stock['farm-hoe']||0)+(c.durableRetailSales?.units||0));
const selected=s=>s.people.filter(p=>p.selectedTool);
test('actual named grain and root workers pay a local staffed seller, own and select their tools, and accrue paid-work wear',()=>{
 const s=startPrototype(1851),money=census(s).money,player=s.people[s.playerId];
 assert.equal(selected(s).length,0);
 advanceWorld(s,2);
 assert.equal(census(s).money,money); assert.equal(player.selectedTool,undefined);
 const c=toolChain(s),f=seller(s,c),buyers=selected(s);
 assert.ok(buyers.length>=2);assert.equal(c.durableRetailSales.units,buyers.length);
 assert.equal(c.durableRetailSales.receipts,buyers.length*c.durableRetail.price);
 assert.equal(new Set(buyers.map(p=>p.industryJob)).size,2);
 for(const p of buyers){const x=p.durables.find(x=>x.id===p.selectedTool);assert.equal(x.origin.facility,f.id);assert.equal(x.owner,p.id);assert.equal(x.paid,c.durableRetail.price);assert.equal(p.locationWard,p.homeWard);assert.equal(p.wardProvision.fulfilled,true);assert.ok(p.lastLawfulPay.amount>0);}
 assert.ok(buyers.some(p=>p.durables.some(x=>x.item==='farm-hoe'&&x.lastToolWork?.paid>0&&x.wearUse.workUnits>0)));
 tally(s,c);verifyPossessions(s);
 const before=structuredClone(s);settleOrdinaryToolDemand(s);assert.deepEqual(s,before);
});
test('replacement is funded, retires precisely the worn matching item, and cannot happen without local staffed stock',()=>{
 const s=startPrototype(1853);advanceWorld(s,2);
 const c=toolChain(s),f=seller(s,c),p=selected(s).find(p=>p.lastLawfulPay.amount>0&&p.wardProvision.fulfilled&&p.cash>=16);
 assert.ok(p);const old=p.durables.find(x=>x.id===p.selectedTool);const oldId=old.id;
 // Controlled expiry state: not a claim that natural year-one wear is due.
 old.wearUse={workUnits:durableUseLimit(old),travelUnits:0,otherUnits:0,weightedUnits:durableUseLimit(old),lastObservedWeek:s.week};
 assert.equal(toolView(s,p).find(x=>x.id===oldId).due,true);
 const originalCash=p.cash,originalStock=f.stock['farm-hoe'],originalSellerCash=f.cash,money=census(s).money;
 f.stock['farm-hoe']=0;settleOrdinaryToolDemand(s);assert.equal(p.selectedTool,oldId);assert.equal(p.cash,originalCash);f.stock['farm-hoe']=originalStock;
 const roster=f.weekly;f.weekly=[];settleOrdinaryToolDemand(s);assert.equal(p.selectedTool,oldId);assert.equal(p.cash,originalCash);f.weekly=roster;
 const location=p.locationWard;p.locationWard=(location+1)%s.wards.length;settleOrdinaryToolDemand(s);assert.equal(p.selectedTool,oldId);p.locationWard=location;
 const balance=p.lastLawfulPay.amount;p.lastLawfulPay.amount=0;settleOrdinaryToolDemand(s);assert.equal(p.selectedTool,oldId);p.lastLawfulPay.amount=balance;
 const difference=p.cash-c.durableRetail.price;s.town.cash+=difference;p.cash-=difference;settleOrdinaryToolDemand(s);assert.equal(p.selectedTool,oldId);assert.equal(p.cash,c.durableRetail.price);p.cash+=difference;s.town.cash-=difference;
 // No unrelated slotless durable may be selected for retirement by category.
 const def={product:'farm-hoe',slot:null,label:'Farm hoe',volume:3};
 const other={...structuredClone(old),id:'unrelated-fixture',item:'household-hammer'};p.durables.unshift(other);
 assert.equal(durablePurchaseSpace(s,p,def,{fittedFor:p.id}).old,old);p.durables.shift();
 settleOrdinaryToolDemand(s);const x=p.durables.find(x=>x.id===p.selectedTool);
 assert.notEqual(x.id,oldId);assert.equal(x.replaced,oldId);assert.equal(p.durables.includes(old),false);
 assert.equal(p.cash,originalCash-c.durableRetail.price);assert.equal(f.cash,originalSellerCash+c.durableRetail.price);assert.equal(f.stock['farm-hoe'],originalStock-1);assert.equal(census(s).money,money);tally(s,c);verifyPossessions(s);
});
