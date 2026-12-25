import {hearCases} from './casework.mjs';
import {attachCivicEmployment,clearEmploymentPointer} from './employment.mjs';
import {WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {coarseAttendance} from './mobility.mjs';
import { chooseKnownSubscription,validateKnownSubscription } from './information.mjs';
import { investIndustry,industryQuote } from './industry.mjs';
// Fictional civic institutions using the same integer-penny ledger as households.
import { pay } from './market.mjs';
import {event} from "./actor-records.mjs";
const positions=[
  {role:'councilor',count:2,wage:12,qualification:'commerce'},
  {role:'constable',count:5,wage:8,qualification:null},
  {role:'clerk',count:3,wage:8,qualification:'commerce'},
  {role:'attorney',count:4,wage:14,qualification:'law'},
  {role:'magistrate',count:1,wage:16,qualification:'law'}
];
const courses={law:8,commerce:4,engineering:6,teaching:6};
const alive=p=>p&&!p.dead&&!p.departed;
const employees=s=>s.people.filter(p=>alive(p)&&p.civicJob);
const qualified=(p,role)=>p.age>=18&&(!role.qualification||p.qualifications?.[role.qualification]);
const vacancies=(s,r)=>r.count-employees(s).filter(p=>p.civicJob===r.role).length;
const localCash=s=>s.town.cash+(s.government?.cash||0)+s.wards.reduce((n,w)=>n+w.cash,0)+s.firms.reduce((n,b)=>n+b.cash,0)+s.people.filter(alive).reduce((n,p)=>n+p.cash,0)+(s.bank?.cash||0)+(s.court?.cash||0)+(s.orgs||[]).filter(Boolean).reduce((n,g)=>n+g.cash,0)+(s.industry?.facilities||[]).filter(f=>!f.outside).reduce((n,f)=>n+f.cash,0)+(s.industry?.forwardOrders||[]).reduce((n,o)=>n+o.cash,0);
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
  s.government.baseline=localCash(s);return s;
}
const studyEligible=(s,p,course)=>Object.hasOwn(courses,course)&&p.age>=18&&!!p.school&&!s.firms[13].closed&&!p.qualifications?.[course];
const studyFunded=(s,p,course)=>p.training?.[course]?.lastWeek!==s.week&&p.cash>=16;
export function publicStudy(s,p,course){
  if(!studyEligible(s,p,course))throw Error('Complete general schooling and choose an available profession');
  if(!studyFunded(s,p,course))throw Error('One funded professional term per week');
  p.training??={};const t=p.training[course]??={terms:0,lastWeek:-1};
  pay(p,s.firms[13],16,'professional tuition');t.terms++;t.lastWeek=s.week;
  if(t.terms>=courses[course]){p.qualifications??={};p.qualifications[course]=true;event(s,p.name+' qualified in '+course,'professional qualification',[p.id],{course});}
}
export function publicApply(s,p,role){
  const r=positions.find(x=>x.role===role);
  if(!r||!alive(p)||!qualified(p,r)||p.civicJob||p.job!=null||p.industryJob!=null||vacancies(s,r)<=0)throw Error('Need an open public post, independence and its qualification');
  attachCivicEmployment(p,role);event(s,p.name+' entered public service as '+role,'public appointment',[p.id],{role});
}
export function publicResign(s,p){if(!p.civicJob)throw Error('No public post');const role=p.civicJob;clearEmploymentPointer(p,'civic');event(s,p.name+' left the public service','public resignation',[p.id],{role});}
export function civicPetition(s,p,request){
  if(!['works','relief','education'].includes(request)||!alive(p)||p.age<18)throw Error('Choose works, relief or education');
  if(s.government.petitions.some(x=>x.person===p.id&&s.week-x.week<13))throw Error('Your earlier petition is still under review');
  s.government.petitions.push({person:p.id,request,week:s.week});event(s,p.name+' petitioned the council for '+request,'civic petition',[p.id],{request});
}
export function civicWeek(s){
  const g=s.government;if(!g)return;
  // Court receipts are public revenue; no second payroll destination.
  if(s.court.cash>160)pay(s.court,g,s.court.cash-160,'court receipts');
  const paidStaff=[];
  for(const p of employees(s)){
    const r=positions.find(x=>x.role===p.civicJob);if(!r)continue;
    if(p.age>=70){clearEmploymentPointer(p,'civic');continue;}
    const tracked=s.government.publicDesk?.clerk===p.id&&p.civicJob==='clerk'&&s.government.publicDesk.since<s.week;
    const attendance=(p.rep||tracked)&&s.clock?Math.min(1,(p.schedule?.work?.["civic:"+r.role]||0)/(WORK_DAYS_PER_WEEK*2)):(p.sick?0:!s.clock?1:coarseAttendance(s,p));
    const wage=Math.min(g.cash,Math.floor(r.wage*attendance));pay(g,p,wage);g.paid+=wage;if(wage>0)paidStaff.push(p);
    if(tracked)s.government.publicDesk.lastPayroll={person:p.id,week:s.week,wage,attendanceBlocks:p.schedule?.work?.['civic:clerk']||0,source:'actual office attendance'};
  }
  hearCases(s,paidStaff);
  // Same hiring/training rules for NPCs; each coarse decision is separated in time.
  if(s.week%4===0){
    const free=s.people.filter(p=>alive(p)&&p.age>=18&&p.age<60&&p.id!==s.playerId&&!p.civicJob&&p.job==null&&!p.industryJob&&p.transitJob==null);
    const learned=new Set();
    for(const r of positions){
      if(vacancies(s,r)<=0)continue;
      const p=free.find(p=>qualified(p,r)&&!p.civicJob);
      if(p)publicApply(s,p,r.role);
      else if(r.qualification){
        const learner=free.find(p=>studyEligible(s,p,r.qualification)&&studyFunded(s,p,r.qualification)&&p.cash>=32&&!p.civicJob&&!p.rep&&!learned.has(p.id));
        if(learner){publicStudy(s,learner,r.qualification);learned.add(learner.id);}
      }
    }
    // Actual operating surpluses fund the municipality. Asset ownership by
    // itself isn't income, and taxes cannot overdraw the account.
    for(const b of [...s.firms,...s.industry?.facilities||[]]){
      if(b.construction)continue; // restricted escrow is not taxable operating profit
      const received=Object.values(b.pending?.received||{}).reduce((n,v)=>n+v,0);
      const spent=Object.entries(b.pending?.spent||{}).filter(([k])=>k!=='dividend').reduce((n,[,v])=>n+v,0);
      const tax=Math.min(b.cash,Math.floor(Math.max(0,received-spent)*.04));if(tax){pay(b,g,tax,'municipal tax');g.taxes+=tax;if(b.outlet)b.outlet.taxes+=tax;}
    }
  }
  if(s.week%13!==0)return;
  const now=localCash(s),previous=g.history.at(-1)?.local??g.baseline;
  const pressure=Math.max(0,(previous-now)/Math.max(previous,1));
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
  const householdDistress=hungerRate>=.20&&g.history.slice(-2).length===2&&g.history.slice(-2).every(x=>(x.hungerRate||0)>=.20);
  if(householdDistress||(needy&&g.policy?.kind==='local recovery'&&g.policy.until>s.week)){
    const reserve=positions.reduce((n,r)=>n+r.count*r.wage,0)*104;
    // Keep two years of statutory payroll in reserve, and limit each quarterly
    // appropriation to the funds the council can prudently release.
    let appropriation=Math.min(Math.max(0,g.cash-reserve),Math.floor(g.cash*.015));
    const eligible=s.people.filter(p=>alive(p)&&p.age>=18&&p.cash<24)
      .sort((a,b)=>a.cash-b.cash||a.id-b.id);
    for(const p of eligible){
      const grant=Math.min(24-p.cash,appropriation);
      if(!grant)break;
      pay(g,p,grant,'household relief');appropriation-=grant;g.relief=(g.relief||0)+grant;
      event(s,'Council funded emergency household relief','household relief',[p.id],{amount:grant});
    }
  }
  // A real outside credit account, discretionary review and serviceable debt.
  if(g.loans>0&&g.cash>5000){const repayment=Math.min(g.cash-5000,g.loans,250);pay(g,s.federal,repayment);g.loans-=repayment;}
  if((g.cash<6000||needy)&&g.loans<50000&&s.federal.cash>=1000){
    const approved=order>=65;
    if(approved){const aid=Math.min(5000,s.federal.cash,50000-g.loans);pay(s.federal,g,aid);g.loans+=aid;g.aid+=aid;event(s,'Higher government approved a municipal loan','municipal credit',[],{approved,amount:aid,order});}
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
  g.history.push({week:s.week,local:now,town:s.town.cash,treasury:g.cash,external:s.region.cash+s.federal.cash,order,pressure,loans:g.loans,hungerRate});
  if(g.history.length>120)g.history.shift();
}
export function civicView(s){
  const g=s.government;
  return ['MUNICIPAL ACCOUNTS','Treasury '+g.cash+'d · higher-government reserve '+s.federal.cash+'d · outstanding loans '+g.loans+'d','Taxes collected '+g.taxes+'d · salaries paid '+g.paid+'d · subsidies '+g.subsidies+'d · household relief '+(g.relief||0)+'d · loans received '+g.aid+'d','Policy: '+(g.policy?g.policy.kind+' until week '+g.policy.until:'ordinary budget')+' · latest published order index '+(g.history.at(-1)?.order??'pending'),...positions.map(r=>r.role+': '+employees(s).filter(p=>p.civicJob===r.role).map(p=>p.name).join(', ')+' · vacancies '+Math.max(0,vacancies(s,r))+' · '+r.wage+'d/week')].join('\n');
}
