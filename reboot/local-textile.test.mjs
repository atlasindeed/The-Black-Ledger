import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {prepareLocalTextileOrders} from './local-textile.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
test('actual local textile replacement order spends documented prior food surplus, consumes existing lots, and exactly replays',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money;let positive=false;
 for(let i=0;i<6;i++){const before=structuredClone(s);const orders=prepareLocalTextileOrders(s);assert.deepEqual(s,before);advanceWorld(s,1);assert.equal(census(s).money,money);const rows=s.wards.map(w=>w.localTextile.last),paid=rows.reduce((n,x)=>n+x.paid,0);
  assert.ok(paid<=rows[0].cityResidual);
  assert.equal(s.town.poolLedger.last.spent['aggregate textile replacement']??0,paid);
  for(const [j,r] of rows.entries()){const f=s.wards[j].finance.last;assert.equal(r.openingLots-r.lots,r.closingLots);assert.equal(r.paid,r.lots*300);assert.equal(r.allotments,r.lots*50);assert.equal(f.domesticReceipts,r.paid);assert.equal(f.domesticLots,r.lots);assert.equal(f.openingTextiles+f.rawLots-f.exportedLots-f.domesticLots,f.closingTextiles);assert.equal(f.opening+f.netOperatingCash,f.closing);}
  positive||=paid>0;
 }
 assert.ok(positive);const d=mkdtempSync(tmpdir()+'/textile-order-');try{save(s,d+'/s');const q=load(d+'/s');assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);}finally{rmSync(d,{recursive:true,force:true});}
});
