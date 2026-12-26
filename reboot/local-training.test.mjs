import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {act,actLocalTraining,census} from './game.mjs';import {prepareLocalTraining,publicTrainingOffer,publicStudy} from './civic.mjs';import {clockUnits,calendar} from './action-time.mjs';
function ordinary(){const s=startCampaign(1851);s.teacherTrainingPolicy=true;const p=s.people[0];act(s,'work 10');act(s,'study');while(p.locationWard!==5)act(s,'walk 5');while(s.week<4)act(s,'next');while(p.locationWard!==5)act(s,'walk 5');const t=calendar(s);if(t.dayUnit<32)act(s,'sleep '+(32-t.dayUnit)+'u');assert.equal(p.locationWard,5);assert.equal(s.week,4);return{s,p};}
test('actual local notice and shared timed grant, no invented payment or tuition before physical term; duplicate rejected',()=>{
 const {s,p}=ordinary(),money=census(s).money;assert.equal(p.cash,2);const before=JSON.stringify(s);assert.throws(()=>actLocalTraining(s,p,'localtraining teaching'),/current acquired/);assert.equal(JSON.stringify(s),before);
 const at=clockUnits(s),notice=actLocalTraining(s,p,'readtraining 13');assert.equal(clockUnits(s),at+2);assert.equal(notice.available,true);assert.equal(p.training?.teaching,undefined);const school=s.firms[13],cash=p.cash,treasury=s.government.cash,schoolCash=school.cash,unit=clockUnits(s);
 const r=actLocalTraining(s,p,'localtraining teaching');assert.equal(clockUnits(s),unit+16);assert.equal(r.tuition,16);assert.equal(p.cash,cash);assert.equal(s.government.cash,treasury-16);assert.equal(school.cash,schoolCash+16);assert.equal(p.training.teaching.terms,1);assert.equal(p.qualifications?.teaching,undefined);assert.equal(census(s).money,money);
 const after=JSON.stringify(s);assert.throws(()=>actLocalTraining(s,p,'localtraining teaching'));assert.equal(JSON.stringify(s),after);
});
test('controlled unavailable vacancy, no current notice, remote, insufficient treasury cannot spend or qualify',()=>{
 const {s,p}=ordinary();actLocalTraining(s,p,'readtraining 13');const money=census(s).money;
 for(const change of [
  t=>{t.people[p.id].locationWard=2;},
  t=>{t.people[p.id].knownTrainingOffer.week--;},
  t=>{t.firms[13].closed=1;},
  t=>{t.town.cash+=t.government.cash-1000;t.government.cash=1000;},
  t=>{t.people[p.id].school=0;},
  t=>{const q=t.people.find(q=>q.rep&&q.id!==p.id&&q.job!==13);q.schedule.current={action:'localtraining',school:13,start:t.clock.units,until:t.clock.units+16};},
 ]){const t=structuredClone(s),q=t.people[p.id];change(t);const before=JSON.stringify(t);assert.throws(()=>actLocalTraining(t,q,'localtraining teaching'));assert.equal(JSON.stringify(t),before);assert.equal(census(t).money,money);}
});
test('unflagged default government teacher grant is unavailable; self-funded teaching remains legacy',()=>{
 const s=startCampaign(1851),p=s.people[0];act(s,'work 10');act(s,'study');assert.equal(publicTrainingOffer(s,p,'teaching').available,false);const before=JSON.stringify(s);assert.throws(()=>actLocalTraining(s,p,'readtraining 13'));assert.equal(JSON.stringify(s),before);
});
