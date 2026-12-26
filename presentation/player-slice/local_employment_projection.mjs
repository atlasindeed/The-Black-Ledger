// Actor-entitled appointment and retained-title ledger. Presentation only;
// prepared actions use the same existing engine validators as the terminal.
import {employmentRecords} from '../../reboot/employment.mjs';
import {prepareIndustrialExit} from '../../reboot/industrial-exit.mjs';
import {prepareWardJob} from '../../reboot/ward-production.mjs';
import {retainedCommercialSite} from '../../reboot/property-sites.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
function viewerWorld(s,p){const viewer={...p,schedule:p.schedule?{...p.schedule}:undefined,knownWardJobs:{...p.knownWardJobs}},world={...s,people:s.people.slice()};world.people[p.id]=viewer;return {world,viewer};}
export function localEmploymentPreparation(s,p,line){
 if(s.gameOver||!alive(p)||s.people[p.id]!==p)return null;
 const {world,viewer}=viewerWorld(s,p),cmd=line.trim().split(/\s+/)[0];
 try{return cmd==='industryresign'?prepareIndustrialExit(world,viewer,line):['wardapply','wardwork','wardresign'].includes(cmd)?prepareWardJob(world,viewer,line):null;}catch{return null;}
}
const quote=a=>a?{durationUnits:a.units}:null;
export function localEmploymentView(s,p){
 const current=employmentRecords(s,p).filter(j=>j.active).map(j=>({kind:j.kind,employer:j.employer,role:j.role,ward:j.ward,...(j.kind==='ward'?{nominalFullWeek:p.wardJob.wage}:{}),...(j.kind==='industry'?{nominalFullWeek:s.industry?.chains?.find(c=>c.id===s.industry.facilities[j.id]?.chain)?.wageRate??null}:{})}));
 const actions={};
 for(const cmd of ['industryresign','wardwork','wardresign']){const a=localEmploymentPreparation(s,p,cmd);if(a)actions[cmd]=quote(a);}
 const canObserve=alive(p)&&!s.gameOver&&s.people[p.id]===p&&s.wards[p.locationWard]!=null;
 const notice=p.knownWardJobs?.[p.locationWard],acquired=notice?.week===s.week&&notice.ward===p.locationWard?{ward:notice.ward,name:notice.name,rate:notice.rate,week:notice.week,action:quote(localEmploymentPreparation(s,p,'wardapply '+notice.ward))}:null;
 const pay=[];
 if(p.lastLawfulPay)pay.push({kind:'industry',week:p.lastLawfulPay.week,employer:p.lastLawfulPay.facility,amount:p.lastLawfulPay.amount});
 if(p.lastWardPay)pay.push({kind:'ward',week:p.lastWardPay.week,employer:p.lastWardPay.ward,amount:p.lastWardPay.amount,units:p.lastWardPay.units,nominalFullWeek:p.lastWardPay.fullWage});
 const actualWages=(p.namedWageEvidence??[]).flatMap(x=>x.sources.filter(q=>['industrial','cooperative'].includes(q.channel)&&q.paid>0).map(q=>({week:x.week,channel:q.channel,paid:q.paid})));
 // Only the viewer's own registered firm titles; registration is not proof
 // of operating income. Site is shown only when the actual shell is retained.
 const retainedTitles=s.firms.filter(b=>b.owner===p.id&&b.premise&&b.closed&&retainedCommercialSite(s,b)).map(b=>({name:b.name,site:retainedCommercialSite(s,b).id,ward:b.ward,status:'closed',share:b.shares?.[p.id]??null}));
 const exit=p.industryExit?{week:p.industryExit.week,unit:p.industryExit.unit,facility:p.industryExit.facility,earnedCurrentWork:p.industryExit.earnedCurrentWork}:null;
 const application=p.wardApplication?{ward:p.wardApplication.ward,week:p.wardApplication.week,unit:p.wardApplication.unit}:null;
 const resignation=p.wardResigned?{ward:p.wardResigned.ward,week:p.wardResigned.week,unit:p.wardResigned.unit}:null;
 const attendance=p.wardWorkEarned?{ward:p.wardWorkEarned.ward,week:p.wardWorkEarned.week,units:p.wardWorkEarned.units}:null;
 return {current,actions,canObserve,acquired,pay,actualWages,retainedTitles,exit,application,resignation,attendance};
}
