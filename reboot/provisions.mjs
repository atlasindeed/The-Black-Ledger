import {pay} from './market.mjs';
import {stapleAvailability,settleStapleServing} from './industry.mjs';
import {homeWard} from './mobility.mjs';
export function provisionBakery(s,p){return s.firms.find(b=>b.market==='bread'&&!b.closed&&s.wards.findIndex(w=>w.name===b.ward)===(p.locationWard??p.homeWard));}
export function buyBread(s,p,qty=1){
 const b=provisionBakery(s,p);if(!Number.isInteger(qty)||qty<1||qty>8||!b||b.loaves<qty||p.cash<3*qty)throw Error('Need an open nearby bakery, available bread and 3d per portion');
 pay(p,b,3*qty,'household bread');b.loaves-=qty;p.foodStock=(p.foodStock||0)+qty;if(p.foodStockKinds)p.foodStockKinds.bread=(p.foodStockKinds.bread||0)+qty;return qty;
}
export const nearbyStaples=(s,p)=>stapleAvailability(s,p);
export function buyStaple(s,p,item=null){
 const result=settleStapleServing(s,p.locationWard??homeWard(s,p),p,p,'stocked',item);
 if(!result)throw Error('Need an actual nearby staple serving and 4d');
 p.foodStockKinds??=(p.foodStock>0?{legacy:p.foodStock}:{});p.foodStockKinds[result.item]=(p.foodStockKinds[result.item]||0)+1;p.foodStock=(p.foodStock||0)+1;return result;
}
export function provisionsView(s,p){const offers=nearbyStaples(s,p);return offers.length?offers.map(q=>q.shop+' · '+q.item+' · '+q.price+'d per serving').join('\n'):'No nearby staple stock. Visit Market Ward to check availability.';}
export function eatBread(p){if(!(p.foodStock>0))throw Error('No purchased bread or other provisions; visit a nearby shop first');p.foodStock--;if(p.foodStockKinds){const kind=Object.keys(p.foodStockKinds).find(k=>p.foodStockKinds[k]>0);if(kind&&!--p.foodStockKinds[kind])delete p.foodStockKinds[kind];}p.hungry=false;}
