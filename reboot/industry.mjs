import {retailPremiseOffers,claimRetailPremise,releaseRetailPremise,payRetailRent,retailLeaseQuote} from './retail-premises.mjs';
import {chooseAssortmentOffer,recordAssortmentPeriod} from './storefront-assortment.mjs';
import {openingEstablishmentSizes,allocateCapacity,stageFacilities,openingMarket,rankNetworkSuppliers} from './establishment-priors.mjs';
import {currentIndustrialHiringOffer,industrialNoticeRate,industrialPlannedPayroll,acceptIndustrialHiringOffer} from './industrial-hiring-offer.mjs';
import {closeWageContract} from './wage-contract.mjs';
import {aggregateHouseholdPayer} from './ward-household-wallet.mjs';
import {openingFamilyComponents,chooseOpeningFamilyOwners,chooseOpeningWorkerFamily,familyOpeningCandidates} from './opening-family-roles.mjs';
import {qualityByBase,chooseWorkmanship,recordWorkmanshipChoice} from './maker-quality.mjs';
import {inventoryReserveQuote,recordInventoryReserve} from './ordinary-inventory-reserve.mjs';
import {industrialActualWage,industryPayrollRate,industrialWageForUnits,closedIndustrialWork,settleIndustrialFormerClaims} from './industrial-wage-claims.mjs';
import {planRecipeInputs,consumeRecipeSupplement} from './multi-input-production.mjs';
import {ownerInputAttendance} from './owner-input-attendance.mjs';
import {beneficialTitleAccount,heldRepresentative} from './title-holder.mjs';
import {remoteCoreSponsor} from './provision-sponsorship.mjs';
import {recordPaidToolWork} from './ordinary-tool.mjs';
import {eligibleRepairOrders,performDurableRepair} from './durable-repair.mjs';
import {durableUseDue,recordDurableActivity} from './durable-use.mjs';
import {durableReplacementDue} from './durable-lifecycle.mjs';
import {householdWorkshop, workshopWard, workshopInputDemand, operate, offers, order, failedVisit, publishOrders} from './workshops.mjs';
import {entryMeter} from './entry-meter.mjs';
import {ordinarySupplierAsk} from './seller-commodity-ask.mjs';
import {commodityQuote,commodityMarketNotice,tradeCommodity} from './commodity-market.mjs';
import {sourceLandCapacity} from './source-land.mjs';
import {budget as householdBusinessBudget,ordinaryInvestmentPreference} from './business-judgment.mjs';
import {ordinaryOpportunityEnabled,ordinaryCoarseCandidate,ordinaryTitleAvailable} from './ordinary-opportunity.mjs';
import {recordAppointmentAssessment} from './appointment-autonomy.mjs';
import {inputs} from './commerce.mjs';
import {planProcessorPrimary} from './processor-output-plan.mjs';
import {PROCESSOR_RAW_PER_WORKER,PROCESSOR_PRIMARY_LIMIT,PROCESSOR_SECONDARY_LIMIT,STAPLE_RETAIL_PRICE,STAPLE_WHOLESALE_PRICE,industryTransferPrice} from './industry-production-terms.mjs';
import {publishedProvisionSearchCount} from './provision-demand.mjs';
import {payNamedWage,payNamedDividend} from './named-income.mjs';
import {controlled,consume,customersFor} from './consumption.mjs';
import {compileIndustryCatalog,industryPolicy,demandDefinition,industryStage,sourceProvisionDefinition} from './industry-definitions.mjs';
import {attachRosterEmployment,clearEmploymentPointer,releaseIndustryJob,implicitRecruitmentAllowed} from './employment.mjs';
export {releaseIndustryJob} from './employment.mjs';
import {settleExternalDispatch} from './ordinary-external.mjs';
import {settleFreight} from './ordinary-freight.mjs';
import {settleRootForward,readyForwardOrder,dispatchForwardOrder,markForwardArrival,uncommittedFinished} from './forward-orders.mjs';
import {WORK_DAYS_PER_WEEK,actionUnits,budget,UNITS_PER_DAY,clockUnits,forced,isOccupied} from './action-time.mjs';
import {coarseAttendance,coarseCommutePlan,homeWard,workWard,wardRoundTripUnits,travelPlan,travelStep} from './mobility.mjs';
// Representative fictional industries. Units are invented gameplay lots; conversion
// is an abstract change of inventory category, never a real manufacturing method.
import { pay,trade,receiptsWithoutCapital,lawfulStandaloneFirm } from './market.mjs';
import {FOOTWEAR,footwearState,fittedFootwear,purchaseDurable,ownedPossessions,durablePurchaseSpace} from './possessions.mjs';
import {wardrobeDesign,wardrobeProducts,footwearDesigns,wardrobeStock,footwearStock,batchProducts} from './wardrobe.mjs';
import {disposition} from './disposition.mjs';
import {ownerFacilityActivityText} from './facility-activity.mjs';
import { postedQuote, knowsOffer, facilityWard } from './information.mjs';
import { Rng } from './vendor/rng.mjs';
import {event} from "./actor-records.mjs";
import {fundedWardVacancy,wardApplicationWindow} from './ward-production.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const capable=p=>alive(p)&&p.age>=18&&p.age<65&&!p.sick&&p.job==null;

const workerOk=(s,p,id)=>!!p&&(capable(p)||(s.industry.facilities[id].outside&&p.departed===-1&&p.age<65))&&p.industryJob===id;
const lawfulLocal=f=>!!f&&!f.outside&&industryPolicy(f).local;
const lawfulRate=f=>industryPolicy(f).rate;
function industryWorkerPool(s,f,workAccess=false){
  const owned=new Set(s.firms.filter(b=>!b.corporateCustody).map(b=>b.owner));
  return s.people.filter(p=>!(s.industrialEarnedExit===true&&f.formerWageClaims?.some(x=>x.person===p.id&&x.earnedWeek>=s.week-1))).filter(p=>workAccess&&lawfulLocal(f)&&ordinaryOpportunityEnabled(s)?ordinaryCoarseCandidate(s,p,{owner:f.owner,funded:f.cash>=lawfulRate(f)}):(f.outside?p.departed===-1&&p.age<65:capable(p))&&p.id!==s.playerId&&p.id!==f.owner&&p.industryJob==null&&!p.civicJob&&p.transitJob==null&&!p.rep&&p.id>=66&&!owned.has(p.id)&&implicitRecruitmentAllowed(s,p));
}
function staffing(s,f,preferred=[],workAccess=false,openingPreference=null){
  f.workers=f.workers.filter(id=>workerOk(s,s.people[id],f.id));
  if(f.workers.length>=f.capacityWorkers)return;
  const selected=new Set(f.workers),pool=industryWorkerPool(s,f,workAccess);
  const rng=new Rng((s.seed^Math.imul(f.id+1,0x9e3779b1))>>>0);
  let candidates=openingPreference?familyOpeningCandidates(pool,openingPreference,rng):[...pool.filter(p=>preferred.includes(p.id)),...rng.shuffle(pool.filter(p=>!preferred.includes(p.id)))];
  if(workAccess){
    const ward=facilityWard(f);
    candidates=candidates.map(p=>({p,days:coarseCommutePlan(s,p,ward)?.record.days||0})).filter(x=>x.days>0)
      .sort((a,b)=>b.days-a.days||(a.p.homeWard===ward?0:1)-(b.p.homeWard===ward?0:1)).map(x=>x.p);
  }
  for(const p of candidates){if(f.workers.length>=f.capacityWorkers)break;if(selected.has(p.id))continue;attachRosterEmployment(p,'industry',f);selected.add(p.id);}
}
// Lawful vacancies are filled before the weekly commuter reservation. A
// stranded worker is released after two real consecutive missed commutes,
// never merely because the employer had an unfunded payroll.
// Public wage notices disclose only a funded opening and advertised weekly rate.
// A transfer is atomic: the old role is retained if the advertised post is gone.
const lawfulOpening=(s,f)=>lawfulLocal(f)&&!f.closed&&f.workers.length<f.capacityWorkers&&f.cash>=industrialPlannedPayroll(s,f);
export function lawfulJobNotice(s,f){const a=currentIndustrialHiringOffer(s,f);return lawfulOpening(s,f)?{facility:f.id,name:f.name,ward:facilityWard(f),rate:industrialNoticeRate(s,f),week:s.week,...(a?{offerId:a.id}:{})}:null;}
export function observeLawfulJobs(s,p){
 const here=p.locationWard??p.homeWard;
 const known=p.knownLawfulJobs??={};
 for(const f of s.industry.facilities.filter(f=>lawfulLocal(f)&&facilityWard(f)===here)){
  const q=lawfulJobNotice(s,f);if(q)known[f.id]=q;
  else delete known[f.id];
 }
 return Object.values(known);
}
export function lawfulJobsView(s,p){
 const rows=observeLawfulJobs(s,p);
 return ['PUBLIC WAGE NOTICES · last observed',...rows.map(x=>`[${x.facility}] ${x.name} · ${x.rate}d/week full attendance · ward ${x.ward} · week ${x.week}`),...(rows.length?[]:['No observed funded vacancies.'])].join('\n');
}
const freeForLawful=(s,p,f)=>capable(p)&&!p.civicJob&&p.transitJob==null&&p.id!==f.owner&&
 (p.industryJob==null||lawfulLocal(s.industry.facilities[p.industryJob]))&&(ordinaryOpportunityEnabled(s)?ordinaryTitleAvailable(s,p):!s.firms.some(b=>heldRepresentative(b,p)));
