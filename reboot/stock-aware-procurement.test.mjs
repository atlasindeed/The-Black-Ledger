import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {ledgerAccounts} from './ledger-accounts.mjs';
import {employmentConflicts} from './employment.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const local=s=>s.industry.chains.filter(c=>c.localRetail);
const processor=(s,c)=>s.industry.facilities[c.facilities.at(-1)];
const arrivals=(s,c)=>s.industry.journal.filter(r=>r.week===s.week&&r.chain===c.id&&r.kind==='delivered'&&r.to===processor(s,c).name&&r.item===c.raw);
function invariant(s){
 assert.equal(census(s).money,6033006);assert.deepEqual(employmentConflicts(s),[]);
 assert.ok(ledgerAccounts(s).every(({account:a})=>Number.isSafeInteger(a.cash)&&a.cash>=0));
 for(const c of local(s)){
  const fs=c.facilities.map(i=>s.industry.facilities[i]);
  assert.equal(c.opening+c.created,c.converted+fs.reduce((n,f)=>n+(f.stock[c.raw]||0),0));
  assert.equal(c.converted,c.delivered+(c.spoiled||0)+fs.reduce((n,f)=>n+c.goods.reduce((n,g)=>n+(f.stock[g]||0),0),0));
  for(const r of arrivals(s,c))assert.equal(r.amount,2*r.qty);
 }
}
test('actual local processors consume held raw stock before buying additional paid-shift input, with no lost output or changed wholesale terms', {timeout:180000},()=>{
 const a=startIntegratedExperimental(1851),b=structuredClone(a);b.ordinaryStockAwareProcurement=true;
 const opening=local(a).map(c=>({chain:c.id,raw:processor(a,c).stock[c.raw],converted:c.converted}));
 advanceWorld(a,1);advanceWorld(b,1);invariant(a);invariant(b);
 let reduced=0;
 for(const old of local(a)){
  const c=local(b).find(x=>x.id===old.id),oldQ=arrivals(a,old).reduce((n,r)=>n+r.qty,0),newQ=arrivals(b,c).reduce((n,r)=>n+r.qty,0),f=processor(b,c),prior=opening.find(x=>x.chain===c.id);
  assert.equal(c.converted,old.converted);assert.deepEqual(f.weekly,processor(a,old).weekly);assert.ok(newQ<=oldQ);assert.equal(f.stock[c.raw]||0,prior.raw+newQ-(c.converted-prior.converted));
  if(newQ<oldQ)reduced++;
 }
 assert.ok(reduced>0,'at least one actual paid processor foregoes unnecessary raw purchase');
 const d=mkdtempSync(join(tmpdir(),'stock-aware-'));try{const p=join(d,'save');save(b,p);const q=load(p);assert.deepEqual(q,b);advanceWorld(b,1);advanceWorld(q,1);assert.deepEqual(q,b);invariant(q);}finally{rmSync(d,{recursive:true,force:true});}
});
