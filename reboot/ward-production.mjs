import {aggregateHouseholdPayer,isAggregateHouseholdPayer} from './ward-household-wallet.mjs';
import {WARD_DUTY_RATE as WAGE,WARD_DUTY_FULL_UNITS as FULL_WORK_UNITS,recordWardDutyClaim,outstandingWardDutyClaims,prepareWardDutyClaims,creditWardDutyOrdinaryPayment,settleWardDutyClaims} from './ward-duty-claims.mjs';
import {beginAggregateRegionalFood,quoteAggregateRegionalFood,namedRegionalPortionOffered,recordAggregateRegionalFoodSale,deferAggregateRegionalFood,beginPooledRegionalFoodOrders,closePooledRegionalFoodOrders} from './aggregate-regional-food.mjs';
import {recordDurableActivity} from './durable-use.mjs';
import {directProvisionKin,directProvisionSponsor,emergencyProvisionWilling} from './provision-sponsorship.mjs';
import {proposeJointFamilyProvision,fundJointFamilyProvision,recordJointFamilyProvision} from './joint-family-provision.mjs';
import {extendedProvisionSponsor} from './kin-provision.mjs';
import {payNamedWage} from './named-income.mjs';
import {clearEmploymentPointer,unappointed} from './employment.mjs';
// Coarse weekly settlement of existing textile cooperatives, with durable named employment
// and physical food portions. This uses the existing ward/town/region accounts, not extra cash.
import { pay } from './market.mjs';
import {homeWard,coarseAttendance} from './mobility.mjs';
import {stapleAvailability,settleStapleServing,settleExpiringStaples,settleWardElectiveStaples,takeOwnedProvision} from './industry.mjs';
import {actionUnits,budget as timeBudget,clockUnits,forced,isOccupied,timeOf,UNITS_PER_DAY,WORK_DAYS_PER_WEEK} from './action-time.mjs';
import {event} from './actor-records.mjs';
import {currentAppointmentNotice} from './appointment-notice.mjs';
const alive=p=>!!p&&!p.dead&&!p.departed;
export const wardScheduleKey=i=>'ward:'+i;
const postedSlots=(s,i)=>{const last=s.wards[i]?.production?.last;return last?Math.min(Math.floor(last.raw),Math.floor((last.wage+last.aggregateWages)/WAGE)):0;};
const priorDuty=(p,i,week)=>(p.wardWorkEarned?.week===week&&p.wardWorkEarned.ward===i?p.wardWorkEarned.units:0);
export function fundedWardVacancy(s,i,{settlement=false}={}){
 const w=s.wards[i],workedWeek=s.week-(settlement?1:0),last=w?.production?.last;
 if(!w||!last||last.week!==workedWeek)return false;
 const used=s.people.filter(p=>alive(p)&&(p.wardJob?.ward===i||priorDuty(p,i,workedWeek)>0)).length;
 return w.cash>=WAGE*(used+1)+(s.cooperativeEarnedDutyClaims?outstandingWardDutyClaims(w,workedWeek):0)&&used<postedSlots(s,i);
}
const localVacancy=(s,i)=>fundedWardVacancy(s,i);
export function wardApplicationWindow(s,p,prior=null){
 const previous=[prior??p.lawfulApplicationTime,p.outletCapitalTime].filter(x=>x?.week===s.week&&x.day===1).sort((a,b)=>b.start+b.units-a.start-a.units)[0];
 const due=previous?.week===s.week&&previous.day===1?previous:null;
 const start=Math.max(24,due?due.start+due.units:24),units=actionUnits('wardapply'),other=due?.units||0;
 if(start+units>32||timeBudget(['sleep','prepare','eat','shop','work','work','wardapply',other])>UNITS_PER_DAY)return null;
 return {week:s.week,day:1,start,units,ward:p.homeWard,source:'observed funded local cooperative settlement'};
}
const adult=(s,p)=>alive(p)&&s.people[p.id]===p&&p.age>=18&&p.age<65&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!(p.schedule?.fatigue>=8||p.schedule?.awake>=6)&&!isOccupied(p,clockUnits(s));
const local=(s,p)=>p.locationWard??homeWard(s,p);
const wardNotice=(s,p)=>{const i=local(s,p),w=s.wards[i];return w&&localVacancy(s,i)?{ward:i,name:w.name+' textile cooperative',rate:WAGE,week:s.week}:null;};
export function observeWardJob(s,p){const x=wardNotice(s,p);p.knownWardJobs??={};if(x)p.knownWardJobs[x.ward]=x;else delete p.knownWardJobs[local(s,p)];return x;}
export function wardJobsView(s,p){const x=observeWardJob(s,p);return x?'LOCAL COOPERATIVE NOTICE · '+x.name+' · ward '+x.ward+' · '+WAGE+'d/week for full attendance · week '+x.week:'No funded local cooperative vacancy observed.';}
function applyEligible(s,p,i){const n=p.knownWardJobs?.[i];return adult(s,p)&&unappointed(s,p)&&local(s,p)===i&&n?.week===s.week&&n.rate===WAGE&&(!s.appointmentExitAutonomy||currentAppointmentNotice(s,n,{ward:i,rate:WAGE}))&&localVacancy(s,i)&&!(p.wardWorkEarned?.week===s.week&&p.wardWorkEarned.ward!==i);}
function assigned(p,i){return p.wardJob?.ward===i&&noOtherAppointment(p);}
const noOtherAppointment=p=>p.job==null&&p.industryJob==null&&!p.civicJob&&p.transitJob==null;
export const WARD_JOB_COMMANDS=new Set(['wardapply','wardresign','wardwork']);
export function prepareWardJob(s,p,line){
 const [cmd,arg,extra]=line.trim().split(/\s+/),i=Number(arg),now=clockUnits(s),t=timeOf(now);
 if(!adult(s,p)||!WARD_JOB_COMMANDS.has(cmd)||extra!=null)throw Error('Need an available adult for cooperative work');
 if(cmd==='wardapply'){
   if(!/^\d+$/.test(arg??'')||!applyEligible(s,p,i))throw Error('Need a current local funded cooperative vacancy and no standing employment');
   return {action:cmd,ward:i,units:actionUnits(cmd)};
 }
 if(arg!=null||!p.wardJob||!assigned(p,p.wardJob.ward)||local(s,p)!==p.wardJob.ward)throw Error('Need your actual local cooperative appointment');
 if(cmd==='wardresign')return {action:cmd,ward:p.wardJob.ward,units:actionUnits(cmd)};
 const duration=actionUnits('work');
 if(t.weekday>WORK_DAYS_PER_WEEK||t.dayUnit<32||t.dayUnit+duration>64||(p.schedule?.workDayUnits||0)+duration>32)throw Error('Choose an available cooperative weekday shift');
 return {action:'work',firm:wardScheduleKey(p.wardJob.ward),ward:p.wardJob.ward,units:duration};
}
export function finishWardJob(s,p,activity){
 if(!alive(p)||p.locationWard!==activity.ward||p.schedule?.current!==activity)return null;
 if(activity.action==='wardapply'){
   const n=p.knownWardJobs?.[activity.ward];if(p.sick||!unappointed(s,p)||n?.week!==s.week||s.appointmentExitAutonomy&&!currentAppointmentNotice(s,n,{ward:activity.ward,rate:WAGE})||!localVacancy(s,activity.ward))return null;
   const j=p.wardJob={ward:activity.ward,role:'textile operative',since:s.week,earned:0,wage:WAGE};p.wardApplication={week:s.week,unit:clockUnits(s),ward:activity.ward};
   event(s,p.name+' accepted a textile cooperative appointment','ward job application',[p.id],{ward:j.ward,unit:clockUnits(s),rate:WAGE});return j;
 }
 if(activity.action==='wardresign'&&assigned(p,activity.ward)){
   clearEmploymentPointer(p,'ward');p.wardResigned={ward:activity.ward,week:s.week,unit:clockUnits(s)};
   event(s,p.name+' resigned from a textile cooperative','ward job resignation',[p.id],{ward:activity.ward,unit:clockUnits(s)});return p.wardResigned;
 }
}
export function finishWardWork(s,p,activity){
 const i=p.wardJob?.ward;if(i==null||activity.firm!==wardScheduleKey(i)||!assigned(p,i)||p.locationWard!==i||!alive(p)||p.schedule?.current!==activity)return;
 const start=activity.start,until=activity.until,t=timeOf(start);
 if(t.weekday>WORK_DAYS_PER_WEEK||t.dayUnit<32||t.dayUnit+(until-start)>64||until!==clockUnits(s)||until-start!==actionUnits('work'))return;
 const r=p.wardWorkEarned?.week===s.week?p.wardWorkEarned:{week:s.week,ward:i,units:0};if(r.ward!==i)return;
 r.units=Math.min(FULL_WORK_UNITS,r.units+until-start);p.wardWorkEarned=r;recordWardDutyClaim(s,p,i);
}
const eligible=p=>alive(p)&&p.age>=18&&p.age<65&&noOtherAppointment(p);
function chooseWardWorkers(s,i,raw,budget){
 const available=s.people.filter(p=>eligible(p)&&(p.wardJob?.ward===i||!p.rep&&!p.wardJob&&!p.sick&&!(p.restrictedUntil>(s.clock?clockUnits(s):0))&&homeWard(s,p)===i&&local(s,p)===i&&!(p.wardResigned?.week>=s.week-1)&&wardApplicationWindow(s,p)));
 const slots=Math.min(Math.floor(raw),available.length,Math.floor(budget/WAGE));
 return available.slice().sort((a,b)=>Number(b.wardJob?.ward===i)-Number(a.wardJob?.ward===i)||a.id-b.id).slice(0,slots);
}
export function seedWardJobs(s){
 for(const [i,w] of s.wards.entries()){
  const settlement=w.production?.last;if(!settlement)continue;
  for(const p of chooseWardWorkers(s,i,settlement.raw,settlement.aggregateWages))p.wardJob={ward:i,role:'textile operative',since:s.week,earned:0,wage:WAGE};
 }
}
export function wardWorkers(s,i,raw,budget){
 const ward=s.wards[i],previous=s.week-1;
 prepareWardDutyClaims(s,i);
 const former=s.people.filter(p=>alive(p)&&p.wardWorkEarned?.week===previous&&p.wardWorkEarned.ward===i&&p.wardJob?.ward!==i);
 const formerSlots=Math.min(raw,Math.floor(budget/WAGE),former.length);
 const chosen=chooseWardWorkers(s,i,raw-formerSlots,budget-formerSlots*WAGE);
 const selected=new Set(chosen.map(p=>p.id));
 for(const p of s.people)if(p.wardJob?.ward===i&&!selected.has(p.id))clearEmploymentPointer(p,'ward');
 let wage=0;const paid=[],payroll=[];
 for(const p of [...former.slice(0,formerSlots),...chosen]){
  const formerEmployee=p.wardJob?.ward!==i&&former.includes(p);
  if(!formerEmployee&&!p.wardJob){
   p.wardJob={ward:i,role:'textile operative',since:s.week,earned:0,wage:WAGE};
   p.wardApplicationTime=wardApplicationWindow(s,p);
  }
  const explicitAppointment=p.wardApplication?.ward===i&&p.wardJob?.since===p.wardApplication.week;
  const newlyExplicit=explicitAppointment&&p.wardApplication.week===previous;
  const units=p.rep||formerEmployee||newlyExplicit?(p.wardWorkEarned?.week===previous&&p.wardWorkEarned.ward===i?p.wardWorkEarned.units:0):Math.floor(FULL_WORK_UNITS*coarseAttendance(s,p,i));
  const amount=Math.floor(WAGE*Math.min(1,units/FULL_WORK_UNITS));
  if(p.wardJob?.ward===i){p.wardJob.wage=WAGE;p.wardJob.earned+=amount;}
  if(amount>0){payNamedWage(s,ward,p,amount,'named cooperative payroll','cooperative',i);creditWardDutyOrdinaryPayment(s,i,p,amount);if(!p.rep&&!formerEmployee&&!newlyExplicit&&p.lastCommute?.week===s.week)recordDurableActivity(s,p,'work',units,{settlement:'ward:'+i});wage+=amount;paid.push(p.id);payroll.push({person:p.id,amount});}
  if(p.rep||formerEmployee||explicitAppointment)p.lastWardPay={week:s.week,ward:i,amount,units,fullWage:WAGE};
 }
 return {workers:paid,wage,...(chosen.some(p=>p.rep)||former.length?{appointments:chosen.map(p=>p.id),namedPayroll:payroll}:{}),...settleWardDutyClaims(s,i,budget-wage)};
}
const REGIONAL_PORTION_PRICE=4, LOCAL_PORTION_PRICE=3, PORTIONS_PER_LOT=50;
export function initWardFood(s){
  s.importedFoodPortions??=(s.imports||0)*PORTIONS_PER_LOT;
  s.region.foodPortions??=(s.region.stock.food||0)*PORTIONS_PER_LOT;
  return s;
}
export function resetWardFood(s){initWardFood(s);if(beginAggregateRegionalFood(s))return;s.region.foodPortions=400*PORTIONS_PER_LOT;s.region.stock.food=400;}
const namedEarnedWages=(s,p)=>(p.namedWageEvidence?.find(x=>x.week===s.week)?.sources||[]).reduce((n,x)=>n+x.paid,0);
const transitWages=(s,p)=>(p.namedWageEvidence?.find(x=>x.week===s.week)?.sources||[]).filter(x=>x.channel==='omnibus').reduce((n,x)=>n+x.paid,0);
const awaitingTransitWages=(s,p)=>p.transitJob!=null||s.transport?.routes.some(r=>r.formerWageClaims?.some(c=>c.person===p.id&&c.dueWeek<=s.week&&c.amount>c.paid));
const bakeryAt=(s,i)=>s.firms.filter(b=>b.market==='bread'&&!b.closed&&b.ward===s.wards[i].name&&b.loaves>0);
export const settledProvision=(s,p)=>p.wardProvision?.week===s.week;
function localPurchase(s,i,payer,wanted,seller=null){
  let sold=0;
  for(const b of bakeryAt(s,i).filter(b=>!seller||b===seller)){
    const quantity=Math.min(wanted-sold,b.loaves,Math.floor(payer.cash/LOCAL_PORTION_PRICE));
    if(quantity>0){pay(payer,b,quantity*LOCAL_PORTION_PRICE,'household bread');b.loaves-=quantity;sold+=quantity;}
    if(sold===wanted)break;
  }
  return sold;
}
function regionalPurchase(s,payer,wanted,ward){
  initWardFood(s);
  const quote=quoteAggregateRegionalFood(s,payer,wanted,ward);
  const quantity=quote?quote.quantity:Math.min(wanted,s.region.foodPortions,Math.floor(payer.cash/REGIONAL_PORTION_PRICE));
  if(!quantity){if(quote)recordAggregateRegionalFoodSale(s,quote);return 0;}
  const cost=quantity*REGIONAL_PORTION_PRICE;
  const aggregate=isAggregateHouseholdPayer(s,payer,ward);
  if(!aggregate)pay(payer,s.town,cost,'household provision');
  pay(aggregate?payer:s.town,s.region,cost,aggregate?'aggregate food imports':'named food imports');
  if(quote)recordAggregateRegionalFoodSale(s,quote);
  s.region.foodPortions-=quantity;
  s.region.stock.food=Math.ceil(s.region.foodPortions/PORTIONS_PER_LOT);
  s.importedFoodPortions+=quantity;
  // The legacy counter retains whole-lot display semantics; exact history is portions.
  s.imports=Math.floor(s.importedFoodPortions/PORTIONS_PER_LOT);
  return quantity;
}
export function wardFood(s,i,demand) {
  if(!Number.isSafeInteger(demand)||demand<0)throw Error('Invalid provision demand');
  let localNamed=0,localStaple=0,paidStaple=0,localOwnProvision=0,regionalNamed=0,paid=0,unmetNamed=0;const customers=[],ownProvisions=[];
  const residents=s.people.filter(p=>alive(p)&&!p.rep&&homeWard(s,p)===i).sort((a,b)=>a.id-b.id).slice(0,demand);
  if(residents.some(p=>settledProvision(s,p)))throw Error('Ward provision already settled');
  // Proprietors retain a single genuine finished serving for the household
  // before paid sale; only actual local sole owners are eligible.
  const own=new Map();
  for(const p of residents){
    const draw=takeOwnedProvision(s,p,null,null,'core');
    if(draw)own.set(p.id,draw);
  }
  for(const p of residents){
    if(own.has(p.id)){const draw=own.get(p.id);localNamed++;localOwnProvision++;ownProvisions.push({person:p.id,facility:draw.facility,item:draw.item});continue;}
    const kin=directProvisionKin(s,p),prior=p.wardProvision;
    const established=s.lateEstablishedKinSupport===true&&p.age>=65&&prior?.week===s.week-1&&prior.fulfilled&&!prior.lateEstablishedKin&&prior.paid>0&&prior.payer!==p.id?kin.find(q=>q?.id===prior.payer):null;
    const priorSupport=established?{sponsor:established.id,cash:established.cash,wages:namedEarnedWages(s,established),priorWeek:prior.week,priorPaid:prior.paid}:null;
    const sponsor=directProvisionSponsor(s,p)||
      (p.age<18&&p.cash<REGIONAL_PORTION_PRICE?kin.find(q=>{
        // A parent who has already secured their own current provision may
        // voluntarily spend the last small reserve on their local child.
        if(!q||!alive(q)||q.id===s.playerId||q.rep||q.age<18||q.cash<REGIONAL_PORTION_PRICE||
           homeWard(s,q)!==i||q.locationWard!==i||q.wardProvision?.week!==s.week||!q.wardProvision?.fulfilled)return false;
        // A present parent has the child's last actual local provision
        // record. An unmet previous week changes willingness modestly.
        const repeated=p.wardProvision?.week===s.week-1&&p.wardProvision.ward===i&&p.wardProvision.fulfilled===false;
        return emergencyProvisionWilling(q,repeated);
      }):null);
    const extended=!sponsor?extendedProvisionSponsor(s,p,i,REGIONAL_PORTION_PRICE):null;
    const payer=p.age<18?sponsor||extended?.payer||p:p.cash>=4?p:sponsor||p;
    // Each named person is assigned one need slot; promotion and later routines
    // retain this record. A funded local serving replaces the regional need.
    if(settledProvision(s,p))throw Error('Ward provision already settled');
    let joint=null;
    if(s.jointFamilyProvision===true&&p.age<18&&payer===p&&!sponsor&&!extended){
      const hasBread=bakeryAt(s,i).length>0,price=hasBread?LOCAL_PORTION_PRICE:REGIONAL_PORTION_PRICE;
      if(hasBread||stapleAvailability(s,p).length||namedRegionalPortionOffered(s,p,i)){
       const proposal=proposeJointFamilyProvision(s,p,i,price);
       if(proposal)joint=fundJointFamilyProvision(s,p,proposal);
      }
    }
    const bread=localPurchase(s,i,payer,1),staple=bread?null:settleStapleServing(s,i,payer,p,'core');
    const local=bread+(staple?1:0),regional=local?0:regionalPurchase(s,payer,1,i);
    const cost=bread*LOCAL_PORTION_PRICE+(staple?.paid||0)+regional*REGIONAL_PORTION_PRICE;
    const jointFamilySupport=joint?recordJointFamilyProvision(s,p,joint,cost,local?'local':'region'):null;
    localNamed+=local;localStaple+=staple?1:0;paidStaple+=staple?.paid||0;regionalNamed+=regional;paid+=cost;unmetNamed+=1-local-regional;
    p.wardProvision={week:s.week,ward:i,fulfilled:!!(local+regional),source:local?'local':regional?'region':null,payer:payer.id,paid:cost,...(cost&&extended?{familySupport:extended.relation}:{}),...(jointFamilySupport?{jointFamilySupport}:{}),...(staple?{item:staple.item,facility:staple.facility}:{})};
    p.hungry=!p.wardProvision.fulfilled;
    if(p.hungry&&payer===p&&priorSupport&&priorSupport.cash<8)p.wardProvision.awaitingEstablishedKinWage=priorSupport;
    if(p.hungry&&payer===p&&p.age>=18&&p.cash>=LOCAL_PORTION_PRICE&&s.firms.some(b=>b.market==='bread'&&!b.closed&&b.ward===s.wards[i].name))p.wardProvision.awaitingBakedStock={cash:p.cash};
    if(p.hungry&&payer===p&&p.age>=18&&p.cash<REGIONAL_PORTION_PRICE&&awaitingTransitWages(s,p))p.wardProvision.unfundedTransit={cash:p.cash,paidWages:transitWages(s,p)};
    if(cost)customers.push({person:p.id,payer:payer.id,source:p.wardProvision.source,paid:cost,...(extended?{familySupport:extended.relation}:{}),...(jointFamilySupport?{jointFamilySupport}:{}),...(staple?{item:staple.item,facility:staple.facility}:{})});
  }
  const aggregateDemand=demand-residents.length;
  if(s.clock&&s.industry)settleWardElectiveStaples(s,i);
  const localBreadAggregate=localPurchase(s,i,aggregateHouseholdPayer(s,i),aggregateDemand);
  const localStapleAggregate=s.clock&&s.industry?settleExpiringStaples(s,i,aggregateDemand-localBreadAggregate):0;
  const localAggregate=localBreadAggregate+localStapleAggregate;
  const residual=aggregateDemand-localAggregate;
  const regionalAggregate=deferAggregateRegionalFood(s,i,residual)?0:regionalPurchase(s,aggregateHouseholdPayer(s,i),residual,i);
  const unmetAggregate=aggregateDemand-localAggregate-regionalAggregate;
  return {demand,localNamed,localStaple,paidStaple,localOwnProvision,ownProvisions,regionalNamed,localAggregate,localStapleAggregate,paidStapleAggregate:localStapleAggregate*REGIONAL_PORTION_PRICE,regionalAggregate,unmetNamed,unmetAggregate,
    portions:localNamed+regionalNamed+localAggregate+regionalAggregate,namedConsumed:localNamed+regionalNamed,
    paid,customers,aggregateConsumed:localAggregate+regionalAggregate};
}
// After actual named and pooled local provision, the town can fulfill
// its consolidated regional order. Update each provisional ward record with
// the physically delivered share; no new household allocation or cash grant.
export function settlePooledRegionalFood(s){
 const p=beginPooledRegionalFoodOrders(s);if(!p)return;
 for(const order of p.orders){
  const district=s.wards[order.ward].production,flow=district?.last;
  if(flow?.week!==s.week||flow.regionalAggregate!==0||flow.unmetAggregate!==order.wanted)throw Error('Pooled regional food lacks an unsettled ward demand');
  const sold=regionalPurchase(s,aggregateHouseholdPayer(s,order.ward),order.wanted,order.ward);
  flow.regionalAggregate+=sold;flow.unmetAggregate-=sold;flow.portions+=sold;flow.aggregateConsumed+=sold;
  district.provision.regionalAggregate+=sold;district.provision.unmetAggregate-=sold;district.food+=sold;
 }
 closePooledRegionalFoodOrders(s);
}
function recordLateNamedPortion(district,p,source,price,details,payer=p){
 const flow=district.last,key=source==='local'?'localNamed':'regionalNamed';
 flow[key]++;flow.unmetNamed--;flow.portions++;flow.namedConsumed++;flow.paid+=price;
 flow.customers.push({person:p.id,payer:payer.id,source,paid:price,...details});
 district.provision[key]++;district.provision.unmetNamed--;district.food++;district.namedFood++;district.foodPayments+=price;
}
// A bakery makes this week's physical bread after the ward's initial
// market. A resident with a missed funded slot can buy the newly baked loaf
// before the bakery closes its own operating books.
export function settleNewBreadProvision(s,b){
 if(!s.clock||b.market!=='bread'||b.closed||!b.loaves)return;
 const i=s.wards.findIndex(w=>w.name===b.ward),district=s.wards[i]?.production,flow=district?.last;
 if(flow?.week!==s.week)return;
 for(const p of s.people){
  const r=p.wardProvision;
  if(!r?.awaitingBakedStock||r.week!==s.week||r.ward!==i||r.fulfilled||r.payer!==p.id||!alive(p)||p.rep||p.age<18||!p.hungry||p.foodStock>0||p.sick||p.locationWard!==i||homeWard(s,p)!==i||r.awaitingBakedStock.cash<LOCAL_PORTION_PRICE||p.cash<LOCAL_PORTION_PRICE)continue;
  if(flow.unmetNamed<1||flow.customers.some(x=>x.person===p.id))throw Error('New bread purchase has no unsettled named slot');
  if(!localPurchase(s,i,p,1,b))break;
  p.wardProvision={week:s.week,ward:i,fulfilled:true,source:'local',payer:p.id,paid:LOCAL_PORTION_PRICE,newlyBaked:{firm:b.id,cashAtAssessment:r.awaitingBakedStock.cash}};
  p.hungry=false;
  recordLateNamedPortion(district,p,'local',LOCAL_PORTION_PRICE,{newlyBaked:b.id});
 }
}
// Omnibus payroll clears after household settlement. Close a previously
// unfunded named slot with its own newly paid wages, using remaining stock.
export function settleLateTransitProvision(s){
 if(!s.clock)return;
 for(const p of s.people){
  const r=p.wardProvision,a=r?.unfundedTransit,i=r?.ward;
  if(!a||r.week!==s.week||r.fulfilled||r.payer!==p.id||!alive(p)||p.rep||p.age<18||!p.hungry||p.foodStock>0||p.sick||p.locationWard!==i||homeWard(s,p)!==i)continue;
  const earned=transitWages(s,p)-a.paidWages;if(earned<=0)continue;
  // The staple facilities already closed their retail period. A local bread
  // purchase remains available through lawful firm books; imports may clear
  // only in the absence of a currently offered local staple.
  const bread=bakeryAt(s,i).length>0,price=bread?LOCAL_PORTION_PRICE:REGIONAL_PORTION_PRICE;
  if(a.cash>=price||a.cash+earned<price||p.cash<price||!bread&&stapleAvailability(s,p).length)continue;
  const district=s.wards[i].production,flow=district?.last;
  if(flow?.week!==s.week||flow.unmetNamed<1||flow.customers.some(x=>x.person===p.id))throw Error('Late provision has no unsettled named slot');
  const paid=bread?localPurchase(s,i,p,1):regionalPurchase(s,p,1,i);
  if(!paid)continue;
  const source=bread?'local':'region';
  p.wardProvision={week:s.week,ward:i,fulfilled:true,source,payer:p.id,paid:price,lateTransit:{cashAtAssessment:a.cash,wagesPaidAfterAssessment:earned,unit:clockUnits(s)}};
  p.hungry=false;
  // The current weekly hardship observation was provisional; retain all
  // historical observations and the actual earlier civic review.
  if(p.householdNeed){p.householdNeed=p.householdNeed.filter(x=>x.week!==s.week);if(!p.householdNeed.length)delete p.householdNeed;}
  recordLateNamedPortion(district,p,source,price,{lateTransit:true});
 }
}
// An established direct family sponsor can complete an earlier missed
// older relative's purchase if an actual wage makes the existing reserve
// threshold reachable this week. Do not create new supporters or relief.
export function settleLateEstablishedKinProvision(s){
 if(s.lateEstablishedKinSupport!==true||!s.clock)return;
 for(const p of s.people){
  const r=p.wardProvision,a=r?.awaitingEstablishedKinWage,i=r?.ward,q=s.people[a?.sponsor];
  if(!a||r.week!==s.week||a.priorWeek!==s.week-1||a.priorPaid<=0||r.fulfilled||r.payer!==p.id||!alive(p)||p.rep||p.age<65||!p.hungry||p.foodStock>0||p.sick||p.locationWard!==i||homeWard(s,p)!==i||p.cash>=REGIONAL_PORTION_PRICE)continue;
  if(!alive(q)||q.rep||q.age<18||q.sick||q.id===s.playerId||q.hungry||q.wardProvision?.week!==s.week||!q.wardProvision.fulfilled||directProvisionSponsor(s,p)!==q||!((p.partner===q.id&&q.partner===p.id)||(p.children?.includes(q.id)&&q.parents?.includes(p.id)))||p.estrangedFrom?.includes(q.id)||q.estrangedFrom?.includes(p.id))continue;
  if((q.children||[]).map(id=>s.people[id]).some(c=>alive(c)&&c.age<18&&(c.hungry||c.wardProvision?.week!==s.week||!c.wardProvision.fulfilled)))continue;
  const earned=namedEarnedWages(s,q)-a.wages;
  if(a.cash>=8||earned<=0||a.cash+earned<8||q.cash<8)continue;
  const bread=bakeryAt(s,i).length>0,price=bread?LOCAL_PORTION_PRICE:REGIONAL_PORTION_PRICE;
  if(!bread&&stapleAvailability(s,p).length)continue;
  const district=s.wards[i].production,flow=district?.last;
  if(flow?.week!==s.week||flow.unmetNamed<1||flow.customers.some(x=>x.person===p.id))throw Error('Late family provision has no unsettled named slot');
  const paid=bread?localPurchase(s,i,q,1):regionalPurchase(s,q,1,i);if(!paid)continue;
  const source=bread?'local':'region',details={priorWeek:a.priorWeek,priorPaid:a.priorPaid,cashAtAssessment:a.cash,wagesPaidAfterAssessment:earned,unit:clockUnits(s)};
  p.wardProvision={week:s.week,ward:i,fulfilled:true,source,payer:q.id,paid:price,lateEstablishedKin:details};
  p.hungry=false;
  if(p.householdNeed){p.householdNeed=p.householdNeed.filter(x=>x.week!==s.week);if(!p.householdNeed.length)delete p.householdNeed;}
  recordLateNamedPortion(district,p,source,price,{lateEstablishedKin:true},q);
 }
}
export function productionRecord(s,i,flow){
  const w=s.wards[i];w.production??={weeks:0,fibre:0,textiles:0,exported:0,food:0,namedWages:0,namedFood:0,foodPayments:0};const a=w.production;
  a.weeks++;a.fibre+=flow.raw;a.textiles+=flow.produced;a.exported+=flow.exported;a.food+=flow.portions;a.namedWages+=flow.wage;if(flow.earnedDutyPayroll)a.earnedDutyPayroll=(a.earnedDutyPayroll||0)+flow.earnedDutyPayroll;a.namedFood+=flow.namedConsumed;a.foodPayments+=flow.paid;
  a.provision??={demand:0,localNamed:0,regionalNamed:0,localAggregate:0,regionalAggregate:0,unmetNamed:0,unmetAggregate:0};
  if(flow.localStaple!==undefined){a.provision.localStaple??=0;a.provision.paidStaple??=0;}
  if(flow.localOwnProvision!==undefined)a.provision.localOwnProvision??=0;
  if(flow.localStapleAggregate!==undefined){a.provision.localStapleAggregate??=0;a.provision.paidStapleAggregate??=0;}
  for(const key of Object.keys(a.provision))a.provision[key]+=flow[key]||0;
  a.last={week:s.week,...flow};
}
export function productionView(s,i){
  const w=s.wards[i];if(!w)throw Error('Choose ward 0–7');
  const p=w.production;if(!p)return w.name+' · no weekly production settlement yet';
  const f=p.last;
  return [w.name+' · textile co-operative · week '+f.week,
  'Fibre acquired '+f.raw+' lots · textiles produced '+f.produced+' lots · exported '+f.exported+' lots',
  ...(f.domesticLots===undefined?[]:[f.domesticAllotments===undefined?'Local textile replacement '+f.domesticLots+' lots · actual household payment '+f.domesticReceipts+'d':'Local textile replacement '+f.domesticAllotments+' allotments · '+f.domesticLots+' opened lots · '+f.domesticUnitRemainder+' retained allotments · '+f.domesticReceipts+'d paid']),
  'Named wages '+f.wage+'d · aggregate wages '+f.aggregateWages+'d',
  ...(f.earnedDutyPayroll?['Previously earned duty paid '+f.earnedDutyPayroll+'d']:[]),
  ...(w.earnedDuty?.last?.outstanding?['Outstanding earned duty '+w.earnedDuty.last.outstanding+'d']:[]),
  'Named employees: '+f.workers.map(id=>'['+id+'] '+s.people[id]?.name).join(', '),
  'Food portions '+f.portions+' · named provisions '+f.namedConsumed+' · remaining aggregate consumption '+f.aggregateConsumed+' · real household spending '+f.paid+'d',
  ...(f.demand===undefined?[]:['Provision need '+f.demand+' · local '+(f.localNamed+f.localAggregate)+' · imported '+(f.regionalNamed+f.regionalAggregate)+' · unmet '+(f.unmetNamed+f.unmetAggregate)]),
  ...(f.localStaple?['Named local staple servings '+f.localStaple+' · actual payment '+f.paidStaple+'d']:[]),
  ...(f.localOwnProvision?['Household portions retained from own finished stock '+f.localOwnProvision+' · no cash sale']:[]),
  ...(f.localStapleAggregate?['Residual aggregate perishable servings '+f.localStapleAggregate+' · actual payment '+f.paidStapleAggregate+'d']:[]),
  'Named customers: '+f.customers.map(c=>s.people[c.person]?.name).join(', ')].join('\n');
}
