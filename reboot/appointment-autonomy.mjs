import {localIndustrialOpportunity,prepareIndustrialApplication} from './industrial-application.mjs';
import {industrialEarnedExitPreview} from './industrial-wage-claims.mjs';
import {observedAppointmentNet} from './work-journey.mjs';
// Opt-in ordinary employment decisions. A named worker reacts only to their
// own actual dated work/pay assessment and visible local funded notice.
import {actionUnits,budget,clockUnits,timeOf,isOccupied} from './action-time.mjs';
import {employmentRecords,unappointed} from './employment.mjs';
import {homeWard,wardRoundTripUnits,travelPlan} from './mobility.mjs';
import {observeWardJob,prepareWardJob} from './ward-production.mjs';
import {prepareTransitExit} from './employment-exit.mjs';
import {prepareIndustrialExit} from './industrial-exit.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
export function recordAppointmentAssessment(s,p,kind,employer,attendance,due,paid){
 if(!s.appointmentExitAutonomy||!s.clock||s.people[p?.id]!==p||!alive(p)||!['transit','industry'].includes(kind))return;
 const rows=p.appointmentAssessments??=[];let r=rows.find(x=>x.week===s.week&&x.kind===kind&&x.employer===employer);
 if(!r){r={week:s.week,kind,employer,attendance:0,due:0,paid:0};rows.push(r);}
 r.attendance+=attendance;r.due+=due;r.paid+=paid;
 while(rows.length>4)rows.shift();
}
const ready=(s,p)=>alive(p)&&s.people[p.id]===p&&p.age>=18&&p.age<65&&(!p.rep||s.ordinaryNetAppointmentChoice===true)&&p.id!==s.playerId&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!(p.schedule?.fatigue>=8||p.schedule?.awake>=6)&&!isOccupied(p,clockUnits(s));
const same=(s,p,j)=>employmentRecords(s,p).some(x=>x.active&&x.kind===j.kind&&x.id===j.employer);
function destination(s,p,j){
 if(j.kind==='industry'){const f=s.industry.facilities[j.id];return f&&!f.outside&&!f.construction?j.ward:null;}
 if(j.kind==='transit'){const r=s.transport.routes[j.id];return r?.wards?.slice().sort((a,b)=>wardRoundTripUnits(p.locationWard,a)-wardRoundTripUnits(p.locationWard,b)||a-b)[0]??null;}
 return null;
}
export function beginAppointmentJourney(s,p){
 if(!s.appointmentExitAutonomy||!ready(s,p)||p.locationWard!==homeWard(s,p)||p.appointmentJourney||p.lastAppointmentDecision?.week===s.week||p.schedule?.current)return false;
 const t=timeOf(clockUnits(s));if(t.weekday!==6||t.dayUnit!==32)return false;
 const opportunity=localIndustrialOpportunity(s,p);
 if(opportunity){p.appointmentJourney={week:s.week,started:clockUnits(s),home:p.locationWard,destination:p.locationWard,kind:'industrial-application',employer:opportunity.facility,phase:'apply-industrial',opportunity,temporarySchedule:!p.schedule};return true;}
 const jobs=employmentRecords(s,p),j=jobs[0];if(jobs.length!==1||!j.active||!['transit','industry'].includes(j.kind))return false;
 // Industrial departure cannot yet settle accrued unpaid current-week work.
 // Respect that existing shared validator before starting a wasted journey.
 if(s.ordinaryNetAppointmentChoice===true&&j.kind==='industry'&&(p.schedule?.work?.[j.scheduleKey]||0)>0&&!industrialEarnedExitPreview(s,p,s.industry.facilities[j.id]))return false;
 const rows=[s.week-1,s.week].map(week=>p.appointmentAssessments?.find(x=>x.week===week&&x.kind===j.kind&&x.employer===j.id));
 const existingZeroPay=rows.every(r=>r&&r.paid===0&&(r.due>0||r.attendance===0));
 if((!existingZeroPay&&!(s.ordinaryNetAppointmentChoice===true&&rows.every(r=>r&&r.paid>=0&&(r.paid>0||r.due>0||r.attendance===0))))||!(p.hungry||p.cash<16))return false;
 const net=s.ordinaryNetAppointmentChoice===true?rows.map(r=>observedAppointmentNet(p,r)):null;
 const d=disposition(p);if(!(d.traits.sloth<.8||d.virtue==='diligence'))return false;
 const dest=destination(s,p,j),travel=dest==null?Infinity:wardRoundTripUnits(p.locationWard,dest),units=travel+actionUnits(j.kind==='transit'?'transitresign':'industryresign')+actionUnits('wardapply');
 if(!Number.isFinite(travel)||t.dayUnit+units>64||budget(['sleep','prepare','eat','shop',units])>96)return false;
 // Same visible current notice available at the participant's own location.
 const notice=observeWardJob(s,p);if(!notice||notice.ward!==p.locationWard||notice.rate<=Math.max(...(net?net.map(x=>x.conservativeNet):rows.map(x=>x.paid))))return false;
 p.appointmentJourney={week:s.week,started:clockUnits(s),home:p.locationWard,destination:dest,kind:j.kind,employer:j.id,phase:'outbound',notice:{...notice},assessments:rows.map(x=>({...x})),...(net?{observedNet:net,alternative:{rate:notice.rate,residentWard:p.locationWard,regularCommuteUnits:0,journeyUnits:units}}:{}),temporarySchedule:!p.schedule};
 return true;
}
function finish(s,p,status){
 const j=p.appointmentJourney;if(!j)return;
 p.lastAppointmentDecision={...j,status,ended:clockUnits(s),location:p.locationWard,actualAppointment:j.kind==='industrial-application'&&p.industryJob===j.employer?{facility:j.employer,week:s.week}:p.wardJob?.ward===j.home?{ward:j.home,since:p.wardJob.since}:null};
 delete p.appointmentJourney;
 if(j.temporarySchedule&&!p.rep&&!p.schedule?.current)delete p.schedule;
 const {kind:appointmentKind,...facts}=p.lastAppointmentDecision;event(s,p.name+' completed a voluntary local appointment decision','ordinary appointment decision',[p.id],{...facts,appointmentKind});
}
export function cancelAppointmentJourney(s,p){const j=p.appointmentJourney,a=p.schedule;if(j&&a?.current?.appointmentJourney===j.started){a.lastInterrupted={action:a.current.action,unit:clockUnits(s)};delete a.current;a.busyUntil=clockUnits(s);}finish(s,p,'interrupted');}
export function chooseAppointmentJourney(s,p){
 const j=p.appointmentJourney,t=timeOf(clockUnits(s));if(!j)return null;
 if(j.kind==='industrial-application'&&j.phase==='industrial-completion'&&!p.schedule?.current){finish(s,p,p.industryJob===j.employer&&p.lastIndustrialApplication?.week===s.week&&p.lastIndustrialApplication.status==='accepted'?'accepted local funded industrial appointment':'industrial vacancy no longer available');return null;}
 if(!ready(s,p)||j.week!==s.week||t.weekday!==6||t.dayUnit>=64){finish(s,p,'interrupted');return null;}
 const stamped=a=>a?{...a,appointmentJourney:j.started}:null;
 const trip=dest=>{const a=travelPlan(s,p,dest,'walk');if(!a)finish(s,p,'one-off route unavailable');return stamped(a);};
 try{
  if(j.kind==='industrial-application'){
   if(j.phase==='apply-industrial'){j.phase='industrial-completion';return stamped(prepareIndustrialApplication(s,p,'lawfulapply '+j.employer));}
   if(j.phase==='industrial-completion')return null;
  }
  if(j.phase==='outbound'){
   if(!same(s,p,j)){j.phase='returning';}
   else if(p.locationWard!==j.destination)return trip(j.destination);
   else{j.phase='resigning';return stamped(j.kind==='transit'?prepareTransitExit(s,p,'transitresign'):prepareIndustrialExit(s,p,'industryresign'));}
  }
  if(j.phase==='resigning'){j.phase='returning';j.departed=unappointed(s,p);}
  if(j.phase==='returning'){
   if(p.locationWard!==j.home)return trip(j.home);
   if(!j.departed||!unappointed(s,p)){finish(s,p,'prior appointment retained');return null;}
   const current=observeWardJob(s,p);if(!current||current.ward!==j.home||current.week!==s.week){finish(s,p,'new vacancy no longer available');return null;}
   j.reobserved={...current};j.phase='applying';return stamped(prepareWardJob(s,p,'wardapply '+j.home));
  }
  if(j.phase==='applying'){finish(s,p,p.wardJob?.ward===j.home&&p.wardApplication?.week===s.week?'accepted local funded appointment':'new vacancy no longer available');return null;}
 }catch{finish(s,p,'ordinary action unavailable');return null;}
 finish(s,p,'interrupted');return null;
}
