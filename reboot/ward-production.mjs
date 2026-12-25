import {clearEmploymentPointer} from './employment.mjs';
// Coarse weekly settlement of existing textile cooperatives, with durable named employment
// and physical food portions. This uses the existing ward/town/region accounts, not extra cash.
import { pay } from './market.mjs';
import {homeWard} from './mobility.mjs';
import {settleStapleServing} from './industry.mjs';
const alive=p=>!p.dead&&!p.departed;
const eligible=p=>alive(p)&&!p.rep&&p.age>=18&&p.age<65&&p.job==null&&p.industryJob==null&&!p.civicJob&&p.transitJob==null;
function chooseWardWorkers(s,i,raw,budget){
  const available=s.people.filter(p=>eligible(p)&&homeWard(s,p)===i);
  const slots=Math.min(Math.floor(raw),available.length,Math.floor(budget/6));
  const chosen=available.slice().sort((a,b)=>Number(b.wardJob?.ward===i)-Number(a.wardJob?.ward===i)||a.id-b.id).slice(0,slots);
  return chosen;
}
export function seedWardJobs(s){
  for(const [i,w] of s.wards.entries()){
    const settlement=w.production?.last;if(!settlement)continue;
    // Pre-existing jobs are assigned from the funded aggregate opening
    // settlement. No extra pay is granted until the next actual work week.
    for(const p of chooseWardWorkers(s,i,settlement.raw,settlement.aggregateWages)){p.wardJob={ward:i,role:'textile operative',since:s.week,earned:0,wage:6};}
  }
}
export function wardWorkers(s,i,raw,budget){
  const ward=s.wards[i],chosen=chooseWardWorkers(s,i,raw,budget);
  const selected=new Set(chosen.map(p=>p.id));
  for(const p of s.people)if(p.wardJob?.ward===i&&!selected.has(p.id))clearEmploymentPointer(p,'ward');
  let wage=0;
  for(const p of chosen){
    p.wardJob??={ward:i,role:'textile operative',since:s.week,earned:0};
    p.wardJob.wage=6;p.wardJob.earned+=6;pay(ward,p,6);wage+=6;
  }
  return {workers:chosen.map(p=>p.id),wage};
}
const REGIONAL_PORTION_PRICE=4, LOCAL_PORTION_PRICE=3, PORTIONS_PER_LOT=50;
export function initWardFood(s){
  s.importedFoodPortions??=(s.imports||0)*PORTIONS_PER_LOT;
  s.region.foodPortions??=(s.region.stock.food||0)*PORTIONS_PER_LOT;
  return s;
}
export function resetWardFood(s){initWardFood(s);s.region.foodPortions=400*PORTIONS_PER_LOT;s.region.stock.food=400;}
const bakeryAt=(s,i)=>s.firms.filter(b=>b.market==='bread'&&!b.closed&&b.ward===s.wards[i].name&&b.loaves>0);
export const settledProvision=(s,p)=>p.wardProvision?.week===s.week;
function localPurchase(s,i,payer,wanted){
  let sold=0;
  for(const b of bakeryAt(s,i)){
    const quantity=Math.min(wanted-sold,b.loaves,Math.floor(payer.cash/LOCAL_PORTION_PRICE));
    if(quantity>0){pay(payer,b,quantity*LOCAL_PORTION_PRICE,'household bread');b.loaves-=quantity;sold+=quantity;}
    if(sold===wanted)break;
  }
  return sold;
}
function regionalPurchase(s,payer,wanted){
  initWardFood(s);
  const quantity=Math.min(wanted,s.region.foodPortions,Math.floor(payer.cash/REGIONAL_PORTION_PRICE));
  if(!quantity)return 0;
  const cost=quantity*REGIONAL_PORTION_PRICE;
  if(payer!==s.town)pay(payer,s.town,cost,'household provision');
  pay(s.town,s.region,cost,'goods');
  s.region.foodPortions-=quantity;
  s.region.stock.food=Math.ceil(s.region.foodPortions/PORTIONS_PER_LOT);
  s.importedFoodPortions+=quantity;
  // The legacy counter retains whole-lot display semantics; exact history is portions.
  s.imports=Math.floor(s.importedFoodPortions/PORTIONS_PER_LOT);
  return quantity;
}
export function wardFood(s,i,demand) {
  if(!Number.isSafeInteger(demand)||demand<0)throw Error('Invalid provision demand');
  let localNamed=0,localStaple=0,paidStaple=0,regionalNamed=0,paid=0,unmetNamed=0;const customers=[];
  const residents=s.people.filter(p=>alive(p)&&!p.rep&&homeWard(s,p)===i).sort((a,b)=>a.id-b.id).slice(0,demand);
  for(const p of residents){
    const related=p.age<18?(p.parents||[]):[p.partner,...(p.age>=65?p.children||[]:[])].filter(id=>id!=null);
    const sponsor=related.map(id=>s.people[id]).find(q=>q&&alive(q)&&q.id!==s.playerId&&q.cash>=8);
    const payer=p.age<18?sponsor||p:p.cash>=4?p:sponsor||p;
    // Each named person is assigned one need slot; promotion and later routines
    // retain this record. A funded local serving replaces the regional need.
    if(settledProvision(s,p))throw Error('Ward provision already settled');
    const bread=localPurchase(s,i,payer,1),staple=bread?null:settleStapleServing(s,i,payer,p,'core');
    const local=bread+(staple?1:0),regional=local?0:regionalPurchase(s,payer,1);
    const cost=bread*LOCAL_PORTION_PRICE+(staple?.paid||0)+regional*REGIONAL_PORTION_PRICE;
    localNamed+=local;localStaple+=staple?1:0;paidStaple+=staple?.paid||0;regionalNamed+=regional;paid+=cost;unmetNamed+=1-local-regional;
    p.wardProvision={week:s.week,ward:i,fulfilled:!!(local+regional),source:local?'local':regional?'region':null,payer:payer.id,paid:cost,...(staple?{item:staple.item,facility:staple.facility}:{})};
    p.hungry=!p.wardProvision.fulfilled;
    if(cost)customers.push({person:p.id,payer:payer.id,source:p.wardProvision.source,paid:cost,...(staple?{item:staple.item,facility:staple.facility}:{})});
  }
  const aggregateDemand=demand-residents.length;
  const localAggregate=localPurchase(s,i,s.town,aggregateDemand);
  const regionalAggregate=regionalPurchase(s,s.town,aggregateDemand-localAggregate);
  const unmetAggregate=aggregateDemand-localAggregate-regionalAggregate;
  return {demand,localNamed,localStaple,paidStaple,regionalNamed,localAggregate,regionalAggregate,unmetNamed,unmetAggregate,
    portions:localNamed+regionalNamed+localAggregate+regionalAggregate,namedConsumed:localNamed+regionalNamed,
    paid,customers,aggregateConsumed:localAggregate+regionalAggregate};
}
export function productionRecord(s,i,flow){
  const w=s.wards[i];w.production??={weeks:0,fibre:0,textiles:0,exported:0,food:0,namedWages:0,namedFood:0,foodPayments:0};const a=w.production;
  a.weeks++;a.fibre+=flow.raw;a.textiles+=flow.produced;a.exported+=flow.exported;a.food+=flow.portions;a.namedWages+=flow.wage;a.namedFood+=flow.namedConsumed;a.foodPayments+=flow.paid;
  a.provision??={demand:0,localNamed:0,regionalNamed:0,localAggregate:0,regionalAggregate:0,unmetNamed:0,unmetAggregate:0};
  if(flow.localStaple!==undefined){a.provision.localStaple??=0;a.provision.paidStaple??=0;}
  for(const key of Object.keys(a.provision))a.provision[key]+=flow[key]||0;
  a.last={week:s.week,...flow};
}
export function productionView(s,i){
  const w=s.wards[i];if(!w)throw Error('Choose ward 0–7');
  const p=w.production;if(!p)return w.name+' · no weekly production settlement yet';
  const f=p.last;
  return [w.name+' · textile co-operative · week '+f.week,
  'Fibre acquired '+f.raw+' lots · textiles produced '+f.produced+' lots · exported '+f.exported+' lots',
  'Named wages '+f.wage+'d · aggregate wages '+f.aggregateWages+'d',
  'Named employees: '+f.workers.map(id=>'['+id+'] '+s.people[id]?.name).join(', '),
  'Food portions '+f.portions+' · named purchases '+f.namedConsumed+' · remaining aggregate consumption '+f.aggregateConsumed+' · real household spending '+f.paid+'d',
  ...(f.demand===undefined?[]:['Provision need '+f.demand+' · local '+(f.localNamed+f.localAggregate)+' · imported '+(f.regionalNamed+f.regionalAggregate)+' · unmet '+(f.unmetNamed+f.unmetAggregate)]),
  ...(f.localStaple?['Named local staple servings '+f.localStaple+' · actual payment '+f.paidStaple+'d']:[]),
  'Named customers: '+f.customers.map(c=>s.people[c.person]?.name).join(', ')].join('\n');
}
