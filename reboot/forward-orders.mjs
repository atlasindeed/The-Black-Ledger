import {externalExportHeld} from './ordinary-external.mjs';
import {ordinaryReserved} from './ordinary-freight.mjs';
import {payNamedWage} from './named-income.mjs';
import {industrialActualWage} from './industrial-wage-claims.mjs';
// Representative, voluntary lawful roots forward-order contract.
// Units/prices are the existing fictional inventory and wage contracts.
// A named cart business is the actual buyer; no assumed final household sale.
import {pay,trade} from './market.mjs';
import {facilityWard} from './information.mjs';
import {coarseCommutePlan,homeWard,wardRoundTripUnits,travelPlan,travelStep} from './mobility.mjs';
import {WORK_DAYS_PER_WEEK,actionUnits,budget,UNITS_PER_DAY} from './action-time.mjs';
const QUANTITY=8,PRICE=3,INPUT_PRICE=2,WAGE=6,MARKET=3,AMOUNT=QUANTITY*PRICE;
const alive=p=>!!p&&!p.dead&&!p.departed&&!p.sick&&p.age>=18;
const orders=s=>s.industry?.forwardOrders||[];
const activeReservation=s=>{const i=s.industry?.rootForwardReservation;return i==null?null:orders(s)[i];};
const activeReservations=s=>s.ordinaryMultiForwardOrders===true?orders(s).filter(o=>o.kind!=='ordinary input freight'&&o.status==='reserved'&&o.processor!=null):[activeReservation(s)].filter(Boolean);
function refreshReservation(s){
 if(s.ordinaryMultiForwardOrders!==true){delete s.industry.rootForwardReservation;return;}
 const next=activeReservations(s)[0];if(next)s.industry.rootForwardReservation=next.id;else delete s.industry.rootForwardReservation;
}

