import {expireCivicPolicyCases} from './civic-policy.mjs';
import {observeOrdinaryTaxWeek,prepareOrdinaryPeriodTax,recordOrdinaryPeriodTax,finishOrdinaryTaxReview} from './ordinary-period-tax.mjs';
import {recordPublicSalaryLiability} from './public-salary-liability.mjs';
import {payNamedWage} from './named-income.mjs';
import {settleMunicipalRent,reviewMunicipalRent} from './municipal-rent.mjs';
import {observeHouseholdNeed,settleTargetedRelief,recordHouseholdReliefReview} from './household-relief.mjs';
import {capitalBalances} from './ledger-accounts.mjs';
import {CLINIC_ROLE,isClinicProvider,chooseClinicProvider} from './medical.mjs';
import {hearCases} from './casework.mjs';
import {attachCivicEmployment,clearEmploymentPointer,implicitRecruitmentAllowed,unappointed} from './employment.mjs';
import {vacancies as firmVacancies} from './careers.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {WORK_DAYS_PER_WEEK,clockUnits,actionUnits,timeOf,isOccupied,forced} from './action-time.mjs';
import {coarseAttendance} from './mobility.mjs';
import { chooseKnownSubscription,validateKnownSubscription } from './information.mjs';
import { investIndustry,industryQuote } from './industry.mjs';
// Fictional civic institutions using the same integer-penny ledger as households.
import { pay,receiptsWithoutCapital } from './market.mjs';
import {event} from "./actor-records.mjs";
const positions=[
  {role:'councilor',count:2,wage:12,qualification:'commerce'},
  {role:'constable',count:5,wage:8,qualification:null},
  {role:'clerk',count:3,wage:8,qualification:'commerce'},
  {role:'attorney',count:4,wage:14,qualification:'law'},
  {role:'magistrate',count:1,wage:16,qualification:'law'}
];
const courses={law:8,commerce:4,engineering:6,teaching:6,medicine:10};
const roles=s=>s.government?.clinic?[...positions,CLINIC_ROLE]:positions;
export const publicPayrollReserve=s=>roles(s).reduce((n,r)=>n+r.count*r.wage,0)*104;
export function householdReliefEnvelope(s){const reserve=publicPayrollReserve(s);return Math.min(Math.max(0,s.government.cash-reserve),Math.floor(s.government.cash*.015));}
const alive=p=>p&&!p.dead&&!p.departed;
const employees=s=>s.people.filter(p=>alive(p)&&p.civicJob);
const qualified=(p,role)=>p.age>=18&&(!role.qualification||p.qualifications?.[role.qualification]);
const vacancies=(s,r)=>r.count-employees(s).filter(p=>p.civicJob===r.role).length;
export function initCivic(s){
  if(s.government)return s;
  s.government={cash:0,loans:0,taxes:0,paid:0,subsidies:0,aid:0,policy:null,petitions:[],history:[],baseline:0};
  s.federal={cash:0};
  pay(s.town,s.government,Math.min(120000,s.town.cash),'initial civic reserve');
  pay(s.region,s.federal,Math.min(250000,s.region.cash),'initial higher-government reserve');
  const pool=s.people.filter(p=>p.id>=100&&alive(p)&&p.age>=23&&p.age<57&&!p.rep&&p.industryJob==null&&p.job==null);
  for(const r of positions)for(let i=0;i<r.count-(r.role==="attorney"?1:0);i++){
    const p=pool.shift();if(!p)break;
    // Recorded pre-game education/occupation for the existing founding workforce.
    if(r.qualification){p.school=1;p.qualifications??={};p.qualifications[r.qualification]=true;}
    p.civicJob=r.role;
  }
  s.government.baseline=capitalBalances(s).local;s.government.capitalAccounting=1;return s;
}
const studyEligible=(s,p,course)=>Object.hasOwn(courses,course)&&(course!=='medicine'||!!s.government?.clinic)&&p.age>=18&&!!p.school&&!s.firms[13].closed&&!p.qualifications?.[course];
const TUITION=16;
// Reusable vacancy-backed service education. Only medicine is currently
// commissioned; future public posts may opt into the same bounded programme.
const trainingProgram={medicine:{role:'physician',cadence:4,reserve:1000},teaching:{school:13,cadence:4,reserve:1000}};
const trainingDefinition=(s,course)=>course==='teaching'&&s.teacherTrainingPolicy!==true?null:trainingProgram[course];
function fundedSchoolVacancy(s,def){
 const b=s.firms[def?.school];
 if(!b||b.market!=='tuition'||b.closed||!lawfulStandaloneFirm(b)||!firmVacancies(s,b))return null;
 const crew=s.people.filter(p=>alive(p)&&p.job===b.id);
 if(crew.some(p=>p.qualifications?.teaching)||b.cash<b.rent+b.rate+crew.reduce((n,p)=>n+b.rate+4*p.rank,0))return null;
 const ward=s.wards.findIndex(w=>w.name===b.ward);return ward>=0?{school:b.id,name:b.name,ward}:null;
}
const localTrainingBooked=(s,p,school)=>s.people.some(q=>q!==p&&q.schedule?.current?.action==='localtraining'&&q.schedule.current.school===school&&q.schedule.current.until>clockUnits(s));
const localTrainingLearner=(s,p,course)=>independentLearner(p)&&unappointed(s,p)&&!!p.rep&&studyEligible(s,p,course)&&!p.sick&&!(p.restrictedUntil>clockUnits(s));
const studyDue=(s,p,course)=>p.training?.[course]?.lastWeek!==s.week;
const studyFunded=(s,p,course)=>studyDue(s,p,course)&&p.cash>=TUITION;
const independentLearner=p=>alive(p)&&p.age>=18&&p.age<60&&!p.civicJob&&p.job==null&&p.industryJob==null&&p.transitJob==null;
function programmeVacant(s,course){
 const def=trainingDefinition(s,course);if(def?.school!=null)return !!fundedSchoolVacancy(s,def);
 const r=roles(s).find(x=>x.role===def?.role);return !!r&&vacancies(s,r)>0&&Object.hasOwn(courses,course);
}
function programme(s,course){return s.government?.trainingSupport?.[course];}
function activeStudent(s,course){
 const p=s.people[programme(s,course)?.student];
 return p&&independentLearner(p)&&(course!=='teaching'||unappointed(s,p))&&studyEligible(s,p,course)&&programmeVacant(s,course)&&s.week-(programme(s,course)?.lastWeek??-999)<=2*trainingProgram[course].cadence?p:null;
}
export function publicTrainingOffer(s,p,course){
 const def=trainingDefinition(s,course),g=s.government,record=programme(s,course),student=activeStudent(s,course);
 const local=def?.school!=null?fundedSchoolVacancy(s,def):null,known=p?.knownTrainingOffer;
 const localEligible=def?.school==null||local&&localTrainingLearner(s,p,course)&&!localTrainingBooked(s,p,local.school)&&p.locationWard===local.ward&&known?.week===s.week&&known.course===course&&known.school===local.school&&known.available===true;
 const qualified=!!def&&s.people[p?.id]===p&&programmeVacant(s,course)&&independentLearner(p)&&!p.sick&&studyEligible(s,p,course)&&studyDue(s,p,course)&&localEligible;
 const open=qualified&&(!student||student===p)&&s.week%def.cadence===0&&record?.lastWeek!==s.week&&g.cash>=def.reserve+TUITION;
 return {available:!!open,course,fee:TUITION,publicVacancy:!!def&&programmeVacant(s,course),selected:student===p};
}
export function publicStudy(s,p,course,{grantOnly=false}={}){
 if(!studyEligible(s,p,course))throw Error('Complete general schooling and choose an available profession');
 const grant=course==='teaching'&&!grantOnly?false:publicTrainingOffer(s,p,course).available;if(grantOnly&&!grant)throw Error('The actual funded training offer is no longer available');
 if(!grant&&!studyFunded(s,p,course))throw Error('One funded professional term per week; check public tuition support if available');
 p.training??={};const t=p.training[course]??={terms:0,lastWeek:-1};
 if(grant){
  const g=s.government;g.trainingSupport??={};const r=g.trainingSupport[course]??={student:null,paid:0,terms:0,lastWeek:-1,awards:[]};
  if(r.student!==p.id){const prior=r.awards.at(-1);if(r.student!=null&&prior&&!prior.completed&&!prior.ended)prior.ended=s.week;r.student=p.id;r.awards.push({student:p.id,since:s.week});}
  pay(g,s.firms[13],TUITION,'public professional tuition');
  r.paid+=TUITION;r.terms++;r.lastWeek=s.week;
  event(s,p.name+' attended a municipally funded '+course+' term','public training support',[p.id],{course,fee:TUITION,term:t.terms+1});
 }else pay(p,s.firms[13],TUITION,'professional tuition');
 t.terms++;t.lastWeek=s.week;
 if(t.terms>=courses[course]){
  p.qualifications??={};p.qualifications[course]=true;
  const r=programme(s,course);
  if(r?.student===p.id){r.student=null;r.awards.at(-1).completed=s.week;}
  event(s,p.name+' qualified in '+course,'professional qualification',[p.id],{course});
 }
}
// Optional local vocational notice and term. One existing public programme,
// one actual school vacancy, and no guaranteed job, teacher/pupil invention,
// or payment until the full common actor reservation completes.
export const LOCAL_TRAINING_COMMANDS=new Set(['readtraining','localtraining']);
const availableActor=(s,p)=>s.people[p?.id]===p&&alive(p)&&p.rep&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!forced(p)&&!isOccupied(p,clockUnits(s));
const termWindow=(s,unit=clockUnits(s))=>{const t=timeOf(unit);return t.weekday<=WORK_DAYS_PER_WEEK&&t.dayUnit>=32&&t.dayUnit+actionUnits('study')<=64;};
export function prepareLocalTraining(s,p,line){
 const [action,arg,extra]=line.trim().split(/\s+/),course='teaching',def=trainingDefinition(s,course),b=s.firms[def?.school],ward=s.wards.findIndex(w=>w.name===b?.ward);
 if(!def||!availableActor(s,p)||!LOCAL_TRAINING_COMMANDS.has(action)||extra||b?.closed||b?.market!=='tuition'||ward<0||p.locationWard!==ward)throw Error('Need an available adult and the actual local school');
 if(action==='readtraining'){
  if(String(b.id)!==arg)throw Error('Choose the actual local school');
  return {action,school:b.id,ward,course,units:actionUnits(action)};
 }
 if(arg!==course||!termWindow(s)||!publicTrainingOffer(s,p,course).available)throw Error('Need the current acquired funded local vocational offer and four-hour study window');
 return {action,school:b.id,ward,course,units:actionUnits('study')};
}
export function finishLocalTraining(s,p,a){
 if(p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==a.units||a.units!==actionUnits(a.action)||!alive(p)||p.sick||p.locationWard!==a.ward||s.firms[a.school]?.closed||!trainingDefinition(s,a.course))return null;
 if(a.action==='readtraining'){
  const def=trainingDefinition(s,a.course),vacant=fundedSchoolVacancy(s,def),student=activeStudent(s,a.course),record=programme(s,a.course);
  p.knownTrainingOffer={course:a.course,school:a.school,ward:a.ward,week:s.week,unit:clockUnits(s),fee:TUITION,available:!!vacant&&!localTrainingBooked(s,p,a.school)&&localTrainingLearner(s,p,a.course)&&(!student||student===p)&&s.week%def.cadence===0&&record?.lastWeek!==s.week&&s.government.cash>=def.reserve+TUITION};
  event(s,p.name+' read a local public vocational notice','vocational training observation',[p.id],{...p.knownTrainingOffer});return p.knownTrainingOffer;
 }
 if(a.action==='localtraining'&&termWindow(s,a.start)&&publicTrainingOffer(s,p,a.course).available){
  publicStudy(s,p,a.course,{grantOnly:true});
  const r={course:a.course,school:a.school,week:s.week,start:a.start,until:a.until,tuition:TUITION,term:p.training[a.course].terms,qualified:!!p.qualifications?.[a.course]};p.lastLocalTraining=r;
  event(s,p.name+' completed actual local vocational training attendance','local vocational term',[p.id],r);return r;
 }
 return null;
}
// Reusable voluntary preference uses only a local acquired opportunity;
// never remotely searches a private vacancy or gives an actor special speed.
export function chooseLocalTraining(s,p){
 if(s.teacherTrainingPolicy!==true||p.id===s.playerId||!availableActor(s,p)||!localTrainingLearner(s,p,'teaching')||!termWindow(s))return null;
 const b=s.firms[13];if(!b||b.closed||b.market!=='tuition'||p.locationWard!==s.wards.findIndex(w=>w.name===b.ward))return null;
 const interested=p.virtue==='diligence'||((p.traits?.pride||0)>.45&&(p.tastes?.savings||0)>.35);
 if(!interested)return null;
 const known=p.knownTrainingOffer;if(known?.week!==s.week){if(s.week%trainingProgram.teaching.cadence===0)return prepareLocalTraining(s,p,'readtraining 13');return null;}
 if(publicTrainingOffer(s,p,'teaching').available)return prepareLocalTraining(s,p,'localtraining teaching');
 return null;
}
export function publicApply(s,p,role){
  const r=roles(s).find(x=>x.role===role);
  if(!r||!alive(p)||!qualified(p,r)||p.civicJob||p.job!=null||p.industryJob!=null||vacancies(s,r)<=0)throw Error('Need an open public post, independence and its qualification');
  attachCivicEmployment(p,role);if(role===CLINIC_ROLE.role)chooseClinicProvider(s);event(s,p.name+' entered public service as '+role,'public appointment',[p.id],{role});
}
export function publicResign(s,p){if(!p.civicJob)throw Error('No public post');const role=p.civicJob;clearEmploymentPointer(p,'civic');if(role===CLINIC_ROLE.role)chooseClinicProvider(s);event(s,p.name+' left the public service','public resignation',[p.id],{role});}
export function civicPetition(s,p,request){
  if(!['works','relief','education'].includes(request)||!alive(p)||p.age<18)throw Error('Choose works, relief or education');
  if(s.government.petitions.some(x=>x.person===p.id&&s.week-x.week<13))throw Error('Your earlier petition is still under review');
  s.government.petitions.push({person:p.id,request,week:s.week});event(s,p.name+' petitioned the council for '+request,'civic petition',[p.id],{request});
}
export function sustainedHouseholdDistress(current,history){
 const previous=history.slice(-2);
 return previous.length===2&&[current,...previous.map(x=>x.hungerRate)].every(Number.isFinite)&&[current,...previous.map(x=>x.hungerRate)].filter(x=>x>=.20).length>=2;
}
export function civicWeek(s){
  const g=s.government;if(!g)return;
  // Court receipts are public revenue; no second payroll destination.
  if(s.court.cash>160)pay(s.court,g,s.court.cash-160,'court receipts');
  settleMunicipalRent(s);
  const paidStaff=[],payrollRows=[];
  for(const p of employees(s)){
    const r=roles(s).find(x=>x.role===p.civicJob);if(!r)continue;
    if(p.age>=70){clearEmploymentPointer(p,'civic');continue;}
    const tracked=s.government.publicDesk?.clerk===p.id&&p.civicJob==='clerk'&&s.government.publicDesk.since<s.week;
    const med=isClinicProvider(s,p)&&s.government.clinic.since<s.week;
    const attendance=(p.rep||tracked||med)&&s.clock?Math.min(1,(p.schedule?.work?.["civic:"+r.role]||0)/(WORK_DAYS_PER_WEEK*2)):(p.sick?0:!s.clock?1:coarseAttendance(s,p));
    const wage=Math.min(g.cash,Math.floor(r.wage*attendance));payNamedWage(s,g,p,wage,'public salary: ' + r.role,'public',r.role);g.paid+=wage;if(wage>0)paidStaff.push(p);
    payrollRows.push({person:p.id,role:r.role,due:r.wage,attendance,paid:wage});
    if(med)s.government.clinic.lastPayroll={person:p.id,week:s.week,wage,attendanceBlocks:p.schedule?.work?.['civic:physician']||0,source:s.clock?'actual clinic attendance':'opening prior settlement'};
    if(tracked)s.government.publicDesk.lastPayroll={person:p.id,week:s.week,wage,attendanceBlocks:p.schedule?.work?.['civic:clerk']||0,source:'actual office attendance'};
  }
  g.lastSalaryReceipt={week:s.week,employees:payrollRows,total:payrollRows.reduce((n,x)=>n+x.paid,0)};
  recordPublicSalaryLiability(s,g.lastSalaryReceipt);
  hearCases(s,paidStaff);
  // Same hiring/training rules for NPCs; each coarse decision is separated in time.
  if(s.week%4===0){
    const free=s.people.filter(p=>alive(p)&&p.age>=18&&p.age<60&&p.id!==s.playerId&&!p.civicJob&&p.job==null&&!p.industryJob&&p.transitJob==null&&implicitRecruitmentAllowed(s,p));
    const learned=new Set();
    for(const r of roles(s)){
      if(vacancies(s,r)<=0)continue;
      const p=free.find(p=>qualified(p,r)&&!p.civicJob);
      if(p)publicApply(s,p,r.role);
      else if(r.qualification){
        const course=r.qualification;
        const sponsored=trainingProgram[course]&&programmeVacant(s,course);
        const current=sponsored?activeStudent(s,course):null;
        // A selected learner keeps their training place until they finish or
        // become ineligible. No forced enrollment and no player-only subsidy.
        const candidates=free.filter(p=>studyEligible(s,p,course)&&studyDue(s,p,course)&&!p.civicJob&&!p.rep&&!learned.has(p.id));
        let learner;
        if(sponsored){
          const existing=programme(s,course);
          if(existing?.student!=null&&!current){existing.student=null;const award=existing.awards.at(-1);if(award&&!award.completed)award.ended=s.week;}
          if(current&&current.id!==s.playerId&&candidates.includes(current)&&(publicTrainingOffer(s,current,course).available||studyFunded(s,current,course)))learner=current;
          else if(!current)learner=candidates.filter(p=>publicTrainingOffer(s,p,course).available||p.cash>=32).sort((a,b)=>(b.training?.[course]?.terms||0)-(a.training?.[course]?.terms||0)||a.id-b.id)[0];
        }else learner=candidates.find(p=>studyFunded(s,p,course)&&p.cash>=32);
        if(learner){publicStudy(s,learner,course);learned.add(learner.id);}
      }
    }
  }
  expireCivicPolicyCases(s);
  observeOrdinaryTaxWeek(s);
  if(s.week%4===0){
    // Actual operating surpluses fund the municipality. Asset ownership by
    // itself isn't income, and taxes cannot overdraw the account.
    for(const b of [...s.firms,...s.industry?.facilities||[]]){
      if(b.construction)continue; // restricted escrow is not taxable operating profit
      const received=receiptsWithoutCapital(b);
      const spent=Object.entries(b.pending?.spent||{}).filter(([k])=>k!=='dividend').reduce((n,[,v])=>n+v,0);
      const alternative=prepareOrdinaryPeriodTax(s,b,received-spent);
      if(alternative?.already)continue;
      const tax=Math.min(b.cash,alternative?.assessed??Math.floor(Math.max(0,received-spent)*.04));
      if(tax){pay(b,g,tax,'municipal tax');g.taxes+=tax;if(b.outlet)b.outlet.taxes+=tax;}
      recordOrdinaryPeriodTax(s,alternative,tax);
    }
    finishOrdinaryTaxReview(s);
  }
  observeHouseholdNeed(s);
  if(s.week%13!==0)return;
  const balances=capitalBalances(s),now=balances.local;
  const preReview={town:s.town.cash,treasury:g.cash,loans:g.loans};
  reviewMunicipalRent(s,publicPayrollReserve(s),preReview.treasury);
  // Old saves have incomparable historic observations. Start one measured
  // interval on the corrected registry; do not manufacture historical values.
  const latest=g.history.at(-1),comparable=g.capitalAccounting===1&&(!latest||latest.capitalAccounting===1);
  const previous=comparable?(latest?.local??g.baseline):null;
  if(g.capitalAccounting!==1){g.capitalAccounting=1;g.baseline=now;}
  const pressure=previous===null?null:Math.max(0,(previous-now)/Math.max(previous,1));
  const orderEvents=s.events.filter(e=>e[0]>s.week-13&&['fine','conviction','assault'].includes(e[2].kind)).length;
  const order=Math.max(0,100-(g.trustLoss||0)-Math.floor(orderEvents*100/Math.max(10,s.firms.filter(b=>!b.closed).length*13)));
  const needy=s.town.cash<Math.min(250000,g.baseline*.16)||pressure>.012;
  if(needy&&g.cash>1000){if(!g.policy||g.policy.until<=s.week){g.policy={kind:'local recovery',since:s.week,until:s.week+26,foreignEntryTax:.10};event(s,'Council proclaimed temporary local business recovery support','proclamation',[],{pressure,until:g.policy.until});}
    const eligible=s.firms.filter(b=>!b.closed&&!b.illicit&&!b.house&&b.cash<180);
    for(const b of eligible.slice(0,8)){const grant=Math.min(60,Math.floor(g.cash*.01));if(!grant)break;pay(g,b,grant,'civic subsidy');g.subsidies+=grant;event(s,'Council paid a recovery subsidy to '+b.name,'public subsidy',[b.owner],{firm:b.id,grant});}
  }else if(g.policy&&g.policy.until<=s.week)g.policy=null;
  // Local relief reaches actual residents rather than replenishing a pooled
  // purchasing wallet. The same means test applies to player and NPCs.
  const residents=s.people.filter(alive),hungerRate=residents.filter(p=>p.hungry).length/Math.max(1,residents.length);
  const householdDistress=sustainedHouseholdDistress(hungerRate,g.history);
  // Same existing quarterly envelope; targeted fallback only where broad
  // public recovery is not already paying out.
  let appropriation=householdReliefEnvelope(s);
  if(householdDistress||(needy&&g.policy?.kind==='local recovery'&&g.policy.until>s.week)){
    const eligible=s.people.filter(p=>alive(p)&&p.age>=18&&p.cash<24)
      .sort((a,b)=>a.cash-b.cash||a.id-b.id);
    for(const p of eligible){
      const grant=Math.min(24-p.cash,appropriation);
      if(!grant)break;
      pay(g,p,grant,'household relief');appropriation-=grant;g.relief=(g.relief||0)+grant;
      event(s,'Council funded emergency household relief','household relief',[p.id],{amount:grant});
    }
  }else if(appropriation>0){settleTargetedRelief(s,appropriation);}
  recordHouseholdReliefReview(s);
  // A real outside credit account, discretionary review and serviceable debt.
  if(g.loans>0&&g.cash>5000){const repayment=Math.min(g.cash-5000,g.loans,250);pay(g,s.federal,repayment,'municipal loan repayment');g.loans-=repayment;}
  if((g.cash<6000||needy)&&g.loans<50000&&s.federal.cash>=1000){
    const approved=order>=65;
    if(approved){const aid=Math.min(5000,s.federal.cash,50000-g.loans);pay(s.federal,g,aid,'municipal loan receipt');g.loans+=aid;g.aid+=aid;event(s,'Higher government approved a municipal loan','municipal credit',[],{approved,amount:aid,order});}
    else event(s,'Higher government declined municipal credit','municipal credit',[],{approved,order});
  }
  // Municipal public works purchase support from a finite balance. Treat this
  // as a public budget transfer to the existing municipal procurement account.
  if(needy&&g.cash>5000){const works=Math.min(1000,g.cash-5000);pay(g,s.town,works,'municipal procurement appropriation');event(s,'Council funded municipal procurement','public appropriation',[],{works});}
  // Select from the actor's acquired public notices, never from a hidden
  // current price. A changed listing fails at the same execution gate as a
  // player subscription; there is no secret second attempt.
  const investors=s.people.filter(p=>!p.dead&&p.age>=18&&p.id!==s.playerId&&(alive(p)||p.departed===-1))
    .map(p=>({p,notice:chooseKnownSubscription(s,p)})).filter(x=>x.notice)
    .sort((a,b)=>(b.p.traits?.greed??.4)-(a.p.traits?.greed??.4)||a.p.id-b.p.id);
  if(investors.length){const {p,notice}=investors[0],offered=s.industry.facilities[notice.facility];let valid=false;try{validateKnownSubscription(s,p,offered);valid=true;}catch{}if(valid){const deal=investIndustry(s,p,offered);event(s,p.name+' subscribed for industrial shares','industrial investment',[p.id,offered.owner],{facility:offered.id,...deal});}}
  const post=capitalBalances(s);
  g.history.push({week:s.week,phase:"before policy",local:now,external:balances.external,...preReview,capitalAccounting:1,order,pressure,hungerRate,afterPolicy:{local:post.local,external:post.external,town:s.town.cash,treasury:g.cash,loans:g.loans}});
  if(g.history.length>120)g.history.shift();
}
export function civicView(s){
  const g=s.government;
  return ['MUNICIPAL ACCOUNTS','Treasury '+g.cash+'d · higher-government reserve '+s.federal.cash+'d · outstanding loans '+g.loans+'d','Taxes collected '+g.taxes+'d · salaries paid '+g.paid+'d · subsidies '+g.subsidies+'d · household relief '+(g.relief||0)+'d · loans received '+g.aid+'d','Policy: '+(g.policy?g.policy.kind+' until week '+g.policy.until:'ordinary budget')+' · latest published order index '+(g.history.at(-1)?.order??'pending'),...(g.rentPolicy?['Municipal rent appropriation · 25% of actual rent collected · effective week '+g.rentPolicy.effective+' until week '+g.rentPolicy.until+' · received '+(g.rentRevenue||0)+'d']:[]),...(g.lastSalaryReceipt?['Latest named public payroll · week '+g.lastSalaryReceipt.week+' · '+g.lastSalaryReceipt.total+'d',...g.lastSalaryReceipt.employees.map(x=>s.people[x.person]?.name+' · '+x.role+' · '+x.paid+'d paid / '+x.due+'d due')]:[]),...Object.keys(trainingProgram).filter(c=>trainingProgram[c].role&&programmeVacant(s,c)).map(c=>'Vacant '+trainingProgram[c].role+': public '+c+' tuition programme · '+(activeStudent(s,c)?'place allocated':'one place available during scheduled terms')+' · paid to the school '+(programme(s,c)?.paid||0)+'d'),...roles(s).map(r=>r.role+': '+employees(s).filter(p=>p.civicJob===r.role).map(p=>p.name).join(', ')+' · vacancies '+Math.max(0,vacancies(s,r))+' · '+r.wage+'d/week')].join('\n');
}
