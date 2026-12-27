import {facilityWard} from './information.mjs';
import {ordinaryDurableWholesaleAsk,ordinaryDurableWholesaleListing} from './seller-commodity-ask.mjs';
import {clockUnits,forced,isOccupied} from './action-time.mjs';
import {wardRoundTripUnits} from './mobility.mjs';
import {durablePurchaseSpace,purchaseDurable} from './possessions.mjs';
import {trade} from './market.mjs';
import {uncommittedFinished} from './forward-orders.mjs';

const live=p=>!!p&&!p.dead&&!p.departed&&p.age>=18;
const free=(s,p)=>live(p)&&!p.sick&&!(p.schedule&&forced(p))&&!isOccupied(p,clockUnits(s))&&!(p.restrictedUntil>clockUnits(s));
const held=f=>Object.values(f.stock).reduce((a,b)=>a+b,0);
const paidWorker=(s,f,id)=>{const p=s.people[id];return live(p)&&!p.sick&&p.industryJob===f.id&&f.workers.includes(id)&&p.lastLawfulPay?.week===s.week&&p.lastLawfulPay.facility===f.id&&p.lastLawfulPay.amount>0;};
const handlingUnits=2,counterUnits=2;
export function enableOrdinarySharedCounters(s){
 if(!s.clock||s.ordinaryTools!==true)throw Error('Shared durable counters require an ordinary tool campaign');
 s.ordinarySharedCounters=true;
 return s;
}
// A local posted durable quote through an already working provision counter.
// Only the actual owning producer can authorize a passive wholesale sale.
// The paid counter worker handles the stock and consumer service; there is
// no duplicate appointment or remote transfer.
export function ordinaryCounterOffers(s,p,c,d,{directStaffed=false}={}){
 if(s.ordinarySharedCounters!==true||!s.clock||directStaffed||s.people[p?.id]!==p||!free(s,p)||!c.durableRetail||c.durableRetail.product!==d?.product)return [];
 const source=s.industry.facilities[c.facilities.at(-1)];if(!source)return [];
 const ward=facilityWard(source),owner=s.people[source.owner];
 if(source.outside||source.closed||ward!==p.locationWard)return [];
 const listing=ordinaryDurableWholesaleListing(s,c,source);
 // A completed standing titleholder action is permission to collect actual
 // local stock, not another synchronous action by the proprietor. Passive
 // NPC quotes still require their unoccupied local owning actor.
 if(!listing&&(!free(s,owner)||owner.locationWard!==ward||!(source.shares?.[owner.id]>50)))return [];
 const quantity=uncommittedFinished(s,source,d.product),price=c.durableRetail.price,wholesale=ordinaryDurableWholesaleAsk(s,c,source);
 if(quantity<=0||!Number.isSafeInteger(wholesale)||wholesale<=0||wholesale>=price)return [];
 return s.industry.facilities.flatMap(f=>{
  const a=f.outlet;if(!a||f.closed||f.outside||f.ward!==ward)return [];
  const last=a.lastWork,trip=wardRoundTripUnits(ward,f.ward),units=trip+handlingUnits+counterUnits;
  if(a.openForWeek!==s.week||last?.week!==s.week||last.wage<=0||!last.workers.some(id=>paidWorker(s,f,id))||a.remainingUnits<units||
     last.availableUnits!==last.tripUnits+last.handlingUnits+last.serviceUnits+a.remainingUnits||
     held(f)+a.inTransit.reduce((n,x)=>n+x.quantity,0)>=f.capacity||f.cash<wholesale+(f.wageRate??6))return [];
  return [{facility:f.id,source:source.id,seller:f.name,product:d.product,label:d.label,stock:quantity,price,wholesale,units,...(listing?{authorization:{owner:listing.owner,unit:listing.unit,week:listing.week,product:listing.item,price:listing.price}}:{}),staffed:true,available:p.cash>=price&&durablePurchaseSpace(s,p,d,{fittedFor:p.id}).affordable}];
 });
}
// The quote is revalidated immediately before the only physical transfer. The
// same stock, full price, finite funds, carried title and retirement boundary
// used at the producer counter are retained here. No stock is created or left
// in a parallel inventory.
export function purchaseFromOrdinaryCounter(s,p,c,d,quote,{directStaffed=false}={}){
 const q=ordinaryCounterOffers(s,p,c,d,{directStaffed}).find(q=>q.facility===quote.facility&&q.source===quote.source&&q.product===quote.product&&q.available&&q.price===quote.price);
 if(!q)throw Error('No current funded local shared counter');
 const source=s.industry.facilities[q.source],f=s.industry.facilities[q.facility],a=f.outlet,last=a.lastWork,trip=wardRoundTripUnits(f.ward,facilityWard(source));
 if(trade(source,f,d.product,q.wholesale,1,'ordinary durable wholesale')!==1)throw Error('Shared counter transfer failed');
 const x=purchaseDurable(s,{payer:p,seller:f,definition:d,price:q.price,fittedFor:p.id});
 x.productionOrigin={facility:source.id,chain:c.id};
 a.remainingUnits-=q.units;a.usedUnits+=q.units;
 last.tripUnits+=trip;last.handlingUnits+=handlingUnits;last.serviceUnits+=counterUnits;
 const ledger=a.durableCounter??={purchased:0,sold:0,materialsPaid:0,receipts:0,serviceUnits:0,byProduct:{}};
 ledger.purchased++;ledger.sold++;ledger.materialsPaid+=q.wholesale;ledger.receipts+=q.price;ledger.serviceUnits+=q.units;
 const good=ledger.byProduct[d.product]??={purchased:0,sold:0,materialsPaid:0,receipts:0};
 good.purchased++;good.sold++;good.materialsPaid+=q.wholesale;good.receipts+=q.price;
 ledger.last={week:s.week,producer:source.id,counter:f.id,buyer:p.id,item:x.id,product:d.product,wholesale:q.wholesale,retail:q.price,units:q.units,workers:[...last.workers],paidWages:last.wage,...(q.authorization?{authorization:q.authorization}:{})};
 return {item:x,transfer:ledger.last};
}
