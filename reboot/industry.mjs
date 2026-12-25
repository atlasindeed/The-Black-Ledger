import {controlled,consume,customersFor} from './consumption.mjs';
import {compileIndustryCatalog,industryPolicy,demandDefinition,industryStage} from './industry-definitions.mjs';
import {attachRosterEmployment,clearEmploymentPointer,releaseIndustryJob} from './employment.mjs';
export {releaseIndustryJob} from './employment.mjs';
import {settleRootForward,readyForwardOrder,dispatchForwardOrder,markForwardArrival,uncommittedFinished} from './forward-orders.mjs';
import {WORK_DAYS_PER_WEEK,actionUnits,budget,UNITS_PER_DAY} from './action-time.mjs';
import {coarseAttendance,coarseCommutePlan,homeWard,wardRoundTripUnits,travelPlan,travelStep} from './mobility.mjs';
// Representative fictional industries. Units are invented gameplay lots; conversion
// is an abstract change of inventory category, never a real manufacturing method.
import { pay,trade } from './market.mjs';
import { postedQuote, knowsOffer, facilityWard } from './information.mjs';
import { Rng } from './vendor/rng.mjs';
import {event} from "./actor-records.mjs";
const alive=p=>p&&!p.dead&&!p.departed;
const capable=p=>alive(p)&&p.age>=18&&p.age<65&&!p.sick&&p.job==null;

