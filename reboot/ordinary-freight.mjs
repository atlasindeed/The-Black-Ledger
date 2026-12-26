// Optional lawful ordinary input contracts: current public seller offers,
// authorized standing cart service, real escrow, reserved room and paid load.
import {externalExportHeld} from './ordinary-external.mjs';
import {controls,inputs} from './commerce.mjs';
import {controlled} from './consumption.mjs';
import {lawfulStandaloneFirm,pay} from './market.mjs';
import {facilityWard} from './information.mjs';
import {wardRoundTripUnits} from './mobility.mjs';
import {commodityMarketNotice} from './commodity-market.mjs';
import {disposition} from './disposition.mjs';
import {actionUnits,clockUnits,isOccupied,timeOf} from './action-time.mjs';
import {event} from './actor-records.mjs';
export const FREIGHT_ACTIONS=new Set(['readfreight','orderfreight']);
const active=o=>o.kind==='ordinary input freight'&&o.status==='reserved';
const orders=s=>s.industry?.forwardOrders||[];
export const ordinaryReserved=(s,f,item)=>orders(s).filter(o=>active(o)&&o.supplier===f.id&&o.item===item).reduce((n,o)=>n+o.quantity,0);
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b.ward);
const actor=(s,p)=>s.ordinaryFreight===true&&s.people[p?.id]===p&&!p.dead&&!p.departed&&!p.sick&&p.age>=18&&!(p.restrictedUntil>clockUnits(s));
function offers(s,p,b){
 if(!actor(s,p)||!controls(s,p,b)||!lawfulStandaloneFirm(b)||p.locationWard!==ward(s,b))return [];
 const item=inputs[b.market];if(!item||controlled.has(item))return [];
 const result=[];
 for(const c of s.industry.chains){const f=s.industry.facilities[c.facilities.at(-1)];if(c.businessInput?.item!==item||f.closed||facilityWard(f)===ward(s,b))continue;
  const stock=Math.max(0,(f.stock[item]||0)-ordinaryReserved(s,f,item)-externalExportHeld(s,f,item)),price=f.commodityAsk?.price??c.businessInput.price;
  if(!stock||!f.weekly?.length)continue;
  for(const t of s.industry.chains){const svc=t.transportPolicy?.standingOrdinaryFreight;if(!svc)continue;
   for(const j of t.facilities.slice(1,-1)){const cart=s.industry.facilities[j],a=cart.transportAsset,w=cart.transportWork;
    if(cart.closed||!a?.stock?.horse||!a.stock.carriage||!w?.workers?.length)continue;
    const from=facilityWard(f),to=ward(s,b),home=facilityWard(cart),trip=wardRoundTripUnits(home,from)+wardRoundTripUnits(from,to);
    if(!Number.isFinite(trip))continue;
    const quantity=Math.min(stock,a.loadLots);
    result.push({week:s.week,buyer:b.id,supplier:f.id,sellerOwner:f.owner,carrier:cart.id,carrierOwner:cart.owner,item,price,quantity,fee:svc.fee,origin:from,destination:to,home,trip,handling:t.transportPolicy.handlingUnitsPerLot});
   }
  }
 }
 return result;
}
const equal=(a,b)=>!!a&&!!b&&Object.keys(a).filter(k=>k!=='observedUnit').every(k=>a[k]===b[k]);
export function prepareFreight(s,p,line){
 const [action,i,supplier,carrier,qty,...rest]=line.trim().split(/\s+/),b=s.firms[Number(i)];
 if(!FREIGHT_ACTIONS.has(action)||rest.length||!actor(s,p)||isOccupied(p,clockUnits(s))||!controls(s,p,b)||p.locationWard!==ward(s,b))throw Error('A current local controlling adult is required '+JSON.stringify({action,actor:actor(s,p),occupied:isOccupied(p,clockUnits(s)),control:controls(s,p,b),location:p.locationWard,ward:ward(s,b)}));
 if(action==='readfreight'){if(supplier!=null)throw Error('Read freight at your controlled venue');return {action,buyer:b.id,units:actionUnits(action)};}
 const n=Number(qty),q=offers(s,p,b).find(x=>x.supplier===Number(supplier)&&x.carrier===Number(carrier)),known=p.knownOrdinaryFreight?.find(x=>equal(x,q));
 const room=b.capacity-Object.values(b.stock).reduce((a,x)=>a+x,0)-(b.freight||[]).reduce((a,x)=>a+x.qty,0);
 if(!q||!known||!Number.isSafeInteger(n)||n<=0||n>q.quantity||n>room||b.cash<n*q.price+q.fee)throw Error('Need a current observed committed offer, stock room and actual funded escrow');
 return {action,buyer:b.id,offer:q,quantity:n,units:actionUnits(action)};
}
export function finishFreight(s,p,a){
 if(!actor(s,p)||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action))return;
 const b=s.firms[a.buyer];if(!controls(s,p,b)||p.locationWard!==ward(s,b))return;
 if(a.action==='readfreight'){p.knownOrdinaryFreight=offers(s,p,b).map(x=>({...x,observedUnit:clockUnits(s)}));p.lastOrdinaryFreightRead={buyer:b.id,week:s.week};return;}
 const q=offers(s,p,b).find(x=>equal(x,a.offer)),n=a.quantity,room=b.capacity-Object.values(b.stock).reduce((v,x)=>v+x,0)-(b.freight||[]).reduce((v,x)=>v+x.qty,0);
 if(!q||n>q.quantity||n>room||b.cash<n*q.price+q.fee)return;
 const list=s.industry.forwardOrders??=[],id=list.length,o={...q,id,kind:'ordinary input freight',quantity:n,cash:0,status:'reserved',orderedWeek:s.week,dueWeek:s.week+1,buyerOwner:p.id};
 pay(b,o,n*q.price+q.fee,'ordinary freight escrow');list.push(o);
 (b.freight??=[]).push({ordinaryOrder:id,reserved:true,item:q.item,qty:n,due:s.week+2});
 p.lastOrdinaryFreightOrder=id;event(s,p.name+' placed a funded ordinary input order','ordinary freight escrow',[p.id,q.sellerOwner,q.carrierOwner],{order:id,amount:o.cash,item:o.item,quantity:n});
}
export function settleFreight(s){
 if(!s.ordinaryFreight)return;
 for(const o of orders(s).filter(o=>active(o)&&o.dueWeek<=s.week)){
  const b=s.firms[o.buyer],f=s.industry.facilities[o.supplier],carrier=s.industry.facilities[o.carrier],work=carrier?.transportWork,a=carrier?.transportAsset,c=s.industry.chains.find(c=>c.facilities.at(-1)===f?.id);
  const home=facilityWard(carrier),from=facilityWard(f),to=ward(s,b),trip=wardRoundTripUnits(home,from)+wardRoundTripUnits(from,to),used=trip+o.quantity*o.handling;
  const load=b.freight.find(x=>x.ordinaryOrder===o.id&&x.reserved);
  if(!load||b.closed||f.closed||carrier.closed||f.owner!==o.sellerOwner||carrier.owner!==o.carrierOwner||!c||!f.weekly?.length||work?.week!==s.week||!work.workers.length||!a?.stock?.horse||!a.stock.carriage||o.quantity>a.loadLots||used>work.capacity-work.used||(f.stock[o.item]||0)<o.quantity){
   pay(o,b,o.cash,'unfulfilled ordinary freight refund');b.freight=b.freight.filter(x=>x.ordinaryOrder!==o.id);o.status='refunded';o.closedWeek=s.week;continue;
  }
  pay(o,f,o.quantity*o.price,'ordinary input sale');pay(o,carrier,o.fee,'ordinary paid cartage');f.stock[o.item]-=o.quantity;c.delivered+=o.quantity;work.used+=used;
  Object.assign(load,{reserved:false,due:s.week+1,carrier:carrier.name,origin:o.origin,ward:o.destination,cost:o.quantity*o.price,freight:o.fee,ordered:o.orderedWeek,ordinaryOrder:o.id});
  Object.assign(o,{status:'dispatched',departed:s.week,arrives:s.week+1,workers:[...work.workers],paid:o.quantity*o.price+o.fee,used});
  work.loads.push({kind:o.kind,order:o.id,quantity:o.quantity,item:o.item,used,origin:o.origin,destination:o.destination,carrierWorkers:o.workers});
  event(s,'Paid named cart dispatched an ordinary input order','ordinary freight dispatch',[o.buyerOwner,o.sellerOwner,o.carrierOwner,...o.workers],{order:o.id,item:o.item,quantity:o.quantity,paid:o.paid});
 }
}
export function ordinaryArrival(s,b,load){if(load.ordinaryOrder==null)return;const o=orders(s)[load.ordinaryOrder];if(o?.status!=='dispatched'||o.buyer!==b.id||o.quantity!==load.qty)throw Error('Ordinary freight title discrepancy');o.status='arrived';o.arrivedWeek=s.week;}

