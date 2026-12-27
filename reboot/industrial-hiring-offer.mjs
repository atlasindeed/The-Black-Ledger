// Shared funded wage offer: local controlling owner posts ordinary terms;
// only a real applicant accepting a still-funded notice receives a contract.
import {industryPolicy} from './industry-definitions.mjs';
import {industryPayrollRate} from './industrial-wage-claims.mjs';
import {facilityWard} from './information.mjs';
import {contractedWage,wageOfferBudget,recordAgreedWage} from './wage-contract.mjs';
import {actionUnits,clockUnits,forced,isOccupied,timeOf,budget,UNITS_PER_DAY} from './action-time.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
import {commodityMarketNotice} from './commodity-market.mjs';
import {stageFacilities} from './establishment-priors.mjs';
import {industryTransferPrice,PROCESSOR_RAW_PER_WORKER} from './industry-production-terms.mjs';
import {WARD_DUTY_RATE} from './ward-duty-claims.mjs';
import {homeWard,wardRoundTripUnits,travelPlan} from './mobility.mjs';
import {budget as proprietorBudget} from './business-judgment.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const valid=n=>Number.isSafeInteger(n)&&n>=0;
const trading=k=>k==='goods'||k==='staple wholesale dispatch'||k.startsWith('household staple ')||k==='ordinary external goods'||k==='ordinary paid local cartage';
function chain(s,f){const c=s.industry?.chains.find(c=>c.id===f?.chain&&c.facilities.includes(f?.id));return c&&(!c.directSource||s.ordinaryIndustrialInputWageOffers===true)&&f&&!f.outside&&!f.closed&&!f.construction&&!f.outlet&&!f.workshop&&!f.corporate&&!f.corporateCustody&&industryPolicy(f).local&&industryPayrollRate(c)===industryPolicy(f).rate?c:null;}
export function industrialOfferBudget(s,f,rate){
 const c=chain(s,f);if(!c||!f.statement||![s.week,s.week-1].includes(f.statement.week)||!valid(rate)||rate<=industryPolicy(f).rate||f.workers.length>=f.capacityWorkers||s.industry.forwardOrders?.some(o=>o.status==='reserved'&&(o.worker!=null&&o.processor===f.id||o.carrier===f.id)))return null;
 const st=f.statement,receipts=Object.entries(st.received).filter(([k])=>trading(k)||s.ordinaryIndustrialInputWageOffers===true&&k==='local business inputs').reduce((n,[,x])=>n+x,0);
 const costs=Object.entries(st.spent).filter(([k])=>k!=='industrial payroll'&&!k.includes('dividend')).reduce((n,[,x])=>n+x,0);
 if(st.opening+Object.values(st.received).reduce((a,b)=>a+b,0)-Object.values(st.spent).reduce((a,b)=>a+b,0)!==st.closing)return null;
 const base=industryPolicy(f).rate,existing=f.workers.reduce((n,id)=>n+contractedWage(f,id,s.week+2,base),0),planned=existing+rate,claims=(f.formerWageClaims||[]).reduce((n,x)=>n+Math.max(0,x.amount-x.paid),0);
 const ordinary=wageOfferBudget({receipts,reserve:planned,cash:f.cash,unpaidClaims:claims,otherCosts:costs,plannedPayroll:planned});
 if(ordinary.affordable)return ordinary;
 const startup=industrialStartupEvidence(s,f,rate);
 return startup?{...ordinary,affordable:true,basis:'reserve-funded startup',startup}:ordinary;
}
// The source owner knows its own stock and paid orders; public shortage
// notices cover the remaining local market. A funded opening is not a
// reason to hire when existing land, stock and staff already cover demand.
export function industrialSourceHiringEvidence(s,f,rate){
 const c=chain(s,f);if(!c?.directSource||s.ordinaryIndustrialInputWageOffers!==true)return null;
 const item=c.main,ward=facilityWard(f),week=f.statement?.week;
 const rows=(s.industry.journal||[]).filter(r=>r.chain===c.id&&r.supplier===f.id&&r.kind==='local business input'&&r.item===item&&r.week===week&&r.amount>0&&r.qty>0);
 if(!rows.length)return null;
 const ownSold=rows.reduce((n,r)=>n+r.qty,0),paid=rows.reduce((n,r)=>n+r.amount,0);
 if(paid!==(f.statement.received['local business inputs']||0))return null;
 const local=commodityMarketNotice(s,'ward:'+ward,item),region=commodityMarketNotice(s,'region',item,ward);
 const shortage=Math.max(local?.stockShortage||0,region?.stockShortage||0);
 const demand=ownSold+shortage,stock=f.stock[item]||0,land=c.directSource.landCapacity,perWorker=c.directSource.lotsPerPaidWorker;
 const existing=Math.min(land,f.capacity,f.workers.length*perWorker),added=Math.min(land,f.capacity,(f.workers.length+1)*perWorker);
 const marginal=Math.min(added-existing,Math.max(0,demand-stock-existing));
 const price=Math.min(...rows.map(r=>r.price));
 if(!(shortage>0&&marginal>0&&marginal*price>=rate))return null;
 return {week,noticeWeek:s.week-1,item,ward,ownSold,paid,shortage,stock,existing,added,marginal,price,incrementalReceipts:marginal*price};
}
// Startup is a separate, bounded risk decision, not an invented trading receipt.
// Existing actual wages and physical purchases still settle on their normal clocks.
function startupStage(s,f,c=chain(s,f)){
 if(!c?.network||c.directSource||c.sourceOutside||c.processorRecipe||c.transportPolicy||!f||f.closed)return null;
 if(stageFacilities(s,c,'carrier').includes(f))return 'carrier';
 if(!c.localRetail&&stageFacilities(s,c,'processor').includes(f))return 'processor';
 return null;
}
export function industrialStartupEvidence(s,f,rate){
 if(s.ordinaryIndustrialStartupOffers!==true||!Number.isSafeInteger(rate)||rate<1)return null;
 const c=chain(s,f),stage=startupStage(s,f,c);if(!stage||f.workers.length||f.startupTrial||f.formerWageClaims?.some(r=>r.amount>r.paid))return null;
 const carrier=stage==='carrier',item=carrier?c.raw:c.main;
 const q=(carrier?s.industry.ordinaryInputDemandNotices:s.industry.ordinaryDemandNotices)?.[c.id];if(!q||q.week!==s.week||q.item!==item||q.unfilled<1||q.price<=0)return null;
 const peers=stageFacilities(s,c,stage),reserved=peers.filter(x=>x!==f).reduce((n,x)=>{
  const o=x.industrialHiringOffer,t=x.startupTrial;
  return n+(o?.status==='posted'&&o.expiresWeek>=s.week&&o.budget?.startup?o.budget.startup.lots:0)+(t&&t.acceptedWeek+2>=s.week?t.lots:0);
 },0);
 const remaining=Math.max(0,q.unfilled-reserved),suppliers=stageFacilities(s,c,carrier?'source':'carrier').filter(x=>!x.closed&&(carrier||facilityWard(x)===facilityWard(f))),available=suppliers.reduce((n,x)=>n+(x.stock[c.raw]||0),0);
 const room=f.capacity-Object.values(f.stock).reduce((n,v)=>n+v,0);
 const lots=carrier?Math.min(12,remaining,room,available):Math.min(PROCESSOR_RAW_PER_WORKER,f.networkPrimaryLimit??c.limit,remaining,room,available+(f.stock[c.raw]||0),Math.max(0,c.limit-(s.region.stock[c.main]||0)-peers.reduce((n,x)=>n+(x.stock[c.main]||0),0)));
 const input=industryTransferPrice(carrier?'source':'carrier'),cost=lots*input,proceeds=lots*q.price,commitment=3*(rate+cost);
 if(lots<=0||proceeds-cost<rate||f.cash<commitment||(!carrier&&s.region.cash<lots*industryTransferPrice('processor')))return null;
 return {stage,week:q.week,item:q.item,recordedFunded:q.funded,recordedFilled:q.filled,marketShortage:q.unfilled,competingCommitments:reserved,lots,raw:c.raw,available,inputPrice:input,conservativePrice:q.price,conservativeReceipts:proceeds,materialBudget:cost,fullWeekWage:rate,reserveWeeks:3,capitalAtRisk:commitment};
}
function authority(s,p,f){return alive(p)&&s.people[p.id]===p&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&f?.owner===p.id&&f.shares?.[p.id]>0&&p.locationWard===facilityWard(f);}
export function currentIndustrialHiringOffer(s,f){
 const a=f?.industrialHiringOffer;
 if(s.ordinaryIndustrialWageOffers!==true||!a||a.status!=='posted'||a.postedWeek>s.week||a.expiresWeek<s.week||a.owner!==f.owner||!alive(s.people[a.owner])||!(f.shares?.[a.owner]>0)||!industrialOfferBudget(s,f,a.rate)?.affordable)return null;
 return a;
}
export function industrialNoticeRate(s,f){return currentIndustrialHiringOffer(s,f)?.rate??industryPolicy(f).rate;}
export function industrialPlannedPayroll(s,f,rate=industrialNoticeRate(s,f)){return f.workers.reduce((n,id)=>n+contractedWage(f,id,s.week+2,industryPolicy(f).rate),rate);}
export function prepareIndustrialHiringOffer(s,p,line){
 const [action,id,rate,extra]=line.trim().split(/\s+/),f=s.industry?.facilities[Number(id)],n=Number(rate);
 if(s.ordinaryIndustrialWageOffers!==true||action!=='postindustrialwage'||!/^\d+$/.test(id??'')||!/^\d+$/.test(rate??'')||extra||!authority(s,p,f)||forced({...p,schedule:p.schedule?{...p.schedule}:undefined})||isOccupied(p,clockUnits(s))||currentIndustrialHiringOffer(s,f)||!industrialOfferBudget(s,f,n)?.affordable)throw Error('Need actual local controlling owner, a funded vacancy and genuine trading receipts supporting the offered wage.');
 return {action,facility:f.id,rate:n,owner:p.id,ward:facilityWard(f),week:s.week,units:actionUnits(action)};
}
export function finishIndustrialHiringOffer(s,p,a){
 const now=clockUnits(s),f=s.industry?.facilities[a.facility],b=industrialOfferBudget(s,f,a.rate);
 if(!authority(s,p,f)||p.schedule?.current!==a||a.action!=='postindustrialwage'||a.until!==now||a.until-a.start!==actionUnits(a)||a.week!==s.week||a.owner!==p.id||a.ward!==p.locationWard||currentIndustrialHiringOffer(s,f)||!b?.affordable)return null;
 const hiringEvidence=a.sourceHiringEvidence?industrialSourceHiringEvidence(s,f,a.rate):null;if(a.sourceHiringEvidence&&!hiringEvidence)return null;
 const offer={id:f.id+':'+now,owner:p.id,facility:f.id,ward:a.ward,rate:a.rate,postedWeek:s.week,postedUnit:now,expiresWeek:s.week+1,budget:b,...(hiringEvidence?{hiringEvidence}:{}),status:'posted'};
 f.industrialHiringOffer=offer;p.lastIndustrialHiringOffer={...offer};event(s,p.name+' posted funded industrial wage terms','industrial wage offer',[p.id],offer);return offer;
}
export function acceptIndustrialHiringOffer(s,p,f,notice){
 const a=currentIndustrialHiringOffer(s,f);
 if(!a||notice.offerId!==a.id||notice.rate!==a.rate||f.wageContracts?.[p.id]?.terms.some(t=>t.approvedWeek===s.week))return null;
 const budget=industrialOfferBudget(s,f,a.rate);if(!budget?.affordable)return null;
 const proposal={worker:p.id,rate:a.rate,offerId:a.id,owner:a.owner,postedWeek:a.postedWeek,acceptedWeek:s.week,ward:a.ward};
 const terms=recordAgreedWage(f,p.id,{fullWeek:a.rate,approvedWeek:s.week,unit:clockUnits(s),owner:a.owner,effectiveSettlementWeek:s.week+2,budget,proposal});
 if(budget.startup)f.startupTrial={...budget.startup,owner:a.owner,worker:p.id,offerId:a.id,acceptedWeek:s.week,acceptedUnit:clockUnits(s),openingCash:f.cash};
 a.status='accepted';a.worker=p.id;a.acceptedWeek=s.week;a.acceptedUnit=clockUnits(s);a.terms=structuredClone(terms);
 event(s,p.name+' accepted posted industrial wage terms','industrial wage agreement',[p.id,a.owner],{facility:f.id,offerId:a.id,rate:a.rate,effectiveSettlementWeek:terms.effectiveSettlementWeek,budget});return terms;
}
function startupReviewJourney(s,p,t){
 if(s.ordinaryIndustrialStartupOffers!==true)return null;
 const now=clockUnits(s),home=homeWard(s,p);
 let j=p.startupReviewJourney;
 if(j){
  if(p.locationWard===j.home&&j.phase==='returning'){
   p.lastStartupReview={...j,ended:now,location:p.locationWard};delete p.startupReviewJourney;return null;
  }
  // A stale or interrupted review cannot gain a new remote offer.
  if(j.week!==s.week||t.weekday!==6)j.phase='returning';
  if(t.weekday!==6||t.dayUnit>=68)return null;
  if(j.phase==='outbound'&&p.locationWard===j.ward){
   j.phase='returning';
   const f=s.industry.facilities[j.facility],base=industryPolicy(f).rate+1,rate=Math.max(base,WARD_DUTY_RATE+1);
   if(authority(s,p,f)&&!currentIndustrialHiringOffer(s,f)&&industrialStartupEvidence(s,f,rate)){
    try{const a=prepareIndustrialHiringOffer(s,p,'postindustrialwage '+f.id+' '+rate);j.reviewedAt=now;j.posting=true;return a;}catch{}
   }
   j.reviewedAt=now;j.posting=false;
  }
  const dest=j.phase==='returning'?j.home:j.ward;
  return p.locationWard===dest?null:travelPlan(s,p,dest,'walk');
 }
 if(t.weekday!==6||t.dayUnit<32||t.dayUnit>40||p.locationWard!==home||p.lastStartupReview?.week>=s.week-3)return null;
 // Before travelling, the proprietor knows their own holding and budget only,
 // not the distant market's detailed ledger. A local market observation occurs
 // after real arrival, even if it turns out there is no viable offer.
 const candidates=s.industry.facilities.filter(f=>{
  const c=chain(s,f);return startupStage(s,f,c)&&f.owner===p.id&&f.shares?.[p.id]>0&&!f.workers.length&&!f.startupTrial&&!f.closed&&f.cash>=3*(industryPolicy(f).rate+1)&&facilityWard(f)!==home;
 }).map(f=>({f,ward:facilityWard(f),trip:wardRoundTripUnits(home,facilityWard(f))})).filter(x=>Number.isFinite(x.trip)&&t.dayUnit+x.trip+actionUnits('postindustrialwage')<=64&&budget(['sleep','eat','prepare','shop',x.trip,actionUnits('postindustrialwage')])<=UNITS_PER_DAY).sort((a,b)=>a.trip-b.trip||a.f.id-b.f.id);
 const x=candidates[0];if(!x)return null;
 p.startupReviewJourney={week:s.week,start:now,home,ward:x.ward,facility:x.f.id,phase:'outbound',plannedTravel:x.trip};
 return travelPlan(s,p,x.ward,'walk');
}
export function chooseStartupOwnerAction(s,p){
 if(s.ordinaryIndustrialStartupOffers!==true||!alive(p)||p.id===s.playerId||p.sick||forced({...p,schedule:p.schedule?{...p.schedule}:undefined})||isOccupied(p,clockUnits(s)))return null;
 const t=timeOf(clockUnits(s)),d=disposition(p);
 if(p.startupReviewJourney)return startupReviewJourney(s,p,t);
 if(t.weekday!==6||t.dayUnit<32||t.dayUnit>48||d.traits.sloth>=.8||proprietorBudget(s,p).risk<.35)return null;
 for(const f of s.industry.facilities){
  if(!authority(s,p,f)||currentIndustrialHiringOffer(s,f))continue;
  const rate=Math.max(industryPolicy(f).rate+1,WARD_DUTY_RATE+1);
  if(industrialStartupEvidence(s,f,rate))return prepareIndustrialHiringOffer(s,p,'postindustrialwage '+f.id+' '+rate);
 }
 return startupReviewJourney(s,p,t);
}
export function chooseIndustrialHiringOffer(s,p){
 if(s.ordinaryIndustrialWageOffers!==true||!alive(p)||p.id===s.playerId||p.sick||forced({...p,schedule:p.schedule?{...p.schedule}:undefined})||isOccupied(p,clockUnits(s)))return null;
 const t=timeOf(clockUnits(s));const d=disposition(p);
 const startup=chooseStartupOwnerAction(s,p);if(startup||p.startupReviewJourney)return startup;
 if(t.weekday!==6||t.dayUnit<32||t.dayUnit>48||!(d.virtue==='diligence'||d.traits.greed>.35))return null;
 for(const f of s.industry.facilities){if(!authority(s,p,f)||currentIndustrialHiringOffer(s,f))continue;const rate=industryPolicy(f).rate+1,offerBudget=industrialOfferBudget(s,f,rate);if(!offerBudget?.affordable||offerBudget.startup)continue;const c=chain(s,f),sourceEvidence=c?.directSource?industrialSourceHiringEvidence(s,f,rate):null;if(c?.directSource&&!sourceEvidence)continue;const a=prepareIndustrialHiringOffer(s,p,'postindustrialwage '+f.id+' '+rate);return sourceEvidence?{...a,sourceHiringEvidence:sourceEvidence}:a;}
 return null;
}