const workerOk=(s,p,id)=>!!p&&(capable(p)||(s.industry.facilities[id].outside&&p.departed===-1&&p.age<65))&&p.industryJob===id;
const lawfulLocal=f=>!!f&&!f.outside&&industryPolicy(f).local;
const lawfulRate=f=>industryPolicy(f).rate;
function staffing(s,f,preferred=[],workAccess=false){
  f.workers=f.workers.filter(id=>workerOk(s,s.people[id],f.id));
  if(f.workers.length>=f.capacityWorkers)return;
  const owned=new Set(s.firms.map(b=>b.owner));
  const selected=new Set(f.workers);const pool=s.people.filter(p=>(f.outside?p.departed===-1&&p.age<65:capable(p))&&p.id!==s.playerId&&p.id!==f.owner&&p.industryJob==null&&!p.civicJob&&p.transitJob==null&&!p.rep&&p.id>=66&&!owned.has(p.id));
  const rng=new Rng((s.seed^Math.imul(f.id+1,0x9e3779b1))>>>0);
  let candidates=[...pool.filter(p=>preferred.includes(p.id)),...rng.shuffle(pool.filter(p=>!preferred.includes(p.id)))];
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
const lawfulOpening=f=>lawfulLocal(f)&&!f.closed&&f.workers.length<f.capacityWorkers&&f.cash>=lawfulRate(f)*(f.workers.length+1);
export function observeLawfulJobs(s,p){
 const here=p.locationWard??p.homeWard;
 const known=p.knownLawfulJobs??={};
 for(const f of s.industry.facilities.filter(f=>lawfulLocal(f)&&facilityWard(f)===here)){
  if(lawfulOpening(f))known[f.id]={facility:f.id,name:f.name,ward:here,rate:lawfulRate(f),week:s.week};
  else delete known[f.id];
 }
 return Object.values(known);
}
export function lawfulJobsView(s,p){
 const rows=observeLawfulJobs(s,p);
 return ['PUBLIC WAGE NOTICES · last observed',...rows.map(x=>`[${x.facility}] ${x.name} · ${x.rate}d/week full attendance · ward ${x.ward} · week ${x.week}`),...(rows.length?[]:['No observed funded vacancies.'])].join('\n');
}
const freeForLawful=(s,p,f)=>capable(p)&&!p.civicJob&&p.transitJob==null&&p.id!==f.owner&&
 (p.industryJob==null||lawfulLocal(s.industry.facilities[p.industryJob]))&&!s.firms.some(b=>b.owner===p.id);
export function applyLawfulJob(s,p,f){
 const notice=p.knownLawfulJobs?.[f?.id],here=p.locationWard??p.homeWard;
 if(!f||!notice||notice.ward!==here||notice.week!==s.week||notice.rate!==lawfulRate(f)||
 !freeForLawful(s,p,f)||p.industryJob===f.id||!lawfulOpening(f))throw Error('Need a current local funded wage notice and eligible worker');
 const from=p.industryJob??null,old=from==null?null:s.industry.facilities[from],miss=old?.missedCommutes?.[p.id],last=p.lastCommute;
 // A voluntary transfer can coincide with an already-recorded second
 // genuine missed commute. Record the vacated old post, not a fictitious
 // compulsory dismissal, before clearing its actual attendance records.
 if(!p.rep&&old&&last?.week===s.week-1&&last.work===facilityWard(old)&&last.days===0&&miss?.week===s.week-2&&miss.count>=1)event(s,p.name+' vacated an unreachable industrial post by accepting another lawful job','industrial vacancy',[p.id,old.owner],{facility:old.id,reason:'voluntary transfer after two recorded missed commutes',missedWeeks:[miss.week,last.week]});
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
  if(!from||!lawfulLocal(from)||payRecord?.week!==s.week-1||payRecord.facility!==from.id){if(p.lawfulDistress) p.lawfulDistress=0;continue;}
  const family=[p,...[p.partner,...p.children||[]].filter(id=>id!=null).map(id=>s.people[id]).filter(q=>alive(q)&&q.homeWard===p.homeWard&&(q.age<18||q.id===p.partner))];
  const distress=family.some(q=>q.wardProvision?.week===s.week-1&&!q.wardProvision.fulfilled);
  p.lawfulDistress=distress?(p.lawfulDistress||0)+1:0;
  if(p.lawfulDistress<2||p.locationWard!==p.homeWard)continue;
  // Same one-hour application and a full local workday fit the actual Monday budget.
  const units=actionUnits('lawfulapply');
  if(budget(['sleep','work','work','eat','prepare','shop',units])>UNITS_PER_DAY)continue;
  const known=observeLawfulJobs(s,p),net=payRecord.amount-(p.lastCommute?.week===s.week-1?p.lastCommute.paid:0);
  const choice=known.filter(n=>n.week===s.week&&n.ward===p.homeWard&&n.rate>net&&n.facility!==from.id)
   .sort((a,b)=>b.rate-a.rate||a.facility-b.facility).find(n=>freeForLawful(s,p,s.industry.facilities[n.facility]));
  if(!choice)continue;
  applyLawfulJob(s,p,s.industry.facilities[choice.facility]);p.lawfulApplicationTime={week:s.week,day:1,start:24,units,ward:p.homeWard};p.lawfulDistress=0;
 }
}
export function prepareLawfulIndustry(s){
 voluntaryLocalApplications(s);
 for(const f of s.industry?.facilities||[]){
  if(!lawfulLocal(f))continue;
  if(f.closed){for(const id of f.workers){const p=s.people[id];clearEmploymentPointer(p,'industry',f.id);}f.workers=[];delete f.missedCommutes;continue;}
  const ward=facilityWard(f);
  const keep=[];
  for(const id of f.workers){
   const p=s.people[id];
   if(!workerOk(s,p,f.id)){clearEmploymentPointer(p,'industry',f.id);if(f.missedCommutes)delete f.missedCommutes[id];continue;}
   if(!p.rep&&p.lastCommute?.week===s.week-1&&p.lastCommute.work===ward){
    const previous=f.missedCommutes?.[id];
    if(p.lastCommute.days===0){f.missedCommutes??={};const count=previous?.week===s.week-1?previous.count:previous?.week===s.week-2?previous.count+1:1;f.missedCommutes[id]={week:s.week-1,count};
     if(count>=2){clearEmploymentPointer(p,'industry',f.id);delete f.missedCommutes[id];event(s,p.name+' left an unreachable industrial post','industrial vacancy',[p.id,f.owner],{facility:f.id,reason:'two recorded missed commutes'});continue;}
    }else if(f.missedCommutes)delete f.missedCommutes[id];
   }
   keep.push(id);
  }
  f.workers=keep;for(const id of Object.keys(f.missedCommutes||{}))if(!keep.includes(Number(id)))delete f.missedCommutes[id];
  if(f.cash>=lawfulRate(f))staffing(s,f,[],true);
 }
}
export function lawfulIndustryPaid(s,p){const f=p.industryJob==null?null:s.industry?.facilities[p.industryJob];return !!f&&lawfulLocal(f)&&f.weeklyWeek===s.week&&!!f.weekly?.includes(p.id);}
export function initIndustry(s,extraIndustries=[]){
  if(s.industry)return s;
  const catalog=compileIndustryCatalog(extraIndustries);
  s.industry={facilities:[],chains:[],journal:[],totals:{}};
  if(catalog.revision)s.industry.catalogRevision=catalog.revision;
  const ownerPool=s.people.filter(p=>alive(p)&&p.id>=66&&p.age>=35&&p.age<65&&!p.rep);
  let oi=0;
  for(const t of catalog.definitions){
    const chain={id:t.id,raw:t.raw,goods:t.goods,main:t.main,limit:t.limit,sourceOutside:t.outside,localRetail:!!t.localRetail,seasonal:!!t.seasonal,perishable:!!t.perishable,facilities:[],created:0,converted:0,delivered:0,byGood:{},wages:0,consumed:{},transfers:0};
    if(catalog.customIds.has(t.id)){chain.wageRate=t.wageRate;if(t.householdDemand)chain.householdDemand=structuredClone(t.householdDemand);}
    s.industry.chains.push(chain);
    for(const [stage,node] of t.nodes.entries()){
      const outside=t.outside&&stage===0;const p=outside?s.people.find(p=>p.departed===-1):ownerPool[oi++];if(!p)throw Error('Insufficient opening owners for industry '+t.id);const f={id:s.industry.facilities.length,chain:t.id,stage,name:node.name,role:node.role,outside,owner:p.id,shares:{[p.id]:100},workers:[],capacityWorkers:node.workers,offered:25,capacity:t.seasonal&&stage===0?1200:120,cash:0,stock:{},weekly:[],closed:false};
      if(catalog.customIds.has(t.id)){f.nodeId=node.id;f.stageKind=node.kind;f.visualPreset=node.visual;f.ward=node.ward;f.lawfulEmployment=t.employment==='ordinary-local';f.wageRate=t.wageRate;}
      s.industry.facilities.push(f);chain.facilities.push(f.id);
      // Finite capitalization comes from existing accounts, not new money.
      pay(t.outside?s.region:s.wards[6],f,t.seasonal&&stage===0?1000:240,'industrial capital');
    }
  }
  // A stable opening family may all take one trade; other positions cross household lines.
  for(const f of s.industry.facilities){
    const t=catalog.definitions.find(t=>t.id===f.chain);staffing(s,f,t.nodes[f.stage].preferredWorkers??[]);
  }
  // Opening imported/harvested lots are existing inventory from pregame history.
  for(const c of s.industry.chains){const transport=s.industry.facilities[c.facilities.at(-2)];transport.stock[c.raw]=c.limit;c.opening=c.limit;if(c.seasonal){const source=s.industry.facilities[c.facilities[0]];source.stock[c.raw]=600;c.opening+=600;}}
  return s;
}
export {receipt as industryReceipt};
function receipt(s,chain,kind,from,to,item,qty,amount,actors=[],details=null){
  if(!qty)return;
  const row={week:s.week,chain:chain.id,kind,from,to,item,qty,amount,actors,...(details||{})};
  s.industry.journal.push(row);if(s.industry.journal.length>1000)s.industry.journal.shift();chain.transfers++;
}
function wage(s,f,c,forward=null){
  const lawful=lawfulLocal(f)&&!!s.clock;if(!lawful)staffing(s,f);else f.weeklyWeek=s.week;if(lawful&&f.closed){f.weekly=[];f.weeklyEffort=0;return 0;}
  const paid=[],rate=c.wageRate??(c.localRetail?6:2);let effort=0;for(const id of f.workers){const p=s.people[id];if(id===forward?.worker||!workerOk(s,p,f.id))continue;const actual=p.lastCommute?.week===s.week&&p.lastCommute.work===facilityWard(f)?Math.min(1,p.lastCommute.days/WORK_DAYS_PER_WEEK):0;const fraction=f.outside||!s.clock?1:p.rep?Math.min(1,(p.schedule?.work?.['industry:'+f.id]||0)/(WORK_DAYS_PER_WEEK*2)):lawful?actual:coarseAttendance(s,p);const wage=Math.floor(rate*fraction);if(lawful)p.lastLawfulPay={week:s.week,facility:f.id,amount:0};if(wage&&f.cash>=wage){pay(f,p,wage,'industrial payroll');if(lawful)p.lastLawfulPay.amount=wage;paid.push(id);c.wages+=wage;effort+=fraction;}}
  f.weekly=forward?[forward.worker,...paid]:paid;f.weeklyEffort=effort+(forward?1:0);return effort;
}
function move(s,c,from,to,item,wanted,kind){
  const stage=industryStage(from),price=stage==='source'?1:stage==='carrier'?2:4; // fictional game-accounting margins
  const qty=trade(from,to,item,price,Math.max(0,wanted));
  receipt(s,c,kind,from.name||'regional exchange',to.name||'regional exchange',item,qty,qty*price,[from.owner,to.owner].filter(x=>x!=null));
  return qty;
}
// Representative footwear: one fictional leather lot, one paid cobbler workweek,
// two durable shoe pairs. These are game inventory units, not manufacturing instructions.
const SHOE_PRICE=7,SHOE_INPUT=4,SHOE_WAGE=6,SHOE_YIELD=2,SHOE_CAPITAL=40,SHOE_WARD=3;
const shoeShop=s=>s.industry?.facilities.find(f=>f.chain==='footwear');
const shoeDue=(s,p)=>p.age>=3&&s.week>=(p.footwear?.replaceWeek??(2+p.id%26));
const shoeLocal=(s,p,coarse)=>coarse?!p.rep&&p.homeWard===SHOE_WARD&&coarseAttendance(s,p,SHOE_WARD)>0:p.locationWard===SHOE_WARD;
function shoeEligible(s,p,wearer,coarse){return alive(p)&&alive(wearer)&&p.age>=18&&shoeDue(s,wearer)&&shoeLocal(s,p,coarse)&&(p===wearer||(wearer.parents||[]).includes(p.id)&&wearer.homeWard===p.homeWard)&&p.cash>=SHOE_PRICE;}
function shoeOrders(s){const reserved=new Map(),orders=[];for(const wearer of s.people.filter(p=>alive(p)&&!p.rep&&shoeDue(s,p))){const options=wearer.age>=18?[wearer]:(wearer.parents||[]).map(i=>s.people[i]);const p=options.find(q=>q&&shoeEligible(s,q,wearer,true)&&q.cash-(reserved.get(q.id)||0)>=SHOE_PRICE);if(!p)continue;reserved.set(p.id,(reserved.get(p.id)||0)+SHOE_PRICE);orders.push({payer:p,wearer});}return orders;}
// Autonomous coarse household consumption occurs only after actual named
// food settlement for the payer, recipient and co-resident dependent children.
function shoeFoodSettled(s,p,wearer){const dependents=(p.children||[]).map(id=>s.people[id]).filter(q=>alive(q)&&!q.rep&&q.age<18&&q.homeWard===p.homeWard);return [p,wearer,...dependents].every(q=>q.wardProvision?.week===s.week&&q.wardProvision.fulfilled);}
export function buyFootwear(s,p,wearer=p,coarse=false){
 const f=shoeShop(s);if(!f||f.closed||!shoeEligible(s,p,wearer,coarse)||coarse&&!shoeFoodSettled(s,p,wearer)||(f.stock.footwear||0)<1)throw Error('Need an available pair, replacement due, local shop visit and 7d');
 pay(p,f,SHOE_PRICE,'footwear sale');f.stock.footwear--;f.footwear.sold++;f.footwear.localSold++;f.footwear.receipts+=SHOE_PRICE;
 wearer.footwear={boughtWeek:s.week,replaceWeek:s.week+(wearer.age<18?13:26),source:f.id};
 f.footwear.lastSale={week:s.week,payer:p.id,wearer:wearer.id,paid:SHOE_PRICE};return SHOE_PRICE;
}
export function footwearView(s,p){const f=shoeShop(s);return !f?'No established cobbler workshop yet.':p.locationWard!==SHOE_WARD?'Cobblers trade in Market Ward. Visit the ward for current availability.':f.closed?`${f.name}: closed; no purchase available.`:`${f.name}: ordinary footwear ${SHOE_PRICE}d · ${(f.stock.footwear||0)>0?'available':'out of stock'} · ${shoeDue(s,p)?'replacement due':'current pair not yet due'}`;}
function initFootwear(s,orders){if(!orders.length||shoeShop(s))return shoeShop(s);const owners=new Set([...s.firms,...s.industry.facilities].map(f=>f.owner));const founder=s.people.filter(p=>capable(p)&&!p.rep&&p.id>=66&&p.cash>=SHOE_CAPITAL+16&&!owners.has(p.id)&&p.industryJob==null&&!p.civicJob&&p.transitJob==null&&p.homeWard===SHOE_WARD).sort((a,b)=>(b.traits?.greed??0)-(a.traits?.greed??0)||a.id-b.id)[0];if(!founder)return null;
 const f={id:s.industry.facilities.length,chain:'footwear',stage:2,name:founder.surname+' Cobbler Workshop',role:'cobbler',outside:false,owner:founder.id,shares:{[founder.id]:100},workers:[],capacityWorkers:1,offered:0,capacity:10,cash:0,stock:{leather:0,footwear:0},weekly:[],closed:false,footwear:{localRetail:true,openingCapital:SHOE_CAPITAL,founder:founder.id,opened:s.week,bought:0,converted:0,made:0,sold:0,localSold:0,receipts:0,materialsPaid:0,wages:0}};
 pay(founder,f,SHOE_CAPITAL,'cobbler private capital');s.industry.facilities.push(f);return f;}