export function lawfulJobEligible(s,p,f){return !!f&&freeForLawful(s,p,f)&&p.industryJob!==f.id&&!(s.ordinaryIndustrialWageOffers===true&&f.formerWageClaims?.some(x=>x.person===p.id&&x.earnedWeek>=s.week-1))&&lawfulOpening(s,f)&&(p.locationWard??p.homeWard)===facilityWard(f);}
export function applyLawfulJob(s,p,f){
 const notice=p.knownLawfulJobs?.[f?.id],here=p.locationWard??p.homeWard,offer=currentIndustrialHiringOffer(s,f);
 if(!f||!notice||notice.ward!==here||notice.week!==s.week||notice.rate!==industrialNoticeRate(s,f)||notice.offerId!==offer?.id||offer&&f.wageContracts?.[p.id]?.terms.some(t=>t.approvedWeek===s.week)||
 !freeForLawful(s,p,f)||p.industryJob===f.id||s.ordinaryIndustrialWageOffers===true&&f.formerWageClaims?.some(x=>x.person===p.id&&x.earnedWeek>=s.week-1)||!lawfulOpening(s,f))throw Error('Need a current local funded wage notice and eligible worker');
 const from=p.industryJob??null,old=from==null?null:s.industry.facilities[from],miss=old?.missedCommutes?.[p.id],last=p.lastCommute;
 // A voluntary transfer can coincide with an already-recorded second
 // genuine missed commute. Record the vacated old post, not a fictitious
 // compulsory dismissal, before clearing its actual attendance records.
 if(!p.rep&&old&&last?.week===s.week-1&&last.work===facilityWard(old)&&last.days===0&&miss?.week===s.week-2&&miss.count>=1)event(s,p.name+' vacated an unreachable industrial post by accepting another lawful job','industrial vacancy',[p.id,old.owner],{facility:old.id,reason:'voluntary transfer after two recorded missed commutes',missedWeeks:[miss.week,last.week]});
 if(offer&&!acceptIndustrialHiringOffer(s,p,f,notice))throw Error('The posted funded wage offer changed');
 releaseIndustryJob(s,p);attachRosterEmployment(p,'industry',f);
 event(s,p.name+' took a lawful wage post at '+f.name,'lawful wage application',[p.id,f.owner],{facility:f.id,from,rate:notice.rate});
 return f;
}
export function resignLawfulJob(s,p){
 const f=s.industry.facilities[p.industryJob];if(!f||!lawfulLocal(f))throw Error('No lawful industrial post');
 releaseIndustryJob(s,p);
 event(s,p.name+' resigned from '+f.name,'lawful wage resignation',[p.id,f.owner],{facility:f.id});
}
function voluntaryLocalApplications(s){
 for(const p of s.people){
  if(!alive(p)||p.rep||p.id===s.playerId||p.industryJob==null)continue;
  const from=s.industry.facilities[p.industryJob],payRecord=p.lastLawfulPay;
  if(!from||!lawfulLocal(from)||payRecord?.week!==s.week-1||payRecord.facility!==from.id){if(p.lawfulDistress) p.lawfulDistress=0;if(p.lawfulUnpaidWeeks) p.lawfulUnpaidWeeks=0;continue;}
  if(payRecord.amount===0)p.lawfulUnpaidWeeks=(p.lawfulUnpaidWeeks||0)+1;else if(p.lawfulUnpaidWeeks)p.lawfulUnpaidWeeks=0;
  const family=[p,...[p.partner,...p.children||[]].filter(id=>id!=null).map(id=>s.people[id]).filter(q=>alive(q)&&q.homeWard===p.homeWard&&(q.age<18||q.id===p.partner))];
  const distress=family.some(q=>q.wardProvision?.week===s.week-1&&!q.wardProvision.fulfilled);
  p.lawfulDistress=distress?(p.lawfulDistress||0)+1:0;
  if(p.lawfulDistress<2||p.locationWard!==p.homeWard)continue;
  // Same one-hour application and a full local workday fit the actual Monday budget.
  const units=actionUnits('lawfulapply');
  if(budget(['sleep','work','work','eat','prepare','shop',units])>UNITS_PER_DAY)continue;
  const known=observeLawfulJobs(s,p),net=payRecord.amount-(p.lastCommute?.week===s.week-1?p.lastCommute.paid:0);
  const choice=known.filter(n=>n.week===s.week&&n.ward===p.homeWard&&n.rate>net&&n.facility!==from.id&&!n.offerId)
   .sort((a,b)=>b.rate-a.rate||a.facility-b.facility).find(n=>freeForLawful(s,p,s.industry.facilities[n.facility]));
  if(!choice){
   // A worker can leave an actually unpaid appointment, not a fictitious
   // guaranteed successor job. Only a current local funded notice is a reason.
   const resign={week:s.week,day:1,start:24,units:actionUnits('lawfulresign'),ward:p.homeWard};
   if((p.lawfulUnpaidWeeks||0)>=2&&fundedWardVacancy(s,p.homeWard,{settlement:true})&&wardApplicationWindow(s,p,resign)){
    const missed=p.lawfulUnpaidWeeks;resignLawfulJob(s,p);p.lawfulApplicationTime=resign;p.lawfulDistress=0;p.lawfulUnpaidWeeks=0;
    event(s,p.name+' left an unpaid industrial appointment after observing a local cooperative notice','unpaid industrial departure',[p.id,from.owner],{facility:from.id,unpaidWeeks:missed,ward:p.homeWard,time:resign});
   }
   continue;
  }
  applyLawfulJob(s,p,s.industry.facilities[choice.facility]);p.lawfulApplicationTime={week:s.week,day:1,start:24,units,ward:p.homeWard};p.lawfulDistress=0;
 }
}
export function prepareLawfulIndustry(s){
 voluntaryLocalApplications(s);
 fundCoarseOutletPayroll(s);
 for(const f of s.industry?.facilities||[]){
  if(!lawfulLocal(f))continue;
  if(f.closed){for(const id of f.workers){const p=s.people[id];closeWageContract(f,id,s.week);clearEmploymentPointer(p,'industry',f.id);}f.workers=[];delete f.missedCommutes;continue;}
  const ward=facilityWard(f);
  const keep=[];
  for(const id of f.workers){
   const p=s.people[id];
   if(!workerOk(s,p,f.id)){closeWageContract(f,id,s.week);clearEmploymentPointer(p,'industry',f.id);if(f.missedCommutes)delete f.missedCommutes[id];continue;}
   if(!p.rep&&p.lastCommute?.week===s.week-1&&p.lastCommute.work===ward){
    const previous=f.missedCommutes?.[id];
    if(p.lastCommute.days===0){f.missedCommutes??={};const count=previous?.week===s.week-1?previous.count:previous?.week===s.week-2?previous.count+1:1;f.missedCommutes[id]={week:s.week-1,count};
     if(count>=2){closeWageContract(f,id,s.week);clearEmploymentPointer(p,'industry',f.id);delete f.missedCommutes[id];event(s,p.name+' left an unreachable industrial post','industrial vacancy',[p.id,f.owner],{facility:f.id,reason:'two recorded missed commutes'});continue;}
    }else if(f.missedCommutes)delete f.missedCommutes[id];
   }
   keep.push(id);
  }
  f.workers=keep;for(const id of Object.keys(f.missedCommutes||{}))if(!keep.includes(Number(id)))delete f.missedCommutes[id];
  if(!f.workshop&&f.cash>=lawfulRate(f)&&!currentIndustrialHiringOffer(s,f))staffing(s,f,[],true);
 }
}
export function lawfulIndustryPaid(s,p){const f=p.industryJob==null?null:s.industry?.facilities[p.industryJob];return !!f&&lawfulLocal(f)&&f.weeklyWeek===s.week&&!!f.weekly?.includes(p.id);}
export function initIndustry(s,extraIndustries=[]){
  if(s.industry)return s;
  const catalog=compileIndustryCatalog(extraIndustries);
  s.industry={facilities:[],chains:[],journal:[],totals:{}};
  if(catalog.revision)s.industry.catalogRevision=catalog.revision;
  const ownerPool=s.people.filter(p=>alive(p)&&p.id>=66&&p.age>=35&&p.age<65&&!p.rep);
  const usedOpeningOwners=new Set(),familyComponents=catalog.definitions.some(t=>t.openingFamilies)?openingFamilyComponents(s):null,familyAssignments=new Map();
  for(const t of catalog.definitions){
    const chain={id:t.id,raw:t.raw,goods:t.goods,main:t.main,limit:t.limit,sourceOutside:t.outside,localRetail:!!t.localRetail,seasonal:!!t.seasonal,perishable:!!t.perishable,facilities:[],created:0,converted:0,delivered:0,byGood:{},wages:0,consumed:{},transfers:0};
    if(catalog.customIds.has(t.id)){chain.wageRate=t.wageRate;if(t.transportPolicy)chain.transportPolicy=structuredClone(t.transportPolicy);if(t.householdDemand)chain.householdDemand=structuredClone(t.householdDemand);if(t.sourceProvision)chain.sourceProvision=structuredClone(t.sourceProvision);if(t.businessInput)chain.businessInput=structuredClone(t.businessInput);if(t.durableRetail)chain.durableRetail=structuredClone(t.durableRetail);if(t.processorRecipe)chain.processorRecipe=structuredClone(t.processorRecipe);}
    s.industry.chains.push(chain);
    const family=t.openingFamilies?chooseOpeningFamilyOwners(s,t,ownerPool,usedOpeningOwners,familyComponents):null;
    if(family){familyAssignments.set(t.id,{family,chain,definition:t});chain.openingFamilyAssignment={ownerGroups:family.groups};}
    for(const [stage,node] of t.nodes.entries()){
      const outside=t.outside&&stage===0;const p=outside?s.people.find(p=>p.departed===-1):family?family.owners.get(node.id):ownerPool.find(p=>!usedOpeningOwners.has(p.id));if(!p)throw Error('Insufficient opening owners for industry '+t.id);if(!outside)usedOpeningOwners.add(p.id);const f={id:s.industry.facilities.length,chain:t.id,stage,name:node.name,role:node.role,outside,owner:p.id,shares:{[p.id]:100},workers:[],capacityWorkers:node.workers,offered:25,capacity:t.seasonal&&stage===0?1200:120,cash:0,stock:{},weekly:[],closed:false};
      if(catalog.customIds.has(t.id)){f.nodeId=node.id;f.stageKind=node.kind;f.visualPreset=node.visual;f.ward=node.ward;f.lawfulEmployment=t.employment==='ordinary-local';f.wageRate=t.wageRate;}
      s.industry.facilities.push(f);chain.facilities.push(f.id);
      // Finite capitalization comes from existing accounts, not new money.
      pay(t.outside?s.region:s.wards[6],f,t.seasonal&&stage===0?1000:240,'industrial capital');
      if(t.transportPolicy&&node.kind==='carrier'){pay(f,s.region,65,'vehicle');f.transportAsset={kind:'cargo wagon',stock:{horse:1,carriage:1},loadLots:t.transportPolicy.loadLots,paid:65,acquiredWeek:s.week};}

    }
  }
  if(s.ordinaryCompetitiveStapleNetwork)for(const c of s.industry.chains){
    const t=catalog.definitions.find(t=>t.id===c.id),market=openingMarket(t);
    if(!market||market.channel==='exchange'&&!s.ordinaryCompetitiveExchangeNetwork)continue;
    const original=[...c.facilities];
    c.network={source:[],carrier:[],processor:[]};
    for(const [stage,id] of original.entries()){
      const f=s.industry.facilities[id],node=t.nodes[stage],kind=node.kind,parts=openingEstablishmentSizes(s.seed,c.id,kind,f.capacityWorkers,market.stages[node.id].profile);
      const funds=allocateCapacity(f.cash,parts),storage=allocateCapacity(f.capacity,parts),primary=allocateCapacity(PROCESSOR_PRIMARY_LIMIT,parts),secondary=allocateCapacity(PROCESSOR_SECONDARY_LIMIT,parts),limit=allocateCapacity(c.limit,parts);
      const members=c.network[kind];members.push(id);
      f.capacityWorkers=parts[0];f.capacity=storage[0];
      if(kind==='processor')Object.assign(f,{networkPrimaryLimit:primary[0],networkSecondaryLimit:secondary[0],networkOutputLimit:limit[0]});
      for(let k=1;k<parts.length;k++){
        const owner=ownerPool.find(p=>!usedOpeningOwners.has(p.id));if(!owner)throw Error('Insufficient independent proprietors');
        usedOpeningOwners.add(owner.id);
        const label=market.stages[node.id].label;
        const surname=owner.surname??owner.name.split(' ').at(-1),base=surname+' '+label,name=s.industry.facilities.some(q=>q.name===base)?base+' & Co. '+(k+1):base;
        const n={...f,id:s.industry.facilities.length,name,owner:owner.id,shares:{[owner.id]:100},workers:[],capacityWorkers:parts[k],capacity:storage[k],cash:0,stock:{},weekly:[]};
        delete n.pending;delete n.statement;
        if(kind==='processor')Object.assign(n,{networkPrimaryLimit:primary[k],networkSecondaryLimit:secondary[k],networkOutputLimit:limit[k]});
        pay(f,n,funds[k],'opening capital allocation');s.industry.facilities.push(n);members.push(n.id);
      }
    }
    c.facilities=[original[0],...Object.values(c.network).flat().filter(id=>!original.includes(id)),...original.slice(1)];
  }
  // A stable opening family may all take one trade; other positions cross household lines.
  const openingOwners=familyComponents?new Set(s.industry.facilities.map(f=>f.owner)):null,allOpeningOwnerFamilies=familyComponents?new Set([...openingOwners].map(id=>familyComponents.byActor.get(id))):null;
  for(const f of s.industry.facilities){
    const t=catalog.definitions.find(t=>t.id===f.chain),assignment=familyAssignments.get(t.id);
    if(!assignment){staffing(s,f,t.nodes[f.stage].preferredWorkers??[]);continue;}
    const {family,chain}=assignment,record=chain.openingFamilyAssignment;
    record.workforce??={...chooseOpeningWorkerFamily(t,industryWorkerPool(s,f).filter(p=>!openingOwners.has(p.id)),family,familyComponents,allOpeningOwnerFamilies),nodes:[]};
    const worker=record.workforce,preferredSlots=t.openingFamilies.workforceSlots[f.nodeId]??0;
    staffing(s,f,[],false,{components:familyComponents,ownerFamilies:family.reserved,workerFamily:worker.family,preferredSlots,openingOwners});
    const preferred=f.workers.filter(id=>familyComponents.byActor.get(id)===worker.family),independent=f.workers.filter(id=>familyComponents.byActor.get(id)!==worker.family);
    worker.nodes.push({node:f.nodeId,facility:f.id,preferredSlots,preferred,independent,unmetPreferred:Math.max(0,preferredSlots-preferred.length),unfilled:Math.max(0,f.capacityWorkers-f.workers.length)});
  }
  // Opening imported/harvested lots are existing inventory from pregame history.
  for(const c of s.industry.chains){if(c.network){const carriers=stageFacilities(s,c,'carrier'),sources=stageFacilities(s,c,'source'),raw=allocateCapacity(c.limit,carriers.map(f=>f.capacityWorkers));carriers.forEach((f,i)=>f.stock[c.raw]=raw[i]);c.opening=c.limit;if(c.seasonal){const harvest=allocateCapacity(600,sources.map(f=>f.capacityWorkers));sources.forEach((f,i)=>f.stock[c.raw]=harvest[i]);c.opening+=600;}continue;}const transport=s.industry.facilities[c.facilities.at(-2)];transport.stock[c.raw]=c.processorRecipe?0:c.limit;c.opening=c.processorRecipe?0:c.limit;if(c.seasonal){const source=s.industry.facilities[c.facilities[0]];source.stock[c.raw]=600;c.opening+=600;}}
  return s;
}
// A paid productive land right forms one actual source facility instance,
// through ordinary named payroll and shared business input settlement. No
// opening stock, pre-assigned workers, capital from unrelated accounts, or
// permanent artificial limit on the number of source instances.
export function establishDirectSource(s,p,d,parcel,contributions=null){
 const node=d.nodes[0],n=s.industry.facilities.length,limit=sourceLandCapacity(d,parcel),id=d.id+':'+parcel.id;
 const parts=contributions??[{person:p.id,amount:d.directSource?.openingCapital,share:100}];
 if(!d.directSource||limit<1||s.industry.chains.some(c=>c.id===id)||!Array.isArray(parts)||
    new Set(parts.map(x=>x.person)).size!==parts.length||!parts.every(x=>Number.isSafeInteger(x.amount)&&x.amount>0&&Number.isSafeInteger(x.share)&&x.share>0&&alive(s.people[x.person])&&s.people[x.person].cash>=x.amount)||
    parts.reduce((n,x)=>n+x.amount,0)!==d.directSource.openingCapital||parts.reduce((n,x)=>n+x.share,0)!==100||
    !parts.some(x=>x.person===p.id&&x.share>50))throw Error('Funded unique productive land right required');
 const c={id,definitionId:d.id,raw:d.raw,goods:[...d.goods],main:d.main,limit:d.limit,sourceOutside:false,localRetail:false,seasonal:false,perishable:false,facilities:[n],created:0,converted:0,delivered:0,byGood:{},wages:0,consumed:{},transfers:0,wageRate:d.wageRate,businessInput:{...d.businessInput},directSource:{...d.directSource,landCapacity:limit,land:parcel.id},opening:0};
 const f={id:n,chain:id,stage:0,nodeId:node.id,stageKind:'source',visualPreset:node.visual,name:p.name.split(' ').at(-1)+' '+node.name+' '+n,role:node.role,outside:false,ward:parcel.ward,owner:p.id,shares:{[p.id]:100},offered:0,capacityWorkers:node.workers,capacity:d.limit,cash:0,stock:{},workers:[],weekly:[],closed:false,lawfulEmployment:true,wageRate:d.wageRate,sourceLand:parcel.id};
 if(contributions)f.shares=Object.fromEntries(parts.map(x=>[x.person,x.share]));
 for(const part of parts)pay(s.people[part.person],f,part.amount,'industrial capital');
 s.industry.facilities.push(f);s.industry.chains.push(c);return f;
}
// A full source need not extract more goods to perform its existing
// funded ordinary work appointment. Its actual standing stock can be
// offered when earlier paid local demand or a reserved order justifies
// keeping the workplace staffed. No fabricated future order or worker.
function retainedSourceDemand(s,c,f){
 const item=c.main,ward=facilityWard(f),held=(f.stock[item]||0)-uncommittedFinished(s,f,item);
 if(held>0)return {kind:'reserved stock',quantity:held};
 const local=commodityMarketNotice(s,'ward:'+ward,item),regional=commodityMarketNotice(s,'region',item,ward);
 if(local?.fundable>0)return {kind:'observed funded local market',week:local.week,quantity:local.fundable};
 if(regional?.stockShortage>0)return {kind:'observed funded local shortage',week:regional.week,quantity:regional.stockShortage};
 const recent=c.businessInputFlow?.last;
 if(recent?.week>=s.week-2&&recent.week<s.week&&recent.ward===ward&&recent.paid>0&&recent.quantity>0)return {kind:'recent paid local receipt',week:recent.week,quantity:recent.quantity,buyer:recent.buyer,paid:recent.paid};
 return null;
}
function directSourceWeek(s,c,f){
 const room=Math.max(0,f.capacity-Object.values(f.stock).reduce((n,v)=>n+v,0));
 if(f.closed){f.weekly=[];f.weeklyEffort=0;markIdleLawfulPay(s,f);return;}
 if(room===0){
  const demand=retainedSourceDemand(s,c,f);if(!demand){f.weekly=[];f.weeklyEffort=0;markIdleLawfulPay(s,f);return;}
  const opening=f.stock[c.main]||0,paidBefore=c.wages,effort=wage(s,f,c,null,{toolUse:false});
  if(effort>0&&f.weekly.length)f.lastSourceService={week:s.week,item:c.main,mode:'retained stock service',onHand:opening,produced:0,paid:c.wages-paidBefore,effort,paidWorkers:[...f.weekly],demand};
  return;
 }
 const effort=wage(s,f,c),made=Math.min(room,c.directSource.landCapacity,Math.floor(effort*c.directSource.lotsPerPaidWorker));
 if(made){f.stock[c.main]=(f.stock[c.main]||0)+made;c.created+=made;c.converted+=made;c.byGood[c.main]=(c.byGood[c.main]||0)+made;
  receipt(s,c,'farm output',f.name,f.name,c.main,made,0,f.weekly,{land:c.directSource.land,effort,paidWorkers:[...f.weekly]});
  f.lastSourceProduction={week:s.week,item:c.main,made,paidWorkers:[...f.weekly],effort};
 }
}
export {receipt as industryReceipt};
function receipt(s,chain,kind,from,to,item,qty,amount,actors=[],details=null){
  if(!qty)return;
  const row={week:s.week,chain:chain.id,kind,from,to,item,qty,amount,actors,...(details||{})};
  s.industry.journal.push(row);if(s.industry.journal.length>1000)s.industry.journal.shift();chain.transfers++;
}
function markIdleLawfulPay(s,f){
 if(s.clock&&lawfulLocal(f)&&!f.closed){f.weeklyWeek=s.week;for(const id of f.workers){const p=s.people[id];if(workerOk(s,p,f.id))p.lastLawfulPay={week:s.week,facility:f.id,amount:0};}}
}
function wage(s,f,c,forward=null,{toolUse=true}={}){
  const lawful=lawfulLocal(f)&&!!s.clock;if(!lawful)staffing(s,f);else f.weeklyWeek=s.week;if(lawful&&f.closed){f.weekly=[];f.weeklyEffort=0;return 0;}
  const reservedWorkers=Array.isArray(forward)?forward.map(o=>o.worker):forward?[forward.worker]:[];
  const paid=[];let effort=0;for(const id of f.workers){const p=s.people[id],rate=industrialActualWage(f,c,id,s.week);if(reservedWorkers.includes(id)||!workerOk(s,p,f.id))continue;const actual=p.lastCommute?.week===s.week&&p.lastCommute.work===facilityWard(f)?coarseAttendance(s,p,facilityWard(f)):0;let fraction=f.outside||!s.clock?1:p.rep?Math.min(1,(p.schedule?.work?.['industry:'+f.id]||0)/(WORK_DAYS_PER_WEEK*2)):lawful?actual:coarseAttendance(s,p);let wage=Math.floor(rate*fraction);const closed=closedIndustrialWork(f,p.id,s.week-1);if(closed.rows.length){const units=Math.min(WORK_DAYS_PER_WEEK*32,(p.schedule?.work?.['industry:'+f.id]||0)*16);if(!Number.isSafeInteger(units)||units<closed.units)throw Error('Current industrial payroll lost previously closed attendance');fraction=(units-closed.units)/(WORK_DAYS_PER_WEEK*32);wage=industrialWageForUnits(rate,units)-closed.amount;if(wage<0)throw Error('Duplicate industrial wage claim');}if(lawful)p.lastLawfulPay={week:s.week,facility:f.id,amount:0};let actualPaid=0;if(wage&&f.cash>=wage){actualPaid=payNamedWage(s,f,p,wage,'industrial payroll','industrial',f.id);if(lawful)p.lastLawfulPay.amount=wage;if(lawful&&!p.rep&&p.lastCommute?.week===s.week)recordDurableActivity(s,p,'work',Math.floor(fraction*WORK_DAYS_PER_WEEK*32),{settlement:'industrial:'+f.id});if(lawful&&toolUse&&s.ordinaryTools===true)recordPaidToolWork(s,p,f,Math.floor(fraction*WORK_DAYS_PER_WEEK*32),actualPaid);paid.push(id);c.wages+=wage;effort+=fraction;}if(!f.outside&&!f.construction)recordAppointmentAssessment(s,p,'industry',f.id,fraction,wage,actualPaid);}
  f.weekly=[...reservedWorkers,...paid];f.weeklyEffort=effort+reservedWorkers.length;return effort;
}
function move(s,c,from,to,item,wanted,kind,details=null){
  const stage=industryStage(from),price=industryTransferPrice(stage); // fictional game-accounting margins
  const qty=trade(from,to,item,price,Math.max(0,wanted));
  receipt(s,c,kind,from.name||'regional exchange',to.name||'regional exchange',item,qty,qty*price,[from.owner,to.owner].filter(x=>x!=null),details);
  return qty;
}
// Shared real paid carrier work and titled wagon capacity. An actual route
// round trip plus loading/handling consumes paid work, not another fictitious
// worker or instantaneous multi-stage delivery. Existing legacy chains untouched.
function carrierWork(s,c,f,effort){
 const q=c.transportPolicy,asset=f.transportAsset,valid=asset?.stock?.horse>0&&asset.stock.carriage>0&&asset.loadLots>0;
 const row={week:s.week,workers:[...f.weekly],capacity:valid?Math.floor(effort*WORK_DAYS_PER_WEEK*32):0,used:0,loads:[]};
 f.transportWork=row;return row;
}
function carrierMove(s,c,carrier,from,to,item,wanted,kind){
 const q=c.transportPolicy,work=carrier.transportWork,asset=carrier.transportAsset,origin=facilityWard(from),destination=facilityWard(to),trip=wardRoundTripUnits(origin,destination);
 if(!work||work.week!==s.week||!Number.isFinite(trip)||!asset?.loadLots||!work.workers.length)return 0;
 const units=n=>Math.ceil(n/asset.loadLots)*trip+n*q.handlingUnitsPerLot;let cap=Math.max(0,Math.min(Math.floor(wanted),Math.floor((work.capacity-work.used)/q.handlingUnitsPerLot)));
 while(cap>0&&units(cap)>work.capacity-work.used)cap--;
 if(!cap)return 0;
 const details={origin,destination,carrier:carrier.id,carrierWorkers:[...work.workers],routeRoundTripUnits:trip,departureWeek:s.week,arrivalWeek:s.week};const moved=move(s,c,from,to,item,cap,kind,details);
 if(moved){const used=units(moved);work.used+=used;work.loads.push({...details,item,quantity:moved,used});}
 return moved;
}
// Representative footwear: one fictional leather lot, one paid cobbler workweek,
// two durable shoe pairs. These are game inventory units, not manufacturing instructions.
const SHOE_PRICE=7,SHOE_INPUT=4,SHOE_WAGE=6,SHOE_YIELD=2,SHOE_CAPITAL=40,SHOE_WARD=3;
const shoeShop=s=>s.industry?.facilities.find(f=>f.chain==='footwear');
const shoeDue=(s,p)=>p.age>=3&&(s.week>=(footwearState(p)?.replaceWeek??(2+p.id%26))||durableUseDue(s,fittedFootwear(p)));
const shoeLocal=(s,p,coarse)=>coarse?!p.rep&&p.homeWard===SHOE_WARD&&coarseAttendance(s,p,SHOE_WARD)>0:p.locationWard===SHOE_WARD;
function shoeEligible(s,p,wearer,coarse){return alive(p)&&alive(wearer)&&p.age>=18&&shoeDue(s,wearer)&&shoeLocal(s,p,coarse)&&(p===wearer||(wearer.parents||[]).includes(p.id)&&wearer.homeWard===p.homeWard)&&p.cash>=SHOE_PRICE;}
function shoeOrders(s){const reserved=new Map(),orders=[];for(const wearer of s.people.filter(p=>alive(p)&&!p.rep&&shoeDue(s,p))){const options=wearer.age>=18?[wearer]:(wearer.parents||[]).map(i=>s.people[i]);const p=options.find(q=>q&&shoeEligible(s,q,wearer,true)&&q.cash-(reserved.get(q.id)||0)>=SHOE_PRICE);if(!p)continue;reserved.set(p.id,(reserved.get(p.id)||0)+SHOE_PRICE);orders.push({payer:p,wearer});}return orders;}
// Autonomous coarse household consumption occurs only after actual named
// food settlement for the payer, recipient and co-resident dependent children.
function shoeFoodSettled(s,p,wearer){const dependents=(p.children||[]).map(id=>s.people[id]).filter(q=>alive(q)&&!q.rep&&q.age<18&&q.homeWard===p.homeWard);return [p,wearer,...dependents].every(q=>q.wardProvision?.week===s.week&&q.wardProvision.fulfilled);}
function wardrobeLedger(f){
 const a=f.footwear;
 // Old saves had only one undifferentiated physical stock type. Its historic
 // production and receipts belong to the basic pair, without generating stock.
 a.byProduct??={footwear:{made:a.made,sold:a.sold,receipts:a.receipts}};
 return a;
}
function settleWardrobeSale(s,p,wearer,f,d){
 const receipt=purchaseDurable(s,{payer:p,recipient:wearer,seller:f,definition:d,price:d.price,wearNow:true,fittedFor:d.category==='footwear'?wearer.id:null,replaceWeek:s.week+(wearer.age<18?Math.ceil(d.serviceWeeks/2):d.serviceWeeks)});
 const a=wardrobeLedger(f),row=a.byProduct[d.product]??={made:0,sold:0,receipts:0};
 a.sold++;a.localSold++;a.receipts+=d.price;row.sold++;row.receipts+=d.price;
 a.lastSale={week:s.week,payer:p.id,wearer:wearer.id,paid:d.price,product:d.product,item:receipt.id};
 return {paid:d.price,item:receipt.id,product:d.product,label:d.label};
}
function bestShelf(s,p,product,coarse=false){
 return offers(s,p,coarse).filter(q=>q.product===product).sort((a,b)=>Number(!a.stock)-Number(!b.stock)||a.price-b.price)[0];
}
export function buyFootwear(s,p,wearer=p,coarse=false,product='footwear'){
 if(s.workshops){
  const q=bestShelf(s,p,product,coarse);
  if(!q||wardrobeDesign(product)?.category!=='footwear'||!shoeEligible(s,p,wearer,coarse)||coarse&&!shoeFoodSettled(s,p,wearer))throw Error('Need local footwear offer and replacement due');
  return order(s,p,q,wearer,coarse).price;
 }
 const f=shoeShop(s),d=wardrobeDesign(product);
 if(!f||f.closed||!d||d.category!=='footwear'||!shoeEligible(s,p,wearer,coarse)||p.cash<d.price||coarse&&!shoeFoodSettled(s,p,wearer)||(f.stock[product]||0)<1)throw Error('Need an available pair, replacement due, local shop visit and 7d or the displayed price');
 return settleWardrobeSale(s,p,wearer,f,d).paid;
}
export function wardrobeOffers(s,p){
 const f=shoeShop(s);
 if(!f||p.locationWard!==SHOE_WARD)return {local:false,offers:[]};
 const canAct=alive(p)&&!s.gameOver&&p.age>=18&&!!p.rep&&!p.sick&&!forced(p)&&!isOccupied(p,clockUnits(s))&&!(p.restrictedUntil>clockUnits(s));
 return {local:true,seller:s.workshops?'Market Ward workshops':f.name,closed:s.workshops?!offers(s,p).some(q=>wardrobeDesign(q.product)):!!f.closed,offers:wardrobeProducts().map(d=>{
  const q=s.workshops&&bestShelf(s,p,d.product);
  const price=q?q.price:d.price,stock=s.workshops?q?.stock||0:f.stock[d.product]||0;
  return {...(q?{seller:q.seller}:{}),product:d.product,variant:d.variant,label:d.label,category:d.category,slot:d.slot,layer:d.layer,price,stock,available:(s.workshops||!f.closed)&&canAct&&p.cash>=price&&stock>0&&durablePurchaseSpace(s,p,d,{wearNow:true,fittedFor:d.category==='footwear'?p.id:null}).affordable,material:d.material,comfort:d.comfort,warmth:d.warmth,formality:d.formality,serviceWeeks:d.serviceWeeks,...(d.visual?{visual:d.visual}:{})}})};
}
export function buyWardrobe(s,p,product){
 if(s.workshops){
  const q=bestShelf(s,p,product),design=wardrobeDesign(product);
  if(!q||!design)throw Error('No local garment offer');
  const r=order(s,p,q);
  return {paid:r.price,item:r.item,product,label:design.label};
 }
 const f=shoeShop(s),d=wardrobeDesign(product);
 if(!f||!d||f.closed||!alive(p)||p.age<18||!shoeLocal(s,p,false)||p.cash<d.price||!(f.stock[product]>0))throw Error('Need a local open shop, real stock and the displayed price');
 return settleWardrobeSale(s,p,p,f,d);
}
export function footwearOffer(s,p){
 if(s.workshops){
  const q=bestShelf(s,p,'footwear');
  return {local:!!q,available:!!q?.stock&&shoeEligible(s,p,p,false)&&p.cash>=q.price,price:q?.price??SHOE_PRICE};
 }
 const f=shoeShop(s);return {local:!!f&&p.locationWard===SHOE_WARD,available:!!f&&!f.closed&&shoeEligible(s,p,p,false)&&(f.stock.footwear||0)>0,price:SHOE_PRICE};}
