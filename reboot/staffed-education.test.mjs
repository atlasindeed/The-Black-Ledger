import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';import {act,actStaffedEducation,actTravelForActor,census} from './game.mjs';import {clockUnits,forced,isOccupied,timeOf} from './action-time.mjs';import {visibleLessons} from './staffed-education.mjs';import {pay} from './market.mjs';import {save,load} from './save.mjs';
function earnTeaching(s){const p=s.people[s.playerId];const run=cmd=>{if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 2');act(s,cmd);};
 for(let i=0;i<1000&&!p.qualifications?.teaching;i++){if(p.sick){run('next');continue;}if(p.cash<16){const f=[10,11,12,13].map(i=>s.firms[i]).find(x=>!x.closed&&x.cash>=24);if(!f){run('next');continue;}run('work '+f.id);continue;}if(!p.school){run('study');continue;}if(p.training?.teaching?.lastWeek===s.week){run('next');continue;}run('study teaching');}
 assert.equal(p.qualifications?.teaching,true);while(p.locationWard!==5)run('walk 5');for(let n=0;n<16&&p.job!==13;n++){try{run('apply 13')}catch{run('work 13')}}assert.equal(p.job,13);run('wait 2');return p;
}
function can(s,q){return q?.rep&&!q.dead&&!q.departed&&!q.sick&&q.age>=18&&!q.school&&q.cash>=16&&!forced(q)&&!isOccupied(q,clockUnits(s));}
const witness=(s,p)=>()=>s.people.filter(q=>q!==p&&can(s,q)&&q.locationWard===5).sort((a,b)=>Number(a.job!=null)-Number(b.job!=null))[0];
function reachBooking(s,p){const b=s.firms[13],find=witness(s,p);for(let n=0;n<900;n++){
 const t=timeOf(clockUnits(s));let q=find();if(p.locationWard!==5&&!forced(p)){act(s,'walk 5');continue;}
 if(t.weekday<=5&&t.dayUnit>=32&&t.dayUnit<=46&&!forced(p)&&p.schedule.workDayUnits<=14&&q){
   try{let o=b.teachingOffers?.[p.id];if(!o||o.completed||o.expires<clockUnits(s)+16)act(s,'offerlesson 13');q=find();if(q&&visibleLessons(s,q).some(x=>x.teacher===p.id))return q;}catch{}
 }
 if(!q&&t.dayUnit>=24&&t.dayUnit<40){const q=s.people.find(q=>q!==p&&can(s,q)&&q.job==null);if(q&&q.locationWard!==5){try{actTravelForActor(s,q,5);continue;}catch{}}}
 if(forced(p)||t.dayUnit>=88||t.dayUnit<20)act(s,'sleep 1h');else act(s,'idle 30m');
 }throw Error('no actual local adult accepted opening opportunity');
}
for(const seed of [1851,1853])test('fresh sixpence '+seed+' earns named teacher job; actual paired local adult education, one tuition and normal payroll; exact replay',()=>{
 const s=startCampaign(seed),money=census(s).money;assert.equal(s.people[s.playerId].cash,6);assert.equal(visibleLessons(s,s.people[s.playerId]).length,0);assert.throws(()=>actStaffedEducation(s,s.people[s.playerId],'offerlesson 13'),/qualified/);const teacher=earnTeaching(s),q=reachBooking(s,teacher),b=s.firms[13],d=mkdtempSync(join(tmpdir(),'staffed-education-'));
 try{const path=join(d,'offer');save(s,path);const replay=load(path);assert.deepEqual(replay,s);
 const negatives=[['remote learner',t=>{t.people[q.id].locationWard=(q.locationWard+1)%t.wards.length;}],['unfunded learner',t=>pay(t.people[q.id],t.town,t.people[q.id].cash,'test transfer')],['no qualification',t=>delete t.people[teacher.id].qualifications.teaching],['no appointment',t=>t.people[teacher.id].job=null],['stale offer',t=>t.firms[13].teachingOffers[teacher.id].expires=clockUnits(t)],['closed school',t=>t.firms[13].closed=1],['already learned',t=>t.people[q.id].school=1]];
 for(const [label,change] of negatives){const t=load(path);change(t);const before=JSON.stringify(t);assert.throws(()=>actStaffedEducation(t,t.people[q.id],'staffedstudy '+teacher.id),label);assert.equal(JSON.stringify(t),before,label);assert.equal(census(t).money,money,label);}
 const cash=q.cash,teacherCash=teacher.cash,schoolCash=b.cash,unit=clockUnits(s),work=teacher.schedule.work[13]||0;const command='staffedstudy '+teacher.id;
 const r=actStaffedEducation(s,q,command);const rr=actStaffedEducation(replay,replay.people[q.id],command);assert.deepEqual(r,rr);assert.deepEqual(replay,s);assert.equal(q.school,1);assert.equal(q.cash,cash-16);assert.equal(b.cash,schoolCash+16);assert.equal(teacher.cash,teacherCash);assert.equal(clockUnits(s),unit+16);assert.equal(teacher.schedule.work[13],work+1);assert.equal(r.workUnits,16);assert.equal(r.learner,q.id);assert.equal(r.teacher,teacher.id);assert.equal(b.staffedLessons.length,1);assert.equal(census(s).money,money);
 const rejected=JSON.stringify(s);assert.throws(()=>actStaffedEducation(s,q,command));assert.equal(JSON.stringify(s),rejected);
 const path2=join(d,'completed');save(s,path2);const loaded=load(path2);assert.deepEqual(loaded,s);act(s,'next');act(loaded,'next');assert.deepEqual(loaded,s);const w=b.payrollReceipt.employees.find(x=>x.person===teacher.id);assert.ok(w.paid>0);assert.equal(b.staffedLessons[0].payroll.paid,w.paid);assert.equal(b.staffedLessons[0].payroll.recordedWorkUnits,w.recordedWorkUnits);assert.equal(census(s).money,money);console.log(JSON.stringify({teacher:teacher.name,learner:q.name,week:r.week,receipt:r,actualPayroll:w,learnerCashBefore:cash,learnerCashAfter:cash-16,schoolCashBefore:schoolCash,schoolCashAfter:schoolCash+16,money}));
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('unfunded, remote, unqualified or unavailable actors cannot invent a school offer or pupil',()=>{const s=startCampaign(1853),p=s.people[s.playerId],before=JSON.stringify(s);assert.throws(()=>actStaffedEducation(s,p,'offerlesson 13'));assert.throws(()=>actStaffedEducation(s,p,'staffedstudy 14'));assert.equal(JSON.stringify(s),before);assert.deepEqual(visibleLessons(s,p),[]);assert.equal(s.firms[13].staffedLessons,undefined);});
