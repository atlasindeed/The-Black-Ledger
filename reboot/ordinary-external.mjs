// Explicit optional ordinary exterior market. Outside aggregate institutions
// have real existing-region-funded accounts, workers/households and stock.
// No named exterior individuals are asserted. One unit is a fictional game lot.
import {readFileSync} from 'node:fs';
import {pay,trade,lawfulStandaloneFirm} from './market.mjs';
import {controls,inputs} from './commerce.mjs';
import {controlled} from './consumption.mjs';
import {facilityWard} from './information.mjs';
import {wardRoundTripUnits} from './mobility.mjs';
import {actionUnits,clockUnits,isOccupied} from './action-time.mjs';
import {commodityMarketNotice} from './commodity-market.mjs';
import {event} from './actor-records.mjs';
const catalog=JSON.parse(readFileSync(new URL('./ordinary-external-catalog.json',import.meta.url),'utf8'));
const whole=x=>Number.isSafeInteger(x)&&x>=0;
const room=a=>a.capacity-Object.values(a.stock||{}).reduce((n,v)=>n+v,0);
const accounts=s=>s.ordinaryExternal?.accounts??[];
const lookup=(s,id)=>accounts(s).find(a=>a.id===id);
const orders=s=>s.industry?.forwardOrders??[];
const pending=o=>o.kind==='ordinary external freight'&&['reserved','dispatched'].includes(o.status);
const reserved=o=>pending(o)&&o.status==='reserved';
const product=(s,item)=>s.ordinaryExternal?.products.find(p=>p.id===item);
export const externalTradeAllowed=(s,item,direction)=>['import','export'].includes(direction)&&!controlled.has(item)&&product(s,item)?.[direction]===true;
export const externalExportHeld=(s,f,item)=>orders(s).filter(o=>reserved(o)&&o.direction==='export'&&o.facility===f.id&&o.item===item).reduce((n,o)=>n+o.quantity,0);
const outsideHeld=(s,a,item)=>orders(s).filter(o=>reserved(o)&&(o.direction==='import'&&o.external===a.id||o.direction==='outside'&&o.supplier===a.id)&&o.item===item).reduce((n,o)=>n+o.quantity,0);
const incomingOutside=(s,a,item)=>orders(s).filter(o=>pending(o)&&(o.direction==='export'&&o.external===a.id||o.direction==='outside'&&o.outsideBuyer===a.id)&&o.item===item).reduce((n,o)=>n+o.quantity,0);
const actualFree=(s,a,item)=>Math.max(0,(a.stock[item]||0)-outsideHeld(s,a,item));
export function enableOrdinaryExternal(s){
 if(s.ordinaryExternal)return s.ordinaryExternal;
 const ids=new Set(catalog.participants.map(d=>d.id)),funds=catalog.participants.reduce((n,d)=>n+d.capital,0);
 if(ids.size!==catalog.participants.length||!catalog.participants.every(d=>whole(d.capital)&&whole(d.capacity)&&(!d.household||ids.has(d.household)))||s.region.cash<funds)throw Error('Actual regional capitalization required');
 const state={products:structuredClone(catalog.products),accounts:[],capitalized:funds};s.ordinaryExternal=state;
 for(const d of catalog.participants){const a={...d,cash:0,stock:{},paidWages:0,produced:0,consumed:0,sales:0};if(d.kind==='household')a.replacementDates=Array.from({length:d.members},()=>s.week);
  pay(s.region,a,d.capital,'outside institution capital');state.accounts.push(a);
 }
 return state;
}
const currentNeed=(s,h)=>h.replacementDates.filter(w=>w<=s.week).length;
function fundedNeed(s,m){const h=lookup(s,m.household);return Math.min(currentNeed(s,h),Math.floor(h.cash/m.ask));}
function buyerWant(s,m){const need=fundedNeed(s,m),unfilled=Math.max(0,need-(m.stock[m.produce]||0)-(m.stock[m.input]||0)-incomingOutside(s,m,m.input));return Math.max(0,Math.min(unfilled,room(m)-incomingOutside(s,m,m.input),Math.floor(Math.max(0,m.cash-m.wage*m.shifts)/m.bid)));}
function outsideWork(s,a,shifts){const h=lookup(s,a.household),n=Math.max(0,Math.min(shifts,a.shifts??shifts,Math.floor(a.cash/a.wage)));if(n){const paid=n*a.wage;pay(a,h,paid,'outside aggregate payroll');a.paidWages+=paid;a.lastWork={week:s.week,shifts:n,paid,household:h.id};}return n;}
function processExterior(s){
 // All demand comes from actual accumulated replacement dates / budget and
 // finite unsold stock. Physical output consumes real input and paid work.
 for(const a of accounts(s).filter(a=>a.kind==='processor')){
  const need=fundedNeed(s,a),want=Math.max(0,need-(a.stock[a.produce]||0)),raw=a.stock[a.input]||0;
  const shifts=outsideWork(s,a,Math.ceil(Math.min(want,raw)/a.unitsPerShift)),made=Math.min(want,raw,shifts*a.unitsPerShift);
  if(made){a.stock[a.input]-=made;a.stock[a.produce]=(a.stock[a.produce]||0)+made;a.produced+=made;a.lastProduction={week:s.week,input:a.input,item:a.produce,quantity:made};}
  const h=lookup(s,a.household),qty=Math.min(currentNeed(s,h),a.stock[a.produce]||0,Math.floor(h.cash/a.ask));
  if(qty){pay(h,a,qty*a.ask,'outside household purchase');a.stock[a.produce]-=qty;a.sales+=qty*a.ask;h.consumed+=qty;
   let remaining=qty;h.replacementDates=h.replacementDates.map(w=>w<=s.week&&remaining>0?(remaining--,s.week+h.replacementWeeks):w);
   h.lastConsumption={week:s.week,item:a.produce,quantity:qty,paid:qty*a.ask,producer:a.id};
  }
 }
 // Actual funded outside buyers plus dated observed public regional order
 // shortage inform producer effort; no stock restoration or quota reset.
 for(const a of accounts(s).filter(a=>a.kind==='producer')){
  const publicWant=commodityMarketNotice(s,'region',a.produce)?.stockShortage??0,externalWant=accounts(s).filter(m=>m.kind==='processor'&&m.input===a.produce).reduce((n,m)=>n+buyerWant(s,m),0),want=Math.max(0,publicWant+externalWant-(a.stock[a.produce]||0));
  const shifts=outsideWork(s,a,Math.ceil(Math.min(want,room(a))/a.unitsPerShift)),made=Math.min(room(a),shifts*a.unitsPerShift);
  if(made){a.stock[a.produce]=(a.stock[a.produce]||0)+made;a.produced+=made;a.lastProduction={week:s.week,item:a.produce,quantity:made,observedExternalNeed:externalWant,observedRegionalShortage:publicWant};}
 }
}
// Paid finite exterior cargo trips. Capacity is staffed only through actual
// payroll, not an unlimited regional fee sink; local leg also needs actual cart.
function externalCarrier(s){return accounts(s).filter(a=>a.kind==='carrier'&&a.cash>=a.wage);}
function startOutsideTrip(s,a,quantity){
 if(a.work?.week!==s.week)a.work={week:s.week,trips:0,loads:[],paid:0};
 if(a.work.trips>=a.trips||quantity>a.loadLots||a.cash<a.wage)return false;
 const h=lookup(s,a.household);pay(a,h,a.wage,'outside cargo payroll');a.paidWages+=a.wage;a.work.trips++;a.work.paid+=a.wage;return true;
}
function publish(s){
 const state=s.ordinaryExternal,rows=[];
 for(const a of accounts(s)){
  if(a.kind==='producer'&&product(s,a.produce)?.import){const quantity=actualFree(s,a,a.produce);if(quantity)rows.push({direction:'import',external:a.id,name:a.name,item:a.produce,price:a.ask,quantity,week:s.week});}
  if(a.kind==='processor'&&product(s,a.input)?.export){const quantity=buyerWant(s,a);if(quantity)rows.push({direction:'export',external:a.id,name:a.name,item:a.input,price:a.bid,quantity,week:s.week});}
 }
 state.offers=rows;return rows;
}

