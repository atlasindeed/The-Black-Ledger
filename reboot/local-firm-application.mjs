// Optional local public vacancy notice. The role uses ordinary employment
// authority and common actor reservations, never the weekly empty-roster shortcut.
import {vacancies,eligible,post} from './careers.mjs';
import {unappointed} from './employment.mjs';
import {clockUnits,timeOf,actionUnits,forced,isOccupied} from './action-time.mjs';
import {event} from './actor-records.mjs';
import {currentAppointmentNotice} from './appointment-notice.mjs';
const enabled=s=>s.teacherTrainingPolicy===true&&s.teacherJobApplicationPolicy===true;
const alive=p=>p&&!p.dead&&!p.departed;
const adult=(s,p)=>enabled(s)&&s.people[p?.id]===p&&alive(p)&&p.rep&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s));
const available=(s,p)=>adult(s,p)&&!forced(p)&&!isOccupied(p,clockUnits(s));
const firm=s=>{const b=s.firms[13];return b&&b.market==='tuition'&&!b.house&&!b.illicit?b:null;};
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b?.ward);
const local=(s,p,b)=>b&&ward(s,b)>=0&&p.locationWard===ward(s,b);
export function fundedLocalFirmSlots(s,b){
 if(!b||b.closed)return 0;
 const crew=s.people.filter(p=>alive(p)&&p.job===b.id);
 return Math.min(vacancies(s,b), Math.max(0,Math.floor((b.cash-b.rent-crew.reduce((n,p)=>n+b.rate+4*p.rank,0))/Math.max(1,b.rate))));
}
const suitable=(s,p,b)=>adult(s,p)&&p.qualifications?.teaching&&unappointed(s,p)&&p.id!==b.owner&&eligible(p,b)&&fundedLocalFirmSlots(s,b)>0&&(p.rep[b.house]||0)>=2&&(!b.house||p.house===b.house)&&p.trust[b.owner]>=1;
const window=(s,action,unit=clockUnits(s))=>{const t=timeOf(unit);return t.weekday<=5&&t.dayUnit>=32&&t.dayUnit+actionUnits(action)<=64;};
const known=(s,p,b)=>p.knownLocalJobOffer?.firm===b.id&&p.knownLocalJobOffer.week===s.week&&p.knownLocalJobOffer.vacancies>0&&(!s.appointmentExitAutonomy||currentAppointmentNotice(s,p.knownLocalJobOffer,{ward:ward(s,b),rate:b.rate,rateField:'weeklyRate'}));
export function usesLocalApplication(s,p,cmd,arg){return enabled(s)&&(cmd==='readjob'||cmd==='apply'&&arg==='13'&&p.qualifications?.teaching);}
export function prepareLocalApplication(s,p,line){
 const [action,arg,extra]=line.trim().split(/\s+/),b=firm(s);
 if(!available(s,p)||!b||!local(s,p,b)||String(b.id)!==arg||extra||!['readjob','apply'].includes(action)||!window(s,action))throw Error('Need the actual local school and an available adult appointment window');
 if(action==='apply'&&(!suitable(s,p,b)||!known(s,p,b)))throw Error('Need current observed funded opening and ordinary qualification, owner contact, two marks and independence');
 return {action,localApplication:true,firm:b.id,ward:ward(s,b),units:actionUnits(action)};
}
export function finishLocalApplication(s,p,a){
 if(!a.localApplication||a.until!==clockUnits(s)||p.schedule?.current!==a||a.until-a.start!==actionUnits(a.action)||!adult(s,p)||!window(s,a.action,a.start))return null;
 const b=firm(s);
 if(!b||b.id!==a.firm||p.locationWard!==a.ward||!local(s,p,b))return null;
 if(a.action==='readjob'){
  p.knownLocalJobOffer={firm:b.id,ward:a.ward,week:s.week,unit:clockUnits(s),vacancies:fundedLocalFirmSlots(s,b),weeklyRate:b.rate};
  event(s,p.name+' read the local public job notice','local job observation',[p.id],p.knownLocalJobOffer);return p.knownLocalJobOffer;
 }
 let accepted=false;
 if(known(s,p,b)&&suitable(s,p,b)){try{post(s,b,p);accepted=true;}catch{}}
 const r={firm:b.id,ward:a.ward,week:s.week,start:a.start,until:a.until,status:accepted?'accepted':'declined'};
 p.lastLocalJobApplication=r;
 if(accepted&&s.appointmentExitAutonomy)p.explicitFirmAppointment={firm:b.id,week:s.week,unit:clockUnits(s)};
 event(s,p.name+' completed a local job application','local job application',[p.id,b.owner],r);return r;
}
export function chooseLocalApplication(s,p){
 const b=firm(s);
 if(!available(s,p)||p.id===s.playerId||!b||!p.qualifications?.teaching||!unappointed(s,p)||!local(s,p,b)||!window(s,'readjob'))return null;
 if(p.virtue!=='diligence'&&!((p.traits?.pride||0)>.45&&(p.tastes?.savings||0)>.35))return null;
 if(p.knownLocalJobOffer?.week!==s.week)return prepareLocalApplication(s,p,'readjob 13');
 if(known(s,p,b)&&suitable(s,p,b)&&window(s,'apply')&&p.lastLocalJobApplication?.week!==s.week)return prepareLocalApplication(s,p,'apply 13');
 return null;
}
