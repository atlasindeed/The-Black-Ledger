import {resolveProvisionSearch} from './provision-demand.mjs';
import {pay} from './market.mjs';
import {stapleAvailability,settleStapleServing,ownedProvisionOffers,takeOwnedProvision,sourceRetentionOffers} from './industry.mjs';
import {homeWard} from './mobility.mjs';
export function provisionBakery(s,p){return s.firms.find(b=>b.market==='bread'&&!b.closed&&s.wards.findIndex(w=>w.name===b.ward)===(p.locationWard??p.homeWard));}
export const breadPrice=3;
export function transferBread(b,p,qty,buy,recordKind=true){
 if(!Number.isSafeInteger(qty)||qty<1||(buy?b.loaves<qty:(p.foodStockKinds?.bread??0)<qty))throw Error('Unavailable bread');
 const change=buy?qty:-qty;
 pay(buy?p:b,buy?b:p,qty*(buy?breadPrice:breadPrice-1),buy?'household bread':'goods');
 if(recordKind)p.foodStockKinds??=p.foodStock?{legacy:p.foodStock}:{};
 b.loaves-=change;p.foodStock=(p.foodStock||0)+change;
 if(p.foodStockKinds)p.foodStockKinds.bread=(p.foodStockKinds.bread||0)+change;
}
export function buyBread(s,p,qty=1){
 const b=provisionBakery(s,p);if(!Number.isInteger(qty)||qty<1||qty>8||!b||b.loaves<qty||p.cash<3*qty)throw Error('Need an open nearby bakery, available bread and 3d per portion');
 transferBread(b,p,qty,true,false);resolveProvisionSearch(s,p,p.locationWard??homeWard(s,p));return qty;
}
export const nearbyStaples=(s,p)=>stapleAvailability(s,p);
export function buyStaple(s,p,item=null){
 const result=settleStapleServing(s,p.locationWard??homeWard(s,p),p,p,'stocked',item);
 if(!result)throw Error('Need an actual nearby staple serving and 4d');
 p.foodStockKinds??=(p.foodStock>0?{legacy:p.foodStock}:{});p.foodStockKinds[result.item]=(p.foodStockKinds[result.item]||0)+1;p.foodStock=(p.foodStock||0)+1;resolveProvisionSearch(s,p,p.locationWard??homeWard(s,p));return result;
}
export function collectOwnProvision(s,p,facility,item){
 const result=takeOwnedProvision(s,p,facility,item,'stocked');
 if(!result)throw Error('Need sole title, real nearby unreserved finished provisions and an unused weekly household draw');
 p.foodStockKinds??=(p.foodStock>0?{legacy:p.foodStock}:{});p.foodStockKinds[result.item]=(p.foodStockKinds[result.item]||0)+1;p.foodStock=(p.foodStock||0)+1;resolveProvisionSearch(s,p,p.locationWard??homeWard(s,p),true);
 return result;
}
export function provisionsView(s,p){const offers=nearbyStaples(s,p),own=ownedProvisionOffers(s,p),requests=sourceRetentionOffers(s,p),reported=s.wards[p.locationWard??homeWard(s,p)]?.provisionSearchPublished;return [...(reported?.week===s.week-1?['Public local notice · week '+reported.week+' · '+reported.count+' funded searches not served locally; no committed orders']:[]),...(offers.length?offers.map(q=>q.shop+' · '+q.item+' · '+q.price+'d per serving'):['No nearby staple stock. Visit Market Ward to check availability, or searchprovision to record a funded local search.']),...own.map(q=>'Own stock '+q.name+' ['+q.facility+'] · '+q.item+' · one in-kind household portion; takeprovision '+q.facility+' '+q.item),...requests.map(q=>(q.kind==='outlet'?'Own stall ':'Own source ')+q.name+' ['+q.facility+'] · '+q.item+(q.kind==='outlet'?' · request next paid delivery: retainprovision ':' · request next funded output: retainprovision ')+q.facility),...(p.sourceProvisionRequest?[((p.sourceProvisionRequest.kind==='outlet'?'Last stall request · ':'Last source request · ')+p.sourceProvisionRequest.item+' · '+p.sourceProvisionRequest.status+' · due week '+p.sourceProvisionRequest.dueWeek)]:[])].join('\n');}
export function eatBread(p){if(!(p.foodStock>0))throw Error('No bread or other held provisions; acquire a serving first');p.foodStock--;if(p.foodStockKinds){const kind=Object.keys(p.foodStockKinds).find(k=>p.foodStockKinds[k]>0);if(kind&&!--p.foodStockKinds[kind])delete p.foodStockKinds[kind];}p.hungry=false;}
