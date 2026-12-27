import test from 'node:test';import assert from 'node:assert/strict';
import {startPrototype} from './prototype-profile.mjs';
import {advanceWorld,actSellerAsk,actOrdinaryTool,census} from './game.mjs';
import {enableOrdinarySharedCounters} from './ordinary-counter.mjs';
import {ordinaryDurableWholesaleAsk,ordinarySupplierAsk,sellerAskView} from './seller-commodity-ask.mjs';
import {toolOffers} from './ordinary-tool.mjs';
import {durableUseLimit} from './durable-use.mjs';
import {verifyPossessions} from './possessions.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const setup=()=>{const s=startPrototype(1851);advanceWorld(s,3);enableOrdinarySharedCounters(s);
 const c=s.industry.chains.find(c=>c.durableRetail),f=s.industry.facilities[c.facilities.at(-1)],owner=s.people[f.owner];f.weekly=[];
 const buyer=s.people.find(p=>p.selectedTool&&p.cash>=16&&p.homeWard===6&&p.lastLawfulPay.amount>0&&p.wardProvision.fulfilled);
 const x=buyer.durables.find(x=>x.id===buyer.selectedTool),limit=durableUseLimit(x);x.wearUse={workUnits:limit,weightedUnits:limit,travelUnits:0,otherUnits:0,lastObservedWeek:s.week};
 return {s,c,f,owner,buyer,x};};
