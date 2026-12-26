// A real, optional staffed general-education appointment. Existing legacy
// tuition remains until a documented teaching workforce supports migration.
import {actionUnits,clockUnits,forced,isOccupied,timeOf,WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {lawfulStandaloneFirm,pay} from './market.mjs';
import {event} from './actor-records.mjs';
export const STAFFED_EDUCATION_COMMANDS=new Set(['offerlesson','staffedstudy']);
const FEE=16,DURATION=16;
const alive=p=>p&&!p.dead&&!p.departed;
const available=(s,p)=>alive(p)&&s.people[p.id]===p&&p.age>=18&&!p.sick&&p.rep&&(p.restrictedUntil==null||p.restrictedUntil<=clockUnits(s));
const school=(s,id)=>{const b=s.firms[id];return b&&b.market==='tuition'&&lawfulStandaloneFirm(b)&&!b.closed?b:null;};
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b.ward);
const employed=(s,p,b)=>!!p.qualifications?.teaching&&p.job===b.id&&p.locationWard===ward(s,b);
const ready=(s,p)=>available(s,p)&&!forced(p)&&!isOccupied(p,clockUnits(s));
const workWindow=(s,p,units)=>{const t=timeOf(clockUnits(s));return t.weekday<=WORK_DAYS_PER_WEEK&&t.dayUnit>=32&&t.dayUnit+units<=64&&(p.schedule?.workDayUnits||0)+units<=32;};
const payrollFunded=(s,b)=>b.cash>=b.rent+s.people.filter(p=>alive(p)&&p.job===b.id).reduce((sum,p)=>sum+b.rate+4*p.rank,0);
function liveOffer(s,b,t){const o=b.teachingOffers?.[t.id],now=clockUnits(s);return o&&!o.completed&&!o.cancelled&&o.expires>=now+DURATION&&o.week===s.week?o:null;}
export function visibleLessons(s,p){
 if(!alive(p))return [];
 return s.firms.filter(b=>school(s,b.id)&&ward(s,b)===p.locationWard).flatMap(b=>Object.values(b.teachingOffers||{}).filter(o=>{if(o.kind==='child')return false;const t=s.people[o.teacher];return t&&liveOffer(s,b,t)&&ready(s,t)&&employed(s,t,b)&&workWindow(s,t,DURATION)&&payrollFunded(s,b);}).map(o=>({firm:b.id,teacher:o.teacher,fee:o.fee,units:DURATION,expires:o.expires})));
}
export function prepareStaffedEducation(s,p,line){
 const [action,arg,extra]=line.trim().split(/\s+/),now=clockUnits(s),units=actionUnits(action);
 if(!STAFFED_EDUCATION_COMMANDS.has(action)||!/^\d+$/.test(arg||'')||extra||!ready(s,p))throw Error('Need an available named adult and local teaching appointment.');
 if(action==='offerlesson'){
  const b=school(s,+arg);if(!b||!employed(s,p,b)||!workWindow(s,p,units+DURATION)||!payrollFunded(s,b)||liveOffer(s,b,p))throw Error('Need own funded qualified local teaching appointment, work time and no outstanding lesson offer.');
  return {action,firm:b.id,ward:ward(s,b),units};
 }
 const t=s.people[+arg],b=school(s,t?.job),o=t&&b&&liveOffer(s,b,t);
 if(!b||!o||o.kind==='child'||t===p||p.school||p.cash<FEE||!ready(s,t)||!employed(s,t,b)||p.locationWard!==ward(s,b)||!workWindow(s,t,DURATION)||!payrollFunded(s,b))throw Error('Need a current local qualified teacher offer, a funded general course and both adults available.');
 return {action,firm:b.id,teacher:t.id,offer:o.posted,ward:ward(s,b),units:DURATION,people:[t.id],participantActivities:{[t.id]:{action:'work',firm:b.id,lessonFor:p.id,lessonOffer:o.posted}},teacherWorkBefore:t.schedule?.work?.[b.id]||0};
}
export function finishStaffedEducation(s,p,a){
 const now=clockUnits(s),b=school(s,a.firm);
 if(!b||!alive(p)||p.sick||p.locationWard!==a.ward||p.schedule?.current!==a||a.until!==now||a.until-a.start!==actionUnits(a))return null;
 b.teachingOffers??={};
 if(a.action==='offerlesson'){
  if(!employed(s,p,b)||!payrollFunded(s,b)||liveOffer(s,b,p))return null;
  const o={teacher:p.id,firm:b.id,week:s.week,posted:now,expires:Math.floor(now/96)*96+64,fee:FEE};b.teachingOffers[p.id]=o;
  event(s,p.name+' offered one local general education appointment','staffed lesson offer',[p.id],{...o});return o;
 }
 if(a.action!=='staffedstudy'||p.school||p.cash<FEE)return null;
 const t=s.people[a.teacher],o=b.teachingOffers[a.teacher],actual=t?.schedule?.current||t?.schedule?.last;
 if(!alive(t)||t.sick||!employed(s,t,b)||!o||o.completed||o.cancelled||o.posted!==a.offer||o.expires<now||actual?.action!=='work'||actual.firm!==b.id||(actual.until??actual.unit)!==now||actual.lessonFor!==p.id||actual.lessonOffer!==a.offer||(t.schedule.work[b.id]||0)<a.teacherWorkBefore+DURATION/16)return null;
 pay(p,b,FEE,'tuition');p.school=1;
 const receipt={firm:b.id,teacher:t.id,learner:p.id,week:s.week,start:a.start,until:now,workUnits:DURATION,tuition:FEE,offer:o.posted};
 o.completed=now;(b.staffedLessons??=[]).push(receipt);p.lastStaffedLesson={...receipt};
 event(s,p.name+' completed a staffed Union Hall general education appointment with '+t.name,'staffed education',[p.id,t.id],receipt);return receipt;
}
// Match existing named dues and actual payroll, never create a second salary.
export function linkLessonPayroll(b,payroll){
 for(const r of b.staffedLessons||[]){if(r.payroll||r.week!==payroll.week-1)continue;const w=payroll.employees.find(x=>x.person===r.teacher);r.payroll={week:payroll.week,person:r.teacher,paid:w?.paid||0,due:w?.due||0,recordedWorkUnits:w?.recordedWorkUnits||0};}
}
