import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {enableOrdinarySources} from './source-land.mjs';
import {advanceWorld,act,actBusinessInput,census} from './game.mjs';
import {ownerInputAttendance,recordOwnerInputAttendance} from './owner-input-attendance.mjs';
import {fundedBusinessBuyer} from './industry.mjs';
import {clockUnits,forced} from './action-time.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('recorded actual self-employed owner work permits locally observed funded stock purchase equally for player and NPC', {timeout:180000},()=>{
 const s=startCampaign(1851);enableOrdinarySources(s);advanceWorld(s,38);
 const b=s.firms.find(b=>b.market==='cloth'),p=s.people[b.owner],f=s.industry.facilities.find(f=>f.sourceLand==='agriculture:6:01'),r=ownerInputAttendance(s,b),money=census(s).money;
 assert.equal(s.week,39);assert.ok(r&&r.units>0);assert.equal(r.person,p.id);assert.equal(r.ward,6);assert.equal(b.payrollReceipt.paid,0);assert.equal(b.shiftCost,0);assert.ok(b.cash>0);assert.ok(f.stock.flax>=4&&f.weekly.length>0);assert.equal(fundedBusinessBuyer(s,b),true);
 // Prior earned work is valid evidence at settlement; actual explicit visit
 // must still be local, and a fake remote work reservation cannot grant it.
 assert.notEqual(p.locationWard,r.ward);const before=structuredClone(s);assert.throws(()=>actBusinessInput(s,p,'inspectbusinessinput '+b.id));assert.deepEqual(s,before);
 const fake=structuredClone(s),fb=fake.firms[b.id],fp=fake.people[p.id],at=clockUnits(fake),a={action:'work',firm:fb.id,start:at,until:at+16};delete fb.ownerInputAttendance;fp.schedule.current=a;recordOwnerInputAttendance(fake,fp,a,16);assert.equal(fb.ownerInputAttendance,undefined);
 // Replay actual owner as controlled character, without injecting money/title.
 const original=s.playerId;s.playerId=p.id;
 for(let i=0;i<10&&p.locationWard!==r.ward;i++){if(forced(p))act(s,'sleep 8h');else act(s,'walk '+r.ward);}
 assert.equal(p.locationWard,r.ward);
 const seen=act(s,'inspectbusinessinput '+b.id),offer=seen.offers.find(q=>q.supplier===f.id);assert.ok(offer&&offer.quantity>=1);const cmd='buybusinessinput '+b.id+' '+f.id+' 1';
 for(const clear of [t=>{delete t.firms[b.id].ownerInputAttendance;},t=>{const x=t.firms[b.id];pay(x,t.town,x.cash,'controlled lack of business liquidity');}]){
  const z=structuredClone(s);clear(z);const snapshot=structuredClone(z);assert.throws(()=>actBusinessInput(z,z.people[p.id],cmd));assert.deepEqual(z,snapshot);
 }
 const npc=structuredClone(s);npc.playerId=original;
 const now=clockUnits(s),buyerBefore=b.cash,sellerBefore=f.cash,qty=f.stock.flax,held=b.stock.flax;
 const first=act(s,cmd),second=actBusinessInput(npc,npc.people[p.id],cmd);
 for(const x of [first,second]){assert.equal(x.quantity,1);assert.equal(x.paid,offer.price);assert.equal(x.buyerPaidLabor,0);assert.equal(x.buyerCasualPaid,0);assert.equal(x.buyerOwnerWork.person,p.id);assert.equal(x.buyerOwnerWork.ward,r.ward);assert.equal(x.buyerOwnerWork.units,r.units);assert.ok(x.supplierWorkers.length);assert.equal(x.units,4);}
 assert.equal(clockUnits(s)-now,4);assert.equal(clockUnits(npc)-now,4);assert.equal(b.cash,buyerBefore-offer.price);assert.equal(f.cash,sellerBefore+offer.price);assert.equal(f.stock.flax,qty-1);assert.equal(b.stock.flax,held+1);assert.equal(census(s).money,money);assert.equal(census(npc).money,money);
 const dir=mkdtempSync(join(tmpdir(),'owner-restock-'));try{const file=join(dir,'save');save(npc,file);const q=load(file);assert.deepEqual(q,npc);advanceWorld(q,1);advanceWorld(npc,1);assert.deepEqual(q,npc);}finally{rmSync(dir,{recursive:true,force:true});}
});