const heldStock=f=>Object.values(f.stock).reduce((n,v)=>n+v,0);
export const forwardHeld=(s,f,item)=>f.chain!=='roots'||item!=='potatoes'?0:(f.forwardReadyIds||[]).reduce((n,i)=>n+(orders(s)[i]?.held||0),0);
export const uncommittedFinished=(s,f,item)=>Math.max(0,(f.stock[item]||0)-forwardHeld(s,f,item)-(s.ordinaryFreight?ordinaryReserved(s,f,item):0)-(s.ordinaryExternal?externalExportHeld(s,f,item):0));
export const readyForwardOrder=(s,buyer)=>{const i=buyer.outlet?.forwardOrderId;if(i==null)return null;const o=orders(s)[i];return o?.status==='ready'?o:null;};
function roots(s){const c=s.industry?.chains.find(c=>c.id==='roots');return c?{c,carrier:s.industry.facilities[c.facilities[1]],processor:s.industry.facilities[c.facilities.at(-1)]}:null;}
function actualFullShift(s,p,f){return alive(p)&&p.age<65&&p.industryJob===f.id&&f.workers.includes(p.id)&&(p.rep?(p.schedule?.work?.['industry:'+f.id]||0)>=WORK_DAYS_PER_WEEK*2:p.lastCommute?.week===s.week&&p.lastCommute.work===facilityWard(f)&&p.lastCommute.days===WORK_DAYS_PER_WEEK);}
function offer(s){
 const r=roots(s);if(!r)return null;const {c,carrier,processor}=r;
 if(carrier.closed||processor.closed||s.ordinaryMultiForwardOrders!==true&&(processor.cash>=WAGE||activeReservation(s)!=null))return null;
 // All reserved units still physically sit at the named carrier until actual settlement.
 const commitments=activeReservations(s).filter(o=>o.processor===processor.id),reserved=commitments.reduce((n,o)=>n+o.quantity,0),employees=new Set(commitments.map(o=>o.worker));
 if((carrier.stock[c.raw]||0)-reserved<QUANTITY||heldStock(processor)+reserved+QUANTITY>processor.capacity||(processor.stock[c.main]||0)+reserved+QUANTITY>c.limit)return null;
 const wageFor=p=>s.ordinaryMultiForwardOrders===true?industrialActualWage(processor,c,p.id,s.week+1):WAGE;
 const worker=processor.workers.map(id=>s.people[id]).find(p=>alive(p)&&!employees.has(p.id)&&p.age<65&&p.industryJob===processor.id&&(coarseCommutePlan(s,p,facilityWard(processor))?.record.days||0)===WORK_DAYS_PER_WEEK&&processor.cash<wageFor(p)&&QUANTITY*INPUT_PRICE+wageFor(p)<=AMOUNT);
 return worker?{processor:processor.id,carrier:carrier.id,worker:worker.id,item:c.main,raw:c.raw,quantity:QUANTITY,price:PRICE,week:s.week,...(s.ordinaryMultiForwardOrders===true?{contractWage:wageFor(worker)}:{})}:null;
}
export function observeForwardOffer(s,p){
 if((p.locationWard??homeWard(s,p))!==MARKET)throw Error('Visit Market Ward to observe a real forward order offer');
 const q=offer(s);p.knownForwardOffer=q?{processor:q.processor,carrier:q.carrier,item:q.item,quantity:q.quantity,price:q.price,week:q.week}:null;return p.knownForwardOffer;
}
export function forwardOfferView(s,p){
 const n=observeForwardOffer(s,p);
 return n?`[${n.processor}] ${s.industry.facilities[n.processor].name}: ${n.quantity} ${n.item} at ${n.price}d · named input supplier ${s.industry.facilities[n.carrier].name} · escrow refundable if work cannot be fulfilled; delivery needs a paid cart.`:'No currently observed funded-input forward order offer.';
}
function buyerDemand(s,b){
 if(!b?.outlet||b.closed||!b.workers.length||!b.weekly.length||b.outlet.lastWork?.week!==s.week||b.cash<AMOUNT+WAGE||b.outlet.forwardOrderId!=null)return false;
 const stock=heldStock(b)+b.outlet.inTransit.reduce((n,x)=>n+x.quantity,0);
 // Previous actually paid household imports are funded substitute demand,
 // not a promise that these particular goods will sell.
 return (s.wards[b.ward]?.production?.last?.regionalNamed||0)-stock>=QUANTITY&&b.capacity-stock>=QUANTITY;
}
export function placeForwardOrder(s,p,b,processorId){
 const q=offer(s),n=p.knownForwardOffer;
 if(!s.clock||!alive(p)||p.locationWard!==MARKET||!b||b.owner!==p.id||!buyerDemand(s,b)||!q||!n||n.week!==s.week||n.processor!==processorId||q.processor!==processorId||q.carrier!==n.carrier)throw Error('Need actual local owner, current offer, funded cart and observed paid ward demand');
 const list=s.industry.forwardOrders??=[],o={id:list.length,buyer:b.id,buyerOwner:p.id,processor:q.processor,carrier:q.carrier,worker:q.worker,item:q.item,raw:q.raw,quantity:QUANTITY,price:PRICE,orderedWeek:s.week,dueWeek:s.week+1,status:'reserved',cash:0,paid:0,held:0,refunded:0,materials:0,wages:0,...(s.ordinaryMultiForwardOrders===true?{contractWage:q.contractWage}:{})};
 pay(b,o,AMOUNT,'staple forward escrow');b.outlet.forwardReserved=(b.outlet.forwardReserved||0)+AMOUNT;list.push(o);b.outlet.forwardOrderId=o.id;if(s.ordinaryMultiForwardOrders===true)refreshReservation(s);else s.industry.rootForwardReservation=o.id;
 s.events.push([s.week,p.name+' placed a real funded forward order',{kind:'staple forward order',actors:[p.id,s.industry.facilities[q.processor].owner],order:o.id,buyer:b.id,processor:q.processor,quantity:QUANTITY,amount:AMOUNT}]);return o;
}
function refund(s,o,reason,status='default'){
 const b=s.industry.facilities[o.buyer];const amount=o.cash;
 pay(o,b,amount,'staple forward refund');b.outlet.forwardReserved-=amount;o.refunded+=amount;o.status=status;delete b.outlet.forwardOrderId;refreshReservation(s);o.closedWeek=s.week;o.reason=reason;
 s.events.push([s.week,'Unfulfilled lawful forward order was refunded',{kind:'staple forward refund',actors:[b.owner],order:o.id,amount,reason}]);
}
export function cancelForwardOrder(s,p,b){
 const o=s.ordinaryMultiForwardOrders===true?orders(s)[b?.outlet?.forwardOrderId]:activeReservation(s);
 if(!alive(p)||!b?.outlet||b.owner!==p.id||!o||o.buyer!==b.id||o.status!=='reserved'||o.dueWeek<=s.week||![MARKET,b.ward].includes(p.locationWard))throw Error('Need the local controlling buyer and an unworked forward order');
 refund(s,o,'Buyer cancelled before work','cancelled');return o;
}
// Invoke before ordinary processor payroll. Actual named full attendance and
// reserved physical raw are required before releasing any escrow. Buyer title
// to finished goods begins here, but goods remain at the processor until pickup.
export function settleRootForward(s,c,processor){
 if(c.id!=='roots')return null;
 if(s.ordinaryMultiForwardOrders===true)return activeReservations(s).filter(o=>o.processor===processor.id&&o.dueWeek<=s.week).map(o=>settleOneForward(s,c,processor,o)).filter(Boolean);
 const o=activeReservation(s);return o&&o.processor===processor.id&&o.status==='reserved'&&o.dueWeek<=s.week?settleOneForward(s,c,processor,o):null;
}
function settleOneForward(s,c,processor,o){

 const carrier=s.industry.facilities[o.carrier],b=s.industry.facilities[o.buyer],worker=s.people[o.worker];
 const due=s.ordinaryMultiForwardOrders===true?industrialActualWage(processor,c,o.worker,s.week):WAGE;
 if(b.closed||carrier.closed||processor.closed||!actualFullShift(s,worker,processor)||s.ordinaryMultiForwardOrders===true&&(due!==(o.contractWage??WAGE)||QUANTITY*INPUT_PRICE+due>o.cash)||(carrier.stock[o.raw]||0)<o.quantity||heldStock(processor)+o.quantity>processor.capacity||(processor.stock[o.item]||0)+o.quantity>c.limit){refund(s,o,'Named worker, actual raw, capacity or open counterparty unavailable');return null;}
 if(o.cash!==AMOUNT)throw Error('Forward escrow amount violated');
 pay(o,processor,AMOUNT,'staple forward sale');
 const bought=trade(carrier,processor,o.raw,INPUT_PRICE,o.quantity);if(bought!==o.quantity)throw Error('Reserved actual raw delivery failed');
 payNamedWage(s,processor,worker,due,'industrial payroll','industrial',processor.id);worker.lastLawfulPay={week:s.week,facility:processor.id,amount:due};c.wages+=due;processor.stock[o.raw]-=bought;processor.stock[o.item]=(processor.stock[o.item]||0)+bought;c.converted+=bought;c.byGood[o.item]=(c.byGood[o.item]||0)+bought;
 o.status='ready';refreshReservation(s);processor.forwardReadyIds??=[];processor.forwardReadyIds.push(o.id);o.producedWeek=s.week;o.paid=AMOUNT;o.materials=bought*INPUT_PRICE;o.wages=due;o.held=bought;
 s.events.push([s.week,'Named worker completed funded lawful forward goods',{kind:'staple forward production',actors:[worker.id,processor.owner],order:o.id,worker:worker.id,quantity:bought,paid:AMOUNT}]);return o;
}
// The cart must have a paid named crew and sufficient actual trip/load space.
// No second payment occurs: the buyer already owns the held finished stock.
export function dispatchForwardOrder(s,b,o){
 if(!o||o.status!=='ready'||o.buyer!==b.id||!b.weekly.length)throw Error('No paid forward pickup');
 const f=s.industry.facilities[o.processor],c=s.industry.chains.find(c=>c.id==='roots'),a=b.outlet,qty=o.held;
 if(qty!==o.quantity||(f.stock[o.item]||0)<qty)throw Error('Buyer title stock missing');
 f.stock[o.item]-=qty;c.delivered+=qty;a.purchased+=qty;a.materialsPaid+=o.paid;a.forwardReserved-=o.paid;(a.byGood[o.item]??={purchased:0,arrived:0,sold:0}).purchased+=qty;
 o.status='dispatched';o.dispatchedWeek=s.week;o.held=0;o.pickupWorkers=[...b.weekly];f.forwardReadyIds=f.forwardReadyIds.filter(i=>i!==o.id);delete b.outlet.forwardOrderId;
 return {from:f.id,item:o.item,quantity:qty,paid:o.paid,departed:s.week,arrives:s.week+1,origin:MARKET,ward:b.ward,workers:[...b.weekly],forwardOrder:o.id};
}
export function markForwardArrival(s,b,shipment){
 if(shipment.forwardOrder==null)return;
 const o=orders(s)[shipment.forwardOrder];
 if(!o||o.buyer!==b.id||o.status!=='dispatched'||shipment.quantity!==o.quantity||shipment.arrives>s.week)throw Error('Forward shipment/title mismatch');
 o.status='arrived';o.arrivedWeek=s.week;
}
// Coarse owners can choose a real non-work-day visit from their own local
// demand/stock and cash. They learn the actual offer at Market, never remotely.
export function forwardOrderWeek(s){
 if(!s.clock)return;
 const candidates=(s.industry?.facilities||[]).filter(b=>buyerDemand(s,b)).map(b=>({b,p:s.people[b.owner]})).filter(({b,p})=>alive(p)&&!p.rep&&p.id!==s.playerId&&p.locationWard===homeWard(s,p)&&b.outlet.soldThisWeek>0);
 const better=candidates.map(x=>({...x,trip:wardRoundTripUnits(x.p.locationWard,MARKET)})).filter(x=>Number.isFinite(x.trip)&&budget(['sleep','eat','prepare','shop',x.trip,actionUnits('forwardorder')])<=UNITS_PER_DAY).sort((a,b)=>a.trip-b.trip||a.p.id-b.p.id||a.b.id-b.b.id);
 const visited=new Set();
 for(const {b,p,trip} of better){
  if(visited.has(p.id))continue;visited.add(p.id);
  const home=p.locationWard,walk=dest=>{while(p.locationWard!==dest){const q=travelPlan(s,p,dest,'walk');if(!q||!travelStep(s,p,q))throw Error('Invalid forward market walk');}};
  walk(MARKET);const n=observeForwardOffer(s,p);let placed=false;
  // A real currently offered spot purchase is less risky than a forward order.
  const spot=s.industry.chains.filter(c=>c.localRetail).reduce((n,c)=>{const f=s.industry.facilities[c.facilities.at(-1)];return n+(f.closed?0:c.goods.filter(g=>g!=='milk').reduce((v,g)=>v+uncommittedFinished(s,f,g),0));},0);
  if(n&&spot<QUANTITY&&buyerDemand(s,b)){const o=placeForwardOrder(s,p,b,n.processor);o.ownerVisit={week:s.week,day:7,start:24,travelUnits:trip,orderUnits:actionUnits('forwardorder'),origin:home,market:MARKET};placed=true;}
  walk(home);p.forwardMarketVisit={week:s.week,day:7,start:24,travelUnits:trip,orderUnits:placed?actionUnits('forwardorder'):0,origin:home,market:MARKET};
 }
}
export function forwardOrderView(s,p){
 const own=orders(s).filter(o=>o.kind!=='ordinary input freight').filter(o=>s.industry.facilities[o.buyer]?.owner===p.id||s.industry.facilities[o.processor]?.owner===p.id);
 return ['YOUR LAWFUL FORWARD ORDERS',...own.map(o=>`[${o.id}] ${o.quantity} ${o.item} · ${o.status} · ${o.cash}d escrow · held ${o.held}`),...(own.length?[]:['No orders.'])].join('\\n');
}
