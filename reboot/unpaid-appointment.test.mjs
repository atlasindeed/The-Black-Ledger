import test from 'node:test';
import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('valid underfunded outlet records current zero pay, then voluntary local resignation and real cooperative wage after actual missed meals',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,12);
 const f=s.industry.facilities.find(f=>f.outlet&&f.weekly?.length&&s.people[f.weekly[0]].partner==null);
 const p=s.people[f.weekly[0]];assert.ok(p.lastLawfulPay.amount>0);
 for(let i=0;i<2;i++){if(f.cash)pay(f,s.town,f.cash,'test restricted outlet funds');if(p.cash)pay(p,s.town,p.cash,'test spent personal reserves');advanceWorld(s,1);assert.deepEqual(p.lastLawfulPay,{week:s.week,facility:f.id,amount:0});assert.equal(p.industryJob,f.id);assert.ok(f.workers.includes(p.id));assert.equal(p.wardProvision.fulfilled,false);}
 if(f.cash)pay(f,s.town,f.cash,'test restricted outlet funds');if(p.cash)pay(p,s.town,p.cash,'test spent personal reserves');
 const dir=mkdtempSync(tmpdir()+'/unpaid-');try{save(s,dir+'/save');const twin=load(dir+'/save');advanceWorld(s,1);advanceWorld(twin,1);assert.deepEqual(s,twin);}finally{rmSync(dir,{recursive:true,force:true});}
 assert.equal(p.industryJob,undefined);assert.ok(!f.workers.includes(p.id));assert.equal(p.wardJob.ward,p.homeWard);assert.ok(p.wardJob.earned>0);assert.ok(p.wardProvision.fulfilled);assert.equal(p.lawfulApplicationTime.units,2);assert.ok(p.wardApplicationTime.start>=p.lawfulApplicationTime.start+2);
 const event=s.events.find(e=>e[2].kind==='unpaid industrial departure'&&e[2].actors.includes(p.id));assert.equal(event[2].unpaidWeeks,2);assert.equal(census(s).money,money);
});
test('unpaid post alone does not force resignation where an actual household supports the worker',()=>{
 const s=start(),money=census(s).money;advanceWorld(s,3);const f=s.industry.facilities.find(f=>f.outlet&&f.weekly?.length);const p=s.people[f.weekly[0]];assert.ok(p.partner!=null);
 for(let i=0;i<4;i++){if(f.cash)pay(f,s.town,f.cash,'test restricted outlet funds');if(p.cash)pay(p,s.town,p.cash,'test spent personal reserves');advanceWorld(s,1);assert.equal(p.lastLawfulPay.amount,0);assert.ok(p.wardProvision.fulfilled);assert.equal(p.industryJob,f.id);}
 assert.equal(census(s).money,money);
});