// Autonomous actors consider the same public offer only at their controlled
// ordinary workplace, on available Saturday time; own recorded receipts and
// public prior shortage motivate a voluntary funded purchase, not hidden orders.
export function chooseOrdinaryFreight(s,p){
 if(!actor(s,p)||p.id===s.playerId||isOccupied(p,clockUnits(s)))return null;
 const t=timeOf(clockUnits(s));if(t.weekday!==6||t.dayUnit<32||t.dayUnit+6>48)return null;
 for(const b of s.firms){
  if(!controls(s,p,b)||!lawfulStandaloneFirm(b)||ward(s,b)!==p.locationWard||b.freight?.length)continue;
  const item=inputs[b.market];if(!item||controlled.has(item))continue;const notice=commodityMarketNotice(s,'region',item,ward(s,b)),sale=b.lawfulFulfillment?.last,book=b.statement;
  if(!notice||notice.week!==s.week-1||!(notice.stockShortage>0)||!(sale?.funded>0&&sale.paid>0)||book?.week!==sale.week||s.week-sale.week>1)continue;
  if(disposition(p).virtue==='diligence'&&book.earnedNet<=0)continue;
  const posted=offers(s,p,b);if(!posted.length)continue;
  if(p.lastOrdinaryFreightRead?.week!==s.week||p.lastOrdinaryFreightRead.buyer!==b.id){try{return prepareFreight(s,p,'readfreight '+b.id);}catch{continue;}}
  const reserve=b.rent+Object.values(book.spent||{}).reduce((n,v)=>n+v,0),room=b.capacity-Object.values(b.stock).reduce((n,v)=>n+v,0);
  for(const q of p.knownOrdinaryFreight||[]){
   if(q.buyer!==b.id||q.week!==s.week||!posted.some(a=>equal(a,q)))continue;
   const wanted=Math.max(0,Math.min(room,notice.stockShortage,Math.floor(sale.funded-(b.stock[item]||0)),q.quantity,Math.floor((b.cash-reserve-q.fee)/q.price)));
   if(!wanted||wanted*q.price+q.fee>sale.paid-reserve)continue;
   try{return prepareFreight(s,p,'orderfreight '+b.id+' '+q.supplier+' '+q.carrier+' '+wanted);}catch{continue;}
  }
 }
 return null;
}
