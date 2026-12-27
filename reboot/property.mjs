import {CENTRAL_APPROACH_PLAN,CENTRAL_APPROACH_PRICE,currentCentralApproachPermit,validCentralApproachProject,completeCentralApproach,refreshCentralApproachConnection} from './central-approach.mjs';
import {recordDurableActivity} from './durable-use.mjs';
import {ordinaryOpportunityEnabled,ordinaryCoarseCandidate} from './ordinary-opportunity.mjs';
import {coarseCommutePlan} from './mobility.mjs';
import {payNamedWage} from './named-income.mjs';
import {attachRosterEmployment,clearEmploymentPointer,implicitRecruitmentAllowed} from './employment.mjs';
import { pay } from "./market.mjs";
import {event} from "./actor-records.mjs";
import {WORK_DAYS_PER_WEEK} from "./action-time.mjs";
import {COMMERCIAL_SHELL,developmentParcel,validDevelopmentGeometry,completeDevelopmentShell} from "./development-parcels.mjs";

// Project spending is paid on commission. Title and upkeep stay with the firm.
const plans = {
  expand: { cost: 120, materials: 4, weeks: 4, upkeep: 4, crew: 2, dayRate: 2 },
  central: { cost: 1200, materials: 12, weeks: 12, upkeep: 12, capacity: 24, crew: 6, dayRate: 3 },
  harbour: { cost: 2400, materials: 20, weeks: 20, upkeep: 20, capacity: 48, crew: 11, dayRate: 2 },
};
export function constructionQuote(s,b,kind,p=s.people[s.playerId]) {
  const plan = plans[kind];
  if (!plan || !b || b.closed || !p || b.owner !== p.id || s.people[p.id]!==p || b.asset.project)
    throw Error("Need operating control and a free building crew");
  const crossing = kind !== "expand";
  if (
    crossing &&
    (s.crossings.some((c) => c.kind === kind) ||
      s.firms.some((f) => f.asset.project?.kind === kind) ||
      (kind === "harbour" && s.crossings.length < 2))
  )
    throw Error(
      "Build the central bridge first. Each site can be claimed once",
    );
  if (!crossing && b.asset.level >= 3) throw Error("Site at capacity");
  const treasury = crossing
    ? Math.min(300, Math.max(0, b.cash - 100))
    : plan.cost;
  const equity = plan.cost - treasury;
  if (
    b.cash < treasury ||
    p.cash < equity ||
    (s.region.stock.timber || 0) < plan.materials
  )
    throw Error(
      "Need " +
        plan.cost +
        "d including " +
        equity +
        "d personal capital and " +
        plan.materials +
        " timber",
    );
  return {plan:{...plan},treasury,equity};
}
export function commission(s,b,kind,p=s.people[s.playerId]){
  const {plan,equity}=constructionQuote(s,b,kind,p);
  pay(p,b,equity);
  const contract=fundConstruction(s,b,b.owner,s.wards.findIndex(w=>w.name===b.ward),b.name+" "+kind+" works",{firm:b.id},kind,plan);
  b.asset.project = { kind, weeks: plan.weeks, contract:contract.id };
  event(
    s,
    b.name + " commissioned " + kind + " works for " + plan.cost + "d",
    "project",
    [b.owner],
    { firm: b.id, equity, kindOfWork: kind },
  );
  return contract;
}
// Both old firm works and a new approved parcel use the very same material
// payment, finite funded facility account and named worker-day escrow.
function fundConstruction(s,payer,owner,ward,name,target,kind,plan){
 const labour=plan.cost-plan.materials*10,remainingDays=plan.weeks*plan.crew*WORK_DAYS_PER_WEEK;
 if(labour!==remainingDays*plan.dayRate||payer.cash<plan.cost||(s.region.stock.timber||0)<plan.materials)throw Error("Invalid funded construction plan");
 pay(payer,s.region,plan.materials*10);s.region.stock.timber-=plan.materials;
 const contract={id:s.industry.facilities.length,chain:"construction",stage:2,name,role:"construction worker",outside:false,ward,owner,shares:{[owner]:100},offered:0,capacityWorkers:plan.crew,capacity:0,cash:0,stock:{},workers:[],weekly:[],closed:false,construction:{...target,kind,materials:plan.materials,materialsPaid:plan.materials*10,escrow:labour,paid:0,workerDays:0,payments:[],refunded:0,remainingDays,dayRate:plan.dayRate,commissioned:s.week,completed:null,cancelled:null}};
 pay(payer,contract,labour,"construction escrow");s.industry.facilities.push(contract);return contract;
}
export function commissionDevelopment(s,p,parcel){
 const plan=COMMERCIAL_SHELL;
 if(parcel!==developmentParcel(s,parcel?.id)||parcel.status!=="offered"||parcel.owner!=="municipality"||!validDevelopmentGeometry(s,parcel)||p.cash<parcel.price+plan.cost||(s.region.stock.timber||0)<plan.materials)throw Error("Approved municipal right, geometry, materials and cash required");
 pay(p,s.government,parcel.price,"municipal development right");
 const f=fundConstruction(s,p,p.id,parcel.ward,"Commercial shell "+parcel.id,{parcel:parcel.id},"commercial-shell",plan);
 parcel.grant={holderAtPurchase:p.id,week:s.week,unit:s.clock.units,price:parcel.price,contract:f.id};
 parcel.status="building";parcel.project={contract:f.id,weeks:plan.weeks};
 event(s,p.name+" commissioned a funded commercial shell","project",[p.id],{parcel:parcel.id,contract:f.id,kindOfWork:"commercial-shell",price:parcel.price,constructionCost:plan.cost});
 return f;
}
export function centralApproachFundingQuote(s,p){
 const q=currentCentralApproachPermit(s,p),b=s.firms[q?.firm],plan=CENTRAL_APPROACH_PLAN;
 if(!q||!b||plan.cost-plan.materials*10!==plan.weeks*plan.crew*WORK_DAYS_PER_WEEK*plan.dayRate||b.cash<CENTRAL_APPROACH_PRICE+plan.cost||(s.region.stock.timber||0)<plan.materials)throw Error('Need approved approach right, actual firm capital and available timber');
 return q;
}
export function commissionCentralApproach(s,p){
 const q=centralApproachFundingQuote(s,p),b=s.firms[q.firm],plan=CENTRAL_APPROACH_PLAN;
 pay(b,s.government,q.price,'municipal approach right');
 const f=fundConstruction(s,b,p.id,3,'Funded central approach pair',{approach:q.planId,permit:q.id,firm:b.id},'crossing-approach',plan);
 q.grant={firm:b.id,ownerAtPurchase:p.id,week:s.week,unit:s.clock.units,price:q.price,contract:f.id};
 q.status='building';q.project={contract:f.id,weeks:plan.weeks};
 event(s,p.name+' commissioned the actual paid central approach works','project',[p.id],{firm:b.id,permit:q.id,contract:f.id,kindOfWork:'crossing-approach',price:q.price,constructionCost:plan.cost});
 return f;
}
function constructionTarget(s,f){
 const a=f.construction;
 if(a.approach!=null){const q=s.centralApproach,b=s.firms[a.firm];return {approach:q,firm:b,owner:b?.owner,payer:b||s.town,project:validCentralApproachProject(s,q,f)?q.project:null};}
 if(a.parcel!=null){const p=developmentParcel(s,a.parcel),owner=s.people[f.owner];return {parcel:p,owner:f.owner,payer:owner&&!owner.dead&&!owner.departed?owner:s.town,project:p?.status==="building"?p.project:null};}
 const b=s.firms[a.firm];return {firm:b,owner:b?.owner,payer:b||s.town,project:b?.asset?.project};
}
// Already-funded legacy saves have no construction escrow; do not recreate
// money or rewrite completed historical work. Only new contracts use paid crews.
export function build(s, b, working) {
  const project = b.asset.project;
  if (!project || project.contract!=null || !working || --project.weeks) return;
  finishProject(s,b);
}
function finishProject(s,b){
  const { kind } = b.asset.project;
  if (kind === "expand") b.asset.level++;
  else
    s.crossings.push({
      kind,
      firm: b.id,
      capacity: plans[kind].capacity,
      toll: 2,
    });
  b.rent += plans[kind].upkeep;
  b.asset.project = null;
  event(
    s,
    b.name + " completed " + kind + " works",
    "construction",
    [b.owner],
    { firm: b.id },
  );
}
const available=p=>p&&!p.dead&&!p.departed&&!p.sick&&p.age>=18&&p.age<65&&!p.rep&&p.job==null&&!p.civicJob&&p.transitJob==null;
const contracts=s=>(s.industry?.facilities||[]).filter(f=>f.construction&&!f.closed);
export const constructionOccupied=(s,p)=>p.industryJob!=null&&!!s.industry?.facilities[p.industryJob]?.construction&&!s.industry.facilities[p.industryJob].closed;
function release(s,f){for(const id of f.workers){const p=s.people[id];clearEmploymentPointer(p,'industry',f.id);}f.workers=[];}
export function prepareConstruction(s){
 const occupiedOwners=new Set(s.firms.map(b=>b.owner));
 for(const f of contracts(s)){
  const target=constructionTarget(s,f);if(target.project?.contract!==f.id){const a=f.construction;a.refunded+=f.cash;pay(f,target.payer,f.cash,"unused construction escrow returned");a.cancelled=s.week;if(target.approach?.project?.contract===f.id){target.approach.status='cancelled';target.approach.cancelled=s.week;target.approach.project=null;}f.closed=true;release(s,f);continue;}
  if(f.owner!==target.owner){f.owner=target.owner;f.shares={[target.owner]:100};}
  f.workers=f.workers.filter(id=>{const p=s.people[id];if(available(p)&&p.industryJob===f.id)return true;clearEmploymentPointer(p,'industry',f.id);return false;});
  const needed=Math.min(f.capacityWorkers,Math.ceil(Math.min(f.construction.remainingDays,Math.floor(f.cash/f.construction.dayRate))/WORK_DAYS_PER_WEEK));
  for(const id of f.workers.splice(needed)){const p=s.people[id];clearEmploymentPointer(p,'industry',f.id);}
  if(!needed)continue;
  const candidates=s.people.filter(p=>ordinaryOpportunityEnabled(s)?ordinaryCoarseCandidate(s,p,{owner:f.owner,funded:f.cash>=f.construction.dayRate,commuteDays:coarseCommutePlan(s,p,f.ward)?.record.days||0}):available(p)&&p.id!==s.playerId&&p.id>=66&&p.industryJob==null&&!occupiedOwners.has(p.id)&&implicitRecruitmentAllowed(s,p)).sort((a,b)=>(a.homeWard===f.ward?0:1)-(b.homeWard===f.ward?0:1)||(a.wardJob?1:0)-(b.wardJob?1:0)||a.id-b.id);
  for(const p of candidates){if(f.workers.length>=needed)break;attachRosterEmployment(p,'industry',f);}
 }
}
// Actual worker-day payroll precedes household provision, but workers retain
// the exclusive work-role reservation until all weekly work has settled.
export function settleConstruction(s){
 for(const f of contracts(s)){
  const a=f.construction,target=constructionTarget(s,f);f.weekly=[];a.lastPaid=[];
  if(target.project?.contract!==f.id)continue;
  for(const id of f.workers){const p=s.people[id];if(!available(p)||p.industryJob!==f.id||p.lastCommute?.week!==s.week||p.lastCommute.work!==f.ward)continue;
   const days=Math.min(WORK_DAYS_PER_WEEK,p.lastCommute.days,a.remainingDays,Math.floor(f.cash/a.dayRate));if(days<=0)continue;
   const wage=days*a.dayRate;payNamedWage(s,f,p,wage,"construction payroll","construction",f.id);recordDurableActivity(s,p,'work',days*32,{settlement:'construction:'+f.id});a.paid+=wage;a.workerDays+=days;a.remainingDays-=days;f.weekly.push(id);const work={week:s.week,person:id,days,units:days*32,wage};a.lastPaid.push(work);a.payments.push(work);
  }
  target.project.weeks=Math.ceil(a.remainingDays/(f.capacityWorkers*WORK_DAYS_PER_WEEK));
  if(a.remainingDays===0&&f.cash!==0)throw Error("Construction escrow did not reconcile");
 }
}
export function finishConstruction(s){for(const f of contracts(s)){const a=f.construction,target=constructionTarget(s,f);if(a.remainingDays!==0||target.project?.contract!==f.id)continue;
 if(target.approach){
  if(!completeCentralApproach(s,target.approach,f)){a.cancelled=s.week;a.cancelReason='approach work, permit or geometry evidence failed';target.approach.status='completion blocked';target.approach.project=null;f.closed=true;release(s,f);event(s,'Central approach completion blocked','construction blocked',[f.owner],{contract:f.id,reason:a.cancelReason});continue;}
  a.completed=s.week;f.closed=true;release(s,f);event(s,'Funded central approach works completed','construction',[f.owner],{contract:f.id,permit:a.permit});continue;
 }
 if(target.parcel){
  if(!completeDevelopmentShell(s,target.parcel,f)){a.cancelled=s.week;a.cancelReason='material, named payroll or development geometry evidence failed';target.parcel.status='completion blocked';target.parcel.project=null;f.closed=true;release(s,f);event(s,'Commercial shell completion blocked','construction blocked',[f.owner],{parcel:target.parcel.id,contract:f.id,reason:a.cancelReason});continue;}
  a.completed=s.week;f.closed=true;release(s,f);event(s,"Funded commercial shell completed","construction",[f.owner],{parcel:target.parcel.id,contract:f.id,siteId:target.parcel.siteId});continue;
 }
 a.completed=s.week;f.closed=true;release(s,f);finishProject(s,target.firm);}
 const connection=refreshCentralApproachConnection(s);if(connection)event(s,'Paid central bridge and approach geometry registered','construction',[],{firm:connection.firm,bridgeContract:connection.bridgeContract,approachContract:connection.approachContract,status:connection.status});
}
export function route(s) {
  // Ward traffic chooses the cheapest combination of delay and toll.
  let demand = 60;
  for (const c of s.crossings) c.used = 0;
  const delay = { crown: 7, central: 3, harbour: 1 };
  const cost = (c) => delay[c.kind] + c.toll;
  for (const c of [...s.crossings].sort((a, b) => cost(a) - cost(b))) {
    const b = s.firms[c.firm];
    if (b?.closed) continue;
    c.used = Math.min(
      demand,
      c.capacity,
      Math.floor(s.town.cash / (c.toll || 1)),
    );
    if (b) pay(s.town, b, c.used * c.toll);
    demand -= c.used;
  }
}
