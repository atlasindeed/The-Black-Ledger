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
 if(p.wardJob){const w=s.wards[p.wardJob.ward];records.push({kind:'ward',id:p.wardJob.ward,ward:p.wardJob.ward,scheduleKey:null,active:!!w,employer:w?w.name+' textile cooperative':undefined,role:p.wardJob.role});}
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
 if(kind==='firm'){p.job=null;p.rank=0;p.service=0;}else delete p[field];
 return true;
}
export function releaseIndustryJob(s,p){
 if(p.industryJob==null)return;
 const f=s.industry?.facilities[p.industryJob];
 if(f){f.workers=f.workers.filter(id=>id!==p.id);if(f.missedCommutes)delete f.missedCommutes[p.id];}
 clearEmploymentPointer(p,'industry');
}
// Existing coarse jobs become detailed appointments without retaining a second
// ward wage. On bootstrap the employer object may not yet be in its registry.
export function attachCivicEmployment(p,role){
 clearEmploymentPointer(p,'ward');p.civicJob=role;
}
export function attachFirmEmployment(s,p,firm){
 releaseIndustryJob(s,p);clearEmploymentPointer(p,'civic');clearEmploymentPointer(p,'transit');clearEmploymentPointer(p,'ward');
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
