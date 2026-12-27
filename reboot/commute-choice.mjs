import {actionUnits,clockUnits,timeOf,WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {travelPlan,wardRoundTripUnits,homeWard} from './mobility.mjs';
import {employmentIdentity} from './employment.mjs';
import {transitFullWage} from './employment-exit.mjs';
import {disposition} from './disposition.mjs';
const FULL_WEEK=WORK_DAYS_PER_WEEK*32;
const channels={firm:'standing firm',industry:'industrial',civic:'public',transit:'omnibus',ward:'cooperative'};
function ownPay(s,p,e){
 const receipt=p.namedWageEvidence?.filter(x=>x.week>=s.week-4&&x.week<=s.week).map(row=>({week:row.week,paid:row.sources.filter(x=>x.channel===channels[e.kind]&&x.employer===e.id).reduce((n,x)=>n+x.paid,0)})).filter(x=>x.paid>0).at(-1);
 const stated=e.kind==='transit'?transitFullWage(s.transport.routes[e.id],p,s.week+1):e.kind==='ward'?p.wardJob?.wage:null;
 return {receipt:receipt??null,rate:Number.isSafeInteger(stated)&&stated>0?stated:receipt?.paid??null};
}
function possibleWork(day,travel,remaining,kind){const arrival=Math.max(32,day+travel),available=Math.max(0,(kind==='ward'?64:68)-arrival);return kind==='ward'?Math.min(remaining,Math.floor(available/16)*16):Math.min(remaining,available);}
export function affordableCommutePlan(s,p,destination,intent='work'){
 const ride=travelPlan(s,p,destination);if(s.affordableCommutes!==true||s.chronologicalCommutes!==true||!ride||ride.route==null)return ride;
 const e=employmentIdentity(s,p);if(!e?.active||!['work','home'].includes(intent)||intent==='work'&&e.ward!==destination||intent==='home'&&destination!==homeWard(s,p))return ride;
 const now=clockUnits(s),t=timeOf(now),route=s.transport.routes[ride.route],hasTicket=p.transitTicket?.route===route.id&&p.transitTicket.day===t.day-1, fare=hasTicket?0:route.fare;
 if(fare<=0)return ride;
 const walkUnits=wardRoundTripUnits(p.locationWard,destination)/2,rideUnits=actionUnits(ride),pay=ownPay(s,p,e),d=disposition(p);
 if(!Number.isFinite(walkUnits)||walkUnits<=rideUnits)return ride;
 // A household with little ready cash or a person willing to walk considers
 // the real quoted fare against possible extra work on this specific day.
 // Actual recent receipts are evidence, never cash on hand or guaranteed pay.
 const costAware=p.hungry||p.cash<=Math.max(fare,pay.rate??0)*4||d.traits.sloth<.65;
 if(!costAware)return ride;
 let expectedExtraPay=null,walkWork=null,rideWork=null;
 if(intent==='work'){
  const remaining=Math.max(0,32-(p.schedule?.workDayUnits||0));walkWork=possibleWork(t.dayUnit,walkUnits,remaining,e.kind);rideWork=possibleWork(t.dayUnit,rideUnits,remaining,e.kind);
  if(walkWork<=0)return ride; // The bus can be necessary to reach any real shift.
  const already=Math.min(FULL_WEEK,Math.round((p.schedule?.work?.[e.scheduleKey]||0)*16));
  if(pay.rate!=null)expectedExtraPay=Math.max(0,Math.floor(pay.rate*Math.min(FULL_WEEK,already+rideWork)/FULL_WEEK)-Math.floor(pay.rate*Math.min(FULL_WEEK,already+walkWork)/FULL_WEEK));
  if(walkWork<rideWork&&(expectedExtraPay==null||expectedExtraPay>fare))return ride;
 }else{
  // Do not buy another fare merely for a walk that still permits home and
  // reasonable bedtime. A bought daily ticket is used above at zero cost.
  if(t.weekday>WORK_DAYS_PER_WEEK||!(p.schedule?.workDayUnits>0)||t.dayUnit+walkUnits>96)return ride;
 }
 const walk=travelPlan(s,p,destination,'walk');if(!walk)return ride;
 return {...walk,commuteChoice:{intent,route:route.id,quotedFare:fare,destination,walkUnits,rideUnits,walkWork,rideWork,expectedExtraPay,ownReceipt:pay.receipt,estimatedRate:pay.rate,cashAtChoice:p.cash,knownHungry:!!p.hungry,reason:'walk chosen against actual fare and current work window'}};
}
