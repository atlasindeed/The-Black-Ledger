// Fictional medical-service gameplay; no real clinical methods or advice.
// One staffed municipal practice uses the same time, wages and penny ledger.
import {clockUnits,forced,isOccupied,timeOf,WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {pay} from './market.mjs';
import {event} from './actor-records.mjs';
import {attachCivicEmployment,unappointed} from './employment.mjs';
import {travelPlan} from './mobility.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
export const CLINIC_ROLE={role:'physician',count:1,wage:18,qualification:'medicine'};
export const CLINIC_FEE=4,CLINIC_UNITS=4;
const clinic=s=>s.government?.clinic;
const locatedClinic=s=>s.openingInfrastructure?.sites.some(x=>x.siteId===clinic(s)?.addressId&&x.parcelOwner==='municipality');
const qualified=p=>alive(p)&&p.age>=18&&p.age<70&&p.civicJob===CLINIC_ROLE.role&&p.qualifications?.medicine&&p.job==null&&p.industryJob==null&&p.transitJob==null&&!p.wardJob;
export function isClinicProvider(s,p){return qualified(p)&&clinic(s)?.provider===p.id;}
export function initClinic(s){
 if(clinic(s))return clinic(s);
 const c=s.government.clinic={id:'civic:clinic',name:'Old Borough Public Dispensary',ward:0,addressId:'opening-infra:civic:clinic',provider:null,siteOwner:'municipality',established:'opening civic institution',fee:CLINIC_FEE,receipts:0,appointments:0,since:s.week};
 // The ordinary opening civic workforce records completed preparation for an
 // existing adult resident, as with the other seeded professional roles.
 const p=s.people.find(q=>q.id>=100&&alive(q)&&q.age>=24&&q.age<57&&!q.rep&&unappointed(s,q));
 if(p){p.school=1;p.qualifications??={};p.qualifications.medicine=true;attachCivicEmployment(p,CLINIC_ROLE.role);c.provider=p.id;}
 return c;
}
export function chooseClinicProvider(s){
 const c=clinic(s);if(!c)return;
 if(isClinicProvider(s,s.people[c.provider]))return;
 const p=s.people.find(qualified);c.provider=p?.id??null;
}
const needsCare=p=>!!(p.sick>0||p.health?.illness?.remaining>0);
function eligiblePatient(s,p){
 return s.people[p?.id]===p&&alive(p)&&p.age>=18&&!(p.restrictedUntil>clockUnits(s))&&needsCare(p)&&p.lastMedicalWeek!==s.week&&!forced(p)&&!isOccupied(p,clockUnits(s));
}
export function clinicSlot(s,p){
 const c=clinic(s),now=clockUnits(s);if(!c||!locatedClinic(s)||p.locationWard!==c.ward)return null;
 const q=s.people[c.provider],a=q?.schedule?.current;
 if(!isClinicProvider(s,q)||q===p||q.sick||q.locationWard!==c.ward||a?.action!=='work'||a.firm!=='civic:physician'||a.medicalClinic!==true||a.until-now<CLINIC_UNITS)return null;
 if(s.people.some(x=>x.id!==p.id&&x.schedule?.current?.action==='consultclinic'&&x.schedule.current.provider===q.id&&x.schedule.current.until>now))return null;
 return q;
}
export function medicalView(s,p){
 const c=clinic(s);if(!c)return {available:false,established:false};
 const q=clinicSlot(s,p);
 return {established:true,id:c.id,name:c.name,ward:c.ward,addressId:c.addressId,fee:c.fee,located:p.locationWard===c.ward,registered:!!locatedClinic(s),available:!!q&&eligiblePatient(s,p)&&p.cash>=c.fee,provider:q?{id:q.id,name:q.name}:null,needsCare:needsCare(p),lastReceipt:p.medicalReceipts?.at(-1)??null};
}
export function prepareMedical(s,p,line){
 if(line!=='consultclinic')throw Error('Choose consultclinic without extra arguments');
 if(!clinic(s))throw Error('There is no established medical practice');
 if(!eligiblePatient(s,p))throw Error('No current treatable illness, or consultation unavailable; rest or wait');
 const q=clinicSlot(s,p);if(!q)throw Error('Visit the actual clinic during a staffed appointment');
 const c=clinic(s);if(p.cash<c.fee)throw Error('Cannot afford the posted consultation');
 return {action:'consultclinic',provider:q.id,reservationEnd:q.schedule.current.until,site:c.id,fee:c.fee,units:CLINIC_UNITS};
}
// Same reservation and payment boundary for explicit player and NPC visits.
export function finishMedical(s,p,a){
 const c=clinic(s),q=s.people[a.provider],now=clockUnits(s);
 const actual=q?.schedule?.current?.firm==='civic:physician'&&q.schedule.current.until===a.reservationEnd||
 q?.schedule?.last?.firm==='civic:physician'&&q.schedule.last.unit===a.reservationEnd;
 if(!c||!locatedClinic(s)||p.schedule?.current!==a||a.action!=='consultclinic'||a.until-a.start!==CLINIC_UNITS||a.reservationEnd!==a.until||c.id!==a.site||a.fee!==c.fee||!alive(p)||p.age<18||p.restrictedUntil>now||!isClinicProvider(s,q)||q.sick||q.locationWard!==c.ward||p.locationWard!==c.ward||!actual||now!==a.until||p.cash<a.fee||!needsCare(p)||p.lastMedicalWeek===s.week){return null;}
 // Fictional recovery modifier: reduce temporary inability to work by one
 // settlement period. Permanent diagnoses and inherited conditions unchanged.
 pay(p,s.government,a.fee,'clinic consultation');c.receipts+=a.fee;c.appointments++;
 const before=p.sick||0,prior=p.health?.illness?.remaining??0;
 if(before)p.sick=Math.max(0,before-1);
 if(prior>0){p.health.illness.remaining=prior-1;if(!p.health.illness.remaining)p.health.illness=null;}
 p.lastMedicalWeek=s.week;
 const r={site:c.id,provider:q.id,providerName:q.name,week:s.week,unit:now,fee:a.fee,restBefore:before,restAfter:p.sick||0,illnessBefore:prior,illnessAfter:p.health?.illness?.remaining??0,status:'completed'};
 (p.medicalReceipts??=[]).push(r);event(s,p.name+' received a funded consultation at '+c.name,'medical consultation',[p.id,q.id],{site:c.id,fee:a.fee,unit:now});return r;
}
// Autonomous patients choose only known ward, opening hours, own resources
// and actual staffed slots; a trip is real and does not guarantee a visit.
export function chooseMedical(s,p,now){
 const c=clinic(s);if(!c||!locatedClinic(s)||p.id===s.playerId||!eligiblePatient(s,p)||p.cash<c.fee+4)return null;
 const t=timeOf(now);if(t.weekday>WORK_DAYS_PER_WEEK||t.dayUnit<28||t.dayUnit>=64)return null;
 if(p.locationWard!==c.ward){try{return travelPlan(s,p,c.ward,'walk');}catch{return null;}}
 try{return prepareMedical(s,p,'consultclinic');}catch{return null;}
}
