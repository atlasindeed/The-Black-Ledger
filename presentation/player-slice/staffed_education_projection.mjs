import {prepareStaffedEducation,visibleLessons} from '../../reboot/staffed-education.mjs';
import {actionUnits,clockUnits} from '../../reboot/action-time.mjs';
function eligibility(s,p,line){try{prepareStaffedEducation(s,p,line);return true;}catch{return false;}}
const receipt=(r,s)=>({firm:r.firm,school:s.firms[r.firm]?.name,teacher:r.teacher,instructor:s.people[r.teacher]?.name,learner:r.learner,pupil:s.people[r.learner]?.name,week:r.week,start:r.start,until:r.until,workUnits:r.workUnits,tuition:r.tuition});
export function staffedEducationProjection(s,p){
 const b=s.firms[p.job],canPost=b?.market==='tuition'&&eligibility(s,p,'offerlesson '+b.id);
 const own=b?.teachingOffers?.[p.id];
 const teacher=canPost||own?{firm:b.id,school:b.name,canPost:!!canPost,units:actionUnits('offerlesson'),posted:own&&!own.completed&&!own.cancelled&&own.week===s.week&&own.expires>=clockUnits(s)+16?{week:own.week,posted:own.posted,expires:own.expires}:null}:null;
 const offers=visibleLessons(s,p).map(o=>({...o,school:s.firms[o.firm].name,instructor:s.people[o.teacher].name,canBook:eligibility(s,p,'staffedstudy '+o.teacher)}));
 const ownReceipt=p.lastStaffedLesson?.learner===p.id?receipt(p.lastStaffedLesson,s):null;
 // A teacher may see their own recorded lesson and linked actual payroll,
 // including no payment before ordinary payroll settles. No private ledger.
 const taught=s.firms.flatMap(f=>(f.staffedLessons||[]).filter(r=>r.teacher===p.id)).sort((a,b)=>b.until-a.until)[0];
 const teacherReceipt=taught?{...receipt(taught,s),payroll:taught.payroll?{week:taught.payroll.week,paid:taught.payroll.paid,due:taught.payroll.due,recordedWorkUnits:taught.payroll.recordedWorkUnits}:null}:null;
 return teacher||offers.length||ownReceipt||teacherReceipt?{teacher,offers,ownReceipt,teacherReceipt}:null;
}
