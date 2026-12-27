import {transitOperatingCapacity} from './transit-terms.mjs';
import {closeWageContract} from './wage-contract.mjs';
// Canonical employment identity and location projection over existing save fields.
// Preserve existing serialized fields and the distinction between a booked detailed
// shift and a coarse ward job. No wage, ownership, or scheduling mutation here.
import {facilityWard} from './information.mjs';
const wardByName=(s,name)=>s.wards.findIndex(w=>w.name===name);
export function employmentRecords(s,p){
 const records=[];
 if(p.job!=null){const b=s.firms[p.job];records.push({kind:'firm',id:p.job,ward:wardByName(s,b?.ward),scheduleKey:p.job,active:!!b&&!b.closed,employer:b?.name,role:'business employee'});}
 if(p.civicJob)records.push({kind:'civic',id:p.civicJob,ward:0,scheduleKey:'civic:'+p.civicJob,active:true,employer:'Municipality',role:p.civicJob});
 if(p.industryJob!=null){const f=s.industry?.facilities[p.industryJob];records.push({kind:'industry',id:p.industryJob,ward:facilityWard(f),scheduleKey:'industry:'+p.industryJob,active:!!f&&f.workers.includes(p.id),employer:f?.name,role:f?.role});}
 if(p.transitJob!=null){const r=s.transport?.routes[p.transitJob];records.push({kind:'transit',id:p.transitJob,ward:r?.wards[0]??null,scheduleKey:'transit:'+p.transitJob,active:!!r&&r.workers.includes(p.id),employer:r?.name,role:'omnibus worker'});}
 if(p.wardJob){const w=s.wards[p.wardJob.ward];records.push({kind:'ward',id:p.wardJob.ward,ward:p.wardJob.ward,scheduleKey:'ward:'+p.wardJob.ward,active:!!w,employer:w?w.name+' textile cooperative':undefined,role:p.wardJob.role});}
 return records;
}
export function employmentIdentity(s,p){return employmentRecords(s,p)[0]??null;}
export function livelihoodEmployment(s,p){
 const records=employmentRecords(s,p);
 // Historical malformed/fixture states with concurrent jobs retain previous
 // livelihood precedence until migration explicitly resolves the inconsistency.
 const ranked=['firm','industry','civic','transit','ward'];
 return records.filter(r=>r.active).sort((a,b)=>ranked.indexOf(a.kind)-ranked.indexOf(b.kind))[0]??null;
}
export function employmentConflicts(s){return s.people.filter(p=>!p.dead&&!p.departed).map(p=>({actor:p.id,records:employmentRecords(s,p)})).filter(x=>x.records.length>1).map(x=>({actor:x.actor,kinds:x.records.map(r=>r.kind)}));}