export function footwearView(s,p){
 if(s.workshops)return offers(s,p).filter(q=>q.product==='footwear').map(q=>q.seller+' · '+q.price+'d · '+q.stock+' pairs').join('\n')||'No local offers. Visit Market Ward.';
 const f=shoeShop(s);return !f?'No established cobbler workshop yet.':p.locationWard!==SHOE_WARD?'Cobblers trade in Market Ward. Visit the ward for current availability.':f.closed?`${f.name}: closed; no purchase available.`:`${f.name}: ordinary footwear ${SHOE_PRICE}d · ${(f.stock.footwear||0)>0?'available':'out of stock'} · ${shoeDue(s,p)?'replacement due':'current pair not yet due'}`;}
function initFootwear(s,orders){if(!orders.length||shoeShop(s))return shoeShop(s);const owners=new Set([...s.firms,...s.industry.facilities].map(f=>f.owner));const founder=s.people.filter(p=>capable(p)&&!p.rep&&p.id>=66&&p.cash>=SHOE_CAPITAL+16&&!owners.has(p.id)&&p.industryJob==null&&!p.civicJob&&p.transitJob==null&&p.homeWard===SHOE_WARD).sort((a,b)=>(b.traits?.greed??0)-(a.traits?.greed??0)||a.id-b.id)[0];if(!founder)return null;
 const f={id:s.industry.facilities.length,chain:'footwear',stage:2,name:founder.surname+' Cobbler Workshop',role:'cobbler',outside:false,owner:founder.id,shares:{[founder.id]:100},workers:[],capacityWorkers:1,offered:0,capacity:10,cash:0,stock:{leather:0,footwear:0},weekly:[],closed:false,footwear:{localRetail:true,openingCapital:SHOE_CAPITAL,founder:founder.id,opened:s.week,bought:0,converted:0,made:0,sold:0,localSold:0,receipts:0,materialsPaid:0,wages:0}};
 pay(founder,f,SHOE_CAPITAL,'cobbler private capital');s.industry.facilities.push(f);return f;}
