import {pay} from './market.mjs';
export function provisionBakery(s,p){return s.firms.find(b=>b.market==='bread'&&!b.closed&&s.wards.findIndex(w=>w.name===b.ward)===(p.locationWard??p.homeWard));}
export function buyBread(s,p,qty=1){
 const b=provisionBakery(s,p);if(!Number.isInteger(qty)||qty<1||qty>8||!b||b.loaves<qty||p.cash<3*qty)throw Error('Need an open nearby bakery, available bread and 3d per portion');
 pay(p,b,3*qty,'household bread');b.loaves-=qty;p.foodStock=(p.foodStock||0)+qty;return qty;
}
export function eatBread(p){if(!(p.foodStock>0))throw Error('No purchased bread; visit a bakery first');p.foodStock--;p.hungry=false;}
