// Current local public service availability; no private revenue, routing change or invented capacity.
import {travelPlan,homeWard} from './mobility.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
export function localRouteStatus(s,p){
 if(!alive(p)||s.people[p.id]!==p)throw Error('Choose a living ledger actor');
 const location=p.locationWard??homeWard(s,p);
 return {ward:location,week:s.week,measuredAtUnit:s.clock?.units??0,routes:(s.transport?.routes??[]).filter(r=>r.wards.includes(location)).map(r=>{
   const atCapacity=r.weekly>=r.capacity;
   const other=r.wards.find(w=>w!==location);
   let canBoard=false;
   if(!atCapacity&&other!=null){try{canBoard=!!travelPlan(s,p,other,r.id);}catch{}}
   return {id:r.id,name:r.name,dailyFare:r.fare,serviceStatus:atCapacity?'at capacity':'accepting',used:r.weekly,capacity:r.capacity,remaining:Math.max(0,r.capacity-r.weekly),canBoard};
 })};
}
export function localRouteView(s,p){
 const v=localRouteStatus(s,p);
 return ['LOCAL OMNIBUS SERVICE · '+s.wards[v.ward].name+' · week '+v.week,...v.routes.map(r=>'['+r.id+'] '+r.name+' · '+r.dailyFare+'d daily ticket · '+r.used+'/'+r.capacity+' weekly journeys · '+r.serviceStatus+(r.serviceStatus==='at capacity'?' until weekly settlement':r.canBoard?'':' · ticket unavailable to you')), ...(!v.routes.length?['No route serves this district. Walking remains available.']:['Walking remains available.'])].join('\n');
}
