import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign,} from './campaign-start.mjs';
import {enableOrdinarySources} from './source-land.mjs';
import {advanceWorld,census} from './game.mjs';
import {advanceUnits} from './clock.mjs';
import {clockUnits,timeOf} from './action-time.mjs';
import {chooseSellerAsk} from './seller-commodity-ask.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('ordinary surplus-price policy never raises standing ask just because observed cost makes a reduction impossible', {timeout:180000},()=>{
 const s=startCampaign(1851);enableOrdinarySources(s);advanceWorld(s,31);
 const f=s.industry.facilities.find(f=>f.sourceLand==='agriculture:6:01'),p=s.people[f.owner],money=census(s).money;
 assert.equal(s.week,32);
 const at=21382,unexpected=()=>{throw Error('Crossed weekly settlement in same local observation');};
 advanceUnits(s,unexpected,at-clockUnits(s),null,true);
 const k=p.knownCommodityAsk[f.id];assert.equal(k.unit,at);assert.equal(k.week,32);assert.equal(timeOf(at).weekday,6);assert.ok(k.onHand*3>=k.capacity);assert.ok(k.reference<k.ask&&k.book.outputCashCost>k.ask);
 const old=f.commodityAsk.price,events=s.events.length;
 assert.equal(chooseSellerAsk(s,p),null);
 advanceUnits(s,unexpected,4,null,true);
 assert.equal(f.commodityAsk.price,old);assert.equal(s.events.slice(events).filter(e=>e[2].kind==='ordinary commodity ask'&&e[2].facility===f.id).length,0);
 // Preserve earlier actual cost-compatible markdown (this is not a ban on price changes).
 assert.ok(f.commodityAsk.previous>f.commodityAsk.price&&f.commodityAsk.observedCost<=f.commodityAsk.price);assert.equal(census(s).money,money);
 const dir=mkdtempSync(join(tmpdir(),'ask-direction-'));try{const path=join(dir,'save');save(s,path);const q=load(path);assert.deepEqual(q,s);advanceWorld(q,1);advanceWorld(s,1);assert.deepEqual(q,s);assert.equal(census(s).money,money);}finally{rmSync(dir,{recursive:true,force:true});}
});