function footwearWeek(s,producer,c){if(s.workshops)return operate(s,'footwear',producer,{wage,markIdleLawfulPay,chain:c,receipt});if(Array.isArray(producer))producer=producer.find(f=>!f.closed&&(f.stock.leather||0)>0)??producer[0];if(!s.clock)return;const orders=shoeOrders(s),f=initFootwear(s,orders);if(!f)return;const ledger=wardrobeLedger(f);f.weekly=[];f.weeklyEffort=0;markIdleLawfulPay(s,f);if(f.closed)return;
 // Buy only a real lot from the named livestock producer, before the same lot could be exported. Preserve unsold footwear.
 const repairs=eligibleRepairOrders(s,f);
 const repairBatch=Math.min(repairs.length,2)>=Math.max(1,wardrobeStock(f)+SHOE_YIELD-f.capacity);
 if((repairBatch||orders.length>footwearStock(f)&&wardrobeStock(f)<=f.capacity-SHOE_YIELD)&&f.cash>=SHOE_WAGE+((f.stock.leather||0)>0?0:SHOE_INPUT)){
  if(!(f.stock.leather>0)){const source=(producer.stock.leather||0)>0?producer:s.region;const got=trade(source,f,'leather',SHOE_INPUT,1);if(got){ledger.bought+=got;ledger.materialsPaid+=got*SHOE_INPUT;if(source===producer){ledger.namedLeather=(ledger.namedLeather||0)+got;c.delivered+=got;}else ledger.exchangeLeather=(ledger.exchangeLeather||0)+got;receipt(s,c,'cobbler leather purchase',source===producer?producer.name:'regional exchange',f.name,'leather',got,got*SHOE_INPUT,[...(source===producer?[producer.owner]:[]),f.owner]);}}
  if(f.stock.leather>0){const before=ledger.wages;wage(s,f,ledger);ledger.workCredit=(ledger.workCredit||0)+ledger.wages-before;if(ledger.workCredit>=SHOE_WAGE&&(wardrobeStock(f)<=f.capacity-SHOE_YIELD||repairBatch&&f.weekly.length&&ledger.wages-before>=SHOE_WAGE)){ledger.workCredit-=SHOE_WAGE;f.stock.leather--;let products=batchProducts(f,s);ledger.converted++;if(repairBatch&&f.weekly.length&&ledger.wages-before>=SHOE_WAGE){const n=Math.min(repairs.length,2);(f.durableRepair??={performed:0,receipts:0,lastBatch:[]}).lastBatch=[];products=products.slice(n);for(const order of repairs.slice(0,n))performDurableRepair(s,f,order,f.weekly,"leather");}for(const product of products){f.stock[product]=(f.stock[product]||0)+1;const row=ledger.byProduct[product]??={made:0,sold:0,receipts:0};row.made++;}ledger.made+=products.length;ledger.lastProduction={week:s.week,workers:[...f.weekly],paid:ledger.wages-before,leather:1,units:products.length,pairs:products.filter(k=>wardrobeDesign(k).category==='footwear').length,products};}}
 }
}
export function settleCityFootwear(s){
 if(s.workshops){
  const funded=shoeOrders(s).filter(({payer,wearer})=>shoeFoodSettled(s,payer,wearer));
  entryMeter(s)?.('footwear',funded.map(o=>o.wearer.id));
  let missed=0;
  for(const {payer,wearer} of funded){
   if(!shoeEligible(s,payer,wearer,true))continue;
   const rows=offers(s,payer,true).filter(q=>q.stock&&wardrobeDesign(q.product)?.category==='footwear'&&payer.cash>=q.price);
   const {traits}=disposition(wearer);
   const rank=q=>q.price-(payer.cash>=24&&traits.pride>.62?wardrobeDesign(q.product).formality/24:0)-(payer.cash>=18&&traits.pride<.25?wardrobeDesign(q.product).comfort/80:0);
   const best=rows.sort((a,b)=>rank(a)-rank(b)||a.price-b.price)[0];
   if(best)order(s,payer,best,wearer,true);
   else {failedVisit(s,payer);missed++;}
  }
  publishOrders(s,'footwear',funded.length,missed);
  for(const d of wardrobeProducts().filter(x=>x.householdDemand)){
   const {cadence,reserve}=d.householdDemand;
   for(const p of s.people){
    if(!alive(p)||p.rep||p.age<18||!shoeLocal(s,p,true)||p.cash<reserve+d.price||!shoeFoodSettled(s,p,p)||(s.ordinaryDurableLifecycle===true?!durableReplacementDue(s,p,d):ownedPossessions(p).some(x=>x.item===d.product))||(p.id+s.week)%cadence||!durablePurchaseSpace(s,p,d,{wearNow:true}).affordable)continue;
    const best=offers(s,p,true).filter(q=>q.product===d.product&&q.stock&&p.cash>=q.price+reserve).sort((a,b)=>a.price-b.price)[0];
    if(best)order(s,p,best,p,true);
   }
  }
  for(const f of s.industry.facilities)if(f.footwear&&!f.closed)dividend(s,f);
  return;
 }
 const observe=entryMeter(s);
 if(observe){
  const funded=shoeOrders(s).filter(({payer,wearer})=>shoeFoodSettled(s,payer,wearer));
  observe('footwear',funded.map(o=>o.wearer.id));
 }
 const f=shoeShop(s);if(!f||!s.clock||f.closed)return;
 for(const {payer,wearer} of shoeOrders(s)){
  if(!footwearStock(f))break;
  if(!shoeEligible(s,payer,wearer,true)||!shoeFoodSettled(s,payer,wearer))continue;
  const viable=footwearDesigns().filter(d=>f.stock[d.product]>0&&payer.cash>=d.price);
  if(!viable.length)continue;
  const {traits}=disposition(wearer);
  // Modest, funded choices: most households choose cheaper goods; pride
  // and a comfortable discretionary balance can favor formal clothing.
  const priority=d=>d.price-(payer.cash>=24&&traits.pride>.62?d.formality/24:0)-(payer.cash>=18&&traits.pride<.25?d.comfort/80:0);
  viable.sort((a,b)=>priority(a)-priority(b)||a.price-b.price);
  buyFootwear(s,payer,wearer,true,viable[0].product);
 }
 for(const d of wardrobeProducts().filter(x=>x.householdDemand)){
  const {cadence,reserve}=d.householdDemand;
  for(const p of s.people){
   if(!f.stock[d.product])break;
   if(!alive(p)||p.rep||p.age<18||!shoeLocal(s,p,true)||p.cash<reserve+d.price||!shoeFoodSettled(s,p,p)||(s.ordinaryDurableLifecycle===true?!durableReplacementDue(s,p,d):ownedPossessions(p).some(x=>x.item===d.product))||(p.id+s.week)%cadence||!durablePurchaseSpace(s,p,d,{wearNow:true}).affordable)continue;
   settleWardrobeSale(s,p,p,f,d);
  }
 }
 // Revenue and payroll settle together before distribution/weekly close.
 dividend(s,f);
}
// One existing 4d retail unit represents one fictional game provision serving.
// No nutritional conversion is claimed; a named need may settle only once.
const STAPLE_PRICE=STAPLE_RETAIL_PRICE;
const outletReserved=(f,item)=>f.outlet?.householdReserve?.item===item?1:0;
const mobileReserved=(s,f,item)=>f.outlet?.mobileVisit?.week===s.week?(f.outlet.mobileVisit.remaining[item]||0):0;
function localStapleOffers(s,ward,item=null){
 const chains=(s.industry?.chains||[]).filter(c=>c.localRetail),direct=chains.flatMap(c=>stageFacilities(s,c,'processor').flatMap(f=>f&&!f.closed&&facilityWard(f)===ward?c.goods.filter(g=>(item==null||item===g)&&uncommittedFinished(s,f,g)>0).map(g=>({c,f,item:g})):[]));
 const stalls=(s.industry?.facilities||[]).filter(f=>f.outlet&&!f.closed&&f.outlet.openForWeek===s.week&&f.outlet.remainingUnits>=2&&f.weekly.some(id=>{const p=s.people[id];return alive(p)&&!p.sick&&p.industryJob===f.id;})).flatMap(f=>{
  const mobile=f.outlet.mobileVisit?.week===s.week&&f.outlet.mobileVisit.ward===ward;
  if(!mobile&&f.ward!==ward)return [];
  return Object.keys(f.stock).filter(g=>(item==null||item===g)&&(mobile?mobileReserved(s,f,g)>0&&f.stock[g]>0:f.stock[g]>outletReserved(f,g)+mobileReserved(s,f,g))).map(g=>({c:chains.find(c=>c.goods.includes(g)),f,item:g,...(mobile?{mobile:true}: {})})).filter(x=>x.c);
 });
 return [...direct,...stalls];
}
// A physical in-kind proprietor draw, never a sale or wage. Only the sole
// owner may authorize one basic weekly portion of actual finished inventory;
// a partial title, corporate/employee relationship or reserved buyer stock
// creates no individual right to withdraw. The raw farming lots themselves
// are not classified as prepared food. Every draw debits exactly one unit.
function provisionActorReady(s,p){
 return !!s.clock&&alive(p)&&s.people[p.id]===p&&p.age>=18&&!p.sick&&!(p.rep&&(p.schedule?.fatigue>=8||p.schedule?.awake>=6))&&!(p.restrictedUntil>clockUnits(s));
}
function ownProvisionActor(s,p){
 return provisionActorReady(s,p)&&p.ownerProvisionWeek!==s.week&&!(p.wardProvision?.week===s.week&&p.wardProvision.fulfilled);
}
// A draw cannot raid already committed buyer stock or working property
// behind unpaid obligations. Retain at least the existing next week's
// roster payroll in liquid operating funds; the diverted actual inventory
// has already incurred its own material cost.
function fundedSoleProprietor(f,p){
 return !!f&&!f.closed&&!f.outside&&!f.corporate&&!f.construction&&f.owner===p.id&&f.shares?.[p.id]===100&&Object.values(f.shares).reduce((n,v)=>n+v,0)===100&&!f.debt&&!f.repairDebt&&f.cash>=lawfulRate(f)*(f.workers?.length||0);
}
// A detailed proprietor may order a portion from their next paid source
// output only by a real local timed decision. This is an intention, never
// a reservation of future or imaginary inventory, and not a remote entitlement.
const pendingSourceRequest=(s,p)=>{const r=p.sourceProvisionRequest;if(r?.status==='pending')return r.dueWeek>=s.week;if(r?.status!=='allocated')return false;const f=s.industry?.facilities[r.facility],lot=r.kind==='outlet'?f?.outlet?.householdReserve:f?.sourceHouseholdLot;return lot?.requestUnit===r.requestedUnit;};
export function sourceRetentionOffers(s,p){
 if(!p?.rep||!provisionActorReady(s,p)||pendingSourceRequest(s,p))return [];
 const source=(s.industry?.chains||[]).flatMap(c=>stageFacilities(s,c,'source').flatMap(f=>{const def=sourceProvisionDefinition(c);
  if(!def||!fundedSoleProprietor(f,p)||p.locationWard!==facilityWard(f)||f.sourceHouseholdLot&&(f.sourceHouseholdLot.expiresWeek==null||f.sourceHouseholdLot.expiresWeek>s.week))return [];
  return [{facility:f.id,name:f.name,item:def.product}];
 }));
 const chains=(s.industry?.chains||[]).filter(c=>c.localRetail);
 const outlets=(s.industry?.facilities||[]).filter(f=>f.outlet&&fundedSoleProprietor(f,p)&&p.locationWard===facilityWard(f)&&!f.outlet.householdReserve).flatMap(f=>{
  const shipment=f.outlet.inTransit.find(q=>q.mobileWard==null&&q.arrives===s.week+1&&q.quantity>0&&q.paid>0&&chains.some(c=>c.goods.includes(q.item)));
  return shipment?[{facility:f.id,name:f.name,item:shipment.item,kind:'outlet',shipment:{from:shipment.from,departed:shipment.departed,arrives:shipment.arrives}}]:[];
 });
 return [...source,...outlets];
}
export function sourceRetentionRequest(s,p,facility){
 const offer=sourceRetentionOffers(s,p).find(x=>x.facility===facility);
 if(!offer)throw Error('Need a local sole source or funded cart proprietor and no pending household allotment');
 return {...offer,ward:p.locationWard};
}
export function commitSourceRetention(s,p,offer,started){
 const current=sourceRetentionRequest(s,p,offer.facility);
 if(current.ward!==offer.ward||current.item!==offer.item||current.kind!==offer.kind||offer.kind==='outlet'&&JSON.stringify(current.shipment)!==JSON.stringify(offer.shipment)||clockUnits(s)!==started+actionUnits('retainprovision'))throw Error('The local household retention request was interrupted');
 const request={facility:offer.facility,item:offer.item,ward:offer.ward,requestedWeek:s.week,requestedUnit:clockUnits(s),startedUnit:started,units:actionUnits('retainprovision'),dueWeek:s.week+1,status:'pending',...(offer.kind==='outlet'?{kind:'outlet',shipment:{...offer.shipment}}:{})};
 p.sourceProvisionRequest=request;
 event(s,p.name+(offer.kind==='outlet'?' requested a portion from the next funded cart delivery':' requested a portion from the next funded household source output'),'source household request',[p.id],{...request});
 return request;
}
function ownedStapleOffers(s,p){
 if(!ownProvisionActor(s,p))return [];
 const ward=p.locationWard,chains=(s.industry?.chains||[]).filter(c=>c.localRetail);
 if(!s.wards[ward])return [];
 const own=f=>fundedSoleProprietor(f,p)&&facilityWard(f)===ward;
 const source=chains.flatMap(c=>stageFacilities(s,c,'source').flatMap(f=>{const lot=f?.sourceHouseholdLot,definition=sourceProvisionDefinition(c);
  return own(f)&&definition&&lot?.item===definition.product&&lot.qty===1&&(lot.expiresWeek==null||lot.expiresWeek>s.week)&&(f.stock[lot.item]||0)>=lot.qty?[{c,f,item:lot.item,sourceLot:true}]:[];
 }));
 const direct=chains.flatMap(c=>stageFacilities(s,c,'processor').flatMap(f=>own(f)?c.goods.filter(item=>uncommittedFinished(s,f,item)>0).map(item=>({c,f,item})):[]));
 const carts=(s.industry?.facilities||[]).filter(f=>f.outlet&&own(f)).flatMap(f=>{
  const held=f.outlet.householdReserve,items=Object.keys(f.stock).filter(item=>f.stock[item]>mobileReserved(s,f,item));
  if(held&&items.includes(held.item)){items.splice(items.indexOf(held.item),1);items.unshift(held.item);}
  return items.map(item=>({c:chains.find(c=>c.goods.includes(item)),f,item})).filter(x=>x.c);
 });

 return [...source,...direct,...carts];
}
export function ownedProvisionOffers(s,p){return ownedStapleOffers(s,p).map(({f,item})=>({facility:f.id,name:f.name,item}));}
export function takeOwnedProvision(s,p,facility,item,purpose='stocked'){
 if(!p||!['core','stocked'].includes(purpose)||purpose==='stocked'&&!p.rep)return null;
 const ward=p.locationWard;
 // The coarse draw replaces that actor's existing local weekly shop/meal; it
 // is not an extra action squeezed into a work journey or a remote delivery.
 if(purpose==='core'&&(p.rep||homeWard(s,p)!==ward||p.wardProvision?.week===s.week||budget(['sleep','work','work','eat','prepare','shop'])>UNITS_PER_DAY))return null;
 const offer=ownedStapleOffers(s,p).find(x=>(facility==null||x.f.id===facility)&&(item==null||x.item===item));
 if(!offer)return null;
 const {c,f,item:good,sourceLot}=offer;
 f.stock[good]--;
 if(sourceLot){
  const lot=f.sourceHouseholdLot;
  const request=s.people[lot.requestOwner]?.sourceProvisionRequest;
  if(request?.status==='allocated'&&request.requestedUnit===lot.requestUnit){request.status='collected';request.collectedWeek=s.week;request.collectedUnit=clockUnits(s);request.collector=p.id;}
  delete f.sourceHouseholdLot;c.sourceProvisionFlow.drawn++;
 }
 if(f.outlet){
  const a=f.outlet;
  if(a.householdReserve){const held=a.householdReserve,r=s.people[held.owner]?.sourceProvisionRequest;if(r?.kind==='outlet'&&r.status==='allocated'&&r.requestedUnit===held.requestUnit){r.status=held.owner===p.id&&held.item===good?'collected':'released';r.endedWeek=s.week;if(r.status==='collected'){r.collectedWeek=s.week;r.collectedUnit=clockUnits(s);r.collector=p.id;}}delete a.householdReserve;}
  a.householdDrawn=(a.householdDrawn||0)+1;
  const g=a.byGood[good]??={purchased:0,arrived:0,sold:0};g.householdDrawn=(g.householdDrawn||0)+1;
 }else c.delivered++;
 const flow=c.ownProvisionFlow??={core:0,stocked:0,byGood:{}},by=flow.byGood[good]??={core:0,stocked:0};
 flow[purpose]++;by[purpose]++;
 p.ownerProvisionWeek=s.week;
 p.lastOwnProvision={week:s.week,ward,facility:f.id,item:good,paid:0,purpose,unit:clockUnits(s),units:actionUnits('takeprovision')};
 if(purpose==='core'){
  c.consumed[good]=(c.consumed[good]||0)+1;
  p.hungry=false;
  p.wardProvision={week:s.week,ward,fulfilled:true,source:'own provision',payer:p.id,paid:0,item:good,facility:f.id};
  p.ownerProvisionTime={week:s.week,ward,units:actionUnits('takeprovision'),replaces:'weekly local shop'};
 }
 receipt(s,c,'owner provision draw',f.name,p.name,good,1,0,[p.id],{purpose:'own '+purpose,facility:f.id,owner:p.id,consumer:p.id,ward,unit:clockUnits(s),units:actionUnits('takeprovision')});
 return {item:good,facility:f.id,paid:0};
}
export function stapleAvailability(s,p){return localStapleOffers(s,p.locationWard??homeWard(s,p)).map(({f,item,mobile})=>({shop:mobile?f.name+' (visiting cart)':f.name,item,price:STAPLE_PRICE,...(mobile?{visiting:true,facility:f.id}: {})}));}
function coreFed(s,p){const children=(p.children||[]).map(id=>s.people[id]).filter(q=>alive(q)&&!q.rep&&q.age<18&&homeWard(s,q)===homeWard(s,p));return [p,...children].every(q=>q.wardProvision?.week===s.week&&q.wardProvision.fulfilled);}
// Single sale authority for named and anonymous provision consumers. A bulk
// household settlement is limited to real uncommitted units and paid service time.
function settleStapleSale(s,{c,f,item:good,mobile},payer,purpose,quantity=1){
 pay(payer,f,STAPLE_PRICE*quantity,'household staple '+purpose);f.stock[good]-=quantity;
 if(f.outlet){const o=f.outlet;o.sold+=quantity;o.soldThisWeek+=quantity;o.receipts+=STAPLE_PRICE*quantity;o.remainingUnits-=2*quantity;o.usedUnits+=2*quantity;o.lastWork.serviceUnits+=2*quantity;if(mobile){o.mobileVisit.remaining[good]-=quantity;o.mobileVisit.sold+=quantity;if(s.ordinaryStorefrontAssortments===true)(o.assortmentMobileSales??={})[good]=(o.assortmentMobileSales[good]||0)+quantity;}(o.byGood[good]??={purchased:0,arrived:0,sold:0}).sold+=quantity;}else c.delivered+=quantity;
 if(purpose!=='stocked')c.consumed[good]=(c.consumed[good]||0)+quantity;
 const a=c.stapleFlow??={core:0,extra:0,stocked:0,paidCore:0,paidExtra:0,paidStocked:0,byGood:{}};
 const byGood=a.byGood[good]??={core:0,extra:0,stocked:0};
 const payment='paid'+purpose[0].toUpperCase()+purpose.slice(1);
 a[purpose]=(a[purpose]||0)+quantity;a[payment]=(a[payment]||0)+STAPLE_PRICE*quantity;byGood[purpose]=(byGood[purpose]||0)+quantity;
}
const expiringStaple=(c,item)=>c.perishable&&item==='milk';
// Anonymous customers represent the ward's actual residual population demand.
// They purchase only stock that is otherwise due to spoil at this very same
// weekly settlement, not durable stock available for a coming player's/NPC's
// ordinary shop visit. Named weekly core and elective purchases precede this.
export function settleExpiringStaples(s,ward,wanted){
 if(!s.clock||!s.wards[ward]||!Number.isSafeInteger(wanted)||wanted<0||wanted>s.wards[ward].workers)throw Error('Invalid aggregate provision request');
 const district=s.wards[ward];
 if(district.aggregateStapleWeek===s.week)throw Error('Aggregate staple clearance already settled this week');
 district.aggregateStapleWeek=s.week;
 let sold=0;
 for(const offer of localStapleOffers(s,ward).filter(({c,f,item})=>!f.outlet&&expiringStaple(c,item))){
  const {c,f,item}=offer;
  const available=uncommittedFinished(s,f,item);
  const payer=aggregateHouseholdPayer(s,ward);
  const quantity=Math.min(wanted-sold,available,Math.floor(payer.cash/STAPLE_PRICE));
  if(!quantity)continue;
  settleStapleSale(s,offer,payer,'aggregate',quantity);sold+=quantity;
  receipt(s,c,'aggregate household consumption',f.name,s.wards[ward].name,item,quantity,STAPLE_PRICE*quantity,[f.owner],{purpose:'aggregate',ward,facility:f.id});
  if(sold===wanted)break;
 }
 return sold;
}
export function settleWardElectiveStaples(s,ward){
 for(const p of s.people.filter(p=>alive(p)&&!p.rep&&p.age>=18&&homeWard(s,p)===ward&&(p.id+s.week)%7===0))settleStapleServing(s,ward,p,p,'extra');
}
export function settleStapleServing(s,ward,payer,consumer=payer,purpose='core',item=null){
 if(!alive(payer)||!alive(consumer)||payer.cash<STAPLE_PRICE||!['core','extra','stocked'].includes(purpose))return null;
 if(purpose==='stocked'){if(payer!==consumer||(payer.locationWard??homeWard(s,payer))!==ward)return null;}
 else if(homeWard(s,consumer)!==ward||homeWard(s,payer)!==ward&&(purpose!=='core'||!remoteCoreSponsor(s,payer,consumer)))return null;
 if(purpose==='core'&&consumer.wardProvision?.week===s.week)return null;
 if(purpose==='extra'&&(payer!==consumer||payer.age<18||payer.rep||!coreFed(s,payer)||payer.stapleExtraWeek===s.week))return null;
 const offers=localStapleOffers(s,ward,item);if(!offers.length)return null;const {c,f,item:good,mobile}=offers[(consumer.id+s.week)%offers.length];
 settleStapleSale(s,{c,f,item:good,mobile},payer,purpose);
 if(purpose==='core'){consumer.wardProvision={week:s.week,ward,fulfilled:true,source:'local',payer:payer.id,paid:STAPLE_PRICE,item:good,facility:f.id};consumer.hungry=false;}
 if(purpose==='extra')consumer.stapleExtraWeek=s.week;
 receipt(s,c,purpose==='stocked'?'household provision stock':'household consumption',f.name,consumer.name,good,1,STAPLE_PRICE,[f.owner,payer.id,consumer.id],{purpose,payer:payer.id,consumer:consumer.id,...(mobile?{mobileWard:ward,facility:f.id}: {})});
 return {item:good,facility:f.id,paid:STAPLE_PRICE};
}
// An authored source output may include a ready household serving. The
// ordinary paid production creates the raw lot first; allocating one such
// existing lot to its alternate finished category spends that raw unit.
// No actual manufacturing/preparation procedure is simulated or implied.
function expireSourceProvision(s,c,f){
 const lot=f.sourceHouseholdLot;if(!lot||lot.expiresWeek==null||lot.expiresWeek>s.week)return;
 if(lot.qty!==1||(f.stock[lot.item]||0)<1)throw Error('Recorded source household serving is missing');
 f.stock[lot.item]--;delete f.sourceHouseholdLot;
 const request=s.people[lot.requestOwner]?.sourceProvisionRequest;
 if(request?.status==='allocated'&&request.requestedUnit===lot.requestUnit){request.status='expired';request.endedWeek=s.week;}
 c.spoiled=(c.spoiled||0)+1;c.sourceProvisionFlow.spoiled++;
 receipt(s,c,'source household spoilage',f.name,f.name,lot.item,1,0,[f.owner],{facility:f.id,producedWeek:lot.producedWeek});
}
function prepareSourceProvision(s,c,f,made){
 const def=sourceProvisionDefinition(c),p=s.people[f.owner],ward=facilityWard(f);
 if(!def||!made||f.sourceHouseholdLot||!ownProvisionActor(s,p)||p.locationWard!==ward||!p.rep&&homeWard(s,p)!==ward||!fundedSoleProprietor(f,p)||(f.stock[c.raw]||0)<1)return;
 // A coarse weekly resident has an immediately assessed basic need. A
 // detailed proprietor has an independent day-level schedule and appetite:
 // avoid pre-producing food for someone who has no intention to collect it.
 const request=p.sourceProvisionRequest,r=request?.status==='pending'&&request.dueWeek===s.week&&request.facility===f.id&&request.item===def.product&&request.ward===ward;
 const current=p.schedule?.current,localMealOpportunity=(!current||['sleep','idle','leisure','recovery'].includes(current.action)&&current.until<=clockUnits(s)+28);
 const hunger=p.hungry&&!(p.foodStock>0)&&localMealOpportunity;
 if(p.rep&&!r&&!hunger)return;
 const intent=!p.rep?'weekly basic need':r?'explicit requested portion':'local hunger';
 // One still-uncollected source allotment backs one owner's representative
 // basic need, even if the proprietor controls several food-producing sites.
 if(s.industry.facilities.some(q=>q!==f&&q.owner===p.id&&q.sourceHouseholdLot&&(q.sourceHouseholdLot.expiresWeek==null||q.sourceHouseholdLot.expiresWeek>s.week)))return;
 const item=def.product;f.stock[c.raw]--;f.stock[item]=(f.stock[item]||0)+1;
 const lot={item,qty:1,producedWeek:s.week,expiresWeek:expiringStaple(c,item)?s.week+1:null,intent,...(r?{requestOwner:p.id,requestUnit:request.requestedUnit}:{})};
 f.sourceHouseholdLot=lot;c.converted++;c.byGood[item]=(c.byGood[item]||0)+1;
 const flow=c.sourceProvisionFlow??={prepared:0,drawn:0,spoiled:0};flow.prepared++;
 if(r){request.status='allocated';request.allocatedWeek=s.week;request.allocatedUnit=clockUnits(s);}
 receipt(s,c,'source household output',f.name,f.name,item,1,0,[...new Set([f.owner,...f.weekly])],{facility:f.id,raw:c.raw,rawLots:1,paidWorkers:[...f.weekly],producedWeek:s.week,intent});
}
function spoilStaples(s,c,f){if(expiringStaple(c,'milk')&&(f.stock.milk||0)>0){const spoiled=f.stock.milk;f.stock.milk=0;c.spoiled=(c.spoiled||0)+spoiled;receipt(s,c,'spoilage',f.name,f.name,'milk',spoiled,0);}}
// Independent named cart/stall firms. All prices, capacity and travel
// units below are fictional game contracts, not real shipping instructions.
const OUTLET_CAPITAL=60,OUTLET_WHOLESALE=STAPLE_WHOLESALE_PRICE,OUTLET_LOAD=12,OUTLET_STOCK=24,MARKET_WARD=3;
const outlets=s=>(s.industry?.facilities||[]).filter(f=>f.outlet);
const outletDemand=(s,ward)=>s.wards[ward]?.production?.last?.regionalNamed||0;
const canFoundOutlet=p=>alive(p)&&p.age>=18&&!p.sick&&p.job==null&&p.industryJob==null&&!p.civicJob&&p.transitJob==null;
// Publish only actual unsold representative wholesale lots observed after
// existing named cart dispatches. This notice is historical, no reservation.
function publishWholesale(s){
 const goods=localStapleOffers(s,MARKET_WARD).filter(x=>!x.f.outlet&&x.item!=='milk')
  .map(x=>({facility:x.f.id,name:x.f.name,item:x.item,quantity:uncommittedFinished(s,x.f,x.item),price:OUTLET_WHOLESALE}));
 s.outletSupplyBulletin={week:s.week,ward:MARKET_WARD,goods};
}
export const outletWholesaleLocal=(s,p)=>(p.locationWard??homeWard(s,p))===MARKET_WARD;
export function observeOutletWholesale(s,p){
 if(!outletWholesaleLocal(s,p))throw Error('Visit Market Ward for the public wholesale notice');
 const b=s.outletSupplyBulletin;if(!b||b.week!==s.week)return [];
 p.outletWholesaleObservation=structuredClone(b);return b.goods;
}
export function outletWholesaleView(s,p){
 const rows=observeOutletWholesale(s,p);
 return ['PUBLIC WHOLESALE NOTICE · last dispatch settlement',...rows.map(x=>`${x.name} · ${x.item} · ${x.quantity} lots published at ${x.price}d`),...(rows.length?[]:['No published unsold durable staple lots this week.']), 'Availability can change; a notice is not a reserved order.'].join('\n');
}
const observedSupply=(s,p)=>p.outletWholesaleObservation?.week===s.week?p.outletWholesaleObservation.goods.reduce((n,x)=>n+x.quantity,0):0;
function surveyWholesale(s,p,ward){
 // A coarse person actually follows the same adjacent walking route and
 // reserves the round trip on a non-work day, without free bus travel.
 const units=wardRoundTripUnits(ward,MARKET_WARD);
 if(p.locationWard!==ward||!Number.isFinite(units)||budget(['sleep','eat','prepare','shop',units,actionUnits('openstall')])>UNITS_PER_DAY)return false;
 const walk=dest=>{while(p.locationWard!==dest){const trip=travelPlan(s,p,dest,'walk');if(!trip||!travelStep(s,p,trip))throw Error('Invalid coarse wholesale walk');}};
 walk(MARKET_WARD);observeOutletWholesale(s,p);walk(ward);
 p.outletSurveyTime={week:s.week,day:6,start:24,units,origin:ward,destination:MARKET_WARD};return true;
}