function chooseOutsideOrders(s){
 const list=s.industry.forwardOrders??=[];
 for(const m of accounts(s).filter(a=>a.kind==='processor')){
  let want=buyerWant(s,m);if(!want)continue;
  const candidates=accounts(s).filter(a=>a.kind==='producer'&&a.produce===m.input&&actualFree(s,a,m.input)>0&&a.ask<=m.bid).sort((a,b)=>a.ask-b.ask||a.id.localeCompare(b.id));
  for(const supplier of candidates){const cargo=externalCarrier(s).sort((a,b)=>a.fee-b.fee||a.id.localeCompare(b.id))[0];if(!cargo)break;
   const n=Math.min(want,actualFree(s,supplier,m.input),cargo.loadLots,Math.floor((m.cash-m.wage*m.shifts-cargo.fee)/supplier.ask));if(n<=0||n*supplier.ask+cargo.fee+Math.ceil(n/m.unitsPerShift)*m.wage>n*m.ask)continue;
   const o={kind:'ordinary external freight',direction:'outside',ownerTerritory:'external',id:list.length,outsideBuyer:m.id,supplier:supplier.id,externalCarrier:cargo.id,item:m.input,quantity:n,price:supplier.ask,outsideFee:cargo.fee,cash:0,status:'reserved',orderedWeek:s.week,dueWeek:s.week+1};
   pay(m,o,n*o.price+o.outsideFee,'outside domestic goods escrow');list.push(o);want-=n;if(!want)break;
  }
 }
}
function settleOutsideOrders(s){
 for(const o of orders(s).filter(o=>reserved(o)&&o.direction==='outside'&&o.dueWeek<=s.week)){
  const buyer=lookup(s,o.outsideBuyer),seller=lookup(s,o.supplier),cargo=lookup(s,o.externalCarrier);
  if(!buyer||!seller||!cargo||room(buyer)<o.quantity||(seller.stock[o.item]||0)<o.quantity||!startOutsideTrip(s,cargo,o.quantity)){const amount=o.cash;pay(o,buyer,amount,'outside goods refund');o.status='refunded';o.refunded=amount;o.closedWeek=s.week;o.reason='Physical stock, buyer room or paid exterior cargo unavailable';continue;}
  pay(o,seller,o.quantity*o.price,'outside goods sale');pay(o,cargo,o.outsideFee,'outside cargo fee');seller.stock[o.item]-=o.quantity;seller.sales+=o.quantity*o.price;cargo.sales+=o.outsideFee;
  cargo.work.loads.push({order:o.id,item:o.item,quantity:o.quantity});o.status='dispatched';o.inTransit=o.quantity;o.paid=o.quantity*o.price+o.outsideFee;o.departed=s.week;o.arrives=s.week+1;
 }
}
export function externalMarketWeek(s){
 if(!s.ordinaryExternal)return;
 for(const o of orders(s).filter(o=>pending(o)&&o.status==='dispatched'&&o.arrives<=s.week)){
  const dst=o.direction==='import'?s.firms[o.firm]:lookup(s,o.direction==='outside'?o.outsideBuyer:o.external);if(!dst||!whole(o.inTransit)||o.inTransit!==o.quantity)throw Error('Actual external cargo/title discrepancy');
  dst.stock[o.item]=(dst.stock[o.item]||0)+o.inTransit;
  if(o.direction==='import')dst.freight=dst.freight.filter(x=>x.externalOrder!==o.id);
  o.inTransit=0;o.status='arrived';o.arrivedWeek=s.week;
 }
 settleOutsideOrders(s);processExterior(s);chooseOutsideOrders(s);publish(s);
}
const actor=(s,p)=>s.ordinaryExternal&&s.people[p?.id]===p&&!p.dead&&!p.departed&&!p.sick&&p.age>=18&&!(p.restrictedUntil>clockUnits(s));
const ward=(s,b)=>s.wards.findIndex(w=>w.name===b.ward);
function localCartOffers(s,ward){
 const out=[];for(const c of s.industry.chains){const svc=c.transportPolicy?.standingOrdinaryFreight;if(!svc)continue;for(const id of c.facilities.slice(1,-1)){const f=s.industry.facilities[id],a=f.transportAsset,w=f.transportWork;if(f.closed||!a?.stock?.horse||!a.stock.carriage||!w?.workers?.length)continue;for(const ext of externalCarrier(s)){const trip=wardRoundTripUnits(facilityWard(f),ward)+wardRoundTripUnits(ward,ext.gateway);if(Number.isFinite(trip))out.push({cart:id,cartOwner:f.owner,cartFee:svc.fee,cartLoad:a.loadLots,externalCarrier:ext.id,outsideFee:ext.fee,outsideLoad:ext.loadLots,gateway:ext.gateway,trip,handling:c.transportPolicy.handlingUnitsPerLot});}}
 }
 return out;
}
function visible(s,p,direction,id){
 if(!actor(s,p))return [];
 const b=direction==='import'?s.firms[id]:s.industry.facilities[id],c=direction==='export'?s.industry.chains.find(c=>c.facilities.at(-1)===id):null,item=direction==='import'?inputs[b?.market]:c?.businessInput?.item;
 if(!b||b.closed||!item||!externalTradeAllowed(s,item,direction))return [];
 const w=direction==='import'?ward(s,b):facilityWard(b);
 if(p.locationWard!==w||!(direction==='import'?controls(s,p,b)&&lawfulStandaloneFirm(b):b.owner===p.id&&c&&!b.outside))return [];
 const rows=[];for(const q of s.ordinaryExternal.offers??[]){if(q.direction!==direction||q.item!==item||q.week!==s.week)continue;const a=lookup(s,q.external);for(const freight of localCartOffers(s,w)){
  const putAside=direction==='import'?actualFree(s,a,item):Math.max(0,(b.stock[item]||0)-externalExportHeld(s,b,item)-orders(s).filter(o=>o.kind==='ordinary input freight'&&o.status==='reserved'&&o.supplier===b.id&&o.item===item).reduce((n,o)=>n+o.quantity,0)),ask=direction==='export'?(b.commodityAsk?.price??c.businessInput.price):q.price;
  const acceptable=ask<=q.price;
  const quantity=Math.min(q.quantity,putAside,freight.cartLoad,freight.outsideLoad,direction==='export'?buyerWant(s,a):room(b)-(b.freight||[]).reduce((n,x)=>n+x.qty,0));
  if(quantity>0)rows.push({...q,...freight,postedPrice:q.price,acceptable,price:ask,quantity,local:id,localWard:w,owner:p.id});
 }}
 return rows;
}
const same=(a,b)=>!!a&&!!b&&Object.keys(a).filter(k=>k!=='observedUnit').every(k=>a[k]===b[k]);
export const EXTERNAL_ACTIONS=new Set(['readexternal','tradeexternal']);
export function prepareExternal(s,p,line){
 const [action,direction,id,external,cart,cargo,qty,...extra]=line.trim().split(/\s+/),n=Number(qty),local=Number(id);
 if(!EXTERNAL_ACTIONS.has(action)||!['import','export'].includes(direction)||extra.length||!actor(s,p)||isOccupied(p,clockUnits(s)))throw Error('Need a real available lawful local owner');
 const offers=visible(s,p,direction,local);
 if(action==='readexternal'){if(!offers.length||external!=null)throw Error('No eligible actual public ordinary external offer at your controlled place');return {action,direction,local,units:actionUnits(action)};}
 const q=offers.find(x=>x.external===external&&x.cart===Number(cart)&&x.externalCarrier===cargo),known=p.knownExternal?.find(x=>same(x,q)),buyer=direction==='import'?s.firms[local]:lookup(s,external);
 if(!q||!q.acceptable||!known||!whole(n)||!n||n>q.quantity||buyer.cash<n*q.price+q.cartFee+q.outsideFee||direction==='export'&&(buyer.cash-n*q.price-q.cartFee-q.outsideFee<buyer.wage*buyer.shifts||n*q.price+q.cartFee+q.outsideFee+Math.ceil(n/buyer.unitsPerShift)*buyer.wage>n*buyer.ask))throw Error('Need actual observed funded external offer and remaining stock/room');
 return {action,direction,local,offer:q,quantity:n,units:actionUnits(action)};
}
export function finishExternal(s,p,a){
 if(!actor(s,p)||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action))return null;
 const current=visible(s,p,a.direction,a.local);
 if(a.action==='readexternal'){p.knownExternal=current.map(q=>({...q,observedUnit:clockUnits(s)}));return p.knownExternal;}
 const q=current.find(q=>same(q,a.offer)),n=a.quantity,buyer=a.direction==='import'?s.firms[a.local]:lookup(s,q?.external);
 if(!q||!q.acceptable||n>q.quantity||buyer.cash<n*q.price+q.cartFee+q.outsideFee||a.direction==='export'&&(buyer.cash-n*q.price-q.cartFee-q.outsideFee<buyer.wage*buyer.shifts||n*q.price+q.cartFee+q.outsideFee+Math.ceil(n/buyer.unitsPerShift)*buyer.wage>n*buyer.ask))return null;
 const list=s.industry.forwardOrders??=[],o={...q,id:list.length,kind:'ordinary external freight',ownerTerritory:a.direction==='import'?'local':'external',firm:a.direction==='import'?q.local:null,facility:a.direction==='export'?q.local:null,quantity:n,cash:0,status:'reserved',orderedWeek:s.week,dueWeek:s.week+1};
 const amount=n*q.price+q.cartFee+q.outsideFee;pay(buyer,o,amount,'external freight escrow');list.push(o);
 if(a.direction==='import')(buyer.freight??=[]).push({externalOrder:o.id,reserved:true,item:q.item,qty:n,due:s.week+2});
 p.lastExternalOrder=o.id;event(s,p.name+' accepted an actual funded external offer','ordinary external escrow',[p.id],{order:o.id,direction:o.direction,item:o.item,quantity:n,amount});publish(s);return o;
}
export function settleExternalDispatch(s){
 if(!s.ordinaryExternal)return;
 for(const o of orders(s).filter(o=>reserved(o)&&o.direction!=='outside'&&o.dueWeek<=s.week)){
  const b=o.direction==='import'?s.firms[o.firm]:s.industry.facilities[o.facility],outside=lookup(s,o.external),buyer=o.direction==='import'?b:outside,seller=o.direction==='import'?outside:b,cart=s.industry.facilities[o.cart],cargo=lookup(s,o.externalCarrier),work=cart?.transportWork,asset=cart?.transportAsset,used=o.trip+o.quantity*o.handling,chain=o.direction==='export'?s.industry.chains.find(c=>c.facilities.at(-1)===b.id):null,
  load=o.direction==='import'?b.freight.find(x=>x.externalOrder===o.id&&x.reserved):true;
  const valid=b&&!b.closed&&b.owner===o.owner&&cart&&!cart.closed&&cart.owner===o.cartOwner&&asset?.stock?.horse&&asset.stock.carriage&&work?.week===s.week&&work.workers.length&&used<=work.capacity-work.used&&o.quantity<=asset.loadLots&&cargo&&cargo.cash>=cargo.wage&&(cargo.work?.week!==s.week||cargo.work.trips<cargo.trips)&&o.quantity<=cargo.loadLots&&load&&seller.stock[o.item]>=o.quantity&&(o.direction==='import'||chain&&b.weekly?.length)&&room(buyer)>=o.quantity;
  if(!valid||!startOutsideTrip(s,cargo,o.quantity)){const amount=o.cash;pay(o,buyer,amount,'external freight refund');if(o.direction==='import')b.freight=b.freight.filter(x=>x.externalOrder!==o.id);o.status='refunded';o.refunded=amount;o.closedWeek=s.week;o.reason='Physical stock, title, buyer room or paid cargo unavailable';event(s,'Unfulfilled external contract refunded','ordinary external refund',[o.owner],{order:o.id,amount,reason:o.reason});continue;}
  pay(o,seller,o.quantity*o.price,'ordinary external goods');pay(o,cart,o.cartFee,'ordinary paid local cartage');pay(o,cargo,o.outsideFee,'ordinary paid outside cargo');seller.stock[o.item]-=o.quantity;if(chain)chain.delivered+=o.quantity;else seller.sales+=o.quantity*o.price;cargo.sales+=o.outsideFee;
  work.used+=used;work.loads.push({kind:o.kind,order:o.id,item:o.item,quantity:o.quantity,used,origin:o.direction==='import'?o.gateway:o.localWard,destination:o.direction==='import'?o.localWard:o.gateway,carrierWorkers:[...work.workers]});cargo.work.loads.push({order:o.id,item:o.item,quantity:o.quantity});
  o.status='dispatched';o.inTransit=o.quantity;o.departed=s.week;o.arrives=s.week+1;o.workers=[...work.workers];o.used=used;o.paid=o.quantity*o.price+o.cartFee+o.outsideFee;if(o.direction==='import')load.due=o.arrives;
  event(s,'Actual paid local and exterior cargo dispatched external goods','ordinary external dispatch',[o.owner,...work.workers],{order:o.id,item:o.item,quantity:o.quantity,paid:o.paid});
 }
}

