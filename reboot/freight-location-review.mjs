// Read-only warehouse feasibility evidence. A conventional settlement receipt
// does not prove a vehicle journey, a warehouse lease or a funded new order.
import {facilityWard} from './information.mjs';
import {industryStage} from './industry-definitions.mjs';
import {wardRoundTripUnits} from './mobility.mjs';
import {retailPremiseOffers} from './retail-premises.mjs';
export function freightLocationReview(s){
 const routes=new Map();
 for(const r of s.industry.journal||[]){
  if(!['transport departure','delivered','outlet dispatch','outlet mobile stock dispatch'].includes(r.kind)||r.qty<=0)continue;
  const source=r.supplier!=null?s.industry.facilities[r.supplier]:s.industry.facilities.find(f=>f.name===r.from);
  const target=r.buyer!=null?s.industry.facilities[r.buyer]:s.industry.facilities.find(f=>f.name===r.to);
  if(!source||!target||source.outside||target.outside)continue;
  const from=facilityWard(source),to=facilityWard(target),roundTrip=wardRoundTripUnits(from,to);
  if(from===to||!Number.isFinite(roundTrip))continue;
  const carrier=industryStage(target)==='carrier'?target:industryStage(source)==='carrier'?source:null;
  if(!carrier)continue;
  const key=[carrier.id,from,to].join(':');
  const x=routes.get(key)??{carrier:carrier.id,name:carrier.name,from,to,roundTrip,lots:0,receipts:0,goods:{},weeks:new Set()};
  x.lots+=r.qty;x.receipts+=r.amount||0;x.goods[r.item]=(x.goods[r.item]||0)+r.qty;x.weeks.add(r.week);routes.set(key,x);
 }
 const actualCarriers=s.industry.facilities.filter(f=>!f.outside&&!f.closed&&industryStage(f)==='carrier');
 const result=actualCarriers.map(f=>{
  const matches=[...routes.values()].filter(x=>x.carrier===f.id).map(x=>({...x,weeks:[...x.weeks].sort((a,b)=>a-b)}));
  const ward=facilityWard(f),stock=Object.values(f.stock).reduce((n,q)=>n+q,0);
  const candidates=retailPremiseOffers(s,ward,'freight-hub').filter(x=>x.plot.template==='warehouse'||x.plot.template==='sawtooth_works');
  const physical=f.transportWork?.week===s.week?structuredClone(f.transportWork):null;
  return {facility:f.id,name:f.name,ward,ownCash:f.cash,stock,capacity:f.capacity,paidWorkers:f.weekly.length,
   bookedPhysicalLoad:physical?.loads?.reduce((n,r)=>n+(r.quantity||0),0)||0,actualVehicle:!!f.transportAsset?.stock?.horse&&!!f.transportAsset?.stock?.carriage,actualWork:physical,
   observedSettlementRoutes:matches,warehouseSites:candidates.map(x=>({site:x.site.id,rent:x.rent,anchorDistance:x.accessDistance})),physicalHubEligible:false};
 });
 return {week:s.week,carriers:result};
}