export function openStapleOutlet(s,p,ward=p.locationWard??homeWard(s,p)){
 if(!s.clock||!canFoundOutlet(p)||p.cash<OUTLET_CAPITAL||!observedSupply(s,p)||ward===MARKET_WARD||!s.wards[ward]||!outletDemand(s,ward)||!Number.isFinite(wardRoundTripUnits(MARKET_WARD,ward))||(p.locationWard??homeWard(s,p))!==ward)throw Error('Need a funded local proprietor, published ward demand, a current wholesale notice and actual local presence');
 const f={id:s.industry.facilities.length,chain:'staple-outlet',stage:2,ward,name:p.surname+' Provision Cart and Stall',role:'cart and market worker',outside:false,owner:p.id,shares:{[p.id]:100},offered:0,capacityWorkers:1,capacity:OUTLET_STOCK,cash:0,stock:{},workers:[],weekly:[],closed:false,outlet:{localRetail:true,openingCapital:OUTLET_CAPITAL,founder:p.id,opened:s.week,purchased:0,arrived:0,sold:0,soldThisWeek:0,materialsPaid:0,wages:0,receipts:0,dividends:0,taxes:0,workerUnits:0,usedUnits:0,workByPerson:{},remainingUnits:0,openForWeek:null,inTransit:[],byGood:{}}};
 pay(p,f,OUTLET_CAPITAL,'outlet private capital');s.industry.facilities.push(f);if(s.ordinaryRetailPremises===true)f.outlet.streetDistrict={ward,anchor:'ward:'+ward+':junction',kind:'itinerant provision cart'};event(s,p.name+' funded a neighborhood provision cart and stall','outlet founding',[p.id],{facility:f.id,ward,capital:OUTLET_CAPITAL,demand:outletDemand(s,ward)});return f;
}
// Empty, unfunded outlets are suspended only after repeated real failed
// operating weeks. Existing title, funds, receipts and history remain intact.
// No lifetime cap, no forced liquidation of physical or committed stock.
const outletCanDormant=(f)=>!!f.outlet&&!f.closed&&f.cash<6&&Object.values(f.stock).every(v=>v===0)&&f.outlet.inTransit.length===0&&f.outlet.forwardOrderId==null;
export function reviewOutletDormancy(s,f){
 if(f.closed)return false;
 const a=f.outlet;if(!a)return false;
 if(a.openForWeek===s.week||!outletCanDormant(f)){delete a.dormancyObservation;return false;}
 const prev=a.dormancyObservation;if(prev?.week===s.week)return false;
 a.dormancyObservation={week:s.week,count:prev?.week===s.week-1?prev.count+1:1};
 if(a.dormancyObservation.count<4)return false;
 const released=[...f.workers];
 for(const id of released)clearEmploymentPointer(s.people[id],'industry',f.id);
 f.workers=[];delete f.missedCommutes;f.closed=true;
 if(s.ordinaryRetailPremises===true&&a.site)releaseRetailPremise(s,f);
 a.dormantSince=s.week;a.dormancyReason='four empty, unfunded operating weeks';
 event(s,f.name+' suspended empty unfunded operations','outlet dormancy',[f.owner,...released.filter(id=>id!==f.owner)],{facility:f.id,ward:f.ward,unfundedWeeks:a.dormancyObservation.count,released});
 return true;
}
// The reopening quote is also used by the proprietor's Daybook, so the
// displayed capital and economic eligibility cannot diverge from execution.
export function outletReopeningQuote(s,p,f){
 const a=f?.outlet,needed=f?Math.max(0,OUTLET_CAPITAL-f.cash):null,fail=reason=>({eligible:false,cost:needed,reason});
 if(!s.clock||!a||!f.closed||a.dormantSince==null)return fail('This outlet is not dormant.');
 if(f.owner!==p.id||f.shares[p.id]!==100)return fail('You must hold the sole proprietor title.');
 if(!canFoundOutlet(p))return fail('An available adult proprietor without another job is required.');
 if((p.locationWard??homeWard(s,p))!==f.ward)return fail('Visit your outlet district first.');
 if(p.cash<needed)return fail('You do not have the required recapitalization in cash.');
 if(!observedSupply(s,p))return fail('Read a current Market Ward notice with actual unsold lots.');
 if(!outletDemand(s,f.ward))return fail('No published local funded demand at present.');
 if(Object.values(f.stock).some(v=>v!==0)||a.inTransit.length||a.forwardOrderId!=null)return fail('Stock, shipments or a forward order are still committed.');
 return {eligible:true,cost:needed,reason:''};
}
// Recapitalize an existing stocked and inactive business without granting
// stock, employees, receipts or a replacement title. The quote is an actual
// payroll shortfall, not a guarantee of subsequent custom.
export function outletPayrollQuote(s,p,f){
 const a=f?.outlet,needed=f?Math.max(0,6-f.cash):null,fail=reason=>({eligible:false,cost:needed,reason});
 if(!s.clock||!a||f.closed||a.openForWeek===s.week||!needed||!countStock(f))return fail('Need a stocked inactive open outlet below its actual wage reserve.');
 if(!alive(p)||p.age<18||p.sick||f.owner!==p.id||f.shares[p.id]!==100)return fail('The available adult sole proprietor must authorize payroll capital.');
 if(p.locationWard!==f.ward)return fail('Visit your outlet district first.');
 if(!outletDemand(s,f.ward))return fail('No actual previous paid local demand was recorded.');
 if(p.cash<needed)return fail('The proprietor lacks the actual payroll shortfall.');
 return {eligible:true,cost:needed,reason:''};
}
export function fundOutletPayroll(s,p,f,time){
 const q=outletPayrollQuote(s,p,f);if(!q.eligible)throw Error(q.reason);
 const opening=f.cash,personal=p.cash;pay(p,f,q.cost,'outlet payroll capital');
 const a=f.outlet;a.payrollCapital=(a.payrollCapital||0)+q.cost;
 const r={week:s.week,facility:f.id,ward:f.ward,capital:q.cost,opening,closing:f.cash,personalBefore:personal,personalAfter:p.cash,time};
 a.lastPayrollCapital=r;p.lastOutletPayrollCapital=r;
 event(s,p.name+' funded the payroll reserve of '+f.name,'outlet payroll capitalization',[p.id],{facility:f.id,ward:f.ward,capital:q.cost});
 return r;
}
function willingOutletPayroll(s,p,f){
 const q=outletPayrollQuote(s,p,f);if(!q.eligible)return false;
 const dependents=(p.children||[]).map(id=>s.people[id]).filter(x=>alive(x)&&x.age<18&&homeWard(s,x)===homeWard(s,p)).length;
 if(p.cash-q.cost<4*(1+dependents)||Math.min(countStock(f),outletDemand(s,f.ward))*STAPLE_PRICE<=6)return false;
 const d=disposition(p);
 if(publishedProvisionSearchCount(s,f.ward)&&(d.virtue==='diligence'||d.traits.greed>.35))return true;
 return outletPayrollInvestmentReview(s,p,f)?.invest===true;
}
// Reuse the purchase-side appraisal for a previously trading stock-backed
// outlet. Receipts and a prior paid appointment are evidence, not orders;
// the same local title, household reserve, margin and time rules apply.
export function outletPayrollInvestmentReview(s,p,f){
 if(s.ordinaryOutletPayrollReview!==true||s.ordinaryOutletPortfolioReview!==true)return null;
 const q=outletPayrollQuote(s,p,f);if(!q.eligible)return null;
 const a=f.outlet,flow=s.wards[f.ward]?.production?.last;
 if(!a.sold||!(a.lastWork?.wage>0)||a.lastWork.week<s.week-6||!flow||![s.week,s.week-1].includes(flow.week))return null;
 const paidUnits=flow.regionalNamed||0,offeredUnits=countStock(f),forecastUnits=Math.min(paidUnits,offeredUnits);
 return ordinaryInvestmentPreference(s,p,{kind:'stock-backed outlet payroll',ward:f.ward,demandWeek:s.week-1,supplyWeek:s.week,paidUnits,offeredUnits,forecastUnits,capital:q.cost,margin:STAPLE_PRICE-OUTLET_WHOLESALE,payroll:6});
}
export function prepareOutletPayroll(s,p,line){
 const [cmd,id,extra]=line.trim().split(/\s+/),f=s.industry.facilities[Number(id)],now=clockUnits(s);
 if(cmd!=='fundstall'||!/^\d+$/.test(id??'')||extra!=null||!p.rep)throw Error('Need an available owner for a four-unit payroll capitalization.');
 const q=outletPayrollQuote(s,p,f);if(!q.eligible)throw Error(q.reason);
 if(forced(p)||isOccupied(p,now)||p.restrictedUntil>now)throw Error('Need an available owner for a four-unit payroll capitalization.');
 return {action:'fundstall',facility:f.id,ward:f.ward,amount:q.cost,units:actionUnits('fundstall')};
}
export function finishOutletPayroll(s,p,a){
 const f=s.industry.facilities[a.facility],now=clockUnits(s),q=outletPayrollQuote(s,p,f);
 if(p.schedule?.current!==a||a.action!=='fundstall'||a.until!==now||a.until-a.start!==actionUnits(a)||p.locationWard!==a.ward||!q.eligible||q.cost!==a.amount)return null;
 return fundOutletPayroll(s,p,f,{start:a.start,units:a.units,unit:now,kind:'ordinary timed owner action'});
}
export function chooseOutletPayroll(s,p){
 if(p.id===s.playerId||!p.rep||p.hungry||p.sick||forced(p)||isOccupied(p,clockUnits(s))||p.restrictedUntil>clockUnits(s))return null;
 const f=outlets(s).find(f=>willingOutletPayroll(s,p,f));return f?prepareOutletPayroll(s,p,'fundstall '+f.id):null;
}
function fundCoarseOutletPayroll(s){
 for(const f of outlets(s)){
  const p=s.people[f.owner];if(!p||p.rep||p.id===s.playerId||p.restrictedUntil>clockUnits(s)||!willingOutletPayroll(s,p,f))continue;
  // Same four-unit doorstep business decision fits beside actual local
  // work and travel. No displacement of a previously reserved application.
  const job=workWard(s,p),travel=job==null?0:wardRoundTripUnits(homeWard(s,p),job);
  const prior=[p.lawfulApplicationTime,p.wardApplicationTime,p.outletCapitalTime].filter(x=>x?.week===s.week&&x.day===1).sort((a,b)=>b.start+b.units-a.start-a.units)[0];
  const units=actionUnits('fundstall'),start=Math.max(24,prior?prior.start+prior.units:24);
  if(start+units>32||!Number.isFinite(travel)||budget(['sleep','work','work','eat','prepare','shop',travel,start-24,units])>UNITS_PER_DAY)continue;
  const time={week:s.week,day:1,start,units,ward:f.ward,kind:'coarse owner business action'};
  p.outletCapitalTime=time;fundOutletPayroll(s,p,f,time);
 }
}
export function reopenStapleOutlet(s,p,f){
 const {eligible,cost:needed}=outletReopeningQuote(s,p,f),a=f?.outlet;
 if(!eligible)throw Error('Need the local sole dormant outlet owner, actual recapitalization and observed demand/supply');
 pay(p,f,needed,'outlet recapitalization');if(s.ordinaryRetailPremises===true)a.streetDistrict??={ward:f.ward,anchor:'ward:'+f.ward+':junction',kind:'itinerant provision cart'};a.recapitalized=(a.recapitalized||0)+needed;a.reopenedWeek=s.week;a.reopenings=(a.reopenings||0)+1;delete a.dormantSince;delete a.dormancyObservation;delete a.dormancyReason;f.closed=false;
 event(s,p.name+' recapitalized their existing provision stall','outlet reopening',[p.id],{facility:f.id,ward:f.ward,capital:needed});
 return f;
}

// A holder's private business ledger: never enumerate other people's
// balances or an unobserved wholesale board. The actual timed terminal
// action still runs the shared reopening quote above.
export function outletPortfolioView(s,p){
 const ended=!!s.gameOver||!alive(p),observation=p.outletWholesaleObservation;
 const actorBlock=ended?'The current life has ended.':s.clock&&p.restrictedUntil>clockUnits(s)?'Currently restricted; wait until released.':
  // forced() normalizes a schedule, so call it on a copy in this read-only view.
  forced({...p,schedule:p.schedule?{...p.schedule}:undefined})?'Rest is required before reopening.':'';
 const notice=observation?{week:observation.week,ward:observation.ward,current:observation.week===s.week,goods:observation.goods.map(x=>({name:x.name,item:x.item,quantity:x.quantity,price:x.price}))}:null;
 return {marketWard:MARKET_WARD,canObserve:!ended&&outletWholesaleLocal(s,p),notice,owned:outlets(s).filter(f=>(f.shares?.[p.id]||0)>0).map(f=>{
  const a=f.outlet,quote=outletReopeningQuote(s,p,f),status=f.closed?(a.dormantSince!=null?'dormant':'closed'):a.openForWeek===s.week?'staffed':'idle';
  const payroll=outletPayrollQuote(s,p,f);
  // Use the same preparation as the ordinary timed command; schedule normalization
  // is restricted to a copy so reading one's accounts cannot spend time.
  let payrollBlock=ended?'The current life has ended.':'';
  if(payroll.eligible&&!payrollBlock)try{prepareOutletPayroll(s,{...p,schedule:p.schedule?{...p.schedule}:undefined},'fundstall '+f.id);}catch(e){payrollBlock=e.message;}
  return {id:f.id,name:f.name,ward:f.ward,wardName:s.wards[f.ward]?.name??'Unknown district',share:f.shares[p.id],proprietor:f.owner===p.id,
   cash:f.cash,...(s.ordinaryRetailPremises===true?{premises:a.site??null,streetDistrict:a.streetDistrict??null,weeklyRent:a.rent??null,rentPaid:a.rentPaid||0,leaseAvailable:retailLeaseQuote(s,p,f).eligible}:{}),stock:Object.values(f.stock).reduce((n,v)=>n+v,0),...(s.ordinaryStorefrontAssortments?{products:Object.entries(a.byGood).map(([item,r])=>({item,stock:f.stock[item]||0,inTransit:a.inTransit.filter(x=>x.item===item).reduce((n,x)=>n+x.quantity,0),sold:r.sold,purchased:r.purchased,observed:a.assortment?.observed[item]||0}))}:{}),shipments:a.inTransit.reduce((n,x)=>n+x.quantity,0),workers:f.workers.length,status,
   titleWeek:a.opened,dormantSince:a.dormantSince??null,reopenedWeek:a.reopenedWeek??null,reopenings:a.reopenings||0,
   reopening:{...quote,available:quote.eligible&&!actorBlock,reason:quote.reason||actorBlock,durationUnits:actionUnits('reopenstall')},
   payrollFunding:{...payroll,available:payroll.eligible&&!payrollBlock,reason:payroll.reason||payrollBlock,durationUnits:actionUnits('fundstall')}};
 })};
}

// A proprietor may expand after its actual local outlets earned receipts and
// reached a physical limit. A funded idle stall is not evidence for a second
// allocation of capital. No permanent firm cap or change to manual title rights.
export function localOutletExpansionReview(s,p,ward){
 const existing=outlets(s).filter(f=>!f.closed&&f.owner===p.id&&f.shares?.[p.id]>0&&f.ward===ward);
 const branches=existing.map(f=>{const a=f.outlet,r=a.previousExpansionPeriod;
  const paidDemand=!!r&&r.week===s.week-1&&r.sold>0&&r.paidWork&&r.receipts>0;
  const full=paidDemand&&(r.remainingUnits<2||r.stock+r.shipments>=f.capacity);
  return {facility:f.id,observedWeek:r?.week??null,paidSold:r?.sold??0,paidWork:!!r?.paidWork,remainingUnits:r?.remainingUnits??null,stock:r?.stock??null,shipments:r?.shipments??null,full:!!full};
 });
 return {week:s.week,ward,branches,expand:branches.every(b=>b.full)};
}

