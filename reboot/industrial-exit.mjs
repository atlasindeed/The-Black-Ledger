import {industrialEarnedExitPreview,recordIndustrialEarnedExit} from './industrial-wage-claims.mjs';
// Voluntary departure from an actual local named industrial appointment.
// Does not change production, ownership, goods, rates or prior paid wages.
import {employmentRecords,releaseIndustryJob} from './employment.mjs';
import {actionUnits,clockUnits,isOccupied} from './action-time.mjs';
import {event} from './actor-records.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
function eligible(s,p){
 const jobs=employmentRecords(s,p),j=jobs[0],f=j?.kind==='industry'&&s.industry?.facilities[j.id],a=p.schedule,now=clockUnits(s);
 return alive(p)&&s.people[p.id]===p&&p.age>=18&&jobs.length===1&&j?.active&&f&&!f.outside&&!f.construction&&j.ward===p.locationWard&&!(p.restrictedUntil>now)&&!(a?.fatigue>=8||a?.awake>=6)&&!isOccupied(p,now)&&(!(a?.work?.[j.scheduleKey]>0)||industrialEarnedExitPreview(s,p,f))?{j,f}:null;
}
export function prepareIndustrialExit(s,p,line){
 const x=eligible(s,p);
 if(line.trim()!=='industryresign'||!x)throw Error('Need your current local industrial appointment, actual workplace presence, availability and no unclosed current-week work.');
 return {action:'industryresign',facility:x.f.id,ward:x.j.ward,units:actionUnits('industryresign')};
}
export function finishIndustrialExit(s,p,a){
 const now=clockUnits(s),f=s.industry?.facilities[a.facility],j=employmentRecords(s,p)[0];
 if(!alive(p)||p.schedule?.current!==a||a.action!=='industryresign'||a.until!==now||a.until-a.start!==actionUnits(a)||p.locationWard!==a.ward||p.industryJob!==f?.id||!j?.active||f.outside||f.construction)return null;
 const hasWork=(p.schedule.work?.[j.scheduleKey]||0)>0,claim=hasWork?recordIndustrialEarnedExit(s,p,f,a):null;if(hasWork&&!claim)return null;
 const r={week:s.week,unit:now,facility:f.id,ward:a.ward,earnedCurrentWork:claim?.workUnits??0,...(claim?{earnedWages:claim.amount,claimDueWeek:claim.dueWeek}:{})};
 releaseIndustryJob(s,p);p.industryExit=r;event(s,p.name+' voluntarily left '+f.name,'industrial appointment exit',[p.id,f.owner],r);return r;
}
