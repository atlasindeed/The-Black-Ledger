import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';
import {facilityWard} from './information.mjs';
import {lawfulJobsView,observeLawfulJobs,applyLawfulJob,prepareLawfulIndustry,releaseIndustryJob,lawfulIndustryPaid} from './industry.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const grain=s=>s.industry.facilities.find(f=>f.name==='Guild Grain Mill');
function vacancy(s,f){const q=s.people[f.workers.at(-1)];releaseIndustryJob(s,q);return q;}
test('ordinary player walks to a public lawful vacancy, applies in an hour and gets only actual attended payroll',()=>{
 const s=start(),p=s.people[s.playerId],money=census(s).money,f=grain(s);vacancy(s,f);
 assert.throws(()=>act(s,'lawfulapply '+f.id),/local funded wage notice/);
 while(p.locationWard!==facilityWard(f))act(s,'walk '+facilityWard(f));
 assert.match(lawfulJobsView(s,p),/Guild Grain Mill.*6d\/week/);
 const before=s.clock.units,cash=p.cash;act(s,'lawfulapply '+f.id);assert.equal(s.clock.units-before,4);assert.equal(p.cash,cash);assert.equal(p.industryJob,f.id);assert.ok(f.workers.includes(p.id));
 advanceWorld(s,1);assert.equal(p.lastLawfulPay.facility,f.id);assert.equal(p.lastLawfulPay.amount,6);assert.equal(p.schedule.lastWeekWork['industry:'+f.id],10);assert.ok(lawfulIndustryPaid(s,p));
 const beforeResign=s.clock.units;act(s,'lawfulresign');assert.equal(s.clock.units-beforeResign,2);assert.ok(p.industryJob==null&&!f.workers.includes(p.id));assert.equal(census(s).money,money);
});
test('vacancy is not a grant: stale or unfunded opening retains original lawful job',()=>{
 const s=start(),money=census(s).money,f=grain(s),from=s.industry.facilities.find(f=>f.name==='Cobb Provisions Works'),p=s.people[from.workers.find(id=>s.people[id].homeWard===3)];vacancy(s,f);p.locationWard=3;observeLawfulJobs(s,p);assert.ok(p.knownLawfulJobs[f.id]);
 pay(f,s.town,f.cash);const before=structuredClone(s);assert.throws(()=>applyLawfulJob(s,p,f),/funded/);assert.deepEqual(s,before);assert.equal(p.industryJob,from.id);assert.ok(from.workers.includes(p.id));assert.equal(census(s).money,money);
});
test('coarse local applicant chooses a funded better opening after two actual household food shortfalls',()=>{
 const s=start(),money=census(s).money,f=grain(s),from=s.industry.facilities.find(f=>f.name==='Cobb Provisions Works'),p=s.people[from.workers.find(id=>s.people[id].homeWard===3)];
 // Fixture removes discretionary savings to stress a real low-wage job; no simulated wage/meal records are fabricated.
 for(let w=0;w<2;w++){if(p.cash)pay(p,s.town,p.cash,'fixture spent savings');advanceWorld(s,1);assert.equal(p.lastLawfulPay.amount,2);assert.equal(p.wardProvision.fulfilled,false);assert.equal(p.industryJob,from.id);}
 assert.equal(p.lawfulDistress,1);if(p.cash)pay(p,s.town,p.cash,'fixture spent savings');vacancy(s,f);
 advanceWorld(s,1);assert.equal(p.industryJob,f.id);assert.ok(f.workers.includes(p.id)&&!from.workers.includes(p.id));
 assert.equal(p.lawfulApplicationTime.units,4);assert.equal(p.lawfulApplicationTime.ward,p.homeWard);
 assert.equal(p.lastLawfulPay.amount,6);assert.ok(lawfulIndustryPaid(s,p));assert.equal(p.wardProvision.fulfilled,true);assert.equal(p.cash,2);
 assert.equal(census(s).money,money);
});
test('accepted lawful post and acquired notices persist through save/reload',()=>{
 const s=start(),p=s.people[s.playerId],f=grain(s);vacancy(s,f);
 while(p.locationWard!==facilityWard(f))act(s,'walk '+facilityWard(f));
 observeLawfulJobs(s,p);act(s,'lawfulapply '+f.id);const d=mkdtempSync(tmpdir()+'/job-choice-');
 try{save(s,d+'/save');const t=load(d+'/save');assert.deepEqual(t,s);advanceWorld(s,2);advanceWorld(t,2);assert.deepEqual(t,s);}finally{rmSync(d,{recursive:true,force:true});}
});

test('a genuine voluntary local transfer after two recorded missed commutes preserves the vacated old-post evidence',()=>{
 const s=start(),money=census(s).money,f=s.industry.facilities.find(f=>f.name==='Cobb Provisions Works'),q=s.people[f.workers[0]];q.homeWard=7;q.locationWard=7;
 for(let n=0;n<2;n++){if(q.cash)pay(q,s.town,q.cash,'fixture unavailable fare money');advanceWorld(s,1);assert.equal(q.lastCommute.week,s.week);assert.equal(q.lastCommute.days,0);assert.ok(!f.weekly.includes(q.id));}
 assert.equal(f.missedCommutes[q.id].count,1);if(q.cash)pay(q,s.town,q.cash,'fixture unavailable fare money');advanceWorld(s,1);
 const events=s.events.filter(e=>e[0]===s.week&&e[2].actors?.includes(q.id)),vacant=events.filter(e=>e[2].kind==='industrial vacancy'&&e[2].facility===f.id),voluntary=events.filter(e=>e[2].kind==='lawful wage application'&&e[2].from===f.id);
 assert.equal(vacant.length,1);assert.equal(voluntary.length,1);assert.equal(vacant[0][2].reason,'voluntary transfer after two recorded missed commutes');assert.deepEqual(vacant[0][2].missedWeeks,[s.week-2,s.week-1]);assert.equal(q.industryJob,voluntary[0][2].facility);assert.ok(!f.workers.includes(q.id));assert.equal(census(s).money,money);
});
