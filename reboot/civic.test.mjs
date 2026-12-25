import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census,advanceWorld,act} from './game.mjs';
import {civicWeek,publicApply,publicStudy,civicView} from './civic.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
test('real separate treasury, federal reserve and named government payroll conserve money',()=>{
 const s=start(),before=census(s).money,g=s.government,paid=g.paid;
 const people=s.people.filter(p=>p.civicJob);assert.equal(people.length,14);assert.ok(people.some(p=>p.civicJob==='attorney'&&p.qualifications.law));assert.ok(people.every(p=>!p.industryJob&&!p.wardJob));
 advanceWorld(s,13);assert.ok(g.paid>paid&&g.taxes>0);assert.equal(census(s).money,before);assert.match(civicView(s),/attorney/);
});
test('severe disruption can deny municipal credit; a funded approved loan moves existing outside money',()=>{
 for(const adverse of [false,true]){
  const s=start(),money=census(s).money;pay(s.town,s.region,s.town.cash-10000);s.week=13;
  if(adverse)for(let i=0;i<180;i++)s.events.push([13,'fictional reported offence',{kind:'fine',actors:[]}]);
  const reserve=s.federal.cash;civicWeek(s);
  assert.equal(census(s).money,money);const a=s.events.filter(e=>e[2].kind==='municipal credit').at(-1);assert.ok(a);
  assert.equal(a[2].approved,!adverse);if(adverse)assert.equal(s.federal.cash,reserve);else assert.ok(s.federal.cash<reserve&&s.government.loans>0);
 }
});
test('professional qualifications use paid weekly terms and allow a qualified adult to apply',()=>{
 const s=start(),p=s.people[0],money=census(s).money;assert.throws(()=>publicApply(s,p,'attorney'),/qualification/);
 assert.throws(()=>publicStudy(s,p,'law'),/schooling/);
 // Controlled fixture for tuition and vacancy rules; ordinary player commands use these same functions.
 pay(s.town,p,180);p.school=1;
 for(let i=0;i<8;i++){s.week=i+1;publicStudy(s,p,'law');if(i===0)assert.throws(()=>publicStudy(s,p,'law'),/per week/);}
 assert.equal(p.qualifications.law,true);publicApply(s,p,'attorney');assert.equal(p.civicJob,'attorney');assert.equal(census(s).money,money);
});
test('civic fiscal and career state survive real save/load',()=>{
 const d=mkdtempSync(tmpdir()+'/civic-');try{const s=start();advanceWorld(s,13);const file=d+'/s';save(s,file);const t=load(file);assert.deepEqual(s,t);advanceWorld(s,13);advanceWorld(t,13);assert.deepEqual(s,t);}finally{rmSync(d,{recursive:true,force:true});}
});

test('fresh six-penny player can earn wages, study law and earn an attorney salary through ordinary actions',()=>{
 const s=start(),p=s.people[0],money=census(s).money;assert.equal(p.cash,6);
 const run=cmd=>{if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 2');act(s,cmd);};
 for(let i=0;i<1200&&!p.qualifications?.law;i++){
  if(p.sick){run('next');continue;}
  if(p.cash<16){const b=[10,11,12,13].map(i=>s.firms[i]).find(b=>!b.closed&&b.cash>=24);if(!b){run('next');continue;}run('work '+b.id);continue;}
  if(!p.school){run('study');continue;}
  if(p.training?.law?.lastWeek===s.week){run('next');continue;}
  run('study law');
 }
 assert.equal(p.qualifications?.law,true);run('publicapply attorney');const before=p.cash;run('wait 2');assert.equal(p.civicJob,'attorney');assert.ok(p.cash>before);assert.equal(census(s).money,money);
});

test('same transferable facility shares accept real capital, with a foreign levy only under active policy',async()=>{
 const { investIndustry,industryQuote }=await import('./industry.mjs');const s=start(),money=census(s).money;const f=s.industry.facilities.find(f=>!f.outside),outside=s.people.find(p=>p.departed===-1&&p.id!==f.owner);
 const price=industryQuote(f);pay(s.region,outside,price+50);s.government.policy={kind:'local recovery',until:26,foreignEntryTax:.10};const old=s.government.cash;
 const result=investIndustry(s,outside,f);assert.equal(f.shares[outside.id],25);assert.equal(result.levy,Math.ceil(price*.10));assert.equal(s.government.cash,old+result.levy);assert.equal(census(s).money,money);
});
