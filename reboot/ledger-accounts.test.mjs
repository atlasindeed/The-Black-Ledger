import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,census,advanceWorld} from './game.mjs';
import {capitalBalances,ledgerAccounts} from './ledger-accounts.mjs';
import {civicWeek} from './civic.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';import {tmpdir} from 'node:os';
function assertPartition(s){
 const entries=ledgerAccounts(s),b=capitalBalances(s);
 assert.equal(entries.length,new Set(entries.map(r=>r.account)).size);
 assert.equal(b.total,census(s).money);assert.equal(b.local+b.external,b.total);
}
test('actual named depositor retains local capital; withdrawal and local route fare stay in the city',()=>{
 const s=startCampaign();act(s,'sleep 8h');act(s,'go reading-room');const base=capitalBalances(s);
 act(s,'bankdeposit 3');assert.deepEqual(capitalBalances(s),base);assert.equal(s.bank.savings.cash,3);
 act(s,'bankwithdraw 2');assert.deepEqual(capitalBalances(s),base);
 const route=s.transport.routes[0];pay(s.town,route,12,'controlled internal route receipt');
 assert.deepEqual(capitalBalances(s),base);assertPartition(s);
});
test('local to regional exchange, and outside wallet to local, move capital across the actual boundary once',()=>{
 const s=startCampaign(),base=capitalBalances(s);const outside=s.people.find(p=>p.departed===-1);
 pay(s.town,s.region,100,'controlled external goods purchase');assert.equal(capitalBalances(s).local,base.local-100);assert.equal(capitalBalances(s).external,base.external+100);
 pay(s.region,outside,40,'controlled external wage');assert.equal(capitalBalances(s).local,base.local-100);
 pay(outside,s.town,25,'controlled external purchase');assert.equal(capitalBalances(s).local,base.local-75);assert.equal(capitalBalances(s).total,base.total);assertPartition(s);
});
test('older saved fiscal observations are not mistaken for measured capital flight',()=>{
 const s=startCampaign(),g=s.government;
 const money=census(s).money;
 delete g.capitalAccounting;g.history=[{week:13,local:g.baseline*2,hungerRate:0}];s.week=26;civicWeek(s);
 const first=g.history.at(-1);assert.equal(first.pressure,null);assert.equal(first.capitalAccounting,1);assert.equal(first.local+first.external,money);assert.equal(first.afterPolicy.local+first.afterPolicy.external,money);
 s.week=39;civicWeek(s);assert.ok(Number.isFinite(g.history.at(-1).pressure));assertPartition(s);
});
test('published quarter measures and registry survive ordinary advancement and reload',()=>{
 const s=startCampaign();const total=census(s).money;advanceWorld(s,13);
 const g=s.government,first=g.history.at(-1);assert.equal(first.capitalAccounting,1);assert.equal(first.local+first.external,total);assert.equal(first.afterPolicy.local+first.afterPolicy.external,total);assert.equal(first.phase,"before policy");
 const dir=mkdtempSync(join(tmpdir(),'capital-'));try{const file=join(dir,'save');save(s,file);const q=load(file);assert.deepEqual(q,s);advanceWorld(s,13);advanceWorld(q,13);assert.deepEqual(q,s);assertPartition(s);}finally{rmSync(dir,{recursive:true,force:true});}
});
