// A current local industrial notice is a shared timed opportunity, not an
// automatic reassignment. Voluntary local cooperative-to-industry transfer
// keeps actual recorded earned ward duty for its ordinary settlement.
import {actionUnits,clockUnits,isOccupied,forced} from './action-time.mjs';
import {employmentRecords} from './employment.mjs';
import {lawfulJobEligible,observeLawfulJobs,lawfulJobNotice,applyLawfulJob} from './industry.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
function applicant(s,p){
 if(s.ordinaryIndustrialApplications!==true||!alive(p)||s.people[p.id]!==p||p.age<18||p.age>=65||p.sick||p.restrictedUntil>clockUnits(s))return null;
 const jobs=employmentRecords(s,p);
 if(jobs.length>1||jobs.length===1&&(jobs[0].kind!=='ward'||!jobs[0].active||jobs[0].ward!==p.locationWard))return null;
 if(jobs.length&&p.wardWorkEarned?.week===s.week&&p.wardWorkEarned.units>0&&!s.cooperativeEarnedDutyClaims)return null;
 return {from:jobs[0]?.id??null};
}
function eligible(s,p,f){
 const x=applicant(s,p),n=p?.knownLawfulJobs?.[f?.id],q=f&&lawfulJobNotice(s,f);
 if(!x||!q||!n||n.week!==s.week||n.ward!==p.locationWard||q.ward!==n.ward||q.rate!==n.rate||q.offerId!==n.offerId||!lawfulJobEligible(s,p,f))return null;
 return {...x,ward:q.ward,rate:q.rate,id:f.id,...(q.offerId?{offerId:q.offerId}:{})};
}
export function prepareIndustrialApplication(s,p,line){
 const [cmd,id,extra]=line.trim().split(/\s+/),f=s.industry?.facilities[Number(id)],x=eligible(s,p,f);
 if(cmd!=='lawfulapply'||!/^\d+$/.test(id??'')||extra||!x||forced(p)||isOccupied(p,clockUnits(s)))throw Error('Need actual local funded notice and available applicant; an existing industrial appointment must be resigned first');
 return {action:'lawfulapply',facility:x.id,ward:x.ward,offerRate:x.rate,fromWard:x.from,industrialApplication:true,...(x.offerId?{offerId:x.offerId}:{}),units:actionUnits('lawfulapply')};
}
export function finishIndustrialApplication(s,p,a){
 const now=clockUnits(s),f=s.industry?.facilities[a.facility],x=eligible(s,p,f);
 if(!alive(p)||p.schedule?.current!==a||a.action!=='lawfulapply'||!a.industrialApplication||a.until!==now||a.until-a.start!==actionUnits('lawfulapply'))return null;
 if(!x||x.ward!==a.ward||x.rate!==a.offerRate||x.offerId!==a.offerId||x.from!==a.fromWard){
  p.lastIndustrialApplication={week:s.week,facility:a.facility,fromWard:a.fromWard,unit:now,status:'vacancy or eligibility changed'};return p.lastIndustrialApplication;
 }
 const previous=x.from==null?null:structuredClone(p.wardJob);
 applyLawfulJob(s,p,f);
 if(previous){
  p.wardResigned={ward:previous.ward,week:s.week,unit:now};
  event(s,p.name+' voluntarily transferred from a cooperative to '+f.name,'ward job resignation',[p.id],{ward:previous.ward,unit:now,acceptedIndustry:f.id});
 }
 p.lastIndustrialApplication={week:s.week,facility:f.id,fromWard:x.from,ward:x.ward,rate:x.rate,start:a.start,unit:now,status:'accepted'};
 event(s,p.name+' completed a local industrial appointment','industrial appointment acceptance',[p.id,f.owner],p.lastIndustrialApplication);
 return p.lastIndustrialApplication;
}
export function localIndustrialOpportunity(s,p){
 const x=applicant(s,p);if(!x||p.id===s.playerId||!(p.hungry||p.cash<16))return null;
 const d=disposition(p);if(!(d.traits.sloth<.8||d.virtue==='diligence'))return null;
 const paid=p.lastWardPay;
 if(x.from!=null&&(!paid||paid.ward!==x.from||paid.week<s.week-1||paid.week>s.week))return null;
 // A newly accepted cooperative appointment can have a zero/partial first
 // settlement before any complete service week. Compare its known full-week
 // terms, not that opening stub, when evaluating a new ordinary offer.
 const openingSettlement=s.ordinaryIndustrialWageOffers===true&&x.from!=null&&paid.week<=p.wardJob.since+1;
 const current=x.from==null?0:openingSettlement?Math.max(paid.amount,p.wardJob.wage??paid.fullWage??0):paid.amount;
 const known=observeLawfulJobs(s,p).filter(n=>n.week===s.week&&n.ward===p.locationWard&&n.rate>current)
  .filter(n=>eligible(s,p,s.industry.facilities[n.facility]))
  .sort((a,b)=>b.rate-a.rate||a.facility-b.facility);
 const n=known[0];return n?{facility:n.facility,ward:n.ward,rate:n.rate,fromWard:x.from,previousPaid:x.from==null?0:paid.amount,...(openingSettlement?{comparisonRate:current,comparisonBasis:'opening appointment terms'}:{})}:null;
}
