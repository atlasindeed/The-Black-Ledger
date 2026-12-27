import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {enableOrdinarySources} from './source-land.mjs';
import {advanceWorld,census} from './game.mjs';
import {pay} from './market.mjs';
import {releaseIndustryJob} from './employment.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const source=s=>s.industry.chains.find(c=>c.directSource?.land==='agriculture:6:01');
test('full direct source with actual recent paid local demand still serves existing inventory through paid appointments and no new output', {timeout:180000},()=>{
 const opening=startCampaign(1851);enableOrdinarySources(opening);advanceWorld(opening,32);
 assert.equal(opening.week,33);const c=source(opening),f=opening.industry.facilities[c.facilities[0]],stock=f.stock.flax,money=census(opening).money,created=c.created,delivered=c.delivered;
 assert.equal(stock,f.capacity);assert.ok(f.cash>=12&&f.workers.length>0);assert.equal(c.businessInputFlow.last.week,32);assert.ok(c.businessInputFlow.last.paid>0);
 const rejected=[[s=>{const x=s.industry.facilities[f.id];pay(x,s.town,x.cash,'test withheld firm liquidity');},'unfunded'],
 [s=>{const x=s.industry.facilities[f.id];for(const id of [...x.workers])releaseIndustryJob(s,s.people[id]);x.capacityWorkers=0;},'no standing paid appointment']];
 for(const [setup,label] of rejected){
  const t=structuredClone(opening),tc=source(t),tf=t.industry.facilities[f.id];setup(t);advanceWorld(t,1);
  assert.equal(census(t).money,money,label);assert.equal(tf.weekly.length,0,label);assert.equal(tc.delivered,delivered,label);assert.equal(tc.created,created,label);assert.equal(tf.stock.flax,stock,label);assert.ok(!tf.lastSourceService||tf.lastSourceService.week!==t.week,label);
 }
 advanceWorld(opening,1);const service=f.lastSourceService;
 assert.equal(service.week,34);assert.equal(service.produced,0);assert.equal(service.onHand,stock);assert.ok(service.paid>0&&service.paidWorkers.length);
 assert.equal(c.created,created);assert.deepEqual(service.paidWorkers,f.weekly);
 assert.equal(service.paid,service.paidWorkers.reduce((n,id)=>{const p=opening.people[id];assert.equal(p.lastLawfulPay.week,34);assert.equal(p.lastLawfulPay.facility,f.id);assert.ok(p.lastLawfulPay.amount>0);return n+p.lastLawfulPay.amount;},0));
 assert.equal(census(opening).money,money);assert.ok(c.delivered>delivered);assert.equal(c.created,c.delivered+(f.stock.flax||0));assert.ok(f.stock.flax<stock);assert.equal(c.businessInputFlow.last.week,34);
 const dir=mkdtempSync(join(tmpdir(),'stock-service-'));try{const file=join(dir,'save');save(opening,file);const q=load(file);assert.deepEqual(q,opening);advanceWorld(q,1);advanceWorld(opening,1);assert.deepEqual(q,opening);assert.equal(census(q).money,money);assert.equal(opening.firms[c.businessInputFlow.last.buyer].closed,0);}finally{rmSync(dir,{recursive:true,force:true});}
});
