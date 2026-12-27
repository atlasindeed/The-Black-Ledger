import {finishMunicipalTenancy} from './municipal-tenure.mjs';
import {finishCentralApproach} from './central-approach-action.mjs';
import {POSTED_WORK_COMMANDS,finishPostedWorkOffer,choosePostedWorkOffer} from './posted-work-offers.mjs';
import {finishVentureExpansion} from './venture-expansion.mjs';
import {identifyWorkJourney,recordWorkJourneyBoard,recordWorkJourneyArrival} from './work-journey.mjs';
import {chooseTransitExpansion} from './autonomous-transit-expansion.mjs';
import {affordableCommutePlan} from './commute-choice.mjs';
import {earlyWorkSleep,earlyWorkEvening} from './shift-planning.mjs';
import {recordOwnerInputAttendance} from './owner-input-attendance.mjs';
import {recordDurableActivity} from './durable-use.mjs';
import {SELLER_ASK_COMMANDS,finishSellerAsk,chooseSellerAsk,chooseCoarseSellerAsk} from './seller-commodity-ask.mjs';
import {EXTERNAL_ACTIONS,finishExternal,chooseExternalBid} from './ordinary-external.mjs';
import {FREIGHT_ACTIONS,finishFreight,chooseOrdinaryFreight} from './ordinary-freight.mjs';
import {SOURCE_COMMANDS,chooseSource,finishSource} from './source-founding.mjs';
import {beginCivicReviewJourney,chooseCivicReviewJourney,cancelCivicReviewJourney,finishCivicPolicy,CIVIC_POLICY_ACTIONS} from './civic-policy.mjs';
import {DEVELOPMENT_COMMANDS,finishDevelopment} from './development-action.mjs';
import {finishChildSchool} from './child-school.mjs';
import {beginAppointmentJourney,chooseAppointmentJourney,cancelAppointmentJourney} from './appointment-autonomy.mjs';
import {chooseLocalApplication,finishLocalApplication} from './local-firm-application.mjs';
import {finishIndustrialApplication} from './industrial-application.mjs';
import {chooseIndustrialHiringOffer,finishIndustrialHiringOffer,chooseStartupOwnerAction} from './industrial-hiring-offer.mjs';
import {LOCAL_TRAINING_COMMANDS,chooseLocalTraining,finishLocalTraining} from './civic.mjs';
import {finishIndustrialExit} from './industrial-exit.mjs';
import {pendingMonthlyProvision,completeMonthlyProvision,expireMonthlyProvision} from './monthly-provision.mjs';
import {STAFFED_EDUCATION_COMMANDS,finishStaffedEducation} from './staffed-education.mjs';
import {businessInputCommands,finishBusinessInput} from './local-business-input.mjs';
import {processorCapitalCommands,finishProcessorCapital} from './processor-capital.mjs';
import {chooseDetailedTransitWage,chooseCoarseTransitWage} from './autonomous-transit-wage.mjs';
import {TRANSIT_WAGE_COMMANDS,finishTransitWage} from './transit-wage.mjs';
import {TRANSIT_EXIT_COMMANDS,finishTransitExit} from './employment-exit.mjs';
import {chooseProvisionSearch,finishProvisionSearch} from './provision-search.mjs';
import {event} from './actor-records.mjs';
import {provisionTrip} from './meal-destination.mjs';
import {chooseKinProvision,finishKinProvision} from './kin-provision.mjs';
import {finishWardJob,finishWardWork} from './ward-production.mjs';
import {ownedProvisionOffers,chooseOutletPayroll,finishOutletPayroll} from "./industry.mjs";
import {chooseFormation,finishFormation,FORMATION_COMMANDS} from "./formation.mjs";
import {isClinicProvider,chooseMedical,finishMedical} from './medical.mjs';
import {chooseDuty,finishDuty} from './obligations.mjs';
import {chooseServiceConsent} from './street-services.mjs';
import {chooseTrade,finishProperty} from './property-trade.mjs';
import {settleTimedProduction} from './timed-production.mjs';
import {employmentIdentity} from './employment.mjs';
import {chooseAssociation,finishAssociation,ASSOCIATION_COMMANDS,chooseIncident,finishIncident,INCIDENT_COMMAND} from './association-world.mjs';
import {choosePremise,finishPremise,PREMISE_COMMANDS} from './premise-world.mjs';
import {chooseIncidentResponse,completeIncidentResponse} from './incident-impacts.mjs';
import {travelStep,homeWard,workWard,travelPlan,boardTransitRide,recordServiceFallback,physicalCommuteEnabled,physicalCommuteRecord} from './mobility.mjs';
import {schedule,WEEK_BLOCKS,clockUnits,forced,actionUnits,timeOf,reserveActor,UNITS_PER_DAY,UNITS_PER_WEEK,UNITS_PER_DAYPART,WORK_DAYS_PER_WEEK,PUBLIC_VENUES,preferredVenue} from './action-time.mjs';
import {provisionBakery,buyBread,eatBread,nearbyStaples,buyStaple,collectOwnProvision} from './provisions.mjs';
export {UNITS_PER_DAY,UNITS_PER_WEEK};
export {schedule,BLOCKS,WEEK_BLOCKS,clockUnits,calendar,forced,fatigued,isOccupied,attended} from "./action-time.mjs";
export function initClock(s){
 s.clock??={elapsed:Math.max(0,s.week-1)*WEEK_BLOCKS};
 if(s.clock.units==null){
  s.clock.units=(s.clock.elapsed||0)*UNITS_PER_DAYPART;
  for(const key of ['aggregate','lastWeekAggregate'])if(s.clock[key])for(const k of ['sleep','work','idle'])s.clock[key][k]=(s.clock[key][k]||0)*UNITS_PER_DAYPART;
 }
 s.clock.elapsed=Math.floor(s.clock.units/UNITS_PER_DAYPART);
 s.clock.aggregate??={sleep:0,work:0,idle:0};
 for(const p of s.people)if(p.rep)schedule(p);return s;
}
const asAction=a=>typeof a==='string'?{action:a}:a;
function choose(p,owned,s){
 const now=clockUnits(s),t=timeOf(now),day=t.dayUnit,a=schedule(p),house=homeWard(s,p);
 const clinicProvider=isClinicProvider(s,p),clinicOnly=clinicProvider&&!p.rep;
 const deskOnly=(s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk'&&!p.rep)||clinicOnly;
 const go=(destination,intent=null)=>s.transport&&destination!=null&&destination>=0&&(p.locationWard??house)!==destination?identifyWorkJourney(s,p,intent&&s.affordableCommutes===true?affordableCommutePlan(s,p,destination,intent):travelPlan(s,p,destination),intent,destination):null;
 if(p.restrictedUntil>now)return {action:day<24||day>=88?'sleep':'recovery',units:Math.min(4,p.restrictedUntil-now)};
 if(forced(p)){if(p.civicReviewJourney)cancelCivicReviewJourney(s,p);if(s.ordinaryNetAppointmentChoice&&p.appointmentJourney)cancelAppointmentJourney(s,p);return {action:'forced rest'};}
 if(s.ordinaryNetAppointmentChoice===true&&s.appointmentExitAutonomy){if(!p.appointmentJourney&&t.weekday===6&&day===32)beginAppointmentJourney(s,p);if(p.appointmentJourney){const decision=chooseAppointmentJourney(s,p);if(decision)return decision;}}
 if(s.civicPolicyCharter===true&&p.rep){if(!p.civicReviewJourney)beginCivicReviewJourney(s,p);if(p.civicReviewJourney){const review=chooseCivicReviewJourney(s,p);if(review)return review;}}
 const care=chooseMedical(s,p,now);if(care)return care;
 if(p.sick)return {action:'sleep',units:16};
 // Go home before retiring; sleep may occur elsewhere if the remaining day is exhausted.
 const earlySleep=earlyWorkSleep(s,p,t);
 if(day>=88||day<24&&!earlySleep?.awake){if(day>=88&&p.locationWard!==house){const trip=go(house,'home');if(trip)return trip;}return {action:'sleep',units:(day<24?24:120)-day};}
 // If no affordable local serving is available after work, a hungry actor
 // may physically visit a remembered public food destination before bed.
 // Ordinary local meal windows and existing hunger rules stay unchanged.
 const freeFoodDay=s.daytimeProvisionAutonomy===true&&p.rep&&p.age>=18&&(t.weekday>WORK_DAYS_PER_WEEK||(!employmentIdentity(s,p)&&!owned?.length));
 const daytimeFood=freeFoodDay&&(p.hungry||pendingMonthlyProvision(p))&&day>=32&&(day<68||p.mealTrip?.day===t.day&&p.mealTrip.daytime&&day<88);
 const daytimeAttempt=daytimeFood&&p.daytimeMealAttempt!==t.day;
 if(freeFoodDay&&p.mealTrip?.day===t.day&&p.mealTrip.daytime&&p.mealTrip.returnedUnit==null&&(p.mealTrip.status==='fed'||p.daytimeMealAttempt===t.day)){
  if(p.locationWard===house)p.mealTrip.returnedUnit=now;
  else {const trip=travelPlan(s,p,house,'walk');if(trip)return trip;}
 }
 if((daytimeAttempt||day>=68&&day<88&&p.mealAttempt!==t.day*2+1)&&(p.hungry||pendingMonthlyProvision(p))&&!(p.foodStock>0)&&p.lastMealDay!==t.day){
  const b=provisionBakery(s,p),local=(b&&b.loaves>0&&p.cash>=3)||(p.cash>=4&&nearbyStaples(s,p).length)||ownedProvisionOffers(s,p).length;
  if(!local){const journey=provisionTrip(s,p,t,{daytime:daytimeAttempt});if(journey)return journey;}
 }
 if((p.hungry||pendingMonthlyProvision(p)||p.foodStock>0)&&p.lastMealDay!==t.day&&(daytimeAttempt||(day>=72||day>=(earlySleep?.awake?earlySleep.wake:24)&&day<28)&&p.mealAttempt!==t.day*2+(day>=72?1:0))){
   if(p.foodStock>0)return {action:'eat'};
   const own=ownedProvisionOffers(s,p)[0];if(own)return {action:'takeprovision',facility:own.facility,item:own.item};
   const b=provisionBakery(s,p);if(b&&b.loaves>0&&p.cash>=3)return {action:'buybread'};
   if(p.cash>=4&&nearbyStaples(s,p).length)return {action:'buyprovision'};
   const search=chooseProvisionSearch(s,p);if(search)return search;
   if(daytimeAttempt)p.daytimeMealAttempt=t.day;else p.mealAttempt=t.day*2+(day>=72?1:0);
 }
 if(day>=72&&day<80){const share=chooseKinProvision(s,p);if(share)return share;}
 if(day>=68&&day<80){const capital=chooseOutletPayroll(s,p);if(capital)return capital;}
 if(s.transitWageAutonomy){const wage=chooseDetailedTransitWage(s,p);if(wage)return wage;}
 if(s.transitExpansion||s.transitReplacementAutonomy){const expansion=chooseTransitExpansion(s,p);if(expansion)return expansion;}
 if(s.ordinarySources||s.ordinaryExternalAutonomy===true){const source=chooseSource(s,p)||chooseOrdinaryFreight(s,p)||chooseExternalBid(s,p);if(source)return source;}
 if(s.teacherJobApplicationPolicy===true){const job=chooseLocalApplication(s,p);if(job)return job;}
 if(s.teacherTrainingPolicy===true){const training=chooseLocalTraining(s,p);if(training)return training;}
 const hiringOffer=chooseIndustrialHiringOffer(s,p);if(hiringOffer)return hiringOffer;
 const sellerAsk=chooseSellerAsk(s,p);if(sellerAsk)return sellerAsk;
 const premise=choosePremise(s,p);if(premise)return premise;
 const formation=chooseFormation(s,p);if(formation)return formation;
 if(s.incidentResponsePolicy){const response=chooseIncidentResponse(s,p,{beforeWork:true});if(response&&day+(response.units??actionUnits(response))<=68)return response;}
 const existingEmployment=employmentIdentity(s,p),employment=existingEmployment?.kind==='firm'&&s.firms[existingEmployment.id]?.corporateCustody?null:existingEmployment;owned=owned?.filter(id=>!s.firms[id]?.corporateCustody);let firm=employment?.scheduleKey??null,goal=employment?.ward??null;
 if(firm==null&&owned?.length){firm=owned[t.day%owned.length];goal=s.wards.findIndex(w=>w.name===s.firms[firm]?.ward);}
 if(firm!=null&&t.weekday<=WORK_DAYS_PER_WEEK&&day>=(earlySleep?.awake?earlySleep.wake:24)&&day<68&&a.workDayUnits<32&&
  (employment?.kind!=='ward'||day<32||day+actionUnits('work')<=64&&a.workDayUnits+actionUnits('work')<=32)){
  const trip=go(goal,'work');if(trip)return trip;
  if(day<32)return {action:'idle',units:32-day};
  // A named ordinary clerk serves in real quarter-hour work windows.
  const publicDesk=s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk'&&!p.rep;
  return {action:'work',firm,units:Math.min(publicDesk||clinicProvider?4:actionUnits('work'),32-a.workDayUnits,68-day),...(publicDesk?{publicDesk:true}:{}),...(clinicProvider?{medicalClinic:true}:{})};
 }
 if(day<=76&&p.house){const duty=chooseDuty(s,p);if(duty)return duty;}
 if(s.ordinaryPostedWorkOffers===true){const offer=choosePostedWorkOffer(s,p);if(offer)return offer;}
 const evening=earlyWorkEvening(s,p,t);if(evening){if(evening.sleep)return evening.sleep;const trip=go(house,'home');if(trip)return trip;}
 if(p.id!==s.playerId&&(s.criminalMarkets||s.incidentResponsePolicy)&&day<=76){const trade=chooseTrade(s,p);if(trade)return trade;}
 const incident=chooseIncident(s,p);if(incident)return incident;
 const association=chooseAssociation(s,p);if(association)return association;
 if(s.incidentResponsePolicy){const response=chooseIncidentResponse(s,p);if(response&&day+response.units<=80)return response;}
 // Leisure is a real destination and a reservation, not a projected location.
 // Unhoused actors prioritize subsistence/rest by default; they can still explicitly visit public places.
 // Family members visiting together select the same home-based venue on leisure days.
 if(deskOnly&&p.locationWard!==house&&(day>=68||t.weekday>WORK_DAYS_PER_WEEK)){const trip=go(house,'home');if(trip)return trip;}
 if(!deskOnly&&p.age>=18&&(p.residence?.kind!=='street'||t.weekday===7&&p.partner!=null)&&day>=32&&day<80&&(firm==null||day>=68||t.weekday>WORK_DAYS_PER_WEEK)){
  const group={id:house};
  const preferred=preferredVenue(group,t.day),dest=PUBLIC_VENUES[preferred],trip=go(dest);
  if(trip)return trip;
  return {action:'leisure',venue:preferred,units:Math.min(4,80-day)};
 }
 if(day>=80){const trip=go(house,'home');if(trip)return trip;}
 const boundary=[28,32,64,68,72,80,88,96].find(x=>x>day)||96;
 return {action:'idle',units:Math.max(1,boundary-day)};
}
function roster(s,participants=[]){
 const owned=new Map();for(const b of s.firms)if(!b.closed&&b.plan?.manager==null){if(!owned.has(b.owner))owned.set(b.owner,[]);owned.get(b.owner).push(b.id);}
 const explicit=new Set([s.playerId,...participants]),people=[];let background=0;
 for(const p of s.people){if(p.dead||p.departed)continue;if(p.rep||explicit.has(p.id)||isClinicProvider(s,p)||s.government?.publicDesk?.clerk===p.id&&p.civicJob==='clerk'||physicalCommuteEnabled(s,p)){
   if(physicalCommuteEnabled(s,p))physicalCommuteRecord(s,p);people.push(p);
  }else background++;}
 return {owned,people,residents:s.wards.reduce((n,w)=>n+w.residents,0)+background,workers:s.wards.reduce((n,w)=>n+w.workers,0)};
}
function begin(s,p,activity,units){const a=schedule(p),act=asAction(activity);
 if(act.action==='forced rest'&&(a.fatigue>=8||a.awake>=8)){p.sick=Math.max(p.sick||0,2);if(p.health)p.health.wear+=25;}
 if(act.action==='forced rest'&&p.id===s.playerId)s.events.push([s.week,p.name+' was forced to rest from exhaustion',{kind:'fatigue',actors:[p.id],unit:clockUnits(s)}]);
 chooseServiceConsent(s,p,act);
 if((p.restrictedUntil??Infinity)<=clockUnits(s)){s.events.push([s.week,p.name+' returned from '+p.restriction+'.',{kind:'release',actors:[p.id],unit:clockUnits(s)}]);delete p.restriction;delete p.restrictedUntil;}
 const reservation=reserveActor(p,act,clockUnits(s),units);
 if(reservation.earlyWorkWake)p.earlyWorkWake=reservation.earlyWorkWake;
 if(reservation.commuteChoice){const witness={...reservation.commuteChoice,unit:clockUnits(s),week:s.week,from:reservation.from,to:reservation.to};const summary=p.commuteChoiceSummary?.week===s.week?p.commuteChoiceSummary:(p.commuteChoiceSummary={week:s.week,workDecisions:0,homeDecisions:0});summary[witness.intent+'Decisions']++;p.lastCommuteChoice=witness;}
 if(reservation.mealDestination!=null&&p.mealTrip?.day!==reservation.mealDay)p.mealTrip={day:reservation.mealDay,ward:reservation.mealDestination,status:'travelling',...(reservation.mealDaytime?{daytime:true}:{})};
 if(reservation.action==='travel'&&reservation.route!=null){boardTransitRide(s,p,reservation);const record=p.physicalCommute;if(record?.week===s.week&&reservation.boarding?.status==='boarded'){record.paid+=reservation.boarding.paid;record.rides++;if(!record.routes.includes(reservation.route))record.routes.push(reservation.route);}}
 if(reservation.action==='travel'&&reservation.workJourney)recordWorkJourneyBoard(s,p,reservation);
 if(reservation.serviceFallback)recordServiceFallback(s,p,reservation);
 // Same purchase boundary as an explicit player command. A real local sale
 // atomically moves money and stock at action start, then consumes time.
 // If another buyer has already bought the last portion, the attempt can
 // fail; it must not charge twice at completion.
 if(!reservation.executed&&['buybread','buyprovision','takeprovision'].includes(reservation.action)){
  try{
   const opening=p.cash;
   if(reservation.action==='buybread')buyBread(s,p,1);
   else if(reservation.action==='takeprovision')collectOwnProvision(s,p,reservation.facility,reservation.item);
   else buyStaple(s,p);
   if(p.mealTrip?.status==='arrived'&&p.mealTrip.day===timeOf(clockUnits(s)).day&&p.mealTrip.ward===p.locationWard){p.mealTrip.acquired={week:s.week,unit:clockUnits(s),paid:opening-p.cash,action:reservation.action};}
  }catch{}
  reservation.executed=true;
 }
 return reservation;
}
function complete(s,p){
 const a=schedule(p),cur=a.current;if(!cur)return;
 if(cur.action==='sleep'&&cur.earlyWorkWake&&cur.until===clockUnits(s)&&p.earlyWorkWake?.until===cur.until)p.earlyWorkWake.completed=true;
 if(cur.action==="contract duty"||cur.action==="assign duty")finishDuty(s,p,cur);
 if(cur.action==="propertytrade")finishProperty(s,p,cur);
 if(cur.impactResponse)completeIncidentResponse(s,p,cur);
 if(cur.action==='work'){settleTimedProduction(s,p,cur);finishWardWork(s,p,cur);}
 if(EXTERNAL_ACTIONS.has(cur.action))finishExternal(s,p,cur);
 if(FREIGHT_ACTIONS.has(cur.action))finishFreight(s,p,cur);
 if(SOURCE_COMMANDS.has(cur.action))finishSource(s,p,cur);
 if(DEVELOPMENT_COMMANDS.has(cur.action))finishDevelopment(s,p,cur);
 if(cur.action==='rentroom'&&cur.municipalTenancy)finishMunicipalTenancy(s,p,cur);
 if(cur.action==='buildapproach')finishCentralApproach(s,p,cur);
 if(cur.action==='ventureexpand')finishVentureExpansion(s,p,cur);
 if(cur.action==='industryresign')finishIndustrialExit(s,p,cur);
 if(cur.action==='wardapply'||cur.action==='wardresign')finishWardJob(s,p,cur);
 if(cur.action==='consultclinic')finishMedical(s,p,cur);
 if(cur.action==='travel'){const moved=travelStep(s,p,cur);if(moved&&cur.workJourney)recordWorkJourneyArrival(s,p,cur);if(cur.mealDestination!=null&&p.locationWard===cur.mealDestination&&p.mealTrip?.day===cur.mealDay){p.mealTrip.status='arrived';p.mealTrip.arrivedUnit=clockUnits(s);event(s,p.name+' reached a remembered public food destination','provision journey',[p.id],{ward:p.locationWard,day:cur.mealDay});}}
 if(ASSOCIATION_COMMANDS.has(cur.action))finishAssociation(s,p,cur);
 if(cur.action===INCIDENT_COMMAND)finishIncident(s,p,cur);
 if(PREMISE_COMMANDS.has(cur.action))finishPremise(s,p,cur);
 if(FORMATION_COMMANDS.has(cur.action))finishFormation(s,p,cur);
 if(cur.action==='eat'&&!cur.executed){try{eatBread(p);completeMonthlyProvision(s,p);const trip=p.mealTrip;if(trip?.status==='arrived'&&trip.acquired&&trip.day===timeOf(clockUnits(s)).day&&trip.ward===p.locationWard){trip.status='fed';trip.mealUnit=clockUnits(s);event(s,p.name+' ate an actually acquired serving after travelling','provision journey meal',[p.id],{ward:p.locationWard,day:trip.day,paid:trip.acquired.paid});}}catch{p.hungry=true;}p.lastMealDay=timeOf(clockUnits(s)).day;}
 if(STAFFED_EDUCATION_COMMANDS.has(cur.action))finishStaffedEducation(s,p,cur);
 if(cur.action==='offerchildlesson'||cur.action==='childlesson')finishChildSchool(s,p,cur);
 if(LOCAL_TRAINING_COMMANDS.has(cur.action))finishLocalTraining(s,p,cur);
 if(CIVIC_POLICY_ACTIONS.has(cur.action))finishCivicPolicy(s,p,cur);
 if(cur.localApplication)finishLocalApplication(s,p,cur);
 if(cur.industrialApplication)finishIndustrialApplication(s,p,cur);
 if(cur.action==='postindustrialwage')finishIndustrialHiringOffer(s,p,cur);
 if(cur.action==='eat'&&cur.executed)completeMonthlyProvision(s,p);
 if(cur.action==='fundstall')finishOutletPayroll(s,p,cur);
 if(processorCapitalCommands.has(cur.action))finishProcessorCapital(s,p,cur);
 if(businessInputCommands.has(cur.action))finishBusinessInput(s,p,cur);
 if(SELLER_ASK_COMMANDS.has(cur.action))finishSellerAsk(s,p,cur);
 if(POSTED_WORK_COMMANDS.has(cur.action))finishPostedWorkOffer(s,p,cur);
 if(TRANSIT_EXIT_COMMANDS.has(cur.action))finishTransitExit(s,p,cur);
 if(TRANSIT_WAGE_COMMANDS.has(cur.action))finishTransitWage(s,p,cur);
 if(cur.action==='searchprovision')finishProvisionSearch(s,p,cur);
 if(cur.action==='shareprovision')finishKinProvision(s,p,cur);
 if(cur.action==='buybread'&&!cur.executed){try{buyBread(s,p,1);}catch{}}
 if(cur.action==='buyprovision'&&!cur.executed){try{buyStaple(s,p);}catch{}}
 a.last={unit:cur.until,block:Math.floor(Math.max(0,cur.until-1)/16),action:cur.action,...(cur.venue?{venue:cur.venue}:{}),...(cur.firm!=null?{firm:cur.firm}:{}),...(cur.lessonFor!=null?{lessonFor:cur.lessonFor,lessonOffer:cur.lessonOffer}:{})};
 delete a.current;a.busyUntil=clockUnits(s);
}
function accrue(s,p,delta){
 const a=schedule(p),cur=a.current;if(!cur)return;const observed=p.physicalCommute?.week===s.week?p.physicalCommute:null;
 if(observed&&cur.action==='travel')observed.travelUnits+=delta;
 if(observed&&cur.action==='work'&&cur.firm===observed.scheduleKey&&p.locationWard===observed.work){const date=timeOf(clockUnits(s)).day;observed.workByDay[date]=(observed.workByDay[date]||0)+delta;}
 // Coarse physical actors have actual travel wear now; work wear is still
 // recorded by the relevant existing settlement, once paid.
 if(!observed||p.rep||cur.action!=='work')recordDurableActivity(s,p,cur.action,delta);const f=delta/UNITS_PER_DAYPART;
 if(cur.action==='sleep'||cur.action==='forced rest'){a.fatigue=Math.max(0,a.fatigue-f*2);a.awake=0;a.slept+=f;}
 else if(['idle','recovery','leisure'].includes(cur.action)){a.fatigue=Math.max(0,a.fatigue-f*.25);a.awake+=f;}
 else {a.fatigue+=f;a.awake+=f;if(cur.action==='work'&&cur.firm!=null){a.work[cur.firm]=(a.work[cur.firm]||0)+f;a.workDayUnits+=delta;recordOwnerInputAttendance(s,p,cur,delta);}}
}
function scheduleActor(s,p,activity,units){
 const a=schedule(p);if(a.current){a.lastInterrupted={action:a.current.action,unit:clockUnits(s)};delete a.current;a.busyUntil=clockUnits(s);}
 return begin(s,p,activity,units);
}
export function advanceUnits(s,settle,count,playerAction=null,worldOnly=false){
 if(!Number.isSafeInteger(count)||count<0)throw Error('Invalid time duration');if(!count)return;initClock(s);
 const original=s.playerId,participants=playerAction?.people||[],explicit=new Set([playerAction?.actorId??original,...participants]);const involved=[...explicit];let crew=roster(s,involved);
 const end=clockUnits(s)+count;
 if(playerAction!=null&&s.clock.temporaryCivicReviewActors){for(const id of s.clock.temporaryCivicReviewActors.filter(id=>explicit.has(id))){const p=s.people[id];if(p?.civicReviewJourney)cancelCivicReviewJourney(s,p);}s.clock.temporaryCivicReviewActors=s.clock.temporaryCivicReviewActors.filter(id=>!explicit.has(id));if(!s.clock.temporaryCivicReviewActors.length)delete s.clock.temporaryCivicReviewActors;}
 if(playerAction!=null&&s.clock.temporaryAppointmentActors){for(const id of s.clock.temporaryAppointmentActors.filter(id=>explicit.has(id))){const p=s.people[id];if(p?.appointmentJourney)cancelAppointmentJourney(s,p);}s.clock.temporaryAppointmentActors=s.clock.temporaryAppointmentActors.filter(id=>!explicit.has(id));if(!s.clock.temporaryAppointmentActors.length)delete s.clock.temporaryAppointmentActors;}
 if(playerAction!=null)for(const p of crew.people.filter(p=>explicit.has(p.id)))scheduleActor(s,p,playerAction.participantActivities?.[p.id]??playerAction,count);
 while(clockUnits(s)<end){
  const now=clockUnits(s),transitTime=timeOf(now);
  if((s.transitWageAutonomy||s.transitExpansion||s.transitReplacementAutonomy)&&transitTime.weekday===6&&transitTime.dayUnit===32){const ids=new Set(s.transitExpansion||s.transitReplacementAutonomy?s.people.map(p=>p.id):s.transport?.routes.flatMap(r=>r.workers)||[]);for(const id of ids){const p=s.people[id];if(!p||p.rep||crew.people.includes(p))continue;const action=(s.transitWageAutonomy?chooseCoarseTransitWage(s,p):null)||(s.transitExpansion||s.transitReplacementAutonomy?chooseTransitExpansion(s,p,true):null);if(action){begin(s,p,action,action.units);(s.clock.temporaryTransitActors??=[]).push(p.id);}}}
  const transitCrew=(s.clock.temporaryTransitActors||[]).map(id=>s.people[id]).filter(p=>p&&!p.rep&&!crew.people.includes(p)&&p.schedule?.current?.transitDecision?.mode==='coarse');
  if(s.appointmentExitAutonomy&&transitTime.weekday===6&&transitTime.dayUnit===32){for(const p of s.people){if(!p||crew.people.includes(p)||transitCrew.includes(p)||p.appointmentJourney)continue;if(beginAppointmentJourney(s,p))(s.clock.temporaryAppointmentActors??=[]).push(p.id);}}
  const appointmentCrew=[];
  for(const id of [...s.clock.temporaryAppointmentActors||[]]){const p=s.people[id];if(!p?.appointmentJourney||crew.people.includes(p)||transitCrew.includes(p)){if(p?.appointmentJourney)cancelAppointmentJourney(s,p);s.clock.temporaryAppointmentActors=s.clock.temporaryAppointmentActors.filter(x=>x!==id);continue;}if(!p.schedule?.current){const a=chooseAppointmentJourney(s,p);if(a)begin(s,p,a,a.units??actionUnits(a));}if(p.appointmentJourney&&p.schedule?.current)appointmentCrew.push(p);else s.clock.temporaryAppointmentActors=s.clock.temporaryAppointmentActors.filter(x=>x!==id);}
  if(s.clock.temporaryAppointmentActors&&!s.clock.temporaryAppointmentActors.length)delete s.clock.temporaryAppointmentActors;
  if(s.civicPolicyCharter===true&&transitTime.weekday===6&&transitTime.dayUnit===24&&s.week%13===12){for(const p of s.people){if(!p||p.rep||crew.people.includes(p)||transitCrew.includes(p)||appointmentCrew.includes(p)||p.civicReviewJourney)continue;if(beginCivicReviewJourney(s,p))(s.clock.temporaryCivicReviewActors??=[]).push(p.id);}}
  const civicReviewCrew=[];
  for(const id of [...s.clock.temporaryCivicReviewActors||[]]){const p=s.people[id];if(!p?.civicReviewJourney||crew.people.includes(p)||transitCrew.includes(p)||appointmentCrew.includes(p)){if(p?.civicReviewJourney)cancelCivicReviewJourney(s,p);s.clock.temporaryCivicReviewActors=s.clock.temporaryCivicReviewActors.filter(x=>x!==id);continue;}if(!p.schedule?.current){const a=chooseCivicReviewJourney(s,p);if(a)begin(s,p,a,a.units??actionUnits(a));}if(p.civicReviewJourney&&p.schedule?.current)civicReviewCrew.push(p);else s.clock.temporaryCivicReviewActors=s.clock.temporaryCivicReviewActors.filter(x=>x!==id);}
  if(s.clock.temporaryCivicReviewActors&&!s.clock.temporaryCivicReviewActors.length)delete s.clock.temporaryCivicReviewActors;
  // Ordinary source decisions run on the same real reservations for coarse
  // residents when actually local and available on their free Saturday. No
  // promotion, cash grant, hidden vacancy, or person-specific designation.
  if((s.ordinarySources||s.ordinaryExternalAutonomy===true||s.ordinaryIndustrialWageOffers===true)&&transitTime.weekday===6&&transitTime.dayUnit===32){for(const p of s.people){if(!p||p.rep||crew.people.includes(p)||transitCrew.includes(p)||appointmentCrew.includes(p)||civicReviewCrew.includes(p))continue;const stale=p.schedule?.current&&p.schedule.current.until<=clockUnits(s)&&s.ordinaryIndustrialStartupOffers===true;if(p.schedule?.current&&!stale)continue;const action=stale?chooseStartupOwnerAction(s,p):chooseSource(s,p)||chooseOrdinaryFreight(s,p)||chooseExternalBid(s,p)||chooseIndustrialHiringOffer(s,p);if(action){const temporary=!p.schedule;begin(s,p,action,action.units??actionUnits(action));(s.clock.temporarySourceActors??=[]).push({id:p.id,temporary});}}}
  const sourceCrew=[];
  for(const r of [...s.clock.temporarySourceActors||[]]){const p=s.people[r.id];if(!p||p.dead||p.departed||crew.people.includes(p)||transitCrew.includes(p)||appointmentCrew.includes(p)||civicReviewCrew.includes(p)){s.clock.temporarySourceActors=s.clock.temporarySourceActors.filter(x=>x.id!==r.id);continue;}if(!p.schedule?.current){const a=chooseSource(s,p)||chooseOrdinaryFreight(s,p)||chooseExternalBid(s,p)||chooseIndustrialHiringOffer(s,p);if(a)begin(s,p,a,a.units??actionUnits(a));}if(p.schedule?.current)sourceCrew.push(p);else{if(r.temporary&&!p.rep)delete p.schedule;s.clock.temporarySourceActors=s.clock.temporarySourceActors.filter(x=>x.id!==r.id);}}
  if(s.clock.temporarySourceActors&&!s.clock.temporarySourceActors.length)delete s.clock.temporarySourceActors;
  // Actual coarse ordinary sellers may use the same Saturday idle time;
  // no remote access, no overlapping special journey, no permanent detail.
  if(s.ordinaryCommodityPricing===true&&transitTime.weekday===6&&transitTime.dayUnit===68){for(const p of s.people){if(!p||crew.people.includes(p)||transitCrew.includes(p)||appointmentCrew.includes(p)||civicReviewCrew.includes(p)||sourceCrew.includes(p))continue;const action=chooseCoarseSellerAsk(s,p);if(action){const temporary=!p.schedule;begin(s,p,action,action.units);(s.clock.temporarySellerActors??=[]).push({id:p.id,temporary});}}}
  const sellerCrew=[];
  for(const entry of [...s.clock.temporarySellerActors||[]]){const p=s.people[entry.id];if(!p||crew.people.includes(p)||transitCrew.includes(p)||appointmentCrew.includes(p)||civicReviewCrew.includes(p)||sourceCrew.includes(p)){s.clock.temporarySellerActors=s.clock.temporarySellerActors.filter(x=>x.id!==entry.id);continue;}if(!p.schedule?.current){const a=chooseCoarseSellerAsk(s,p);if(a)begin(s,p,a,a.units);else{if(entry.temporary&&!p.rep)delete p.schedule;s.clock.temporarySellerActors=s.clock.temporarySellerActors.filter(x=>x.id!==entry.id);continue;}}sellerCrew.push(p);}
  if(s.clock.temporarySellerActors&&!s.clock.temporarySellerActors.length)delete s.clock.temporarySellerActors;




  if(s.incidentResponsePolicy){const q=s.people[s.government?.publicDesk?.clerk];if(q&&crew.people.includes(q)){const a=schedule(q);if(a.current&&a.current.until<=now)complete(s,q);if(!a.current){const service=choose(q,crew.owned.get(q.id),s);begin(s,q,service,service.units??actionUnits(service));}}}
  const medic=s.people[s.government?.clinic?.provider];if(medic&&crew.people.includes(medic)){const a=schedule(medic);if(a.current&&a.current.until<=now)complete(s,medic);if(!a.current){const service=choose(medic,crew.owned.get(medic.id),s);begin(s,medic,service,service.units??actionUnits(service));}}
  for(const p of crew.people){const a=schedule(p);if(a.current&&a.current.until<=now)complete(s,p);if(!a.current){const act=choose(p,crew.owned.get(p.id),s);begin(s,p,act,act.units??actionUnits(act));}}
  const dayBoundary=(Math.floor(now/96)+1)*96,weekBoundary=(Math.floor(now/672)+1)*672,daypartBoundary=(Math.floor(now/16)+1)*16;
  let next=Math.min(end,dayBoundary,weekBoundary,daypartBoundary);for(const p of crew.people)next=Math.min(next,schedule(p).current.until);for(const p of [...transitCrew,...appointmentCrew,...civicReviewCrew,...sourceCrew,...sellerCrew])next=Math.min(next,schedule(p).current.until);
  if(!(next>now))throw Error('Scheduled action failed to advance time');
  const delta=next-now;for(const p of [...crew.people,...transitCrew,...appointmentCrew,...civicReviewCrew,...sourceCrew,...sellerCrew])accrue(s,p,delta);
  const a=s.clock.aggregate,t=timeOf(now),day=t.dayUnit;
  if(day<24||day>=88)a.sleep+=crew.residents*delta;else if(t.weekday<=WORK_DAYS_PER_WEEK&&day>=32&&day<64){a.work+=crew.workers*delta;a.idle+=(crew.residents-crew.workers)*delta;}else a.idle+=crew.residents*delta;
  s.clock.units=next;s.clock.elapsed=Math.floor(next/16);
  for(const p of crew.people)if(schedule(p).current?.until===next)complete(s,p);
  for(const p of transitCrew)if(schedule(p).current?.until===next){const decision=p.schedule.current.transitDecision,temporary=decision.temporarySchedule;complete(s,p);if((s.transitExpansion||s.transitReplacementAutonomy)&&['observed funded route expansion','observed funded route replacement'].includes(decision.source)){const nextAction=chooseTransitExpansion(s,p,true);if(nextAction){nextAction.transitDecision.temporarySchedule=temporary;begin(s,p,nextAction,nextAction.units);continue;}}if(temporary&&!p.rep)delete p.schedule;s.clock.temporaryTransitActors=s.clock.temporaryTransitActors.filter(id=>id!==p.id);if(!s.clock.temporaryTransitActors.length)delete s.clock.temporaryTransitActors;}
  for(const p of appointmentCrew)if(schedule(p).current?.until===next)complete(s,p);
  for(const p of civicReviewCrew)if(schedule(p).current?.until===next)complete(s,p);
  for(const p of sourceCrew)if(schedule(p).current?.until===next)complete(s,p);
  for(const p of sellerCrew)if(schedule(p).current?.until===next){complete(s,p);if(!chooseCoarseSellerAsk(s,p)){const entry=s.clock.temporarySellerActors.find(x=>x.id===p.id);if(entry?.temporary&&!p.rep)delete p.schedule;s.clock.temporarySellerActors=s.clock.temporarySellerActors.filter(x=>x.id!==p.id);if(!s.clock.temporarySellerActors.length)delete s.clock.temporarySellerActors;}}

  if(next===dayBoundary)for(const p of crew.people){expireMonthlyProvision(s,p);const a=schedule(p);a.lastDaySleep=a.slept;a.slept=0;a.workDayUnits=0;}
  if(next===weekBoundary){settle(s);initClock(s);s.clock.lastWeekAggregate=s.clock.aggregate;s.clock.aggregate={sleep:0,work:0,idle:0};for(const p of s.people)if(p.schedule){p.schedule.lastWeekWork=p.schedule.work;p.schedule.work={};}crew=roster(s,involved);}
  if(!worldOnly&&(s.gameOver||s.playerId!==original))break;
 }
 // Materialize the clerk's next real appointment reservation at an action
 // boundary, without advancing the clock or moving the person. A visitor
 // can observe/consume the complete four-unit slot, never a predicted trip.
 const clerk=s.people[s.government?.publicDesk?.clerk];
 if(clerk&&!clerk.dead&&!clerk.departed&&!clerk.rep&&clerk.civicJob==='clerk'&&!schedule(clerk).current)
   {const a=choose(clerk,crew.owned.get(clerk.id),s);begin(s,clerk,a,a.units??actionUnits(a));}
 const medic=s.people[s.government?.clinic?.provider];if(isClinicProvider(s,medic)&&!schedule(medic).current){const a=choose(medic,crew.owned.get(medic.id),s);begin(s,medic,a,a.units??actionUnits(a));}
}
export function advanceBlocks(s,settle,count,playerAction=null,worldOnly=false){return advanceUnits(s,settle,count*16,playerAction,worldOnly);}
