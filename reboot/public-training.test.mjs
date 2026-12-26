import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,census} from './game.mjs';
import {publicResign,publicTrainingOffer,publicStudy} from './civic.mjs';
import {clockUnits} from './action-time.mjs';
import {pay} from './market.mjs';
function opening(){
 const s=startCampaign(),p=s.people[s.playerId];for(const c of ['work 0','work 0','study','wait 3','sleep 8h'])act(s,c);
 assert.equal(s.week,4);assert.equal(p.school,1);assert.equal(p.qualifications?.medicine,undefined);
 return {s,p};
}
test('ordinary player may earn school access and receive the same actual vacancy-backed tuition on scheduled term',()=>{
 const {s,p}=opening(),money=census(s).money;
 assert.equal(publicTrainingOffer(s,p,'medicine').available,false);
 const doctor=s.people[s.government.clinic.provider];publicResign(s,doctor);
 assert.equal(s.government.clinic.provider,null);assert.equal(publicTrainingOffer(s,p,'medicine').available,true);
 let before=p.cash,treasury=s.government.cash,school=s.firms[13].cash,now=clockUnits(s);
 act(s,'study medicine');
 assert.equal(p.cash,before);assert.equal(s.government.cash,treasury-16);assert.equal(s.firms[13].cash,school+16);
 assert.equal(clockUnits(s),now+16);assert.deepEqual(p.training.medicine,{terms:1,lastWeek:4});
 assert.equal(p.qualifications?.medicine,undefined);assert.equal(s.government.trainingSupport.medicine.student,p.id);
 assert.equal(s.government.trainingSupport.medicine.paid,16);
 assert.throws(()=>publicStudy(s,p,'medicine'),/One funded/);assert.equal(census(s).money,money);
 const other=s.people.find(q=>q.id!==p.id&&q.school&&!q.dead&&!q.departed&&q.age>=18&&q.age<60&&!q.civicJob&&q.job==null&&q.industryJob==null&&q.transitJob==null);
 assert.ok(other);assert.equal(publicTrainingOffer(s,other,'medicine').available,false);
});
test('closed school and unavailable treasury cannot fabricate a sponsored term',()=>{
 const {s,p}=opening();publicResign(s,s.people[s.government.clinic.provider]);
 const money=census(s).money,school=s.firms[13],cash=p.cash,treasury=s.government.cash;
 school.closed=1;assert.equal(publicTrainingOffer(s,p,'medicine').available,false);assert.throws(()=>publicStudy(s,p,'medicine'),/schooling/);
 assert.equal(p.cash,cash);assert.equal(s.government.cash,treasury);assert.equal(p.training,undefined);
 school.closed=0;pay(s.government,s.town,s.government.cash-1000,'controlled exhausted budget');
 assert.equal(publicTrainingOffer(s,p,'medicine').available,false);
 assert.equal(census(s).money,money);
});
