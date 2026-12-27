// Ordinary local opportunity assessment: identity never determines admission.
import {heldRepresentative} from './title-holder.mjs';
import {employmentRecords,explicitAppointment,implicitRecruitmentAllowed} from './employment.mjs';
import {availableForFirmWork} from './business-judgment.mjs';
import {lawfulStandaloneFirm} from './market.mjs';

export const ordinaryOpportunityEnabled=s=>s.ordinaryOpportunityPolicy===true;
export function ordinaryTitleAvailable(s,p){
 if(!availableForFirmWork(s,p))return false;
 // Only genuine shuttered lawful premises can lose their old exclusion.
 return !s.firms.some(b=>heldRepresentative(b,p)&&!lawfulStandaloneFirm(b));
}
export function assessOrdinaryOpportunity(s,p,{owner=null,allowWard=true,allowTitle=true,qualified=true,funded=true,commuteDays=null,retirement=false}={}){
 const reasons=[];
 if(!p||p.dead||p.departed||p.age<18||p.age>=65||p.sick)reasons.push('unavailable adult');
 if(p){
  if(p.id===owner)reasons.push('own operating role');
  if(employmentRecords(s,p).some(j=>!allowWard||j.kind!=='ward'))reasons.push('standing employment');
  if(explicitAppointment(s,p)||!implicitRecruitmentAllowed(s,p))reasons.push('explicit appointment');
  if(allowTitle&&!ordinaryTitleAvailable(s,p))reasons.push('operating or nonlawful title');
 }
 if(!qualified)reasons.push('qualification');
 if(!funded)reasons.push('unfunded');
 if(commuteDays!==null&&commuteDays<=0)reasons.push('no available commute');
 if(retirement)reasons.push('recent exit or retirement');
 return {eligible:reasons.length===0,reasons,execution:p?.rep?'awaiting timed adapter':'coarse roster'};
}
export function ordinaryCoarseCandidate(s,p,options){
 const a=assessOrdinaryOpportunity(s,p,options);
 return p?.id!==s.playerId&&a.eligible&&a.execution==='coarse roster';
}
