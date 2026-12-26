import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';import {wageEvidence,payNamedWage} from './named-income.mjs';import {livelihoodAudit} from './livelihoods.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('actual named receipt records genuine single transfers, same-week sums, bounds and refusals',()=>{
 const s=startCampaign(1851,{fullWorld:true}),p=s.people[0],b=s.firms[12],money=census(s).money,initial=p.cash;
 assert.equal(payNamedWage(s,b,p,3,'shift','casual firm',b.id),3);
 assert.equal(payNamedWage(s,b,p,4,'shift','casual firm',b.id),4);
 assert.equal(p.cash,initial+7);assert.equal(wageEvidence(p)[0].paid,7);assert.equal(wageEvidence(p)[0].sources[0].transfers,2);
 assert.throws(()=>payNamedWage(s,b,{...p},3,'shift','casual firm',b.id),/Invalid named payment/);
 assert.throws(()=>payNamedWage(s,b,p,b.cash+1,'shift','casual firm',b.id),/Insufficient/);
 assert.equal(wageEvidence(p)[0].paid,7);
 for(let i=0;i<5;i++){s.week++;payNamedWage(s,b,p,1,'shift','casual firm',b.id);}
 assert.equal(wageEvidence(p).length,4);assert.equal(census(s).money,money);
});
test('actual ordinary full-world payroll sources reconcile to retained individual evidence without invented income',()=>{
 const s=startCampaign(1851,{fullWorld:true}),money=census(s).money,channels=new Set(),d=mkdtempSync(join(tmpdir(),'wage-evidence-'));
 try{for(let i=0;i<12;i++){advanceWorld(s,1);assert.equal(census(s).money,money);
 for(const p of s.people){for(const w of wageEvidence(p)){assert.equal(w.paid,w.sources.reduce((n,r)=>n+r.paid,0));for(const r of w.sources)channels.add(r.channel);}
 const w=wageEvidence(p).find(w=>w.week===s.week);if(p.lastLawfulPay?.week===s.week&&p.lastLawfulPay.amount>0)assert.ok(w?.sources.some(x=>x.channel==='industrial'&&x.employer===p.lastLawfulPay.facility&&x.paid>=p.lastLawfulPay.amount));}
 for(const b of s.firms){const r=b.payrollReceipt;if(r?.week!==s.week)continue;for(const e of r.employees.filter(x=>x.paid>0)){const p=s.people[e.person];if(!p.dead&&!p.departed)assert.ok(wageEvidence(p).find(x=>x.week===s.week)?.sources.some(x=>x.channel==='standing firm'&&x.employer===b.id&&x.paid>=e.paid));}}
 }
 assert.ok(['standing firm','cooperative','industrial','public','omnibus'].every(x=>channels.has(x)),[...channels].join(','));
 const a=livelihoodAudit(s);assert.ok(a.people.some(p=>p.supportEvidence.wages.length>0));save(s,join(d,'save'));assert.deepEqual(load(join(d,'save')),s);
 console.log('observed channels',[...channels].join(','));
 }finally{rmSync(d,{recursive:true,force:true});}
});
