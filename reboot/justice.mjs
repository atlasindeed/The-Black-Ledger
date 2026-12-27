// Reusable fictional city docket. Records only adjudications actually posted by
// the existing bench. No investigation method, guilt inference or public leak.
import {pay} from './market.mjs';
import {clockUnits,forced,isOccupied} from './action-time.mjs';
import {actionUnits} from './action-time.mjs';
import {publicDeskSlot} from './public-desk.mjs';
import {describe} from './story.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const records=p=>p.justiceCases??[];
export function recordJudgment(s,p,{offence,venue,firm=null,fine,paid,payer=p,suspension=0,jobLoss=null}){
 const entry={id:'case-'+p.id+'-'+p.cases.length,week:s.week,unit:s.clock?clockUnits(s):null,subject:p.id,subjectName:p.name,
  charge:offence,venue,firm,payerName:payer.name,payerType:payer===p?'person':'enterprise',outcome:payer===p?'convicted':'enterprise fine entered',
  fine,paidAtEntry:paid,balance:fine-paid,suspensionWeeksAtEntry:suspension,jobLoss,visibility:'subject-only',payments:[],reviews:[]};
 p.justiceCases??=[];p.justiceCases.push(entry);return entry;
}
// Attribute actual court-account
// transfers, after unitemized/legacy nonbank debt is accounted for.
export function recordCourtPayment(s,p,payer,amount,nonBankBefore,payerType="person"){
 if(amount<=0||!p.justiceCases?.length)return;
 let left=Math.max(0,Math.min(amount,nonBankBefore)-Math.max(0,nonBankBefore-records(p).reduce((n,c)=>n+c.balance,0)));
 for(const c of records(p)){
  const paid=Math.min(left,c.balance);if(!paid)continue;
  c.balance-=paid;left-=paid;c.payments.push({week:s.week,unit:s.clock?clockUnits(s):null,by:payer.id,name:payer.name,amount:paid,...(payerType==="person"?{}:{payerType})});
 }
}
function subject(s,p){if(!alive(p)||s.people[p.id]!==p||p.age<18||!p.rep)throw Error('This subject is unavailable');}
function ownCase(s,p,id){subject(s,p);const c=records(p).find(c=>c.id===id);if(!c)throw Error('No accessible case');return c;}
function ready(s,p){subject(s,p);if(p.sick||forced(p)||isOccupied(p,clockUnits(s)))throw Error('The visitor is unavailable');const q=publicDeskSlot(s,p);if(!q||q.id===p.id)throw Error('No actual available public clerk; visit Old Borough during desk hours');return q;}
// Same recent public newspaper window as existing news; not hidden private docket.
export function benchNews(s,p){
 subject(s,p);const publicRows=s.events.slice(-25).filter(row=>['conviction','fine'].includes(row[2]?.kind));
 return ['BENCH NEWS · recent published judgments only',...publicRows.map(row=>'Week '+row[0]+' · '+describe(s,row)),...(publicRows.length?[]:['No published judgments in the current news window.'])].join('\n');
}
export function justiceView(s,p){
 subject(s,p);const q=publicDeskSlot(s,p);
 return ['OWN BENCH RECORD · personal adjudications only',...(q?['Desk available: '+q.name+' · public clerk']:['Visit the Old Borough desk during actual service hours.']),
 ...records(p).flatMap(c=>[c.id+' · '+c.subjectName+' · Week '+c.week+' · '+c.charge+' at '+c.venue+' · '+c.outcome,
  '  '+c.fine+'d imposed · '+c.paidAtEntry+'d paid at entry by '+c.payerName+' · '+c.balance+'d remaining assigned to this case',
  ...(c.custodyWeeks?['  Prison sentence of '+c.custodyWeeks+' weeks']:[]),
  ...(c.jobLoss?['  Post lost: '+c.jobLoss]:[]),...(c.suspensionWeeksAtEntry?['  Initial suspension: '+c.suspensionWeeksAtEntry+' weeks']:[]),
  ...c.payments.map(r=>'  Paid '+r.amount+'d by '+r.name+' · week '+r.week),
  ...c.reviews.map(r=>'  Administrative review with '+r.clerkName+' · unit '+r.unit)]),
 ...(records(p).length<(p.cases?.length??0)?['Earlier cases: available in record; itemized balance unknown.']:[]),
 'Current household cash '+p.cash+'d · combined debt '+p.debt+'d. No public disclosure or change of verdict.',
 'caseconsult CASE · verify your own recorded judgment at desk; casepay CASE PENNIES · voluntary fine payment at desk.'].join('\n');
}
export function runJustice(s,p,line,advance){
 const words=line.trim().split(/\s+/),[cmd,id,arg]=words;
 if(!['caseconsult','casepay'].includes(cmd)||words.length!==(cmd==='casepay'?3:2))throw Error('Choose your own case and a valid action');
 const c=ownCase(s,p,id),q=ready(s,p);
 const now=clockUnits(s),reservation=q.schedule.current;
 if(cmd==='caseconsult'){
  if(c.reviews.length)throw Error('This case has already been reviewed');
 }else{
  const amount=Number(arg);
  if(!Number.isSafeInteger(amount)||amount<1||amount>c.balance||amount>p.cash||amount>p.debt-(p.bankDebt||0))throw Error('Choose a funded payment within case and nonbank debt balance');
 }
 // Existing desk visitor consumes exactly the same four quarter-hour units.
 // Do not create an appointment, move a clerk or credit another wage.
 advance(p,{action:'meet',publicDeskVisitor:q.id},actionUnits('meet'));
 if(clockUnits(s)!==now+actionUnits('meet')||!alive(p)||s.people[p.id]!==p||p.locationWard!==0||q.locationWard!==0||q.schedule.last?.unit!==reservation.until||q.schedule.last?.action!=='work'||q.schedule.last?.firm!=='civic:clerk')return {status:'interrupted'};
 if(cmd==='caseconsult'){
  const r={clerk:q.id,clerkName:q.name,unit:clockUnits(s),week:s.week,status:'verified judgment; no change of verdict or sanction'};
  c.reviews.push(r);return r;
 }
 const amount=Number(arg);
 if(amount>c.balance||amount>p.cash||amount>p.debt-(p.bankDebt||0))return {status:'balance changed; no payment'};
 pay(p,s.court,amount,'fine');p.debt-=amount;c.balance-=amount;
 c.payments.push({week:s.week,unit:clockUnits(s),by:p.id,name:p.name,amount});return {status:'paid',amount,case:id};
}