// Coarse founders observe their own ward's public paid-import settlement.
// A new neighboring firm may absorb part of that forecast before the next
// shopping week. This is a forecast, not a guaranteed sale or a firm cap.
function initOutlets(s){
 if(!s.clock)return;
 const wards=s.wards.map((w,i)=>({i,demand:outletDemand(s,i),travel:wardRoundTripUnits(MARKET_WARD,i)})).filter(w=>w.i!==MARKET_WARD&&w.demand>0&&Number.isFinite(w.travel)).sort((a,b)=>b.demand-a.demand||a.travel-b.travel||a.i-b.i);
 let assumedSupply=s.ordinaryOutletPortfolioReview===true?(s.outletSupplyBulletin?.goods||[]).reduce((n,x)=>n+x.quantity,0):Infinity;
 const applicationUnits=actionUnits('openstall');
 if(budget(['sleep','work','work','eat','prepare','shop',applicationUnits])>UNITS_PER_DAY)return;
 const enterpriseInterest=p=>{if(s.ordinaryProprietorChoice)return householdBusinessBudget(s,p).risk;const r=new Rng(p.personalitySeed??p.id+813);r.next();return p.traits?.greed??r.next();};
 for(const w of wards){
  let residual=w.demand-outlets(s).filter(f=>!f.closed&&f.ward===w.i&&Math.max(f.outlet.opened,f.outlet.reopenedWeek??0)>=s.week-2).length*OUTLET_LOAD;
  const candidates=s.people.filter(p=>canFoundOutlet(p)&&!p.rep&&p.id!==s.playerId&&p.id>=66&&homeWard(s,p)===w.i&&p.locationWard===w.i&&p.cash>=OUTLET_CAPITAL+4*(1+(p.children||[]).map(id=>s.people[id]).filter(q=>alive(q)&&q.age<18&&homeWard(s,q)===w.i).length))
   .sort((a,b)=>enterpriseInterest(b)-enterpriseInterest(a)||a.id-b.id);
  for(const founder of candidates){
   if(Math.min(OUTLET_LOAD,residual)*(STAPLE_PRICE-OUTLET_WHOLESALE)<=6)break;
   if(!surveyWholesale(s,founder,w.i))continue;
   const available=observedSupply(s,founder),forecast=Math.min(OUTLET_LOAD,residual,available,assumedSupply);
   if(forecast*(STAPLE_PRICE-OUTLET_WHOLESALE)<=6)continue;
   const existing=outlets(s).find(f=>f.closed&&f.outlet.dormantSince!=null&&f.owner===founder.id&&f.shares[founder.id]===100&&f.ward===w.i);
   if(s.ordinaryOutletPortfolioReview===true){
    const review=localOutletExpansionReview(s,founder,w.i);
    founder.lastOutletExpansionReview=review;
    if(!review.expand)continue;
   }
   let preference=null;
   if(s.ordinaryProprietorChoice){
    const offer={kind:existing?'reopen local staple outlet':'found local staple outlet',ward:w.i,demandWeek:s.week-1,supplyWeek:founder.outletWholesaleObservation.week,paidUnits:w.demand,offeredUnits:available,forecastUnits:forecast,capital:existing?Math.max(0,OUTLET_CAPITAL-existing.cash):OUTLET_CAPITAL,margin:STAPLE_PRICE-OUTLET_WHOLESALE,payroll:6};
    preference=ordinaryInvestmentPreference(s,founder,offer);
    founder.lastOrdinaryInvestmentDecision=preference;
    if(!preference.invest)continue;
   }
   const f=existing?reopenStapleOutlet(s,founder,existing):openStapleOutlet(s,founder,w.i);
   if(preference){founder.lastOrdinaryInvestmentDecision={...preference,facility:f.id,personalAfter:founder.cash,facilityAfter:f.cash};f.outlet.lastProprietorDecision=founder.lastOrdinaryInvestmentDecision;}
   f.outlet[existing?'reopeningTime':'foundingTime']={week:s.week,day:6,start:24+founder.outletSurveyTime.units,units:applicationUnits,ward:w.i};f.outlet.forecast={week:s.week-1,paidImportDemand:w.demand,observedSupply:available,observedWeek:s.week,projectedSales:forecast};
   residual-=OUTLET_LOAD;
   if(s.ordinaryOutletPortfolioReview===true)assumedSupply-=forecast;
  }
 }
}
const countStock=f=>Object.values(f.stock).reduce((n,v)=>n+v,0);
function outletWeek(s,f){
 const a=f.outlet;
 if(a.mobileVisit){a.lastMobileVisit=a.mobileVisit;delete a.mobileVisit;}
 if(a.householdReserve){const held=a.householdReserve,r=s.people[held.owner]?.sourceProvisionRequest;if(r?.kind==='outlet'&&r.status==='allocated'&&r.requestedUnit===held.requestUnit){r.status='released';r.endedWeek=s.week;}delete a.householdReserve;}
 if(s.ordinaryOutletPortfolioReview===true){
  const paidWork=a.openForWeek===s.week-1&&a.lastWork?.week===s.week-1&&a.lastWork.wage>0&&a.lastWork.availableUnits>0;
  a.previousExpansionPeriod={week:s.week-1,sold:a.soldThisWeek-(a.lastMobileVisit?.week===s.week-1?a.lastMobileVisit.sold:0),receipts:STAPLE_PRICE*(a.soldThisWeek-(a.lastMobileVisit?.week===s.week-1?a.lastMobileVisit.sold:0)),paidWork,remainingUnits:a.remainingUnits,stock:countStock(f),shipments:a.inTransit.reduce((n,x)=>n+x.quantity,0)};
 }
 const assortment=s.ordinaryStorefrontAssortments===true?recordAssortmentPeriod(a,s.week,Object.fromEntries(Object.entries(a.byGood).map(([k,r])=>[k,{sold:r.sold-(a.assortmentMobileSales?.[k]||0)}]))):null;
 const previousDemand=outletDemand(s,f.ward)+a.soldThisWeek-(a.lastMobileVisit?.week===s.week-1?a.lastMobileVisit.sold:0);a.soldThisWeek=0;a.openForWeek=null;a.remainingUnits=0;f.weekly=[];f.weeklyEffort=0;
 // Already paid, physically dispatched stock arrives regardless of the
 // subsequent shop closure; no new retail sale or procurement while closed.
 const pending=[],delivered=[];for(const shipment of a.inTransit){if(shipment.arrives>s.week){pending.push(shipment);continue;}if(countStock(f)+shipment.quantity>f.capacity)throw Error('Outlet transit capacity violated');f.stock[shipment.item]=(f.stock[shipment.item]||0)+shipment.quantity;a.arrived+=shipment.quantity;a.byGood[shipment.item].arrived+=shipment.quantity;delivered.push(shipment);markForwardArrival(s,f,shipment);const c=s.industry.chains.find(c=>c.goods.includes(shipment.item));receipt(s,c,'outlet delivery',s.industry.facilities[shipment.from].name,f.name,shipment.item,shipment.quantity,0,shipment.workers,{dispatchWeek:shipment.departed,arrivalWeek:s.week,ward:f.ward});}a.inTransit=pending;
 markIdleLawfulPay(s,f);
 if(s.ordinaryRetailPremises===true&&a.site&&!f.closed&&!payRetailRent(s,f))return;
 if(f.closed||(!previousDemand&&!delivered.some(q=>q.mobileWard!=null))||f.cash<6)return;
 const available=()=>localStapleOffers(s,MARKET_WARD).filter(x=>!x.f.outlet&&x.item!=='milk');
 const ready=readyForwardOrder(s,f);if(!countStock(f)&&!available().length&&!ready)return;
 const before=a.wages,effort=wage(s,f,a),units=Math.floor(effort*WORK_DAYS_PER_WEEK*32);if(!units||a.wages===before)return;
 if(f.weekly.length!==1)throw Error("Each cart crew must reserve one paid worker");
 a.workerUnits+=units;for(const id of f.weekly){const work=a.workByPerson[id]??={weeks:0,units:0,wage:0};work.weeks++;work.units+=units;work.wage+=a.wages-before;}a.remainingUnits=units;a.openForWeek=s.week;a.lastWork={week:s.week,workers:[...f.weekly],availableUnits:units,tripUnits:0,handlingUnits:0,serviceUnits:0,wage:a.wages-before};
 // Extra goods bought and paid on a previous shift physically arrive at the
 // home cart first. One actual funded return trip serves the intended ward.
 const mobileDelivery=delivered.filter(x=>x.mobileWard!=null);
 if(s.ordinaryMobileOutletVisits===true&&mobileDelivery.length&&f.weekly.length===1){
  const ward=mobileDelivery[0].mobileWard,round=wardRoundTripUnits(f.ward,ward),lots=mobileDelivery.reduce((n,x)=>n+x.quantity,0);
  if(mobileDelivery.every(x=>x.mobileWard===ward)&&Number.isFinite(round)&&round+lots*2<=a.remainingUnits){
   const remaining={};for(const x of mobileDelivery)remaining[x.item]=(remaining[x.item]||0)+x.quantity;
   a.mobileVisit={week:s.week,origin:f.ward,ward,worker:f.weekly[0],tripUnits:round,stockAtDeparture:lots,sold:0,remaining};
   a.remainingUnits-=round;a.usedUnits+=round;a.lastWork.mobileTripUnits=round;
   event(s,f.name+' served a visiting provision counter in '+s.wards[ward].name,'ordinary mobile outlet visit',[f.owner,f.weekly[0]],{facility:f.id,origin:f.ward,ward,tripUnits:round,stock:lots});
  }
 }
 const trip=wardRoundTripUnits(MARKET_WARD,f.ward),inTransit=a.inTransit.reduce((n,x)=>n+x.quantity,0),stock=countStock(f),mobileLots=a.mobileVisit?.stockAtDeparture||0,homeStock=stock-mobileLots,reservedService=(Math.min(homeStock,previousDemand)+mobileLots)*2;
 const capacity=Math.max(0,Math.min(OUTLET_LOAD,previousDemand-homeStock-inTransit,f.capacity-stock-inTransit,Math.floor((a.remainingUnits-reservedService-trip)/2)));
 const batches=new Map();let sent=0;
 if(ready&&capacity>=ready.held){const shipment=dispatchForwardOrder(s,f,ready),producer=s.industry.facilities[shipment.from],c=s.industry.chains.find(c=>stageFacilities(s,c,'processor').some(f=>f.id===producer.id));batches.set('forward:'+ready.id,shipment);sent+=shipment.quantity;receipt(s,c,'outlet forward pickup',producer.name,f.name,shipment.item,shipment.quantity,0,[producer.owner,f.owner,...f.weekly],{order:ready.id,departureWeek:s.week,arrivalWeek:s.week+1,ward:f.ward});}
 const max=Math.min(capacity-sent,Math.floor(f.cash/OUTLET_WHOLESALE));for(let n=0;n<max;n++){const offers=available();if(!offers.length)break;const selected=assortment?chooseAssortmentOffer(offers,Object.fromEntries(Object.entries(f.stock).map(([k,v])=>[k,v-mobileReserved(s,f,k)])),
 Object.fromEntries([...a.inTransit,...batches.values()].filter(x=>x.mobileWard==null).reduce((m,x)=>m.set(x.item,(m.get(x.item)||0)+x.quantity),new Map())),
 Object.fromEntries(offers.map(x=>[x.item,Math.max(assortment.observed[x.item]||0,Math.ceil(previousDemand/new Set(offers.map(q=>q.item)).size))])),()=>({margin:STAPLE_PRICE-OUTLET_WHOLESALE,cost:OUTLET_WHOLESALE})):offers[(s.week+n)%offers.length];
 if(!selected)break;const {c,f:producer,item}=selected;
 if(assortment)assortment.purchases[item]=(assortment.purchases[item]||0)+1;
 pay(f,producer,OUTLET_WHOLESALE,'staple wholesale dispatch');producer.stock[item]--;c.delivered++;a.purchased++;a.materialsPaid+=OUTLET_WHOLESALE;(a.byGood[item]??={purchased:0,arrived:0,sold:0}).purchased++;const key=producer.id+':'+item,shipment=batches.get(key)||{from:producer.id,item,quantity:0,paid:0,departed:s.week,arrives:s.week+1,origin:MARKET_WARD,ward:f.ward,workers:[...f.weekly]};shipment.quantity++;shipment.paid+=OUTLET_WHOLESALE;batches.set(key,shipment);receipt(s,c,'outlet dispatch',producer.name,f.name,item,1,OUTLET_WHOLESALE,[producer.owner,f.owner,...f.weekly],{departureWeek:s.week,arrivalWeek:s.week+1,ward:f.ward});sent++;}
 if(sent){a.inTransit.push(...batches.values());a.lastWork.tripUnits=trip;a.lastWork.handlingUnits=sent*2;a.remainingUnits-=trip+sent*2;a.usedUnits+=trip+sent*2;a.lastDispatch={week:s.week,quantity:sent,ward:f.ward,workers:[...f.weekly]};}
 const owner=s.people[f.owner],r=owner?.sourceProvisionRequest;
 if(r?.kind==='outlet'&&r.status==='pending'&&r.dueWeek===s.week&&r.facility===f.id&&r.ward===f.ward&&owner.rep&&ownProvisionActor(s,owner)&&owner.locationWard===f.ward&&fundedSoleProprietor(f,owner)&&!s.industry.facilities.some(q=>q!==f&&q.owner===owner.id&&(q.sourceHouseholdLot&&(q.sourceHouseholdLot.expiresWeek==null||q.sourceHouseholdLot.expiresWeek>s.week)||q.outlet?.householdReserve?.week===s.week))&&delivered.some(q=>q.mobileWard==null&&q.item===r.item&&q.paid>0&&q.quantity>0&&q.from===r.shipment.from&&q.departed===r.shipment.departed&&q.arrives===r.shipment.arrives)&&(f.stock[r.item]||0)>mobileReserved(s,f,r.item)){
  a.householdReserve={item:r.item,qty:1,week:s.week,owner:owner.id,requestUnit:r.requestedUnit};r.status='allocated';r.allocatedWeek=s.week;r.allocatedUnit=clockUnits(s);
  const c=s.industry.chains.find(c=>c.localRetail&&c.goods.includes(r.item));receipt(s,c,'outlet household reservation',f.name,f.name,r.item,1,0,[owner.id],{facility:f.id,requestUnit:r.requestedUnit,dispatchWeek:r.shipment.departed,arrivalWeek:s.week});
 }
}
// Buy extra physical stock only after normal home dispatches. A second actual
// round trip spends paid crew time, retains one next wage, and never diverts
// existing home stock. Destination stock remains part of the same legal firm.
export function planMobileOutletDispatches(s){
 if(s.ordinaryMobileOutletVisits!==true)return;
 const carts=outlets(s).filter(f=>!f.closed&&f.outlet.openForWeek===s.week&&f.weekly.length===1);
 const demand=s.wards.map((w,i)=>({ward:i,week:w.production?.last?.week??null,regional:w.production?.last?.regionalNamed||0}));s.outletWardDemandNotice={week:s.week,wards:demand};
 const committed=new Set(outlets(s).flatMap(f=>f.outlet.inTransit.filter(x=>x.mobileWard!=null).map(x=>x.mobileWard)));
 const staffed=i=>carts.some(f=>f.ward===i&&countStock(f)>0);
 // Local core and elective household purchases have already cleared this
 // settlement. Additional deliveries acquire only the actual stock left.
 const surplusOffers=()=>localStapleOffers(s,MARKET_WARD).filter(x=>!x.f.outlet&&x.item!=='milk');
 for(const f of carts){
  const a=f.outlet,worker=s.people[f.weekly[0]],home=f.ward;
  if(!worker||worker.rep||a.lastWork?.wage<=0||a.lastDispatch?.week!==s.week||a.inTransit.some(x=>x.mobileWard!=null))continue;
  const round=wardRoundTripUnits(home,MARKET_WARD),stock=countStock(f),pipeline=a.inTransit.reduce((n,x)=>n+x.quantity,0);
  const payrollReserve=f.workers.reduce((n,id)=>n+industrialActualWage(f,a,id,s.week+1),0),cap=Math.min(OUTLET_LOAD,f.capacity-stock-pipeline,Math.floor((f.cash-payrollReserve)/OUTLET_WHOLESALE),Math.floor((a.remainingUnits-2*stock-round)/2));
  if(!Number.isFinite(round)||cap<1)continue;
  const choices=demand.filter(q=>q.ward!==home&&q.ward!==MARKET_WARD&&q.regional>0&&!staffed(q.ward)&&!committed.has(q.ward)).map(q=>({...q,trip:wardRoundTripUnits(home,q.ward)})).filter(q=>Number.isFinite(q.trip)&&q.trip+2*cap<=WORK_DAYS_PER_WEEK*32).sort((x,y)=>y.regional-x.regional||x.trip-y.trip||x.ward-y.ward);
  const target=choices[0];if(!target)continue;
  let sent=0;const batches=new Map(),limit=Math.min(cap,target.regional);
  for(let n=0;n<limit;n++){
   const offers=surplusOffers();if(!offers.length)break;
   const {c,f:producer,item}=offers[(s.week+n)%offers.length];pay(f,producer,OUTLET_WHOLESALE,'staple wholesale dispatch');producer.stock[item]--;c.delivered++;a.purchased++;a.materialsPaid+=OUTLET_WHOLESALE;(a.byGood[item]??={purchased:0,arrived:0,sold:0}).purchased++;
   const key=producer.id+':'+item,shipment=batches.get(key)||{from:producer.id,item,quantity:0,paid:0,departed:s.week,arrives:s.week+1,origin:MARKET_WARD,ward:home,mobileWard:target.ward,workers:[...f.weekly]};shipment.quantity++;shipment.paid+=OUTLET_WHOLESALE;batches.set(key,shipment);receipt(s,c,'outlet mobile stock dispatch',producer.name,f.name,item,1,OUTLET_WHOLESALE,[producer.owner,f.owner,...f.weekly],{departureWeek:s.week,arrivalWeek:s.week+1,ward:home,mobileWard:target.ward});sent++;
  }
  if(sent){a.inTransit.push(...batches.values());a.lastWork.tripUnits+=round;a.lastWork.handlingUnits+=sent*2;a.remainingUnits-=round+sent*2;a.usedUnits+=round+sent*2;committed.add(target.ward);a.lastMobileDispatch={week:s.week,ward:target.ward,quantity:sent,tripUnits:round,workers:[...f.weekly],paidDemand:target.regional};}
 }
}
export function leaseOrdinaryOutlet(s,p,f){
 const q=retailLeaseQuote(s,p,f);if(!q.eligible)throw Error(q.reason);
 const site=claimRetailPremise(s,f,q.offer);
 event(s,p.name+' leased a fixed neighborhood shop after actual paid cart demand','retail premises lease',[p.id],{facility:f.id,site:site.id,ward:f.ward,rent:q.offer.rent,forecast:q.forecast,reserve:q.reserve,unmet:q.unmet});
 return site;
}
function reviewFixedRetailLeases(s){
 if(s.ordinaryRetailPremises!==true)return;
 for(const f of outlets(s)){
  const p=s.people[f.owner],a=f.outlet;if(!p||p.rep||p.id===s.playerId||!canFoundOutlet(p)||p.outletLeaseTime?.week===s.week||p.outletSurveyTime?.week===s.week||p.schedule?.current)continue;
  const q=retailLeaseQuote(s,p,f);if(!q.eligible||budget(['sleep','work','work','eat','prepare','shop',actionUnits('leaseoutlet')])>UNITS_PER_DAY)continue;
  const pref=ordinaryInvestmentPreference(s,p,{kind:'retail lease',ward:f.ward,demandWeek:s.week-1,supplyWeek:s.week,paidUnits:q.forecast,offeredUnits:q.forecast,forecastUnits:q.forecast,capital:0,margin:STAPLE_PRICE-OUTLET_WHOLESALE,payroll:q.wage+q.offer.rent});
  if(!pref.invest)continue;
  p.outletLeaseTime={week:s.week,day:6,start:24,units:actionUnits('leaseoutlet'),ward:f.ward};leaseOrdinaryOutlet(s,p,f);
 }
}
export function finishStapleRetail(s){
 if(!s.clock||!s.industry)return;
 // Existing periodic appetite is explicitly elective, one extra serving at
 // most, and never before the purchaser's actual household core provision.
 for(const ward of s.wards.keys())settleWardElectiveStaples(s,ward);
 if(s.ordinaryMobileOutletVisits===true){planMobileOutletDispatches(s);publishWholesale(s);}
 for(const c of s.industry.chains.filter(c=>c.localRetail))for(const f of stageFacilities(s,c,'processor')){spoilStaples(s,c,f);dividend(s,f);}
 reviewFixedRetailLeases(s);
 for(const f of s.industry.facilities.filter(f=>f.outlet&&!f.closed))dividend(s,f);
}
function settleIndustryHouseholds(s,c,h,localWorkshops){
    // Actual household purchases from the conventional exchange, with named payers.
    if(h){
      const customers=s.people.filter(p=>(!s.criminalMarkets||!controlled.has(h.product)||p.lastControlledWeek!==s.week)&&alive(p)&&p.age>=18&&!p.rep&&p.cash>=h.price&&p.id%h.cadence===s.week%h.cadence&&(s.ordinaryDurableLifecycle!==true||!h.possession||durableReplacementDue(s,p,{...h.possession,product:h.product})));
      // The exchange's public demand record counts actual due funded ordinary requests;
      // requests are not payments and do not reveal individual household finances.
      const publishStartup=s.ordinaryIndustrialStartupOffers===true&&c.network&&!c.localRetail&&!c.sourceOutside&&!c.processorRecipe&&!h.possession&&h.product===c.main&&!localWorkshops;
      const requested=publishStartup?Math.min(customers.length,h.cap??customers.length):0;
      let fulfilled=0;
      let funded=0,missed=0;const workmanship=qualityByBase(s,h.product)?{funded:0,missed:0}:null;
      if(entryMeter(s)&&householdWorkshop(c,h))entryMeter(s)(h.product,customers.filter(p=>p.homeWard===workshopWard).map(p=>p.id));
      for(const p of h.cap==null?customers:customers.slice(0,h.cap)){
       let qualityChoice=null;const beforeCash=p.cash,regionalAvailable=s.region.stock[h.product]>0;
       if(localWorkshops&&p.homeWard===workshopWard&&coarseAttendance(s,p,workshopWard)){
        funded++;
        const observed=offers(s,p,true);
        const best=observed.filter(q=>q.product===h.product&&q.stock&&p.cash>=q.price&&(!s.region.stock[h.product]||q.price<=h.price)).sort((a,b)=>a.price-b.price)[0];
        if(workmanship){qualityChoice=chooseWorkmanship(s,p,h,observed,best);if(qualityChoice.interested)workmanship.funded++;if(qualityChoice.missed)workmanship.missed++;if(qualityChoice.offer){const purchase=order(s,p,qualityChoice.offer,p,true);recordWorkmanshipChoice(s,p.durables.find(x=>x.id===purchase.item),qualityChoice,beforeCash,regionalAvailable);continue;}}
        if(best){const purchase=order(s,p,best,p,true);recordWorkmanshipChoice(s,p.durables.find(x=>x.id===purchase.item),qualityChoice,beforeCash,regionalAvailable);continue;}
        if(!(s.region.stock[h.product]>0)){failedVisit(s,p);missed++;}
       }
       if(!(s.region.stock[h.product]>0)){if(localWorkshops)continue;break;}
       if(h.possession){if(s.ordinaryDurableLifecycle===true&&!durableReplacementDue(s,p,{...h.possession,product:h.product}))continue;const purchased=purchaseDurable(s,{payer:p,seller:s.region,definition:{...h.possession,product:h.product},price:h.price,household:true,replaceExpiredHousehold:true});recordWorkmanshipChoice(s,purchased,qualityChoice,beforeCash,regionalAvailable);c.durableSales??={};c.durableSales[h.product]=(c.durableSales[h.product]||0)+1;}
       else{pay(p,s.region,h.price);consume(s,p,h.product,h.price,{seller:{kind:"exchange"}});s.region.stock[h.product]--;c.consumed[h.product]=(c.consumed[h.product]||0)+1;}
       receipt(s,c,h.kind,'regional exchange',p.name,h.product,1,h.price,[p.id]);
       if(publishStartup)fulfilled++;
      }
      if(localWorkshops)publishOrders(s,h.product,funded,missed,workmanship);
      if(publishStartup)(s.industry.ordinaryDemandNotices??={})[c.id]={week:s.week,item:h.product,price:h.price,funded:requested,filled:fulfilled,unfilled:requested-fulfilled,exchangeStock:s.region.stock[h.product]||0};
    }
}
function settleCompetitiveStaples(s,c){
 const sources=stageFacilities(s,c,'source'),carriers=stageFacilities(s,c,'carrier'),processors=stageFacilities(s,c,'processor');
 const inputNotice=s.ordinaryIndustrialStartupOffers===true&&!c.sourceOutside&&!c.processorRecipe&&!c.transportPolicy?(s.industry.ordinaryInputDemandNotices??={})[c.id]={week:s.week,item:c.raw,price:industryTransferPrice('carrier'),funded:0,filled:0,unfilled:0}:null;
 const transfer=(sellers,buyer,wanted,kind)=>{
  let remaining=Math.max(0,wanted);
  const eligible=sellers.filter(f=>!f.closed&&(f.stock[c.raw]||0)>0);
  const ordered=rankNetworkSuppliers(s,buyer,eligible,c.raw,wanted);
  for(const seller of ordered){
   if(!remaining)break;
   const room=Math.max(0,buyer.capacity-Object.values(buyer.stock).reduce((a,b)=>a+b,0)),request=Math.min(remaining,room);
   if(!request)break;
   remaining-=move(s,c,seller,buyer,c.raw,request,kind,{supplier:seller.id,buyer:buyer.id});
  }
  return wanted-remaining;
 };
 const sourceEffort=sources.map(f=>{if(s.clock)expireSourceProvision(s,c,f);return wage(s,f,c);}),carrierEffort=carriers.map(f=>wage(s,f,c));
 const prior=processors.map(f=>settleRootForward(s,c,f));
 const secondary=c.goods[1],ordersByBuyer=new Map();
 if(!c.localRetail&&s.ordinaryCoproductAllocation===true&&(s.region.stock[secondary]||0)===0)
  for(const f of processors)for(const o of workshopInputDemand(s,f,secondary))ordersByBuyer.set(o.buyer,o);
 let coproductNeed=[...ordersByBuyer.values()].reduce((n,o)=>n+o.quantity,0);
 const exchangeStock=item=>(s.region.stock[item]||0)+processors.reduce((n,p)=>n+(p.stock[item]||0),0);
 for(const [i,f] of processors.entries()){
  const forward=prior[i],paid=Math.floor(wage(s,f,c,forward)*PROCESSOR_RAW_PER_WORKER),completed=Array.isArray(forward)?forward:forward?[forward]:[];
  for(const order of completed){const carrier=s.industry.facilities[order.carrier];receipt(s,c,'forward raw delivery',carrier.name,f.name,c.raw,order.quantity,order.materials,[carrier.owner,f.owner,order.worker],{order:order.id,supplier:carrier.id,buyer:f.id});receipt(s,c,'forward order finished',f.name,f.name,order.item,order.quantity,order.paid,[order.worker,f.owner],{order:order.id});}
  const reservedPrimary=completed.filter(o=>o.item===c.main).reduce((n,o)=>n+o.quantity,0);
  const mainRoom=c.localRetail?f.networkOutputLimit-(f.stock[c.main]||0):c.limit-exchangeStock(c.main);
  const desired=Math.max(0,Math.min(f.networkPrimaryLimit-reservedPrimary,mainRoom));
  const secondaryRoom=c.localRetail?f.networkSecondaryLimit-(f.stock[secondary]||0):Math.min(f.networkSecondaryLimit,PROCESSOR_SECONDARY_LIMIT-exchangeStock(secondary));
  const extraRoom=Math.max(0,secondaryRoom);
  const requested=Math.max(0,Math.min(paid,desired+extraRoom)-(f.stock[c.raw]||0));
  const fundedInput=inputNotice?Math.min(requested,Math.floor(f.cash/inputNotice.price),Math.max(0,f.capacity-Object.values(f.stock).reduce((n,v)=>n+v,0))):0;
  const deliveredInput=transfer(carriers,f,requested,'delivered');
  if(inputNotice){inputNotice.funded+=fundedInput;inputNotice.filled+=deliveredInput;inputNotice.unfilled+=Math.max(0,fundedInput-deliveredInput);}
  const raw=f.stock[c.raw]||0,reserve=Math.min(raw,paid,extraRoom,coproductNeed);
  const primary=Math.min(raw-reserve,paid-reserve,desired),extra=Math.min(Math.max(0,raw-primary),Math.max(0,paid-primary),extraRoom);
  coproductNeed-=reserve;
  for(const [item,q] of [[c.main,primary],[secondary,extra]])if(q){f.stock[c.raw]-=q;f.stock[item]=(f.stock[item]||0)+q;c.converted+=q;c.byGood[item]=(c.byGood[item]||0)+q;receipt(s,c,'abstract conversion',f.name,f.name,item,q,0,f.weekly,{facility:f.id});}
  if(c.localRetail&&c.id==='grain')for(const bakery of s.firms.filter(b=>b.market==='bread'&&!b.closed)){const q=move(s,c,f,bakery,'grain',Math.min(uncommittedFinished(s,f,'grain'),Math.max(0,12-(bakery.stock.grain||0))),'local business supply',{supplier:f.id,buyer:bakery.id});c.delivered+=q;}
 }
 if(c.localRetail&&!s.clock){for(const p of s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=16&&(p.id+s.week)%7===0).sort((a,b)=>a.id-b.id)){
  const goods=c.id==='grain'?['corn','grain']:p.id%2?[...c.goods].reverse():c.goods;
  const item=goods.find(g=>processors.some(f=>(f.stock[g]||0)>0));const f=processors.find(f=>(f.stock[item]||0)>0);if(!f)break;
  pay(p,f,4,'household provisions');f.stock[item]--;c.delivered++;c.consumed[item]=(c.consumed[item]||0)+1;receipt(s,c,'household consumption',f.name,p.name,item,1,4,[f.owner,p.id]);
 }for(const f of processors)spoilStaples(s,c,f);}
 if(!c.localRetail){
  if(c.id==='livestock')footwearWeek(s,processors,c);
  for(const f of processors)for(const good of c.goods){const q=move(s,c,f,s.region,good,f.stock[good]||0,'exchange sale',{supplier:f.id});c.delivered+=q;}
 }
 const h=demandDefinition(c),localWorkshops=s.workshops&&householdWorkshop(c,h);
 if(localWorkshops)operate(s,h.product,carriers,{wage,markIdleLawfulPay,chain:c,receipt});
 const season=s.week%52,yieldPerWorker=c.seasonal?(season>=28&&season<=43?24:0):12;
 for(const [i,f] of sources.entries()){
  const made=Math.min(Math.floor(sourceEffort[i]*yieldPerWorker),Math.max(0,f.capacity-Object.values(f.stock).reduce((a,b)=>a+b,0)));
  if(made){f.stock[c.raw]=(f.stock[c.raw]||0)+made;c.created+=made;receipt(s,c,'farm output',f.name,f.name,c.raw,made,0,f.weekly,{facility:f.id});}
  if(s.clock)prepareSourceProvision(s,c,f,made);
 }
 // New risk-funded carriers replenish only against actual funded processor
 // purchases this settlement, after existing sellers' physical commitments.
 // This avoids spending the new wage reserve on phantom throughput.
 const startupCarriers=inputNotice?carriers.filter(f=>f.startupTrial?.stage==='carrier'):[];
 for(const [i,f] of carriers.entries())if(!startupCarriers.includes(f))transfer(sources,f,Math.floor(carrierEffort[i]*12),'transport departure');
 for(const f of startupCarriers){
  const stock=carriers.reduce((n,x)=>n+(x.stock[c.raw]||0),0),need=Math.max(0,inputNotice.funded-stock);
  transfer(sources,f,Math.min(Math.floor(carrierEffort[carriers.indexOf(f)]*12),need),'transport departure');
 }
 settleIndustryHouseholds(s,c,h,localWorkshops);
}
export function industryWeek(s){
  const d=s.industry;if(!d)return;
  // Settle already-earned former obligations against actual facility cash
  // before new operations. No former worker becomes present production.
  for(const c of d.chains)for(const id of c.facilities)settleIndustrialFormerClaims(s,d.facilities[id],c);
  const primaryPlans=planProcessorPrimary(s);
  for(const c of d.chains){
    if(c.network){settleCompetitiveStaples(s,c);continue;}
    if(c.processorRecipe&&!s.clock)continue;
    if(c.directSource){directSourceWeek(s,c,d.facilities[c.facilities[0]]);continue;}
    const facilities=c.facilities.map(id=>d.facilities[id]),source=facilities[0],processor=facilities.at(-1),carriers=facilities.slice(1,-1),carrier=carriers.at(-1);
    if(s.clock)expireSourceProvision(s,c,source);
    const sc=wage(s,source,c),carrierEffort=carriers.map(f=>wage(s,f,c));if(c.transportPolicy)for(const [i,f] of carriers.entries())carrierWork(s,c,f,carrierEffort[i]);const forward=settleRootForward(s,c,processor),pc=wage(s,processor,c,forward);
    for(const order of Array.isArray(forward)?forward:forward?[forward]:[]){receipt(s,c,'forward raw delivery',carrier.name,processor.name,c.raw,order.quantity,order.materials,[carrier.owner,processor.owner,order.worker],{order:order.id});receipt(s,c,'forward order finished',processor.name,processor.name,order.item,order.quantity,order.paid,[order.worker,processor.owner],{order:order.id});}
    const plan=primaryPlans.get(processor.id),primaryLimit=plan?.primaryLimit??PROCESSOR_PRIMARY_LIMIT;const desired=Math.max(0,Math.min(c.limit-((c.localRetail||c.businessInput?.item===c.main||c.durableRetail?.product===c.main?processor:s.region).stock[c.main]||0),primaryLimit));
    // The preexisting carrier inventory is delivered; newly sourced lots wait for the next weekly settlement.
    const paidCapacity=Math.floor(pc*PROCESSOR_RAW_PER_WORKER),legacyInbound=Math.min(paidCapacity,carrier.stock[c.raw]||0);
    // Optional local staple reorder: consume held inputs first and buy only
    // the unmet raw requirement of this actual paid shift. Forward orders
    // have already settled through their own reservation and are unchanged.
    const secondaryRoom=Math.max(0,PROCESSOR_SECONDARY_LIMIT-(processor.stock[c.goods[1]]||0));
    const currentRawRequirement=Math.min(paidCapacity,desired+secondaryRoom);
    const reserve=s.ordinaryStockAwareProcurement===true&&s.ordinaryInventoryReserve===true&&c.localRetail
      ?inventoryReserveQuote(s,c,processor,carrier,paidCapacity,currentRawRequirement):null;
    const recipePlan=c.processorRecipe?planRecipeInputs(s,c,processor,carrier,paidCapacity,desired,Math.max(0,PROCESSOR_SECONDARY_LIMIT-(s.region.stock[c.goods[1]]||0)),receipt):null;
    const inbound=recipePlan?recipePlan.inbound:reserve?reserve.wanted:s.ordinaryStockAwareProcurement===true&&c.localRetail
      ?Math.min(legacyInbound,Math.max(0,currentRawRequirement-(processor.stock[c.raw]||0)))
      :legacyInbound;
    if(c.transportPolicy)carrierMove(s,c,carrier,carrier,processor,c.raw,inbound,'delivered');else move(s,c,carrier,processor,c.raw,inbound,'delivered');
    if(reserve)recordInventoryReserve(s,c,processor,reserve);
    const raw=processor.stock[c.raw]||0;
    const secondary=c.goods[1],secondaryStock=(c.localRetail?processor:s.region).stock[secondary]||0;
    // A recipe has already preflighted its primary and secondary raw inputs
    // together. Standing workshop allocation is for the ordinary capacity
    // path; it must not invalidate an already-paid multi-input plan.
    const orders=!recipePlan&&s.ordinaryCoproductAllocation===true&&industryPolicy(processor).local&&secondary&&
      !(processor.stock[secondary]>0)&&!(secondaryStock>0)?workshopInputDemand(s,processor,secondary):[];
    const reserveSecondary=Math.min(raw,paidCapacity,Math.max(0,PROCESSOR_SECONDARY_LIMIT-secondaryStock),
      orders.reduce((sum,o)=>sum+o.quantity,0));
    const n=Math.min(raw-reserveSecondary,paidCapacity-reserveSecondary,desired,recipePlan?recipePlan.primary:Infinity);
    if(n){
      const supplementary=recipePlan?consumeRecipeSupplement(s,c,processor,n):null;
      processor.stock[c.raw]-=n;processor.stock[c.main]=(processor.stock[c.main]||0)+n;c.converted+=n;c.byGood[c.main]=(c.byGood[c.main]||0)+n;
      receipt(s,c,'abstract conversion',processor.name,processor.name,c.main,n,0,processor.weekly,supplementary?{supplementary}:null);if(plan&&n>PROCESSOR_PRIMARY_LIMIT){const row={...plan,week:s.week,actualExtra:n-PROCESSOR_PRIMARY_LIMIT,paidWorkers:[...processor.weekly]};c.lastAdaptivePrimary=row;c.adaptivePrimaryUnits=(c.adaptivePrimaryUnits||0)+row.actualExtra;event(s,processor.name+' used extra actual paid output capacity','ordinary processor supply expansion',[processor.owner,...processor.weekly],row);}
    }
    // Additional products are game inventory categories, not manufacturing recipes.
    const extra=Math.min(processor.stock[c.raw]||0,Math.max(0,paidCapacity-n),Math.max(0,PROCESSOR_SECONDARY_LIMIT-((c.localRetail?processor:s.region).stock[secondary]||0)));
    if(extra){processor.stock[c.raw]-=extra;processor.stock[secondary]=(processor.stock[secondary]||0)+extra;c.converted+=extra;c.byGood[secondary]=(c.byGood[secondary]||0)+extra;receipt(s,c,'abstract conversion',processor.name,processor.name,secondary,extra,0,processor.weekly);}
    if(reserveSecondary&&extra){
      const row={week:s.week,facility:processor.id,item:secondary,quantity:Math.min(reserveSecondary,extra),
        orders,paidWorkers:[...processor.weekly],paidCapacity,primary:n,secondary:extra};
      c.lastCoproductAllocation=row;event(s,processor.name+' allocated paid output to funded workshop demand','ordinary coproduct allocation',[processor.owner,...processor.weekly],row);
    }
    if(c.id==='livestock')footwearWeek(s,processor,c);
    if(c.localRetail){
      // Named local buyers pay the actual producer. A bakery is an industrial
      // customer; households purchase only from available physical inventory.
      if(c.id==='grain'){
        const bakery=s.firms.find(b=>b.market==='bread'&&!b.closed);
        if(bakery){const qty=move(s,c,processor,bakery,'grain',Math.min(s.ordinaryForwardOrderTemplates===true?uncommittedFinished(s,processor,'grain'):processor.stock.grain||0,Math.max(0,12-(bakery.stock.grain||0))),'local business supply');c.delivered+=qty;}
      }
      // The historical opening settlement has no named weekly provision
      // record. Preserve its original paid purchases; playable weeks use
      // actual named core and elective servings in the ward settlement.
      if(!s.clock){const customers=s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=16&&(p.id+s.week)%7===0).sort((a,b)=>a.id-b.id);
       for(const p of customers){
        const good=(c.id==='grain'?['corn','grain']:p.id%2?[...c.goods].reverse():c.goods).find(g=>(processor.stock[g]||0)>0);
        if(!good)break;
        pay(p,processor,4,'household provisions');processor.stock[good]--;c.delivered++;c.consumed[good]=(c.consumed[good]||0)+1;
        receipt(s,c,'household consumption',processor.name,p.name,good,1,4,[processor.owner,p.id]);
       }
       spoilStaples(s,c,processor);
      }
    }else for(const good of c.goods){if(c.durableRetail?.product===good||c.businessInput?.item===good&&!(c.transportPolicy?.openingExchange&&!s.clock))continue;const wanted=processor.stock[good]||0;let q;if(c.processorRecipe&&good===c.main){const price=c.processorRecipe.primaryWholesale;q=trade(processor,s.region,good,price,wanted);receipt(s,c,'exchange sale',processor.name,'regional exchange',good,q,q*price,[processor.owner]);}else q=move(s,c,processor,s.region,good,wanted,'exchange sale');c.delivered+=q;}
    // Workshop deliveries have the same one-period freight lag as the incumbent.
    const h=demandDefinition(c);
    const localWorkshops=s.workshops&&householdWorkshop(c,h);
    if(localWorkshops)operate(s,h.product,carrier,{wage,markIdleLawfulPay,chain:c,receipt});
    const harvestWeek=s.week%52;const yieldPerWorker=c.seasonal?(harvestWeek>=28&&harvestWeek<=43?24:0):12;
    const made=Math.min(Math.floor(sc*yieldPerWorker),Math.max(0,source.capacity-Object.values(source.stock).reduce((a,b)=>a+b,0)),c.transportPolicy?.landOutputLimit??Infinity);
    if(made){source.stock[c.raw]=(source.stock[c.raw]||0)+made;c.created+=made;receipt(s,c,c.sourceOutside?'external sourced lots':'farm output',source.name,source.name,c.raw,made,0,source.weekly);}
    if(s.clock)prepareSourceProvision(s,c,source,made);
    // Settle upstream edges in reverse so a shipment cannot teleport through several carriers in one period.
    for(let i=carriers.length-1;i>=0;i--){const from=i===0?source:carriers[i-1],to=carriers[i],wanted=Math.min(Math.floor(carrierEffort[i]*12),from.stock[c.raw]||0);if(c.transportPolicy)carrierMove(s,c,to,from,to,c.raw,wanted,'transport departure');else move(s,c,from,to,c.raw,wanted,'transport departure');}
    settleIndustryHouseholds(s,c,h,localWorkshops);
  }
  if(s.clock){
   settleFreight(s);
   settleExternalDispatch(s);
   for(const f of outlets(s)){outletWeek(s,f);reviewOutletDormancy(s,f);}publishWholesale(s);initOutlets(s);
   for(const p of s.people){const r=p.sourceProvisionRequest;if(r?.status==='pending'&&r.dueWeek<=s.week){r.status='lapsed';r.endedWeek=s.week;r.reason=r.kind==='outlet'?'No eligible local paid cart allocation at settlement':'No eligible local paid source allocation at settlement';}}
  }
  for(const f of d.facilities)if(!f.construction&&!f.outlet&&f.chain!=='footwear'&&!(s.clock&&d.chains.some(c=>(c.localRetail||c.businessInput)&&stageFacilities(s,c,'processor').some(p=>p.id===f.id))))dividend(s,f);
}
// Optional authored ordinary business-input channel. The existing firm's
// funded restocking decision remains authority; only actual local physical
// supplier stock at no premium to its existing outside quote may substitute.
function staffedBusinessSupplier(s,f){
 return !!f&&!f.closed&&!f.outside&&f.weeklyWeek===s.week&&f.weekly.some(id=>{const p=s.people[id];return alive(p)&&!p.sick&&p.industryJob===f.id&&p.lastLawfulPay?.week===s.week&&p.lastLawfulPay.facility===f.id&&p.lastLawfulPay.amount>0;});
}
function paidBusinessWorker(s,b){
 return b.payrollReceipt?.week===s.week?b.payrollReceipt.employees.find(x=>{const p=s.people[x.person];return x.paid>0&&!x.sick&&x.recordedWorkUnits>0&&alive(p)&&!p.sick&&p.job===b.id;})?.person:null;
}
export function fundedBusinessBuyer(s,b){
 if(!b||!s.firms.includes(b)||b.closed||!lawfulStandaloneFirm(b))return false;
 return b.shiftCost>0||paidBusinessWorker(s,b)!=null||!!ownerInputAttendance(s,b);
}
const ordinaryInput=(b,item,closedObservation=false)=>!!b&&(!b.closed||closedObservation)&&lawfulStandaloneFirm(b)&&inputs[b.market]===item&&!controlled.has(item)&&item!=='smuggled silk';
const reservedBuyerRoom=b=>Math.max(0,b.capacity-Object.values(b.stock).reduce((a,x)=>a+x,0)-(b.freight||[]).reduce((a,x)=>a+x.qty,0));
// Sanitized actual public counter offer: no supplier wallet or hidden roster
// disclosed. This internal live source is only presented by local observation.
export function localBusinessInputOffers(s,b,item,regionalPrice,{closedObservation=false}={}){
 if(regionalPrice===undefined)regionalPrice=s.ordinaryCommodityPricing===true&&typeof item==='string'?commodityQuote(s,'region',item,6,{minimum:4}):6;
 if(!s.clock||!s.firms.includes(b)||!ordinaryInput(b,item,closedObservation&&s.ordinaryReopeningEvidence===true)||!Number.isSafeInteger(regionalPrice)||regionalPrice<=0)return [];
 const ward=s.wards.findIndex(w=>w.name===b.ward);if(ward<0)return [];
 if(s.ordinaryCommodityPricing!==true)return (s.industry?.chains||[]).flatMap(c=>{const q=c.businessInput,f=s.industry.facilities[c.facilities.at(-1)],quantity=f?uncommittedFinished(s,f,item):0;
  return q?.item===item&&q.price<=regionalPrice&&staffedBusinessSupplier(s,f)&&facilityWard(f)===ward&&quantity>0?[{week:s.week,ward,buyer:b.id,supplier:f.id,name:f.name,item,price:q.price,quantity}]:[];
 }).sort((a,b)=>a.price-b.price||a.supplier-b.supplier);
 const chains=(s.industry?.chains||[]).filter(c=>c.businessInput?.item===item&&facilityWard(s.industry.facilities[c.facilities.at(-1)])===ward);
 const baseline=chains.length?Math.min(...chains.map(c=>c.businessInput.price)):regionalPrice;
 return chains.flatMap(c=>{const q=c.businessInput,f=s.industry.facilities[c.facilities.at(-1)],quantity=f?uncommittedFinished(s,f,item):0;
  const price=ordinarySupplierAsk(s,c,f);
  return staffedBusinessSupplier(s,f)&&quantity>0?[{week:s.week,ward,buyer:b.id,supplier:f.id,name:f.name,item,price,quantity,...(s.ordinaryCommodityPricing===true?{baseline}:{})}]:[];
 }).sort((a,b)=>a.price-b.price||a.supplier-b.supplier);
}
function currentLocalInputOffer(s,b,item,supplier,price){return localBusinessInputOffers(s,b,item).find(q=>q.supplier===supplier&&q.price===price)||null;}
// One physical trade boundary. Both the automatically observed public
// workplace counter and an explicit acquired quote enter here. The latter
// requires its full requested quantity; neither accepts stale price or stock.
export function tradeObservedBusinessInput(s,b,offer,wanted,{exact=false,observer=null,mode='ordinary restock'}={}){
 const flexible=s.ordinaryCommodityPricing===true&&!exact&&mode==='ordinary restock';
 if(!fundedBusinessBuyer(s,b)||!offer||offer.week!==s.week||offer.buyer!==b.id||!Number.isSafeInteger(wanted)||wanted<=0||wanted>offer.quantity&&!flexible)return null;
 const live=currentLocalInputOffer(s,b,offer.item,offer.supplier,offer.price);
 if(!live||live.ward!==offer.ward)return null;
 const f=s.industry.facilities[live.supplier],c=s.industry.chains.find(c=>c.facilities.at(-1)===f.id&&c.businessInput?.item===live.item);
 const cap=Math.max(0,Math.min(wanted,live.quantity,reservedBuyerRoom(b),Math.floor(b.cash/live.price)));
 if(!cap&&!flexible||exact&&cap!==wanted)return null;
 const before=f.stock[live.item],buyerBefore=b.stock[live.item]||0;
 const quantity=s.ordinaryCommodityPricing===true?tradeCommodity(s,{scope:'ward:'+live.ward,seller:f,buyer:b,item:live.item,baseline:live.baseline,wanted:flexible?wanted:cap,category:'local business inputs',available:live.quantity,room:reservedBuyerRoom(b),buyerWard:live.ward,buyerId:b.id,supplierId:'facility:'+f.id,quotedPrice:live.price,ask:live.price}).quantity:trade(f,b,live.item,live.price,cap,'local business inputs');if(!quantity)return null;
 c.delivered+=quantity;
 const ownerWork=b.shiftCost>0||paidBusinessWorker(s,b)!=null?null:ownerInputAttendance(s,b);
 const r={week:s.week,buyer:b.id,supplier:f.id,ward:live.ward,item:live.item,quantity,price:live.price,paid:quantity*live.price,...(ownerWork?{buyerOwnerWork:ownerWork}:{}),stockBefore:before,stockAfter:f.stock[live.item],buyerStockBefore:buyerBefore,buyerStockAfter:b.stock[live.item],supplierWorkers:[...f.weekly],buyerPaidLabor:b.payrollReceipt?.week===s.week?b.payrollReceipt.paid:0,buyerCasualPaid:b.shiftCost||0,observation:{week:offer.week,ward:offer.ward,price:offer.price,quantity:offer.quantity,mode,observer}};
 const totals=c.businessInputFlow??={quantity:0,paid:0};totals.quantity+=quantity;totals.paid+=r.paid;totals.last=r;
 receipt(s,c,'local business input',f.name,b.name,live.item,quantity,r.paid,[f.owner,b.owner,...f.weekly],r);
 event(s,b.name+' paid a local named business supplier for '+live.item,'local business input',[f.owner,b.owner,...f.weekly],r);
 return r;
}
function canPayPremiumInput(b,price){
 const sale=b.lawfulFulfillment?.last,book=b.statement;
 if(!sale?.funded||!book||sale.week!==book.week)return false;
 const operating=Object.entries(book.spent||{}).filter(([k])=>!['goods','local business inputs','dividend','fine'].includes(k)).reduce((n,[,v])=>n+v,0);
 return sale.paid>=operating+price*sale.funded;
}
export function settleLocalBusinessInput(s,b,item,wanted,regionalPrice,{premium=false}={}){
 if(!s.clock||!(s.industry?.chains||[]).some(c=>c.businessInput)||!fundedBusinessBuyer(s,b)||!Number.isSafeInteger(wanted)||wanted<=0)return 0;
 let bought=0;
 // The actual paid worker or recorded working owner at the buyer's ward
 // observes the local counter during ordinary restock; no remote query.
 const offers=localBusinessInputOffers(s,b,item,regionalPrice).filter(o=>s.ordinaryCommodityPricing!==true||(!premium?o.price<=regionalPrice:o.price>regionalPrice&&canPayPremiumInput(b,o.price)));
 for(const [i,offer] of offers.entries()){
  const observer=b.shiftCost>0?b.lastShift?.worker:paidBusinessWorker(s,b)??ownerInputAttendance(s,b)?.person;
  const requested=s.ordinaryCommodityPricing===true&&i===offers.length-1?wanted-bought:Math.min(wanted-bought,offer.quantity);
  const r=tradeObservedBusinessInput(s,b,offer,requested,{observer:observer??null});if(r)bought+=r.quantity;
  if(bought===wanted)break;
 }
 return bought;
}
export function finishBusinessInputWeek(s){
 // Optional processors receive their real later legacy-firm receipts before
 // their ordinary weekly dividend. All other chains already settled normally.
 for(const c of s.industry?.chains||[])if(c.businessInput){const f=s.industry.facilities[c.facilities.at(-1)];if(f&&!f.closed)dividend(s,f);}
}
export function exchangeShipment(s,item,buyer,qty,amount,kind='business purchase'){
  const c=s.industry?.chains.find(c=>!c.directSource&&c.goods.includes(item));if(!c||!qty)return;
  receipt(s,c,kind,'regional exchange',buyer.name||s.people[buyer.owner]?.name||'player inventory',item,qty,amount,[buyer.owner??buyer.id].filter(x=>x!=null));
}
export function settleNamedRetail(s,item,seller,qty,price,account=seller,channel='venue'){
  const c=s.industry?.chains.find(c=>c.goods.includes(item));const personal=s.criminalMarkets&&controlled.has(item);
  if(!c&&!personal)return pay(s.town,account,qty*price,'sales');
  const candidates=personal?customersFor(s,item,price,seller):s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=price&&p.id!==seller.id);
  const rng=new Rng((s.seed^s.week^Math.imul((seller.owner??seller.id??0)+1,76541))>>>0);
  let sold=0;const paidBuyers=[];
  const buyers=rng.shuffle(candidates);
  if(personal){
   if(buyers.length<qty)throw Error('Insufficient funded adult demand');
   buyers.sort((a,b)=>(b.consumption?.[item]?.dependency||0)-(a.consumption?.[item]?.dependency||0));
  }
  for(const p of buyers){if(sold>=qty)break;pay(p,account,price,'sales');sold++;if(personal)paidBuyers.push({person:p.id,paid:price});consume(s,p,item,price,{seller:{kind:channel==='venue'?'firm':'resident',id:seller.id}});if(c)receipt(s,c,channel,seller.name,p.name,item,1,price,[seller.owner??seller.id,p.id].filter(x=>x!=null));}
  if(personal&&channel==='venue'&&seller.lastSale?.week===s.week)Object.assign(seller.lastSale,{item,buyers:paidBuyers,amount:sold*price});
  const remainder=qty-sold;if(remainder){pay(s.town,account,remainder*price,'sales');receipt(s,c,'aggregate '+channel,seller.name,'city aggregate market',item,remainder,remainder*price,[seller.owner??seller.id].filter(x=>x!=null));}
  if(c)c.consumed[item]=(c.consumed[item]||0)+qty;return qty*price;
}
export function industryQuote(f){return postedQuote(f);}
export function investIndustry(s,p,f){
  if(!f||f.closed||p.age<18||p.dead||p.id===f.owner||!(f.offered>=25)||!(f.shares[f.owner]>=25))throw Error('No valid public share offering');
  const price=industryQuote(f),foreign=p.departed===-1&&!f.outside,levy=foreign&&s.government?.policy?Math.ceil(price*(s.government.policy.foreignEntryTax||0)):0;
  if(p.cash<price+levy)throw Error('Insufficient funds for share subscription and any applicable levy');
  pay(p,f,price,'share capital');if(levy){pay(p,s.government,levy);s.government.taxes+=levy;s.government.foreignTaxes=(s.government.foreignTaxes||0)+levy;}
  f.shares[f.owner]-=25;f.shares[p.id]=(f.shares[p.id]||0)+25;f.offered-=25;
  if(f.shares[p.id]>50)f.owner=p.id;
  return {price,levy};
}
function dividend(s,f){
  const receipts=receiptsWithoutCapital(f);
  const spent=Object.values(f.pending?.spent||{}).reduce((n,v)=>n+v,0);
  const surplus=receipts-spent;
  f.retainedEarnings=Math.max(0,(f.retainedEarnings||0)+surplus);
  const ordinary=Math.max(0,surplus)*.5,prior=Math.max(0,f.retainedEarnings-Math.max(0,surplus));
  const pool=Math.min(Math.floor(ordinary+(s.week%13===0?prior*.5:0)),f.retainedEarnings,Math.max(0,f.cash-300));
  let distributed=0;for(const [id,share] of Object.entries(f.shares)){const p=beneficialTitleAccount(s,"industry",f,id),amount=Math.floor(pool*share/100);if(p&&amount){payNamedDividend(s,f,p,amount,'industrial');distributed+=amount;}}
  f.retainedEarnings-=distributed;if(f.outlet)f.outlet.dividends+=distributed;
}

