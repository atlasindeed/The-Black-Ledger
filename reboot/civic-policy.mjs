import {MUNICIPAL_RENT_BUDGET,municipalRentBudgetAvailable,municipalRentBudgetProposal,approveMunicipalRentBudget} from './municipal-budget-review.mjs';
import {CENTRAL_APPROACH_POLICY,centralApproachSponsor,centralApproachPublicProposal,approveCentralApproach} from './central-approach.mjs';
// Optional fictional civic charter. A filed local public case is not a law.
// Two independently appointed office holders must consent in actual review
// time. No private business books, title, funds or hidden market data here.
import {visitDesk} from './public-desk.mjs';
import {clockUnits,actionUnits,timeOf,budget,forced,isOccupied} from './action-time.mjs';
import {homeWard,wardRoundTripUnits,travelPlan} from './mobility.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
import {publicPayrollReserve} from './civic.mjs';
const POLICY='ordinary-period-tax',CITY_HALL=0,SEATS=2;
const alive=p=>p&&!p.dead&&!p.departed;
const enabled=s=>s.civicPolicyCharter===true;
const board=s=>s.government?.civicPolicyDocket;
const open=(c,w)=>c&&['pending','deferred'].includes(c.status)&&w<=c.expiresWeek;
const councilor=(s,p)=>alive(p)&&s.people[p.id]===p&&p.age>=18&&p.civicJob==='councilor'&&p.qualifications?.commerce===true;
const available=(s,p)=>alive(p)&&s.people[p.id]===p&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!forced(p)&&!isOccupied(p,clockUnits(s));
const session=s=>{const t=timeOf(clockUnits(s));return s.week%13===12&&t.weekday===6&&t.dayUnit>=24&&t.dayUnit<68;};
const lawFor=(s,c)=>board(s)?.proclamations.find(x=>x.id===c?.proclamation);
const stageFor=(s,c)=>open(c,s.week)?'proposal':c?.status==='approved'&&c.kind===CENTRAL_APPROACH_POLICY&&s.centralApproach?.id===c.permit&&s.centralApproach.status==='approved'?'permit-notice':c?.status==='approved'&&lawFor(s,c)?.reviewWeek===s.week&&!lawFor(s,c)?.review?'scheduled-review':null;
const proposal=(s,c)=>({id:c.id,kind:c.kind,requester:c.requester,filedWeek:c.filedWeek,revision:c.revision,expiresWeek:c.expiresWeek,stage:stageFor(s,c),...(c.kind===CENTRAL_APPROACH_POLICY?{approach:centralApproachPublicProposal(s,c),...(c.permit?{permit:c.permit}:{}),scope:'private central approach right and paid work'}:c.kind===MUNICIPAL_RENT_BUDGET?{budget:municipalRentBudgetProposal(s),scope:'finite appropriation of actual collected municipal rent; no new rates charged to firms'}:{scope:'ordinary local operating net; same 4% rate; six complete future fiscal periods'})});
export const CIVIC_POLICY_ACTIONS=new Set(['readpolicy','reviewpolicy']);
function publicEvidence(s){
 const g=s.government,l=g.poolLedger,p=g.publicSalaryLiability;
 const recurring=Object.entries(l?.received??{}).filter(([k])=>!['municipal loan receipt','omnibus title transfer'].includes(k)).reduce((n,[,v])=>n+v,0);
 const comparable=!!p&&l?.firstWeek===p.firstWeek&&l?.last?.week===p.lastWeek;
 return {week:s.week,unit:clockUnits(s),treasury:g.cash,reserve:publicPayrollReserve(s),recordedOutstanding:p?.outstanding??null,
  observedEarnedSalary:comparable?p.earned:null,observedRecurringReceipts:comparable?recurring:null,comparable,recordsSince:comparable?p.firstWeek:null};
}
export function fileCivicPolicy(s,p,line,advance){
 const [cmd,kind,arg,extra]=line.trim().split(/\s+/),approach=kind===CENTRAL_APPROACH_POLICY,budgetCase=kind===MUNICIPAL_RENT_BUDGET;
 if(!enabled(s)||cmd!=='filepolicy'||extra||kind!==POLICY&&!approach&&!budgetCase||(kind===POLICY||budgetCase)&&arg!=null||budgetCase&&!municipalRentBudgetAvailable(s)||approach&&(!s.centralApproachWorks||!/^\d+$/.test(arg??'')))throw Error('No enabled civic policy charter; choose a supported public case');
 if(budgetCase&&!municipalRentBudgetProposal(s).valid)throw Error('Need a recorded public service shortfall with actual collected rent');
 const sponsor=approach?centralApproachSponsor(s,p,Number(arg)):null;
 if(approach&&(!sponsor||s.centralApproach))throw Error('Need actual controlling owner and funded central bridge for the proposed approach right');
 const existing=board(s);
 if(existing?.cases.some(c=>open(c,s.week)&&c.kind===kind)||kind===POLICY&&existing?.proclamations.some(x=>x.kind===POLICY&&x.until>=s.week))throw Error('This civic proposal already has a review');
 const q=visitDesk(s,p,advance);
 const d=s.government.civicPolicyDocket??={nextId:1,cases:[],proclamations:[]};
 if(d.cases.some(c=>open(c,s.week)&&c.kind===kind)||kind===POLICY&&d.proclamations.some(x=>x.kind===POLICY&&x.until>=s.week))throw Error('This civic proposal is already under review');
 if(approach&&(!centralApproachSponsor(s,p,sponsor.firm)||s.centralApproach))throw Error('The central approach sponsor changed during filing');
 if(budgetCase&&!municipalRentBudgetProposal(s).valid)throw Error('The recorded municipal budget changed during filing');
 const c={id:d.nextId++,kind,status:'pending',revision:1,requester:p.id,clerk:q.id,filedWeek:s.week,filedUnit:clockUnits(s),ward:CITY_HALL,expiresWeek:s.week+26,filingPublicEvidence:publicEvidence(s),reviews:[],...(approach?{firm:sponsor.firm,bridgeContract:sponsor.bridgeContract}:{})};
 d.cases.push(c);p.lastCivicPolicyPetition={caseId:c.id,week:s.week,unit:c.filedUnit,clerk:q.id};
 event(s,approach?'A central approach right application was accepted by the public clerk':'An ordinary civic policy case was accepted by the public clerk','civic policy filing',[p.id,q.id],{caseId:c.id,policyKind:kind,unit:c.filedUnit});
 return p.lastCivicPolicyPetition;
}
function currentCase(s,id){return board(s)?.cases.find(c=>c.id===id);}
export function civicPolicyView(s,p){
 if(!enabled(s))return {enabled:false};
 const local=s.people[p?.id]===p&&alive(p)&&p.locationWard===CITY_HALL;
 return {enabled:true,local,cases:local?(board(s)?.cases??[]).filter(c=>stageFor(s,c)).map(c=>proposal(s,c)):[],known:p?.knownCivicPolicyCase?structuredClone(p.knownCivicPolicyCase):null,
  ownFiling:p?.lastCivicPolicyPetition?{...p.lastCivicPolicyPetition}:null,ownReview:p?.lastCivicPolicyReview?structuredClone(p.lastCivicPolicyReview):null,proclamations:local?(board(s)?.proclamations??[]).map(x=>({...structuredClone(x),phase:s.week<x.effectiveWeek?'scheduled':s.week<=x.until?'active':'expired'})):[]};
}
export function prepareCivicPolicy(s,p,line){
 const [cmd,id,vote,...extra]=line.trim().split(/\s+/),c=currentCase(s,Number(id));
 if(!enabled(s)||!CIVIC_POLICY_ACTIONS.has(cmd)||!/^\d+$/.test(id??'')||extra.length||!stageFor(s,c)||!available(s,p)||p.locationWard!==CITY_HALL)throw Error('Need an available adult at the actual local civic policy notice');
 if(cmd==='readpolicy'){if(vote!=null)throw Error('Choose a single case ID');return {action:cmd,caseId:c.id,revision:c.revision,stage:stageFor(s,c),units:actionUnits(cmd)};}
 const n=p.knownCivicPolicyCase;
 if(stageFor(s,c)==='permit-notice'||!councilor(s,p)||!session(s)||timeOf(clockUnits(s)).dayUnit+actionUnits('reviewpolicy')>68||!['approve','refuse','defer'].includes(vote)||n?.id!==c.id||n.revision!==c.revision||n.stage!==stageFor(s,c)||n.evidence.week!==s.week||c.reviews.some(x=>x.actor===p.id&&x.week===s.week))throw Error('Need actual current council appointment, local acquired same-week notice and one vote during review session');
 return {action:cmd,caseId:c.id,revision:c.revision,stage:stageFor(s,c),vote,units:actionUnits(cmd)};
}
function nextFullSettlementPeriod(w){
 // A settlement at upcoming week+1 includes work already performed before
 // the vote. Skip that entire calendar window even if week+1 is its start.
 const upcoming=w+1;return upcoming-(upcoming-1)%4+4;
}
function resolve(s,c,stage){
 const members=s.people.filter(p=>councilor(s,p)).map(p=>p.id);
 const reviews=c.reviews.filter(x=>x.week===s.week&&x.stage===stage&&members.includes(x.actor));
 if(new Set(reviews.map(x=>x.actor)).size<SEATS)return;
 if(stage==='scheduled-review'){
  const law=lawFor(s,c);if(!law||law.review)return;
  // This is a real reviewed recommendation, not an automatic renewal or
  // retroactive repeal. A new authorized case is required after expiry.
  law.review={week:s.week,unit:clockUnits(s),reviewedBy:reviews.map(x=>x.actor),recommendation:reviews.every(x=>x.vote==='approve')?'continue until existing expiry':reviews.some(x=>x.vote==='refuse')?'recommend no renewal':'defer renewal decision'};
  event(s,'Named council reviewed the current finite ordinary tax proclamation','civic policy term review',law.review.reviewedBy,{caseId:c.id,proclamation:law.id,recommendation:law.review.recommendation,until:law.until});
  return;
 }
 if(c.kind===MUNICIPAL_RENT_BUDGET){
  const law=reviews.filter(x=>x.vote==='approve').length>=SEATS?approveMunicipalRentBudget(s,c,reviews):null;
  if(law){board(s).proclamations.push(law);c.status='approved';c.proclamation=law.id;event(s,'Named council approved finite appropriation of actual received rent','civic policy proclamation',law.approvedBy,{caseId:c.id,proclamation:law.id,effectiveWeek:law.effectiveWeek,until:law.until});}
  else c.status=reviews.some(x=>x.vote==='refuse')?'refused':'deferred';
  c.resolvedWeek=s.week;c.resolvedUnit=clockUnits(s);return;
 }
 if(c.kind===CENTRAL_APPROACH_POLICY){
  const permit=reviews.filter(x=>x.vote==='approve').length>=SEATS?approveCentralApproach(s,c,reviews):null;
  if(permit){c.status='approved';c.permit=permit.id;event(s,'Named council approved a local privately funded central approach right','civic approach permit',permit.approvedBy,{caseId:c.id,permit:permit.id,firm:c.firm});}
  else c.status=reviews.some(x=>x.vote==='refuse')?'refused':'deferred';
  c.resolvedWeek=s.week;c.resolvedUnit=clockUnits(s);return;
 }
 if(reviews.filter(x=>x.vote==='approve').length>=SEATS){
  const effectiveWeek=nextFullSettlementPeriod(s.week);
  const d=board(s);
  if(d.proclamations.some(x=>x.kind===POLICY&&x.until>=effectiveWeek)){c.status='deferred';return;}
  const law={id:'civic-proclamation:'+c.id,caseId:c.id,kind:POLICY,approvedBy:reviews.filter(x=>x.vote==='approve').map(x=>x.actor),decisionWeek:s.week,decisionUnit:clockUnits(s),effectiveWeek,until:effectiveWeek+23,reviewWeek:effectiveWeek+4+(12-(effectiveWeek+4)%13+13)%13,rate:4,basis:'ordinary complete four-week net'};
  d.proclamations.push(law);c.status='approved';c.proclamation=law.id;
  event(s,'Named council approved a prospective finite ordinary tax proclamation','civic policy proclamation',law.approvedBy,{caseId:c.id,proclamation:law.id,effectiveWeek:law.effectiveWeek,until:law.until});
 }else c.status=reviews.some(x=>x.vote==='refuse')?'refused':'deferred';
 c.resolvedWeek=s.week;c.resolvedUnit=clockUnits(s);
}
export function finishCivicPolicy(s,p,a){
 const c=currentCase(s,a.caseId);
 if(!enabled(s)||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action)||!stageFor(s,c)||a.stage!==stageFor(s,c)||c.revision!==a.revision||!alive(p)||p.sick||p.restrictedUntil>clockUnits(s)||p.locationWard!==CITY_HALL)return null;
 if(a.action==='readpolicy'){const n={...proposal(s,c),evidence:publicEvidence(s)};p.knownCivicPolicyCase=n;return n;}
 const n=p.knownCivicPolicyCase;
 if(a.action!=='reviewpolicy'||a.stage==='permit-notice'||!councilor(s,p)||!session(s)||n?.id!==c.id||n.revision!==c.revision||n.stage!==stageFor(s,c)||n.evidence.week!==s.week||c.reviews.some(x=>x.actor===p.id&&x.week===s.week))return null;
 const r={caseId:c.id,actor:p.id,role:'councilor',week:s.week,start:a.start,unit:a.until,stage:a.stage,vote:a.vote,evidence:structuredClone(n.evidence),...(c.kind===CENTRAL_APPROACH_POLICY?{approach:structuredClone(n.approach)}:c.kind===MUNICIPAL_RENT_BUDGET?{budget:structuredClone(n.budget)}:{})};
 c.reviews.push(r);p.lastCivicPolicyReview=r;
 event(s,'A named councilor reviewed the actual local public policy case','civic policy review',[p.id],{caseId:c.id,vote:r.vote,unit:r.unit});resolve(s,c,a.stage);return r;
}
// Independent preference on the *acquired public fiscal statement*, not on
// a privileged census of private firms. This is a fictional charter choice.
export function civicReviewVote(p,notice){
 const e=notice.evidence,d=disposition(p),stewardship=(d.tastes.savings+(1-d.traits.sloth)+d.traits.pride)/3;
 if(notice.kind===MUNICIPAL_RENT_BUDGET){if(!notice.budget?.valid)return stewardship<.35?'refuse':'defer';return stewardship>=.55?'approve':stewardship>=.35?'defer':'refuse';}
 if(notice.kind===CENTRAL_APPROACH_POLICY){const a=notice.approach;if(!a?.valid||a.publicExpense!==0||a.permitPrice<=0)return 'refuse';return stewardship>=.55?'approve':stewardship>=.35?'defer':'refuse';}
 const need=(e.recordedOutstanding??0)>0||e.treasury<e.reserve||e.comparable&&e.observedEarnedSalary>e.observedRecurringReceipts;
 if(!need)return stewardship<.35?'refuse':'defer';
 return stewardship>=.55?'approve':stewardship>=.35?'defer':'refuse';
}
// Standing Saturday meeting is known by appointment, not triggered by
// unobserved case contents. Coarse office holders may actually walk, read,
// review and return; no new wage, work day or permanent detail promotion.
export function beginCivicReviewJourney(s,p){
 const t=timeOf(clockUnits(s));
 if(!enabled(s)||!councilor(s,p)||p.id===s.playerId||p.sick||p.restrictedUntil>clockUnits(s)||p.schedule?.fatigue>=8||p.schedule?.awake>=6||
    p.civicReviewJourney||p.lastCivicReviewJourney?.week===s.week||p.locationWard!==homeWard(s,p)||p.schedule?.current||s.week%13!==12||t.weekday!==6||t.dayUnit!==24)return false;
 const travel=wardRoundTripUnits(p.locationWard,CITY_HALL),units=travel+actionUnits('readpolicy')+actionUnits('reviewpolicy');
 if(!Number.isFinite(travel)||t.dayUnit+units>68||budget(['sleep','prepare','eat','shop',units])>96)return false;
 p.civicReviewJourney={week:s.week,home:p.locationWard,started:clockUnits(s),phase:'outbound',temporarySchedule:!p.schedule};return true;
}
function endJourney(s,p,status){const j=p.civicReviewJourney;if(!j)return;p.lastCivicReviewJourney={...j,ended:clockUnits(s),location:p.locationWard,status};delete p.civicReviewJourney;if(j.temporarySchedule&&!p.rep&&!p.schedule?.current)delete p.schedule;}
export function cancelCivicReviewJourney(s,p){const j=p.civicReviewJourney,a=p.schedule;if(j&&a?.current?.civicReviewJourney===j.started){a.lastInterrupted={action:a.current.action,unit:clockUnits(s)};delete a.current;a.busyUntil=clockUnits(s);}endJourney(s,p,'interrupted');}
export function chooseCivicReviewJourney(s,p){
 const j=p.civicReviewJourney;if(!j)return null;const t=timeOf(clockUnits(s));
 if(!councilor(s,p)||p.sick||p.restrictedUntil>clockUnits(s)||p.schedule?.fatigue>=8||p.schedule?.awake>=6||j.week!==s.week||t.weekday!==6||t.dayUnit>=68){endJourney(s,p,'interrupted');return null;}
 const stamp=a=>a?{...a,civicReviewJourney:j.started}:null;
 const trip=dest=>{const a=travelPlan(s,p,dest,'walk');if(!a)endJourney(s,p,'route unavailable');return stamp(a);};
 try{
  if(j.phase==='outbound'){
   if(p.locationWard!==CITY_HALL)return trip(CITY_HALL);
   const c=(board(s)?.cases??[]).find(c=>stageFor(s,c)&&stageFor(s,c)!=='permit-notice'&&!c.reviews.some(x=>x.actor===p.id&&x.week===s.week));
   if(!c)j.phase='returning';else{j.caseId=c.id;j.phase='reading';return stamp(prepareCivicPolicy(s,p,'readpolicy '+c.id));}
  }
  if(j.phase==='reading'){
   const c=currentCase(s,j.caseId),n=p.knownCivicPolicyCase;
   if(stageFor(s,c)&&stageFor(s,c)!=='permit-notice'&&n?.id===c.id&&n.stage===stageFor(s,c)&&n.evidence.week===s.week){j.phase='reviewing';return stamp(prepareCivicPolicy(s,p,'reviewpolicy '+c.id+' '+civicReviewVote(p,n)));}
   j.phase='returning';
  }
  if(j.phase==='reviewing')j.phase='returning';
  if(j.phase==='returning'){if(p.locationWard!==j.home)return trip(j.home);endJourney(s,p,'returned from standing review');return null;}
 }catch{endJourney(s,p,'ordinary action unavailable');return null;}
 endJourney(s,p,'interrupted');return null;
}

export function expireCivicPolicyCases(s){
 if(!enabled(s))return;
 for(const c of board(s)?.cases??[])if(['pending','deferred'].includes(c.status)&&s.week>c.expiresWeek){c.status='expired';c.expiredWeek=s.week;}
}