test('controlling player can list and revoke their ordinary durable wholesale stock through common timed proprietor actions',()=>{
 const {s,c,f,owner,buyer,x}=setup(),money=census(s).money;
 // Control the real existing majority owner in this fixture; no title or cash is granted.
 s.playerId=owner.id;owner.residence??={kind:'unrecorded'};
 assert.equal(ordinaryDurableWholesaleAsk(s,c,f),null);assert.ok(!toolOffers(s,buyer).some(q=>q.source===f.id));
 const before=s.clock.units,cash=f.cash;
 assert.throws(()=>actSellerAsk(s,buyer,'readcommodityask '+f.id),/local controlling/);
 assert.throws(()=>actSellerAsk(s,owner,'setcommodityask '+f.id+' 5'),/acquired/);
 assert.equal(s.clock.units,before);
 const obs=actSellerAsk(s,owner,'readcommodityask '+f.id);
 assert.equal(obs.ask,null);assert.equal(obs.item,c.main);assert.equal(obs.onHand,f.stock[c.main]);assert.equal(obs.channel,'durable wholesale');assert.equal(s.clock.units,before+2);
 const offer=actSellerAsk(s,owner,'setcommodityask '+f.id+' 5');
 assert.equal(offer.price,5);assert.equal(offer.owner,owner.id);assert.equal(f.cash,cash);assert.equal(s.clock.units,before+6);
 const q=toolOffers(s,buyer).find(q=>q.source===f.id&&q.available);assert.ok(q);assert.equal(q.wholesale,5);
 const location=owner.locationWard;owner.locationWard=(location+1)%s.wards.length;
 assert.ok(toolOffers(s,buyer).some(q=>q.source===f.id&&q.wholesale===5&&q.available));owner.locationWard=location;
 const dir=mkdtempSync(join(tmpdir(),'durable-wholesale-consent-'));try{
  const path=join(dir,'state');save(s,path);const l=load(path);assert.deepEqual(l,s);const lc=l.industry.chains.find(c=>c.durableRetail),lf=l.industry.facilities[f.id],lp=l.people[owner.id],lb=l.people[buyer.id];
  assert.equal(ordinaryDurableWholesaleAsk(l,lc,lf),5);
  // The same saved listing has two valid continuations: authorize a funded
  // purchase, or revoke before the purchase with the titleholder action.
  actSellerAsk(l,lp,'readcommodityask '+lf.id);const r=actSellerAsk(l,lp,'setcommodityask '+lf.id+' 0');
  assert.equal(r.revoked,true);assert.equal(ordinaryDurableWholesaleAsk(l,lc,lf),null);
  const revokedPath=path+'.revoked';save(l,revokedPath);const reloaded=load(revokedPath);assert.deepEqual(reloaded,l);assert.equal(ordinaryDurableWholesaleAsk(reloaded,reloaded.industry.chains.find(c=>c.durableRetail),reloaded.industry.facilities[lf.id]),null);
  assert.ok(sellerAskView(l,lp).some(row=>row.item===lc.main));assert.ok(!toolOffers(l,lb).some(q=>q.source===lf.id));
  const before=structuredClone(l);assert.throws(()=>actOrdinaryTool(l,lb,'buytool '+q.facility+' '+q.product));assert.deepEqual(l,before);
  assert.equal(census(l).money,money);verifyPossessions(l);
  console.log(JSON.stringify({fixture:'revoked saved continuation',owner:lp.id,revocation:r,attemptRejected:true,stateUnchanged:true,money:census(l).money}));
 }finally{rmSync(dir,{recursive:true,force:true});}
 const outlet=s.industry.facilities[q.facility],buyerCash=buyer.cash,outletCash=outlet.cash,stock=f.stock[c.main],remain=outlet.outlet.remainingUnits;
 const sale=actOrdinaryTool(s,buyer,'buytool '+q.facility+' '+q.product);
 assert.equal(sale.wholesale,5);assert.equal(sale.replaced,x.id);assert.equal(f.cash,cash+5);assert.equal(f.stock[c.main],stock-1);
 assert.equal(outlet.cash,outletCash+q.price-5);assert.equal(buyer.cash,buyerCash-q.price);assert.equal(outlet.outlet.remainingUnits,remain-q.units);assert.equal(census(s).money,money);
 assert.ok(s.industry.journal.some(row=>row.kind==='ordinary durable counter wholesale'&&row.amount===5&&row.supplier===f.id&&row.facility===outlet.id&&row.authorization.owner===owner.id&&row.authorization.price===5&&row.authorization.unit===offer.unit&&row.authorization.product===c.main));
 assert.equal(ordinaryDurableWholesaleAsk(s,c,f),5);
 assert.equal(census(s).money,money);verifyPossessions(s);
 console.log(JSON.stringify({fixture:'player-controlled existing proprietor',offer,sale,producer:[cash,f.cash],buyer:[buyerCash,buyer.cash],counter:[outletCash,outlet.cash],stock:[stock,f.stock[c.main]],remainingService:[remain,outlet.outlet.remainingUnits],receipt:outlet.outlet.durableCounter.last,money:census(s).money}));
});
test('NPC proprietor can explicitly revoke and relist without changing default positive input contract behavior',()=>{
 const {s,c,f,owner,buyer}=setup();assert.equal(ordinaryDurableWholesaleAsk(s,c,f),4);
 const before=s.clock.units;actSellerAsk(s,owner,'readcommodityask '+f.id);
 const r=actSellerAsk(s,owner,'setcommodityask '+f.id+' 0');assert.equal(s.clock.units,before+6);assert.equal(r.revoked,true);assert.equal(ordinaryDurableWholesaleAsk(s,c,f),null);
 assert.ok(!toolOffers(s,buyer).some(q=>q.source===f.id));
 actSellerAsk(s,owner,'readcommodityask '+f.id);
 actSellerAsk(s,owner,'setcommodityask '+f.id+' 3');
 assert.equal(ordinaryDurableWholesaleAsk(s,c,f),3);assert.ok(toolOffers(s,buyer).some(q=>q.source===f.id&&q.wholesale===3&&q.available));
 // Controlled stale title markers cannot authorize a quote after owner changes.
 const newOwner=s.people.find(p=>p.id!==owner.id&&p.id!==s.playerId&&!p.dead&&!p.departed&&p.age>=18);
 const shares=f.shares;f.shares={...shares,[owner.id]:50};assert.equal(ordinaryDurableWholesaleAsk(s,c,f),null);f.shares=shares;f.owner=newOwner.id;assert.equal(ordinaryDurableWholesaleAsk(s,c,f),null);
 f.shares={[newOwner.id]:100};assert.equal(ordinaryDurableWholesaleAsk(s,c,f),4);
 f.owner=s.playerId;f.shares={[s.playerId]:100};assert.equal(ordinaryDurableWholesaleAsk(s,c,f),null);f.owner=owner.id;f.shares=shares;
 const ordinary=s.industry.chains.find(c=>c.businessInput),supplier=s.industry.facilities[ordinary.facilities.at(-1)];
 assert.equal(ordinarySupplierAsk(s,ordinary,supplier),ordinary.businessInput.price);
});
