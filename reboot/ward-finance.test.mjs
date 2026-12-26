import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,census} from './game.mjs';
import {settleWardFinance} from './ward-finance.mjs';
import {load,save} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
function verify(s){
 for(const w of s.wards){
  const f=w.finance,r=f.last,p=w.production.last;
  assert.equal(r.week,s.week);
  assert.equal(r.rawLots,p.raw);assert.equal(r.exportedLots,p.exported);
  assert.equal(r.inputCosts,100*p.raw);assert.equal(r.exportReceipts,300*p.exported);
  assert.equal(r.domesticLots,p.domesticLots??0);assert.equal(r.domesticReceipts,300*(p.domesticLots??0));
  assert.equal(r.namedPayroll,p.wage);assert.equal(r.aggregatePayroll,p.aggregateWages);
  assert.equal(r.opening+r.netOperatingCash,r.closing);
  assert.equal(f.firstOpening+f.totals.outsideSettlementChange+f.totals.netOperatingCash,r.closing);
  assert.equal(r.openingTextiles+r.rawLots-r.exportedLots-r.domesticLots,r.closingTextiles);
 }
}
test('ordinary campaign reconciles cooperative cash and output separately from household purchasing',()=>{
 const s=startCampaign(),money=census(s).money;verify(s);
 for(let k=0;k<12;k++){advanceWorld(s,1);verify(s);assert.equal(census(s).money,money);}
 const dir=mkdtempSync(join(tmpdir(),'ward-finance-'));try{const file=join(dir,'save');save(s,file);const q=load(file);assert.deepEqual(q,s);advanceWorld(s,2);advanceWorld(q,2);assert.deepEqual(q,s);verify(s);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('unsold real output, operating loss and later external reserve change are not falsely labelled profit',()=>{
 const w={name:'test cooperative',cash:90,stock:{textiles:1}};
 const first=settleWardFinance(w,10,{opening:390,inputCosts:100,exportReceipts:0,namedPayroll:6,aggregatePayroll:194,rawLots:1,exportedLots:0,openingTextiles:0});
 assert.equal(first.netOperatingCash,-300);
 w.cash=150;w.stock.textiles=0;
 const next=settleWardFinance(w,11,{opening:50,inputCosts:0,exportReceipts:300,namedPayroll:6,aggregatePayroll:194,rawLots:0,exportedLots:1,openingTextiles:1});
 assert.equal(next.netOperatingCash,100);assert.equal(next.outsideSettlementChange,-40);
 assert.equal(w.finance.firstOpening+w.finance.totals.netOperatingCash+w.finance.totals.outsideSettlementChange,w.cash);
});
test('corrupt settlement is rejected, not assigned an invented balancing payment',()=>{
 const w={name:'bad',cash:101,stock:{textiles:0}};
 assert.throws(()=>settleWardFinance(w,1,{opening:100,inputCosts:0,exportReceipts:0,namedPayroll:0,aggregatePayroll:0,rawLots:0,exportedLots:0,openingTextiles:0}),/does not reconcile/);
});
