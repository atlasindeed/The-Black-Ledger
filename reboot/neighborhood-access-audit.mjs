import {PUBLIC_VENUES} from './action-time.mjs';
import {wardRoundTripUnits,workWard} from './mobility.mjs';
import {stapleAvailability} from './industry.mjs';
import {commercialLocationEvidence,retailPremiseOffers} from './retail-premises.mjs';
const life=p=>p&&!p.dead&&!p.departed;
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return a.length?a[Math.floor((a.length-1)/2)]:null};
const journey=(s,from,to)=>to==null?null:{ward:to,name:s.wards[to]?.name,roundTripQuarters:wardRoundTripUnits(from,to)};
export function neighborhoodAccessAudit(s){
 return {week:s.week,districts:s.wards.map((w,i)=>{
  const locals=s.people.filter(p=>life(p)&&p.homeWard===i),adults=locals.filter(p=>p.age>=18),cash=median(adults.map(p=>p.cash));
  const resident=[...adults].sort((a,b)=>Math.abs(a.cash-cash)-Math.abs(b.cash-cash)||a.id-b.id)[0];
  const rooms=(s.government?.municipalTenure?.units||[]).filter(u=>u.ward===i);
  const sites=s.propertySites.sites.filter(x=>x.ward===w.name);
  const visible=sites.flatMap(site=>{
   const f=s.firms[site.occupant],facility=s.industry.facilities[site.workshop];if(f&&!f.closed)return [{id:site.id,name:f.name,category:f.market,price:f.quote,stock:f.stock}];
   if(facility&&!facility.closed)return [{id:site.id,name:facility.name,category:facility.outlet?'groceries':facility.workshop?.item??facility.chain,stock:facility.stock}];
   return [];
  });
  const food=stapleAvailability(s,{locationWard:i});
  const locations=Object.entries(PUBLIC_VENUES).map(([name,ward])=>({name,...journey(s,i,ward)}));
  const medical=s.government?.clinic,municipal=s.government?.publicDesk;
  const evidence=commercialLocationEvidence(s,i);
  return {ward:i,name:w.name,population:w.residents,namedResidents:locals.length,namedAdults:adults.length,adultCashMedian:cash,
   currentHousing:{recorded:locals.filter(p=>p.residence&&p.residence.kind!=='unrecorded').length,street:locals.filter(p=>p.residence?.kind==='street').length,unrecorded:locals.filter(p=>!p.residence||p.residence.kind==='unrecorded').length,proposedStructures:s.openingHousing?.buildings.filter(b=>b.ward===i).length||0,actualMunicipalRooms:rooms.map(r=>({id:r.id,physicalSiteId:r.physicalSiteId}))},
   householdPurchases:{paidNamedLocal:evidence.paidLocalProvision,paidNamedImported:evidence.paidHouseholdProvision,paidAggregateImported:w.production?.last?.regionalAggregate??null,localStock:food},
   shopsAndServices:visible,civic:municipal?{desk:municipal.clerk!=null?journey(s,i,workWard(s,s.people[municipal.clerk])):null}:null,medical:medical?journey(s,i,medical.ward):null,publicLeisure:locations,
   commercialOpportunityProfiles:Object.fromEntries(['neighborhood-provisions','clothier','workplace-supplier','freight-hub'].map(p=>[p,retailPremiseOffers(s,i,p).map(x=>({site:x.site.id,rent:x.rent,template:x.plot.template,clientele:x.clientele}))])),
   workforce:{paidNamedWorkers:evidence.paidNamedWorkers,carriers:evidence.carriers,producerSites:evidence.producers,marketRoundTrip:evidence.marketRoundTripUnits},
   illustrativeActualResident:resident?{id:resident.id,name:resident.name,cash:resident.cash,age:resident.age,residence:resident.residence??null,work:journey(s,i,workWard(s,resident)),localFoodAffordable:food.some(q=>resident.cash>=q.price),dependents:(resident.children||[]).filter(id=>life(s.people[id])&&s.people[id].age<18&&s.people[id].homeWard===i).length}:null};
 })};
}