function footwearWeek(s,producer,c){if(!s.clock)return;const orders=shoeOrders(s),f=initFootwear(s,orders);if(!f)return;const ledger=f.footwear;f.weekly=[];f.weeklyEffort=0;if(f.closed)return;
 // Buy only a real lot from the named livestock producer, before the same lot could be exported. Preserve unsold footwear.
 if(orders.length>(f.stock.footwear||0)&&(f.stock.footwear||0)<=f.capacity-SHOE_YIELD&&f.cash>=SHOE_WAGE+((f.stock.leather||0)>0?0:SHOE_INPUT)){
  if(!(f.stock.leather>0)){const source=(producer.stock.leather||0)>0?producer:s.region;const got=trade(source,f,'leather',SHOE_INPUT,1);if(got){ledger.bought+=got;ledger.materialsPaid+=got*SHOE_INPUT;if(source===producer){ledger.namedLeather=(ledger.namedLeather||0)+got;c.delivered+=got;}else ledger.exchangeLeather=(ledger.exchangeLeather||0)+got;receipt(s,c,'cobbler leather purchase',source===producer?producer.name:'regional exchange',f.name,'leather',got,got*SHOE_INPUT,[...(source===producer?[producer.owner]:[]),f.owner]);}}
  if(f.stock.leather>0){const before=ledger.wages;wage(s,f,ledger);ledger.workCredit=(ledger.workCredit||0)+ledger.wages-before;if(ledger.workCredit>=SHOE_WAGE){ledger.workCredit-=SHOE_WAGE;f.stock.leather--;ledger.converted++;f.stock.footwear+=SHOE_YIELD;ledger.made+=SHOE_YIELD;ledger.lastProduction={week:s.week,workers:[...f.weekly],paid:ledger.wages-before,leather:1,pairs:SHOE_YIELD};}}
 }
}
export function settleCityFootwear(s){
 const f=shoeShop(s);if(!f||!s.clock||f.closed)return;
 for(const {payer,wearer} of shoeOrders(s)){if(!f.stock.footwear)break;if(shoeEligible(s,payer,wearer,true)&&shoeFoodSettled(s,payer,wearer))buyFootwear(s,payer,wearer,true);}
 // Revenue and payroll settle together before distribution/weekly close.
 dividend(s,f);
}
// One existing 4d retail unit represents one fictional game provision serving.
// No nutritional conversion is claimed; a named need may settle only once.
const STAPLE_PRICE=4;
function localStapleOffers(s,ward,item=null){
 const chains=(s.industry?.chains||[]).filter(c=>c.localRetail),direct=chains.flatMap(c=>{const f=s.industry.facilities[c.facilities.at(-1)];return f&&!f.closed&&facilityWard(f)===ward?c.goods.filter(g=>(item==null||item===g)&&uncommittedFinished(s,f,g)>0).map(g=>({c,f,item:g})):[];});
 const stalls=(s.industry?.facilities||[]).filter(f=>f.outlet&&!f.closed&&f.ward===ward&&f.outlet.openForWeek===s.week&&f.outlet.remainingUnits>=2&&f.weekly.some(id=>{const p=s.people[id];return alive(p)&&!p.sick&&p.industryJob===f.id;})).flatMap(f=>Object.keys(f.stock).filter(g=>(item==null||item===g)&&f.stock[g]>0).map(g=>({c:chains.find(c=>c.goods.includes(g)),f,item:g})).filter(x=>x.c));
 return [...direct,...stalls];
}
export function stapleAvailability(s,p){return localStapleOffers(s,p.locationWard??homeWard(s,p)).map(({f,item})=>({shop:f.name,item,price:STAPLE_PRICE}));}
function coreFed(s,p){const children=(p.children||[]).map(id=>s.people[id]).filter(q=>alive(q)&&!q.rep&&q.age<18&&homeWard(s,q)===homeWard(s,p));return [p,...children].every(q=>q.wardProvision?.week===s.week&&q.wardProvision.fulfilled);}
export function settleStapleServing(s,ward,payer,consumer=payer,purpose='core',item=null){
 if(!alive(payer)||!alive(consumer)||payer.cash<STAPLE_PRICE||!['core','extra','stocked'].includes(purpose))return null;
 if(purpose==='stocked'){if(payer!==consumer||(payer.locationWard??homeWard(s,payer))!==ward)return null;}
 else if(homeWard(s,payer)!==ward||homeWard(s,consumer)!==ward)return null;
 if(purpose==='core'&&consumer.wardProvision?.week===s.week)return null;
 if(purpose==='extra'&&(payer!==consumer||payer.age<18||payer.rep||!coreFed(s,payer)||payer.stapleExtraWeek===s.week))return null;
 const offers=localStapleOffers(s,ward,item);if(!offers.length)return null;const {c,f,item:good}=offers[(consumer.id+s.week)%offers.length];
 pay(payer,f,STAPLE_PRICE,'household staple '+purpose);f.stock[good]--;
 if(f.outlet){const o=f.outlet;o.sold++;o.soldThisWeek++;o.receipts+=STAPLE_PRICE;o.remainingUnits-=2;o.usedUnits+=2;o.lastWork.serviceUnits+=2;(o.byGood[good]??={purchased:0,arrived:0,sold:0}).sold++;}else c.delivered++;
 if(purpose!=='stocked')c.consumed[good]=(c.consumed[good]||0)+1;
 const a=c.stapleFlow??={core:0,extra:0,stocked:0,paidCore:0,paidExtra:0,paidStocked:0,byGood:{}};a[purpose]++;a['paid'+purpose[0].toUpperCase()+purpose.slice(1)]+=STAPLE_PRICE;(a.byGood[good]??={core:0,extra:0,stocked:0})[purpose]++;
 if(purpose==='core'){consumer.wardProvision={week:s.week,ward,fulfilled:true,source:'local',payer:payer.id,paid:STAPLE_PRICE,item:good,facility:f.id};consumer.hungry=false;}
 if(purpose==='extra')consumer.stapleExtraWeek=s.week;
 receipt(s,c,purpose==='stocked'?'household provision stock':'household consumption',f.name,consumer.name,good,1,STAPLE_PRICE,[f.owner,payer.id,consumer.id],{purpose,payer:payer.id,consumer:consumer.id});
 return {item:good,facility:f.id,paid:STAPLE_PRICE};
}
function spoilStaples(s,c,f){if(c.perishable&&(f.stock.milk||0)>0){const spoiled=f.stock.milk;f.stock.milk=0;c.spoiled=(c.spoiled||0)+spoiled;receipt(s,c,'spoilage',f.name,f.name,'milk',spoiled,0);}}
// Independent named cart/stall firms. All prices, capacity and travel
// units below are fictional game contracts, not real shipping instructions.
const OUTLET_CAPITAL=60,OUTLET_WHOLESALE=3,OUTLET_LOAD=12,OUTLET_STOCK=24,MARKET_WARD=3;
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
export function observeOutletWholesale(s,p){
 if((p.locationWard??homeWard(s,p))!==MARKET_WARD)throw Error('Visit Market Ward for the public wholesale notice');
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
 pay(p,f,OUTLET_CAPITAL,'outlet private capital');s.industry.facilities.push(f);event(s,p.name+' funded a neighborhood provision cart and stall','outlet founding',[p.id],{facility:f.id,ward,capital:OUTLET_CAPITAL,demand:outletDemand(s,ward)});return f;
}
// Coarse founders observe their own ward's public paid-import settlement.
// A new neighboring firm may absorb part of that forecast before the next
// shopping week. This is a forecast, not a guaranteed sale or a firm cap.
function initOutlets(s){
 if(!s.clock)return;
 const wards=s.wards.map((w,i)=>({i,demand:outletDemand(s,i),travel:wardRoundTripUnits(MARKET_WARD,i)})).filter(w=>w.i!==MARKET_WARD&&w.demand>0&&Number.isFinite(w.travel)).sort((a,b)=>b.demand-a.demand||a.travel-b.travel||a.i-b.i);
 const applicationUnits=actionUnits('openstall');
 if(budget(['sleep','work','work','eat','prepare','shop',applicationUnits])>UNITS_PER_DAY)return;
 const enterpriseInterest=p=>{const r=new Rng(p.personalitySeed??p.id+813);r.next();return p.traits?.greed??r.next();};
 for(const w of wards){
  let residual=w.demand-outlets(s).filter(f=>!f.closed&&f.ward===w.i&&f.outlet.opened>=s.week-2).length*OUTLET_LOAD;
  const candidates=s.people.filter(p=>canFoundOutlet(p)&&!p.rep&&p.id!==s.playerId&&p.id>=66&&homeWard(s,p)===w.i&&p.locationWard===w.i&&p.cash>=OUTLET_CAPITAL+4*(1+(p.children||[]).map(id=>s.people[id]).filter(q=>alive(q)&&q.age<18&&homeWard(s,q)===w.i).length))
   .sort((a,b)=>enterpriseInterest(b)-enterpriseInterest(a)||a.id-b.id);
  for(const founder of candidates){
   if(Math.min(OUTLET_LOAD,residual)*(STAPLE_PRICE-OUTLET_WHOLESALE)<=6)break;
   if(!surveyWholesale(s,founder,w.i))continue;
   const available=observedSupply(s,founder),forecast=Math.min(OUTLET_LOAD,residual,available);
   if(forecast*(STAPLE_PRICE-OUTLET_WHOLESALE)<=6)continue;
   const f=openStapleOutlet(s,founder,w.i);f.outlet.foundingTime={week:s.week,day:6,start:24+founder.outletSurveyTime.units,units:applicationUnits,ward:w.i};f.outlet.forecast={week:s.week-1,paidImportDemand:w.demand,observedSupply:available,observedWeek:s.week,projectedSales:forecast};
   residual-=OUTLET_LOAD;
  }
 }
}
const countStock=f=>Object.values(f.stock).reduce((n,v)=>n+v,0);
function outletWeek(s,f){
 const a=f.outlet,previousDemand=outletDemand(s,f.ward)+a.soldThisWeek;a.soldThisWeek=0;a.openForWeek=null;a.remainingUnits=0;f.weekly=[];f.weeklyEffort=0;
 // Already paid, physically dispatched stock arrives regardless of the
 // subsequent shop closure; no new retail sale or procurement while closed.
 const pending=[];for(const shipment of a.inTransit){if(shipment.arrives>s.week){pending.push(shipment);continue;}if(countStock(f)+shipment.quantity>f.capacity)throw Error('Outlet transit capacity violated');f.stock[shipment.item]=(f.stock[shipment.item]||0)+shipment.quantity;a.arrived+=shipment.quantity;a.byGood[shipment.item].arrived+=shipment.quantity;markForwardArrival(s,f,shipment);const c=s.industry.chains.find(c=>c.goods.includes(shipment.item));receipt(s,c,'outlet delivery',s.industry.facilities[shipment.from].name,f.name,shipment.item,shipment.quantity,0,shipment.workers,{dispatchWeek:shipment.departed,arrivalWeek:s.week,ward:f.ward});}a.inTransit=pending;
 if(f.closed||!previousDemand||f.cash<6)return;
 const available=()=>localStapleOffers(s,MARKET_WARD).filter(x=>!x.f.outlet&&x.item!=='milk');
 const ready=readyForwardOrder(s,f);if(!countStock(f)&&!available().length&&!ready)return;
 const before=a.wages,effort=wage(s,f,a),units=Math.floor(effort*WORK_DAYS_PER_WEEK*32);if(!units||a.wages===before)return;
 if(f.weekly.length!==1)throw Error("Each cart crew must reserve one paid worker");
 a.workerUnits+=units;for(const id of f.weekly){const work=a.workByPerson[id]??={weeks:0,units:0,wage:0};work.weeks++;work.units+=units;work.wage+=a.wages-before;}a.remainingUnits=units;a.openForWeek=s.week;a.lastWork={week:s.week,workers:[...f.weekly],availableUnits:units,tripUnits:0,handlingUnits:0,serviceUnits:0,wage:a.wages-before};
 const trip=wardRoundTripUnits(MARKET_WARD,f.ward),inTransit=a.inTransit.reduce((n,x)=>n+x.quantity,0),stock=countStock(f),reservedService=Math.min(stock,previousDemand)*2;
 const capacity=Math.max(0,Math.min(OUTLET_LOAD,previousDemand-stock-inTransit,f.capacity-stock-inTransit,Math.floor((units-reservedService-trip)/2)));
 const batches=new Map();let sent=0;
 if(ready&&capacity>=ready.held){const shipment=dispatchForwardOrder(s,f,ready),c=s.industry.chains.find(c=>c.id==='roots'),producer=s.industry.facilities[shipment.from];batches.set('forward:'+ready.id,shipment);sent+=shipment.quantity;receipt(s,c,'outlet forward pickup',producer.name,f.name,shipment.item,shipment.quantity,0,[producer.owner,f.owner,...f.weekly],{order:ready.id,departureWeek:s.week,arrivalWeek:s.week+1,ward:f.ward});}
 const max=Math.min(capacity-sent,Math.floor(f.cash/OUTLET_WHOLESALE));for(let n=0;n<max;n++){const offers=available();if(!offers.length)break;const {c,f:producer,item}=offers[(s.week+n)%offers.length];pay(f,producer,OUTLET_WHOLESALE,'staple wholesale dispatch');producer.stock[item]--;c.delivered++;a.purchased++;a.materialsPaid+=OUTLET_WHOLESALE;(a.byGood[item]??={purchased:0,arrived:0,sold:0}).purchased++;const key=producer.id+':'+item,shipment=batches.get(key)||{from:producer.id,item,quantity:0,paid:0,departed:s.week,arrives:s.week+1,origin:MARKET_WARD,ward:f.ward,workers:[...f.weekly]};shipment.quantity++;shipment.paid+=OUTLET_WHOLESALE;batches.set(key,shipment);receipt(s,c,'outlet dispatch',producer.name,f.name,item,1,OUTLET_WHOLESALE,[producer.owner,f.owner,...f.weekly],{departureWeek:s.week,arrivalWeek:s.week+1,ward:f.ward});sent++;}
 if(sent){a.inTransit.push(...batches.values());a.lastWork.tripUnits=trip;a.lastWork.handlingUnits=sent*2;a.remainingUnits-=trip+sent*2;a.usedUnits+=trip+sent*2;a.lastDispatch={week:s.week,quantity:sent,ward:f.ward,workers:[...f.weekly]};}
}
export function finishStapleRetail(s){
 if(!s.clock||!s.industry)return;
 // Existing periodic appetite is explicitly elective, one extra serving at
 // most, and never before the purchaser's actual household core provision.
 for(const p of s.people.filter(p=>alive(p)&&!p.rep&&p.age>=18&&(p.id+s.week)%7===0))settleStapleServing(s,homeWard(s,p),p,p,'extra');
 for(const c of s.industry.chains.filter(c=>c.localRetail)){const f=s.industry.facilities[c.facilities.at(-1)];spoilStaples(s,c,f);dividend(s,f);}
 for(const f of s.industry.facilities.filter(f=>f.outlet&&!f.closed))dividend(s,f);
}
export function industryWeek(s){
  const d=s.industry;if(!d)return;
  for(const c of d.chains){
    const facilities=c.facilities.map(id=>d.facilities[id]),source=facilities[0],processor=facilities.at(-1),carriers=facilities.slice(1,-1),carrier=carriers.at(-1);
    const sc=wage(s,source,c),carrierEffort=carriers.map(f=>wage(s,f,c)),forward=settleRootForward(s,c,processor),pc=wage(s,processor,c,forward);
    if(forward){receipt(s,c,'forward raw delivery',carrier.name,processor.name,c.raw,forward.quantity,forward.materials,[carrier.owner,processor.owner,forward.worker],{order:forward.id});receipt(s,c,'forward order finished',processor.name,processor.name,forward.item,forward.quantity,forward.paid,[forward.worker,processor.owner],{order:forward.id});}
    const desired=Math.max(0,Math.min(c.limit-((c.localRetail?processor:s.region).stock[c.main]||0),25));
    // The preexisting carrier inventory is delivered; newly sourced lots wait for the next weekly settlement.
    move(s,c,carrier,processor,c.raw,Math.min(Math.floor(pc*8),carrier.stock[c.raw]||0),'delivered');
    const raw=processor.stock[c.raw]||0;
    const n=Math.min(raw,Math.floor(pc*8),desired);
    if(n){
      processor.stock[c.raw]-=n;processor.stock[c.main]=(processor.stock[c.main]||0)+n;c.converted+=n;c.byGood[c.main]=(c.byGood[c.main]||0)+n;
      receipt(s,c,'abstract conversion',processor.name,processor.name,c.main,n,0,processor.weekly);
    }
    // Additional products are game inventory categories, not manufacturing recipes.
    const secondary=c.goods[1],extra=Math.min(processor.stock[c.raw]||0,Math.max(0,Math.floor(pc*8)-n),Math.max(0,5-((c.localRetail?processor:s.region).stock[secondary]||0)));
    if(extra){processor.stock[c.raw]-=extra;processor.stock[secondary]=(processor.stock[secondary]||0)+extra;c.converted+=extra;c.byGood[secondary]=(c.byGood[secondary]||0)+extra;receipt(s,c,'abstract conversion',processor.name,processor.name,secondary,extra,0,processor.weekly);}
    if(c.id==='livestock')footwearWeek(s,processor,c);
    if(c.localRetail){
      // Named local buyers pay the actual producer. A bakery is an industrial
      // customer; households purchase only from available physical inventory.
      if(c.id==='grain'){
        const bakery=s.firms.find(b=>b.market==='bread'&&!b.closed);
        if(bakery){const qty=move(s,c,processor,bakery,'grain',Math.min(processor.stock.grain||0,Math.max(0,12-(bakery.stock.grain||0))),'local business supply');c.delivered+=qty;}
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
    }else for(const good of c.goods){const q=move(s,c,processor,s.region,good,processor.stock[good]||0,'exchange sale');c.delivered+=q;}
    const harvestWeek=s.week%52;const yieldPerWorker=c.seasonal?(harvestWeek>=28&&harvestWeek<=43?24:0):12;
    const made=Math.min(Math.floor(sc*yieldPerWorker),Math.max(0,source.capacity-Object.values(source.stock).reduce((a,b)=>a+b,0)));
    if(made){source.stock[c.raw]=(source.stock[c.raw]||0)+made;c.created+=made;receipt(s,c,c.sourceOutside?'external sourced lots':'farm output',source.name,source.name,c.raw,made,0,source.weekly);}
    // Settle upstream edges in reverse so a shipment cannot teleport through several carriers in one period.
    for(let i=carriers.length-1;i>=0;i--){const from=i===0?source:carriers[i-1],to=carriers[i];move(s,c,from,to,c.raw,Math.min(Math.floor(carrierEffort[i]*12),from.stock[c.raw]||0),'transport departure');}
    // Actual household purchases from the conventional exchange, with named payers.
    const h=demandDefinition(c);
    if(h){
      const customers=s.people.filter(p=>(!s.criminalMarkets||!controlled.has(h.product)||p.lastControlledWeek!==s.week)&&alive(p)&&p.age>=18&&!p.rep&&p.cash>=h.price&&p.id%h.cadence===s.week%h.cadence);
      for(const p of h.cap==null?customers:customers.slice(0,h.cap)){
       if(!(s.region.stock[h.product]>0))break;pay(p,s.region,h.price);consume(s,p,h.product,h.price);s.region.stock[h.product]--;c.consumed[h.product]=(c.consumed[h.product]||0)+1;receipt(s,c,h.kind,'regional exchange',p.name,h.product,1,h.price,[p.id]);
      }
    }
  }
  if(s.clock){for(const f of outlets(s))outletWeek(s,f);publishWholesale(s);initOutlets(s);}
  for(const f of d.facilities)if(!f.construction&&!f.outlet&&f.chain!=='footwear'&&!(s.clock&&d.chains.some(c=>c.localRetail&&c.facilities.at(-1)===f.id)))dividend(s,f);
}
export function exchangeShipment(s,item,buyer,qty,amount,kind='business purchase'){
  const c=s.industry?.chains.find(c=>c.goods.includes(item));if(!c||!qty)return;
  receipt(s,c,kind,'regional exchange',buyer.name||s.people[buyer.owner]?.name||'player inventory',item,qty,amount,[buyer.owner??buyer.id].filter(x=>x!=null));
}
export function settleNamedRetail(s,item,seller,qty,price,account=seller,channel='venue'){
  const c=s.industry?.chains.find(c=>c.goods.includes(item));const personal=s.criminalMarkets&&controlled.has(item);
  if(!c&&!personal)return pay(s.town,account,qty*price,'sales');
  const candidates=personal?customersFor(s,item,price,seller):s.people.filter(p=>alive(p)&&p.age>=18&&!p.rep&&p.cash>=price&&p.id!==seller.id);
  const rng=new Rng((s.seed^s.week^Math.imul((seller.owner??seller.id??0)+1,76541))>>>0);
  let sold=0;
  const buyers=rng.shuffle(candidates);
  if(personal){
   if(buyers.length<qty)throw Error('Insufficient funded adult demand');
   buyers.sort((a,b)=>(b.consumption?.[item]?.dependency||0)-(a.consumption?.[item]?.dependency||0));
  }
  for(const p of buyers){if(sold>=qty)break;pay(p,account,price,'sales');sold++;consume(s,p,item,price);if(c)receipt(s,c,channel,seller.name,p.name,item,1,price,[seller.owner??seller.id,p.id].filter(x=>x!=null));}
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
  const receipts=Object.entries(f.pending?.received||{}).filter(([k])=>!k.includes('capital')).reduce((n,[,v])=>n+v,0);
  const spent=Object.values(f.pending?.spent||{}).reduce((n,v)=>n+v,0);
  const surplus=receipts-spent;
  f.retainedEarnings=Math.max(0,(f.retainedEarnings||0)+surplus);
  const ordinary=Math.max(0,surplus)*.5,prior=Math.max(0,f.retainedEarnings-Math.max(0,surplus));
  const pool=Math.min(Math.floor(ordinary+(s.week%13===0?prior*.5:0)),f.retainedEarnings,Math.max(0,f.cash-300));
  let distributed=0;for(const [id,share] of Object.entries(f.shares)){const p=s.people[id],amount=Math.floor(pool*share/100);if(p&&amount){pay(f,p,amount,'dividend');distributed+=amount;}}
  f.retainedEarnings-=distributed;if(f.outlet)f.outlet.dividends+=distributed;
}

export function industrySuccession(s,p,heir){
  releaseIndustryJob(s,p);
  for(const f of s.industry?.facilities||[]){if(f.shares[p.id]!=null){const q=heir||s.people.find(x=>alive(x)&&x.age>=18&&x.id!==p.id);if(q){f.shares[q.id]=(f.shares[q.id]||0)+f.shares[p.id];delete f.shares[p.id];if(f.owner===p.id)f.owner=q.id;}}}
}
export function industryView(s,id,viewer=null){
  const d=s.industry;if(!d)return 'No industrial records yet';
  const selected=id==null?d.facilities:d.facilities.filter(f=>String(f.id)===id||f.chain===id);
  if(!selected.length)throw Error('Choose an industry or facility ID');
  if(viewer)return selected.filter(f=>!f.outside).map(f=>{if(!(f.shares[viewer.id]>0)&&!knowsOffer(viewer,f.id))return '['+f.id+'] '+f.name+' · district '+facilityWard(f)+' · consult public notices';if(!(f.shares[viewer.id]>0)){const e=viewer.knownOffers[f.id];return '['+f.id+'] '+f.name+' · last public quote '+e.quote+'d (week '+e.observedWeek+')';}return '['+f.id+'] '+f.name+' · proprietor '+s.people[f.owner]?.name+' · '+f.cash+'d · '+f.workers.map(i=>s.people[i]?.name+' ('+f.role+')').join(', ')+' · inventory '+JSON.stringify(f.stock);}).join('\n');
  return selected.map(f=>'['+f.id+'] '+f.name+' · proprietor '+s.people[f.owner]?.name+' · '+f.cash+'d · '+f.workers.map(i=>s.people[i]?.name+' ('+f.role+')').join(', ')+' · inventory '+JSON.stringify(f.stock)+' · '+(f.offered>=25?'25% offering '+industryQuote(f)+'d':'no public offering')).join('\n');
}
