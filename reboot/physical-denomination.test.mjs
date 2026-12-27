import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';import assert from 'node:assert/strict';import {planPhysicalDenomination} from './physical-denomination.mjs';import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {prepareLocalTextileOrders} from './local-textile.mjs';import {save,load} from './save.mjs';
test('physical pack denomination cannot create stock or spend unavailable funds and retains exact units',()=>{
 const p=planPhysicalDenomination({openedStock:1,retained:0,unitsPerLot:5,lotPrice:20,wanted:8,cash:12});assert.deepEqual(p,{unitsPerLot:5,unitPrice:4,opening:0,opened:1,ordered:8,sold:3,closing:2,paid:12});
 const q=planPhysicalDenomination({openedStock:0,retained:p.closing,unitsPerLot:5,lotPrice:20,wanted:8,cash:100});assert.equal(q.opened,0);assert.equal(q.sold,2);assert.equal(q.closing,0);assert.equal(q.paid,8);
 assert.throws(()=>planPhysicalDenomination({openedStock:0,retained:0,unitsPerLot:5,lotPrice:19,wanted:5,cash:10}));
});
test('actual city existing annual replacement demand uses indivisible household entitlements from physical opened lots and same dated budget, no new money',t=>{
 const scratch=mkdtempSync(join(tmpdir(),'ledger-denominations-'));
 t.after(()=>rmSync(scratch,{recursive:true}));
 const path=join(scratch,'denomination-focused.save');
 const s=startCampaign(1851),money=census(s).money;s.aggregateTextileDenomination=true;let reused=false,partial=false;for(let i=0;i<6;i++){const before=structuredClone(s);prepareLocalTextileOrders(s);assert.deepEqual(s,before);advanceWorld(s,1);assert.equal(census(s).money,money);const rows=s.wards.map(w=>w.localTextile.last);for(const r of rows){const d=r.denomination;assert.equal(d.opening+d.opened*d.unitsPerLot-d.sold,d.closing);assert.equal(r.waitingBefore-r.allotments,r.waitingAfter);assert.equal(r.paid,d.sold*d.unitPrice);partial||=d.closing>0;reused||=d.opened===0&&d.sold>0;}assert.equal(s.aggregateTextileBudget.paid,rows.reduce((n,r)=>n+r.paid,0));assert.ok(s.aggregateTextileBudget.paid<=s.aggregateTextileBudget.available);}
 assert.ok(partial&&reused);save(s,path);const q=load(path);assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);
});
