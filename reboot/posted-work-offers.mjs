// A dated public employment notice. Publication, acquisition and voluntary
// acceptance are separate actor reservations; domain-specific qualification,
// funding and employment remain in the original adapters.
import {actionUnits,clockUnits,forced,isOccupied,timeOf,UNITS_PER_WEEK} from './action-time.mjs';
import {unappointed,employmentIdentity} from './employment.mjs';
import {lawfulJobNotice,lawfulJobEligible,applyLawfulJob} from './industry.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {fundedLocalFirmSlots} from './local-firm-application.mjs';
import {eligible,post} from './careers.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
export const POSTED_WORK_COMMANDS=new Set(['postworkoffer','readworkoffer','applyworkoffer']);
const kinds=new Set(['firm','industry']);
const live=p=>p&&!p.dead&&!p.departed;
const ready=(s,p)=>s.ordinaryPostedWorkOffers===true&&live(p)&&s.people[p.id]===p&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&(!p.schedule||!forced(p))&&!isOccupied(p,clockUnits(s));
const hours=(s,p,units,at=clockUnits(s))=>{const t=timeOf(at);if(t.dayUnit<24||t.dayUnit+units>80)return false;return !!p.rep||!employmentIdentity(s,p)?.active||t.weekday>5||t.dayUnit+units<=32||t.dayUnit>=64;};
function workplace(s,kind,id){
 if(kind==='industry'){const f=s.industry?.facilities[id],notice=f?lawfulJobNotice(s,f):null;if(!notice)return null;return{kind,id,owner:f.owner,ward:notice.ward,place:'industry:'+id,name:f.name,rate:notice.rate,slots:f.capacityWorkers-f.workers.length,account:f};}
 if(kind==='firm'){const f=s.firms?.[id],site=s.propertySites?.sites.find(x=>x.occupant===id);if(!f||!site||!lawfulStandaloneFirm(f)||!fundedLocalFirmSlots(s,f))return null;const ward=s.wards.findIndex(w=>w.name===site.ward);return{kind,id,owner:f.owner,ward,place:site.id,name:f.name,rate:f.rate,slots:fundedLocalFirmSlots(s,f),account:f};}
 return null;
}
const controlling=(s,w)=>w&&live(s.people[w.owner])&&w.account.shares?.[w.owner]>0;
const offerValid=(s,q,w)=>q&&w&&controlling(s,w)&&q.kind===w.kind&&q.employer===w.id&&q.owner===w.owner&&q.ward===w.ward&&q.place===w.place&&q.rate===w.rate&&q.postedUnit<=clockUnits(s)&&q.expiresUnit>clockUnits(s);
const activeOffer=(s,w)=>s.postedWorkOffers?.rows.find(q=>offerValid(s,q,w));
function workerEligible(s,p,w){if(!w||!unappointed(s,p)||p.id===w.owner||p.locationWard!==w.ward)return false;if(w.kind==='industry')return lawfulJobEligible(s,p,w.account);const b=w.account;return !!p.rep&&eligible(p,b)&&p.rep[b.house]>=2&&p.trust?.[b.owner]>=1&&(b.market!=='tuition'||p.qualifications?.teaching);}
export function preparePostedWorkOffer(s,p,line){
 const [action,a,b,extra]=line.trim().split(/\s+/),units=actionUnits(action);if(!POSTED_WORK_COMMANDS.has(action)||extra||!ready(s,p)||!hours(s,p,units))throw Error('Need an actual available adult during local notice hours.');
 let w,q;if(action==='applyworkoffer'){if(!/^\d+$/.test(a||'')||b)throw Error('Choose an acquired written work notice.');q=s.postedWorkOffers?.rows.find(x=>x.id===Number(a));w=q?workplace(s,q.kind,q.employer):null;const known=p.knownPostedWorkOffers?.[a];if(!offerValid(s,q,w)||known?.postedUnit!==q.postedUnit||!Number.isSafeInteger(known?.acquiredUnit)||known.acquiredUnit<q.postedUnit||known.acquiredUnit>clockUnits(s)||known?.place!==q.place||known?.rate!==q.rate||!workerEligible(s,p,w))throw Error('Need a current acquired funded opening and eligible unappointed worker.');}
 else{if(!kinds.has(a)||!/^\d+$/.test(b||''))throw Error('Choose an existing ordinary workplace.');w=workplace(s,a,Number(b));if(!w||p.locationWard!==w.ward||!controlling(s,w))throw Error('Visit the existing funded workplace.');q=activeOffer(s,w);if(action==='postworkoffer'&&(w.owner!==p.id||q))throw Error('Need actual controlling authority and no current posted offer.');if(action==='readworkoffer'&&!q)throw Error('No active written offer at this workplace.');}
 return{action,sector:w.kind,employer:w.id,place:w.place,ward:w.ward,offer:q?.id??null,owner:w.owner,rate:w.rate,units};
}
export function finishPostedWorkOffer(s,p,a){
 if(!POSTED_WORK_COMMANDS.has(a.action)||s.ordinaryPostedWorkOffers!==true||!live(p)||s.people[p.id]!==p||p.sick||p.restrictedUntil>clockUnits(s)||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action)||p.locationWard!==a.ward||!hours(s,p,a.until-a.start,a.start))return null;
 const w=workplace(s,a.sector,a.employer);if(!w||!controlling(s,w)||w.place!==a.place||w.owner!==a.owner||w.rate!==a.rate)return null;
 let outcome;if(a.action==='postworkoffer'){
  if(p.id!==w.owner||activeOffer(s,w))return null;const ledger=s.postedWorkOffers??={nextId:1,rows:[]};ledger.rows=ledger.rows.filter(x=>x.expiresUnit>clockUnits(s));const q={id:ledger.nextId++,kind:w.kind,employer:w.id,owner:p.id,place:w.place,ward:w.ward,name:w.name,rate:w.rate,slots:w.slots,postedWeek:s.week,postedUnit:clockUnits(s),expiresUnit:clockUnits(s)+UNITS_PER_WEEK};ledger.rows.push(q);outcome={status:'posted',...q};
 }else{const q=s.postedWorkOffers?.rows.find(x=>x.id===a.offer);if(!offerValid(s,q,w))return null;
  if(a.action==='readworkoffer'){const row={...q,acquiredWeek:s.week,acquiredUnit:clockUnits(s)};const known=p.knownPostedWorkOffers??={};for(const k of Object.keys(known))if(known[k].expiresUnit<=clockUnits(s))delete known[k];known[q.id]=row;outcome={status:'acquired',...row};}
  else{const n=p.knownPostedWorkOffers?.[q.id];if(!n||n.postedUnit!==q.postedUnit||n.rate!==q.rate||n.place!==q.place||!Number.isSafeInteger(n.acquiredUnit)||n.acquiredUnit<q.postedUnit||n.acquiredUnit>a.start||!workerEligible(s,p,w))return null;
   if(w.kind==='industry'){(p.knownLawfulJobs??={})[w.id]=lawfulJobNotice(s,w.account);try{applyLawfulJob(s,p,w.account);}catch{return null;}}
   else{try{post(s,w.account,p);}catch{return null;}if(s.appointmentExitAutonomy)p.explicitFirmAppointment={firm:w.id,week:s.week,unit:clockUnits(s)};}
   outcome={status:'accepted',offer:q.id,kind:w.kind,employer:w.id,rate:q.rate,ward:w.ward,unit:clockUnits(s),postedUnit:q.postedUnit,acquiredUnit:n.acquiredUnit};
  }
 }
 p.lastPostedWorkOffer=outcome;const {kind:sector,...facts}=outcome;event(s,p.name+' '+outcome.status+' an ordinary written work offer','ordinary written work offer',[p.id],{...facts,sector});return outcome;
}
export function choosePostedWorkOffer(s,p){
 if(!ready(s,p)||p.id===s.playerId||!hours(s,p,4))return null;
 const owned=[...s.firms.filter(f=>f.owner===p.id).map(f=>['firm',f.id]),...s.industry.facilities.filter(f=>f.owner===p.id).map(f=>['industry',f.id])];
 const localOffers=unappointed(s,p)?(s.postedWorkOffers?.rows||[]).filter(q=>q.ward===p.locationWard&&q.expiresUnit>clockUnits(s)):[];
 if(!owned.length&&!localOffers.length||disposition(p).traits.sloth>=.8)return null;
 for(const [kind,id] of owned){const w=workplace(s,kind,id);if(w&&p.locationWard===w.ward&&controlling(s,w)&&!activeOffer(s,w))try{return preparePostedWorkOffer(s,p,`postworkoffer ${kind} ${id}`);}catch{}}
 for(const q of localOffers){const w=workplace(s,q.kind,q.employer);if(!offerValid(s,q,w)||!workerEligible(s,p,w))continue;const line=p.knownPostedWorkOffers?.[q.id]?`applyworkoffer ${q.id}`:`readworkoffer ${q.kind} ${q.employer}`;try{return preparePostedWorkOffer(s,p,line);}catch{}}
 return null;
}
