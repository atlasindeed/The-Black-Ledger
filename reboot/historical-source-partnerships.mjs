// Pregame ordinary family investments are allocated from real personal
// balances to recorded land rights and existing direct-source establishments.
// No goods, extra cash, or fixed founder identities are authored.
import {openingFamilyComponents} from './opening-family-roles.mjs';
import {budget} from './business-judgment.mjs';
import {sourceDefinition,sourceLandCapacity,validSourceLand} from './source-land.mjs';
import {establishDirectSource} from './industry.mjs';
import {allocateCapacity} from './establishment-priors.mjs';
import {inputs} from './commerce.mjs';
import {pay} from './market.mjs';
import {clockUnits} from './action-time.mjs';
export function seedHistoricalSourcePartnerships(s,rights){
 if(s.week!==1||s.ordinaryHistoricalSourcePartnerships)throw Error('Historical partnerships are opening-only');
 const groups=openingFamilyComponents(s);
 const titled=new Set([...s.industry.facilities,...s.firms].flatMap(f=>Object.entries(f.shares||{}).filter(([,n])=>n>0).map(([id])=>Number(id))));
 const eligible=(p,ward,amount)=>p&&!p.dead&&!p.departed&&!p.rep&&!p.sick&&p.age>=18&&p.age<65&&p.homeWard===ward&&!titled.has(p.id)&&budget(s,p).risk>=.35&&p.cash-budget(s,p).reserve>=amount;
 const authored=[];
 for(const parcel of rights.land.filter(q=>q.status==='offered')){
  const d=sourceDefinition(s,parcel.definition);
  if(!d||!validSourceLand(s,parcel))continue;
  const customers=s.firms.filter(b=>!b.closed&&b.ward===s.wards[parcel.ward].name&&inputs[b.market]===d.main&&b.cash>=d.businessInput.price);
  if(!customers.length)continue;
  const total=parcel.price+d.directSource.openingCapital,shares=[60,40],whole=allocateCapacity(total,shares),land=allocateCapacity(parcel.price,shares),capital=whole.map((v,i)=>v-land[i]);
  if(capital.some(n=>n<1))continue;
  const expected=Math.min(sourceLandCapacity(d,parcel),d.nodes[0].workers*d.directSource.lotsPerPaidWorker);
  if(expected*d.businessInput.price<=d.nodes[0].workers*d.wageRate)continue;
  const pairs=[];
  for(const p of s.people.filter(p=>eligible(p,parcel.ward,whole[0])))for(const q of s.people.filter(q=>q.id!==p.id&&eligible(q,parcel.ward,whole[1])&&groups.byActor.get(q.id)===groups.byActor.get(p.id))){
   // Individual household reserves and independently recorded dispositions
   // govern opening eligibility; members are not selected by a fixed name.
   const score=budget(s,p).risk+budget(s,q).risk+(p.cash-whole[0]-budget(s,p).reserve+q.cash-whole[1]-budget(s,q).reserve)/1000;
   pairs.push({p,q,score});
  }
  const pair=pairs.sort((a,b)=>b.score-a.score||a.p.id-b.p.id||a.q.id-b.q.id)[0];if(!pair)continue;
  const people=[pair.p,pair.q],before=people.map(p=>p.cash),reserves=people.map(p=>budget(s,p).reserve);
  // All contributions are real cash debits. The startup equity follows the
  // agreed total outlay, with majority and minority title recorded explicitly.
  for(const [i,p] of people.entries())pay(p,s.government,land[i],'historical productive land right');
  const f=establishDirectSource(s,pair.p,d,parcel,people.map((p,i)=>({person:p.id,amount:capital[i],share:shares[i]})));
  parcel.status='held';parcel.facility=f.id;parcel.right={facility:f.id,holderAtPurchase:f.owner,week:s.week,unit:clockUnits(s),price:parcel.price,historical:true};
  f.commodityAsk={week:s.week,unit:clockUnits(s),owner:f.owner,facility:f.id,item:d.main,price:d.businessInput.price,previous:null,reason:'opening ordinary source price',observedReference:d.businessInput.price,observedCost:null};
  const history={facility:f.id,parcel:parcel.id,definition:d.id,family:groups.byActor.get(pair.p.id),localBuyers:customers.map(b=>b.id),shareholders:people.map((p,i)=>({person:p.id,share:shares[i],cashBefore:before[i],cashAfter:p.cash,reserve:reserves[i],land:land[i],capital:capital[i]}))};
  f.historicalPartnership=history;authored.push(history);
  for(const p of people)titled.add(p.id);
 }
 s.ordinaryHistoricalSourcePartnerships=true;s.ordinarySources.historicalPartnerships=authored;
 return authored;
}
