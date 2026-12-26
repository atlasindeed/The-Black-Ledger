import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actChildSchool,advanceWorld,census} from './game.mjs';
import {visibleChildLessons} from './child-school.mjs';
import {clockUnits,timeOf} from './action-time.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';import {tmpdir} from 'node:os';
test('actual prepaid child seat uses shared travel and teacher time, preserves tuition and fails when time exhausted',{timeout:180000},async()=>{
const s=startCampaign(1851,{teacherDevelopment:true,monthlyProvisionPolicy:true,appointmentExitAutonomy:true});
s.childSchoolAttendancePolicy=true;const money=census(s).money;
while((s.week<53||!s.people.some(p=>!p.dead&&p.job===13&&p.qualifications?.teaching))&&s.week<105)advanceWorld(s,1);
assert.ok(s.week<105,'Actual qualified teaching path must occur in bounded trial');
const school=s.firms[13];const teachers=s.people.filter(p=>!p.dead&&p.job===13&&p.qualifications?.teaching);
assert(teachers.length);const tId=teachers[0].id;const entries=s.events.filter(e=>e[2]?.kind==='school'&&e[2].year===Math.floor(s.week/52));assert(entries.length);
const near=entries.find(e=>s.people[e[2].actors[0]].homeWard===6),far=entries.find(e=>s.people[e[2].actors[0]].homeWard===1);
assert(near&&far);const before=s;
function waitTo(x,day){const now=timeOf(clockUnits(x)).dayUnit;if(now<day)act(x,'idle '+(day-now)+'u');}
function escort(x,p,c,ward){const records=[];for(let i=0;i<8&&c.locationWard!==ward;i++){const at=clockUnits(x),r=actChildSchool(x,p,'escortchild '+c.id+' '+ward);assert.equal(clockUnits(x),at+4);assert.equal(r.ward,r.arrivedChild);records.push(r);}assert.equal(c.locationWard,ward);return records;}
function actors(x,entry){return [x.people[entry[2].actors[1]],x.people[entry[2].actors[0]],x.people[tId]];}
const x=structuredClone(before),[p,c,t]=actors(x,near);waitTo(x,24);const tuitionPaid=near[2];const start=clockUnits(x),receipt1=escort(x,p,c,5);waitTo(x,32);
console.log('near ready',JSON.stringify({week:x.week,day:timeOf(clockUnits(x)),p:p.name,c:c.name,t:t.name,teacher:t.locationWard,teacherSchedule:t.schedule?.current}));
const offer=actChildSchool(x,t,'offerchildlesson 13');assert.equal(offer.kind,'child');assert.equal(visibleChildLessons(x,p,c)[0].teacher,t.id);for(const mutation of [
 (z,g,k,m)=>{z.childSchoolAttendancePolicy=false;},
 (z,g,k,m)=>{k.locationWard=2;},
 (z,g,k,m)=>{z.events=z.events.filter(e=>!(e[2]?.kind==='school'&&e[2].actors[0]===k.id));},
 (z,g,k,m)=>{m.qualifications.teaching=false;},
 (z,g,k,m)=>{m.locationWard=2;},
 (z,g,k,m)=>{g.children=[];},
 (z,g,k,m)=>{k.age=18;},
 (z,g,k,m)=>{z.firms[13].cash=0;},
]){const z=structuredClone(x),g=z.people[p.id],k=z.people[c.id],m=z.people[t.id];mutation(z,g,k,m);const state=JSON.stringify(z);assert.throws(()=>actChildSchool(z,g,'childlesson '+k.id+' '+m.id));assert.equal(JSON.stringify(z),state);}
// A child-seat never passes the existing adult lesson command.
const {prepareStaffedEducation}=await import('./staffed-education.mjs');const state=JSON.stringify(x);assert.throws(()=>prepareStaffedEducation(x,p,'staffedstudy '+t.id));assert.equal(JSON.stringify(x),state);
const cash=[p.cash,c.cash,x.firms[13].cash,x.firms[13].pending?.received?.tuition??0],credential=[c.school,c.schoolYears,c.lastSchoolYear],a=clockUnits(x),receipt=actChildSchool(x,p,'childlesson '+c.id+' '+t.id);assert.ok(receipt);assert.equal(receipt.start,a);assert.equal(clockUnits(x),a+16);assert.equal(receipt.tuition,0);assert.equal(receipt.guardian,p.id);assert.equal(receipt.learner,c.id);assert.equal(receipt.teacher,t.id);assert.deepEqual([c.school,c.schoolYears,c.lastSchoolYear],credential);assert.equal(p.cash,cash[0]);assert.equal(c.cash,cash[1]);assert.equal(x.firms[13].cash,cash[2]);assert.equal(x.firms[13].pending?.received?.tuition??0,cash[3]);assert.equal(c.lastChildAttendance.teacher,t.id);assert.equal(x.people[x.playerId].age>=18,true);
const preReturn=clockUnits(x),returnTrip=escort(x,p,c,c.homeWard);assert.equal(clockUnits(x),preReturn+returnTrip.length*4);assert.equal(c.locationWard,c.homeWard);assert.equal(census(x).money,money);
const dir=mkdtempSync(tmpdir()+'/child-proof-');try{save(x,dir+'/save');assert.deepEqual(load(dir+'/save'),x);}finally{rmSync(dir,{recursive:true,force:true});}
advanceWorld(x,1);const linked=x.firms[13].staffedLessons.find(r=>r.kind==='child attendance'&&r.learner===c.id);assert.ok(linked.payroll.paid>0);assert.equal(census(x).money,money);
const y=structuredClone(before),[q,k,u]=actors(y,far);waitTo(y,32);const lateOffer=actChildSchool(y,u,'offerchildlesson 13');assert.deepEqual(visibleChildLessons(y,q,k),[]);const farTrip=escort(y,q,k,5);assert.deepEqual(visibleChildLessons(y,q,k),[]);const clockBefore=clockUnits(y),st=JSON.stringify(y);assert.throws(()=>actChildSchool(y,q,'childlesson '+k.id+' '+u.id),/current local staffed child seat and time/);assert.equal(JSON.stringify(y),st);assert.equal(clockUnits(y),clockBefore);assert.equal(k.lastChildAttendance,undefined);assert.equal(census(y).money,money);
const result={week:before.week,teacher:t.name,tuitionPaid,guardian:p.name,child:c.name,receipt,returnTrip,receipt1,payroll:linked.payroll,far:{child:k.name,guardian:q.name,offer:lateOffer,farTrip,arrived:clockBefore,denied:true,attendance:k.lastChildAttendance??null},money};
assert.equal(result.far.denied,true);assert.equal(result.payroll.paid,16);
console.log(JSON.stringify(result));
});