export function industrySuccession(s,p,heir,{recipientBasis=heir?'selected-recipient':'legacy-fallback'}={}){
  releaseIndustryJob(s,p);
  const receipts=[];
  for(const f of s.industry?.facilities||[]){
    if(f.shares[p.id]==null)continue;
    const q=heir||s.people.find(x=>alive(x)&&x.age>=18&&x.id!==p.id);
    const shares=f.shares[p.id],controllerBefore=f.owner;
    if(q){
      const recipientSharesBefore=f.shares[q.id]||0;
      f.shares[q.id]=recipientSharesBefore+f.shares[p.id];delete f.shares[p.id];if(f.owner===p.id)f.owner=q.id;
      receipts.push({facility:f.id,facilityName:f.name,subject:p.id,recipient:q.id,recipientName:q.name,basis:heir?recipientBasis:'legacy-fallback',shares,recipientSharesBefore,recipientSharesAfter:f.shares[q.id],controllerBefore,controllerAfter:f.owner});
    }else receipts.push({facility:f.id,facilityName:f.name,subject:p.id,recipient:null,recipientName:null,basis:'no-recipient',shares:0,controllerBefore,controllerAfter:f.owner});
  }
  return receipts;
}
export function industryView(s,id,viewer=null){
  const d=s.industry;if(!d)return 'No industrial records yet';
  const selected=id==null?d.facilities:d.facilities.filter(f=>String(f.id)===id||f.chain===id);
  if(!selected.length)throw Error('Choose an industry or facility ID');
  if(viewer)return selected.filter(f=>!f.outside).map(f=>{if(!(f.shares[viewer.id]>0)&&!knowsOffer(viewer,f.id))return '['+f.id+'] '+f.name+' · district '+facilityWard(f)+' · consult public notices';if(!(f.shares[viewer.id]>0)){const e=viewer.knownOffers[f.id];return '['+f.id+'] '+f.name+' · last public quote '+e.quote+'d (week '+e.observedWeek+')';}return '['+f.id+'] '+f.name+' · proprietor '+s.people[f.owner]?.name+' · '+f.cash+'d · '+f.workers.map(i=>s.people[i]?.name+' ('+f.role+')').join(', ')+' · inventory '+JSON.stringify(f.stock)+(f.outlet?' · '+(f.closed?'dormant since week '+f.outlet.dormantSince:f.outlet.openForWeek===s.week?'staffed this week':'idle this week'):'')+ownerFacilityActivityText(s,f,viewer);}).join('\n');
  return selected.map(f=>'['+f.id+'] '+f.name+' · proprietor '+s.people[f.owner]?.name+' · '+f.cash+'d · '+f.workers.map(i=>s.people[i]?.name+' ('+f.role+')').join(', ')+' · inventory '+JSON.stringify(f.stock)+' · '+(f.offered>=25?'25% offering '+industryQuote(f)+'d':'no public offering')).join('\n');
}