// Read-only reconciliation of all actual representative exterior stock,
 // finished use and paid cargo. Reserved units remain physical seller stock.
export function verifyOrdinaryExternal(s){
 if(!s.ordinaryExternal)return true;
 const settled=orders(s).filter(o=>o.kind==='ordinary external freight'&&['dispatched','arrived'].includes(o.status));
 for(const a of accounts(s)){
  if(a.kind==='producer'){const moved=settled.filter(o=>o.direction==='import'&&o.external===a.id||o.direction==='outside'&&o.supplier===a.id);if(a.produced!==(a.stock[a.produce]||0)+moved.reduce((n,o)=>n+o.quantity,0)||a.sales!==moved.reduce((n,o)=>n+o.quantity*o.price,0))throw Error('Exterior producer stock or sale discrepancy');}
  if(a.kind==='processor'){const arrived=settled.filter(o=>o.status==='arrived'&&(o.direction==='export'&&o.external===a.id||o.direction==='outside'&&o.outsideBuyer===a.id)),h=lookup(s,a.household);if(arrived.reduce((n,o)=>n+o.quantity,0)!==(a.stock[a.input]||0)+a.produced||a.produced!==(a.stock[a.produce]||0)+h.consumed||a.sales!==h.consumed*a.ask)throw Error('Exterior processor stock or household consumption discrepancy');}
  if(a.kind==='carrier'){const moved=settled.filter(o=>o.externalCarrier===a.id);if(a.paidWages!==moved.length*a.wage||a.sales!==moved.reduce((n,o)=>n+o.outsideFee,0))throw Error('Exterior paid cargo discrepancy');}
 }
 return true;
}
