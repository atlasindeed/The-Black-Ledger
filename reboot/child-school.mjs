// Experimental physically escorted attendance against a real prepaid child
// enrollment. Uses existing paired staffing work and shared travel clock.
import {actionUnits,clockUnits,timeOf,isOccupied,WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {travelPlan} from './mobility.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {event} from './actor-records.mjs';
export const CHILD_SCHOOL_COMMANDS=new Set(['escortchild','offerchildlesson','childlesson']);
const alive=p=>p&&!p.dead&&!p.departed;
const ready=(s,p)=>alive(p)&&s.people[p.id]===p&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!(p.schedule?.fatigue>=8||p.schedule?.awake>=6)&&!isOccupied(p,clockUnits(s));
const adult=(s,p)=>ready(s,p)&&p.age>=18;
const school=s=>{const b=s.firms[13];return b&&!b.closed&&b.market==='tuition'&&lawfulStandaloneFirm(b)?b:null;};
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b?.ward);
function enrollment(s,g,c){
 if(!c||c.age<6||c.age>=18||!c.school||!(g.children||[]).includes(c.id)||!(c.parents||[]).includes(g.id)||c.lastSchoolYear!==Math.floor(s.week/52))return null;
 // The actual annual payment event is issued only after the 16d transfer.
 // No inferred enrollment from schooling alone.
 return s.events.findLast(e=>e[2]?.kind==='school'&&e[2].actors[0]===c.id&&e[2].actors[1]===g.id&&e[2].tuition===16&&e[2].year===c.lastSchoolYear)??null;
}
const staffed=(s,t,b)=>adult(s,t)&&!!t.rep&&t.qualifications?.teaching&&t.job===b.id&&t.locationWard===ward(s,b);
const funded=(s,b)=>b.cash>=b.rent+s.people.filter(p=>alive(p)&&p.job===b.id).reduce((n,p)=>n+b.rate+4*p.rank,0);
const window=(s,t,units)=>{const k=timeOf(clockUnits(s));return k.weekday<=WORK_DAYS_PER_WEEK&&k.dayUnit>=32&&k.dayUnit+units<=64&&(t.schedule?.workDayUnits||0)+units<=32;};
const offer=(s,b,t)=>{const o=b.teachingOffers?.[t.id];return o&&!o.completed&&!o.cancelled&&o.week===s.week&&o.expires>=clockUnits(s)+16?o:null;};
const receiptKey=(g,c,e)=>({guardian:g.id,child:c.id,year:e[2].year,paidUnit:e[2].unit,annualTuition:16});
export function visibleChildLessons(s,g,c){
 const b=school(s);
 if(!b||s.childSchoolAttendancePolicy!==true||!adult(s,g)||!ready(s,c)||!enrollment(s,g,c)||g.locationWard!==ward(s,b)||c.locationWard!==ward(s,b))return [];
 return Object.values(b.teachingOffers||{}).filter(o=>{const t=s.people[o.teacher];return o.kind==='child'&&staffed(s,t,b)&&offer(s,b,t)===o&&funded(s,b)&&window(s,t,16);}).map(o=>({firm:b.id,teacher:o.teacher,posted:o.posted,expires:o.expires,units:16,fee:0}));
}
export function prepareChildSchool(s,p,line){
 const [action,id,arg,extra]=line.trim().split(/\s+/),b=school(s),now=clockUnits(s);
 if(s.childSchoolAttendancePolicy!==true||!adult(s,p)||!CHILD_SCHOOL_COMMANDS.has(action)||!/^\d+$/.test(id??'')||extra)throw Error('Experimental child school appointment requires an available adult.');
 if(action==='offerchildlesson'){
  if(!b||arg!=null||+id!==b.id||!staffed(s,p,b)||!funded(s,b)||!window(s,p,18)||offer(s,b,p))throw Error('Need own qualified funded school appointment, real local work time and no outstanding offer.');
  return {action,firm:b.id,ward:ward(s,b),units:2};
 }
 const c=s.people[+id],e=enrollment(s,p,c);
 if(!ready(s,c)||c.age<6||c.age>=18||!(p.children||[]).includes(c.id)||!(c.parents||[]).includes(p.id)||p.locationWard!==c.locationWard)throw Error('Need actual present own child.');
 if(action==='escortchild'){
  if(!/^\d+$/.test(arg??'')||(+arg!==c.homeWard&&(!b||!e||+arg!==ward(s,b))))throw Error('Choose the actual enrolled school district or own child home.');
  const trip=travelPlan(s,p,+arg,'walk');if(!trip)throw Error('Already present.');
  return {...trip,units:actionUnits(trip),childSchoolEscort:{child:c.id,guardian:p.id},people:[c.id],participantActivities:{[c.id]:trip}};
 }
 if(!b||!e)throw Error('Need actual paid annual school enrollment.');
 const t=s.people[+arg],o=t&&offer(s,b,t);
 if(!/^\d+$/.test(arg??'')||!t||p===t||p.locationWard!==ward(s,b)||!staffed(s,t,b)||!funded(s,b)||!window(s,t,16)||o?.kind!=='child'||(b.staffedLessons||[]).some(r=>r.kind==='child attendance'&&r.learner===c.id&&r.enrollment?.year===e[2].year))throw Error('Need unspent prepaid child entitlement, current local staffed child seat and time.');
 return {action,firm:b.id,ward:ward(s,b),child:c.id,teacher:t.id,offer:o.posted,enrollment:receiptKey(p,c,e),units:16,people:[c.id,t.id],
 participantActivities:{[c.id]:{action:'school attendance',firm:b.id,lessonFor:c.id,lessonOffer:o.posted},[t.id]:{action:'work',firm:b.id,lessonFor:c.id,lessonOffer:o.posted}},teacherWorkBefore:t.schedule?.work?.[b.id]||0};
}
const done=(p,a,kind)=>{const x=p.schedule?.current||p.schedule?.last;return x?.action===kind&&x.firm===a.firm&&(x.until??x.unit)===a.until&&x.lessonFor===a.child&&x.lessonOffer===a.offer;};
export function finishChildSchool(s,p,a){
 const b=school(s),now=clockUnits(s);
 if(!b||s.childSchoolAttendancePolicy!==true||p.schedule?.current!==a||a.until!==now||a.until-a.start!==a.units||!alive(p)||p.sick||p.locationWard!==a.ward)return null;
 b.teachingOffers??={};
 if(a.action==='offerchildlesson'){
  if(!p.qualifications?.teaching||p.job!==b.id||!funded(s,b)||offer(s,b,p))return null;
  const o={kind:'child',teacher:p.id,firm:b.id,week:s.week,posted:now,expires:Math.floor(now/96)*96+64,fee:0};
  b.teachingOffers[p.id]=o;event(s,p.name+' offered one prepaid child attendance seat','child lesson offer',[p.id],{...o});return o;
 }
 const c=s.people[a.child],t=s.people[a.teacher],o=t&&b.teachingOffers[t.id],e=enrollment(s,p,c);
 if(a.action!=='childlesson'||!e||!alive(c)||!alive(t)||c.sick||t.sick||!t.qualifications?.teaching||t.job!==b.id||c.locationWard!==a.ward||t.locationWard!==a.ward||!o||o.kind!=='child'||o.completed||o.posted!==a.offer||o.expires<now||!done(c,a,'school attendance')||!done(t,a,'work')||(t.schedule.work[b.id]||0)<a.teacherWorkBefore+1)return null;
 const r={kind:'child attendance',firm:b.id,teacher:t.id,learner:c.id,guardian:p.id,week:s.week,start:a.start,until:now,workUnits:16,tuition:0,enrollment:a.enrollment,offer:o.posted};
 o.completed=now;(b.staffedLessons??=[]).push(r);c.lastChildAttendance={...r};
 event(s,c.name+' attended a prepaid staffed school lesson','child school attendance',[c.id,p.id,t.id],r);return r;
}
