// Coarse weekly settlement of existing textile cooperatives, with durable named employment
// and physical food portions. This uses the existing ward/town/region accounts, not extra cash.
import { pay } from './market.mjs';
import {homeWard} from './mobility.mjs';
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
  for(const p of s.people)if(p.wardJob?.ward===i&&!selected.has(p.id))delete p.wardJob;
  let wage=0;
  for(const p of chosen){
    p.wardJob??={ward:i,role:'textile operative',since:s.week,earned:0};
    p.wardJob.wage=6;p.wardJob.earned+=6;pay(ward,p,6);wage+=6;
  }
  return {workers:chosen.map(p=>p.id),wage};
}
export function wardFood(s,i,food) {
  let remaining=50*food,paid=0,consumed=0;const customers=[];
  // Every named background person has recurring staple needs. Adult guardians can fund children.
  const residents=s.people.filter(p=>alive(p)&&!p.rep&&homeWard(s,p)===i);
  for(const p of residents){
    const related=p.age<18?(p.parents||[]):[p.partner,...(p.age>=65?p.children||[]:[])].filter(id=>id!=null);
    const sponsor=related.map(id=>s.people[id]).find(q=>q&&alive(q)&&q.id!==s.playerId&&q.cash>=8);
    const payer=p.age<18?sponsor||p:p.cash>=4?p:sponsor||p;
    if(remaining&&payer.cash>=4){pay(payer,s.town,4);remaining--;paid+=4;consumed++;customers.push({person:p.id,payer:payer.id});p.hungry=false;}
    else p.hungry=true;
  }
  return {portions:food*50,namedConsumed:consumed,paid,customers,aggregateConsumed:remaining};
}
export function productionRecord(s,i,flow){
  const w=s.wards[i];w.production??={weeks:0,fibre:0,textiles:0,exported:0,food:0,namedWages:0,namedFood:0,foodPayments:0};const a=w.production;
  a.weeks++;a.fibre+=flow.raw;a.textiles+=flow.produced;a.exported+=flow.exported;a.food+=flow.portions;a.namedWages+=flow.wage;a.namedFood+=flow.namedConsumed;a.foodPayments+=flow.paid;a.last={week:s.week,...flow};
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
  'Named customers: '+f.customers.map(c=>s.people[c.person]?.name).join(', ')].join('\n');
}