// Role policy (qualifications, vacancies, funds and attendance) is validated by
// the caller. These are shared storage operations, not a second job model.
// Roster employees are written to the same personal appointment and employer
// roster together, including construction crews using ordinary industry roles.
const fields={firm:'job',industry:'industryJob',transit:'transitJob',civic:'civicJob',ward:'wardJob'};
export function attachRosterEmployment(p,kind,employer){
 if(kind!=='industry'&&kind!=='transit')throw Error('Invalid roster employment kind');
 delete p.wardJob;p[fields[kind]]=employer.id;employer.workers.push(p.id);
}
export function clearEmploymentPointer(p,kind,expected){
 if(!Object.hasOwn(fields,kind))throw Error('Invalid employment kind');
 const field=fields[kind];
 if(!p||(expected!==undefined&&p[field]!==expected))return false;
 if(kind==='firm'){p.job=null;p.rank=0;p.service=0;delete p.explicitFirmAppointment;}else delete p[field];
 return true;
}
export function releaseIndustryJob(s,p){
 if(p.industryJob==null)return;
 const f=s.industry?.facilities[p.industryJob];
 if(f){closeWageContract(f,p.id,s.week);f.workers=f.workers.filter(id=>id!==p.id);if(f.missedCommutes)delete f.missedCommutes[p.id];}
 clearEmploymentPointer(p,'industry');
}
// Storage authority: current roster and standing personal appointment are one identity.
// Already sold journeys are historical and never refunded or reallocated by this operation.
export function releaseTransitJob(s,p){
 if(p.transitJob==null)return null;const r=s.transport?.routes[p.transitJob];
 if(r){closeWageContract(r,p.id,s.week);r.workers=r.workers.filter(id=>id!==p.id);if(r.capacityExpansion?.worker===p.id){delete r.capacityExpansion.worker;delete r.capacityExpansion.activatedWeek;}if(r.replacementAppointments?.[p.id])delete r.replacementAppointments[p.id];const ready=r.workers.filter(id=>s.people[id]?.transitApplication?.week!==s.week);r.capacity=r.capacityExpansion||r.replacementAppointments?transitOperatingCapacity({...r,workers:ready}):ready.length*30;}
 clearEmploymentPointer(p,'transit');return r;
}
// Existing coarse jobs become detailed appointments without retaining a second
// ward wage. On bootstrap the employer object may not yet be in its registry.
export function attachCivicEmployment(p,role){
 clearEmploymentPointer(p,'ward');p.civicJob=role;
}
export function attachFirmEmployment(s,p,firm){
 releaseIndustryJob(s,p);clearEmploymentPointer(p,'civic');releaseTransitJob(s,p);clearEmploymentPointer(p,'ward');
 p.job=firm.id;p.service=0;p.rank=0;
}

// A standing appointment, even one pending cleanup, blocks another exclusive
// ordinary duty. The same descriptor drives the ordinary supplemental-work test.
export function unappointed(s,p){return employmentRecords(s,p).length===0;}
export function soleFirmEmployment(s,p){
 const records=employmentRecords(s,p);if(records.length!==1)return null;
 const record=records[0],f=s.firms[record.id];
 return record.kind==='firm'&&Number.isSafeInteger(record.id)&&record.id>=0&&record.active&&f.owner!==p.id?f:null;
}

// Opt-in appointment-choice contract: automatic recruitment is not a worker's
// consent to abandon their own still-active, explicit named appointment.
// Legacy aggregate assignments are not silently converted to new agreements.
// Evidence for a voluntarily accepted *current* ordinary appointment, not an
// inferred contract from a legacy aggregate roster. Historical receipts remain.
export function explicitAppointment(s,p){
 if(!p||p.dead||p.departed)return null;
 const current=employmentRecords(s,p).filter(j=>j.active);
 for(const j of current){
  const w=p.wardJob,a=p.wardApplication,t=p.transitApplication,f=p.explicitFirmAppointment;
  if(j.kind==='ward'&&w&&a?.ward===j.id&&a.week===w.since)return {...j,acceptedWeek:a.week,acceptedUnit:a.unit??null};
  if(j.kind==='transit'&&t?.route===j.id&&t.week<=s.week&&!p.transitExit)return {...j,acceptedWeek:t.week,acceptedUnit:t.unit??null};
  if(j.kind==='firm'){
   if(f?.firm===j.id&&f.week<=s.week)return {...j,acceptedWeek:f.week,acceptedUnit:f.unit??null};
   // An earlier optional save may precede the explicit marker. Match only
   // its latest actual post event to the recorded completed local application;
   // a later legacy rehire is not evidence of the same consent.
   const old=p.lastLocalJobApplication;
   if(old?.status==='accepted'&&old.firm===j.id){
    const latest=s.events?.findLast(e=>e[2]?.kind==='post'&&e[2].actors?.includes(p.id)&&e[2].firm===j.id);
    if(latest?.[2]?.unit===old.until&&latest[0]===old.week)return {...j,acceptedWeek:old.week,acceptedUnit:old.until};
   }
  }
 }
 return null;
}
export function implicitRecruitmentAllowed(s,p){
 return !s.appointmentExitAutonomy||!explicitAppointment(s,p);
}
