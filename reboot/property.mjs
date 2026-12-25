import {attachRosterEmployment,clearEmploymentPointer} from './employment.mjs';
import { pay } from "./market.mjs";
import {event} from "./actor-records.mjs";
import {WORK_DAYS_PER_WEEK} from "./action-time.mjs";

// Project spending is paid on commission. Title and upkeep stay with the firm.
const plans = {
  expand: { cost: 120, materials: 4, weeks: 4, upkeep: 4, crew: 2, dayRate: 2 },
  central: { cost: 1200, materials: 12, weeks: 12, upkeep: 12, capacity: 24, crew: 6, dayRate: 3 },
  harbour: { cost: 2400, materials: 20, weeks: 20, upkeep: 20, capacity: 48, crew: 11, dayRate: 2 },
};
export function commission(s, b, kind) {
  const plan = plans[kind];
  if (!plan || !b || b.closed || b.owner !== s.playerId || b.asset.project)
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
    s.people[s.playerId].cash < equity ||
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
  // The existing commissioned price explicitly funds consumed material and
  // a new finite worker-day escrow, not an anonymous ward payroll transfer.
  const labour=plan.cost-plan.materials*10;
  const remainingDays=plan.weeks*plan.crew*WORK_DAYS_PER_WEEK;
  if(labour!==remainingDays*plan.dayRate)throw Error("Invalid funded construction plan");
  pay(s.people[s.playerId], b, equity);
  pay(b, s.region, plan.materials * 10);
  s.region.stock.timber -= plan.materials;
  const contract={id:s.industry.facilities.length,chain:"construction",stage:2,name:b.name+" "+kind+" works",role:"construction worker",outside:false,ward:s.wards.findIndex(w=>w.name===b.ward),owner:b.owner,shares:{[b.owner]:100},offered:0,capacityWorkers:plan.crew,capacity:0,cash:0,stock:{},workers:[],weekly:[],closed:false,construction:{firm:b.id,kind,materials:plan.materials,materialsPaid:plan.materials*10,escrow:labour,paid:0,workerDays:0,payments:[],refunded:0,remainingDays,dayRate:plan.dayRate,commissioned:s.week,completed:null,cancelled:null}};
  pay(b,contract,labour,"construction escrow");s.industry.facilities.push(contract);
  b.asset.project = { kind, weeks: plan.weeks, contract:contract.id };
  event(
    s,
    b.name + " commissioned " + kind + " works for " + plan.cost + "d",
    "project",
    [b.owner],
    { firm: b.id, equity, kindOfWork: kind },
  );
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
  const b=s.firms[f.construction.firm];if(!b||b.asset?.project?.contract!==f.id){const a=f.construction;a.refunded+=f.cash;pay(f,b||s.town,f.cash,"unused construction escrow returned");a.cancelled=s.week;f.closed=true;release(s,f);continue;}
  if(f.owner!==b.owner){f.owner=b.owner;f.shares={[b.owner]:100};}
  f.workers=f.workers.filter(id=>{const p=s.people[id];if(available(p)&&p.industryJob===f.id)return true;clearEmploymentPointer(p,'industry',f.id);return false;});
  const needed=Math.min(f.capacityWorkers,Math.ceil(Math.min(f.construction.remainingDays,Math.floor(f.cash/f.construction.dayRate))/WORK_DAYS_PER_WEEK));
  for(const id of f.workers.splice(needed)){const p=s.people[id];clearEmploymentPointer(p,'industry',f.id);}
  if(!needed)continue;
  const candidates=s.people.filter(p=>available(p)&&p.id!==s.playerId&&p.id>=66&&p.industryJob==null&&!occupiedOwners.has(p.id)).sort((a,b)=>(a.homeWard===f.ward?0:1)-(b.homeWard===f.ward?0:1)||(a.wardJob?1:0)-(b.wardJob?1:0)||a.id-b.id);
  for(const p of candidates){if(f.workers.length>=needed)break;attachRosterEmployment(p,'industry',f);}
 }
}
// Actual worker-day payroll precedes household provision, but workers retain
// the exclusive work-role reservation until all weekly work has settled.
export function settleConstruction(s){
 for(const f of contracts(s)){
  const a=f.construction,b=s.firms[a.firm];f.weekly=[];a.lastPaid=[];
  if(!b||b.asset?.project?.contract!==f.id)continue;
  for(const id of f.workers){const p=s.people[id];if(!available(p)||p.industryJob!==f.id||p.lastCommute?.week!==s.week||p.lastCommute.work!==f.ward)continue;
   const days=Math.min(WORK_DAYS_PER_WEEK,p.lastCommute.days,a.remainingDays,Math.floor(f.cash/a.dayRate));if(days<=0)continue;
   const wage=days*a.dayRate;pay(f,p,wage,"construction payroll");a.paid+=wage;a.workerDays+=days;a.remainingDays-=days;f.weekly.push(id);const work={week:s.week,person:id,days,units:days*32,wage};a.lastPaid.push(work);a.payments.push(work);
  }
  b.asset.project.weeks=Math.ceil(a.remainingDays/(f.capacityWorkers*WORK_DAYS_PER_WEEK));
  if(a.remainingDays===0&&f.cash!==0)throw Error("Construction escrow did not reconcile");
 }
}
export function finishConstruction(s){for(const f of contracts(s)){const a=f.construction,b=s.firms[a.firm];if(a.remainingDays!==0||!b||b.asset?.project?.contract!==f.id)continue;a.completed=s.week;f.closed=true;release(s,f);finishProject(s,b);}}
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
