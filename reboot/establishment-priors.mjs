// Published 1851 employer returns, not an estimate of individual Blackwater firms.
// Shares are conditional on the small employer sizes represented in the named tier.
import {Rng} from './vendor/rng.mjs';
import {readFileSync} from 'node:fs';
const authored=JSON.parse(readFileSync(new URL('./industry-opening-markets.json',import.meta.url),'utf8'));
export const employerWeights=Object.freeze({
 farm:Object.freeze([33564,27949,17348,14109,7622,6449,3849,3806,2423]),
 smallTrade:Object.freeze([24345,19243,11177,7624,4108,4178,2093,2044])
});
export function openingEstablishmentSizes(seed,industry,stage,workers,profile=stage==='source'?'farm':'smallTrade'){
 if(!Number.isSafeInteger(workers)||workers<1)throw Error('Invalid employer capacity');
 if(profile==='concentrated')return [workers];
 const weights=employerWeights[profile];if(!weights)throw Error('Unknown historical employer profile '+profile);
 let key=seed;for(const ch of industry+':'+stage)key=Math.imul(key^ch.charCodeAt(0),16777619);
 const rng=new Rng(key),parts=[];
 for(let left=workers;left>0;){
  // A compressed small-trade market has room for more than one independent
  // employer when it represents multiple posts. Large industry profiles
  // must instead carry their own establishment-size prior.
  const max=Math.min(left,weights.length,parts.length===0&&workers>1?workers-1:workers);
  let draw=rng.next()*weights.slice(0,max).reduce((a,b)=>a+b,0),size=1;
  for(;size<max;size++){draw-=weights[size-1];if(draw<0)break;}
  parts.push(size);left-=size;
 }
 return parts.sort((a,b)=>b-a);
}
export function allocateCapacity(total,parts){
 const sum=parts.reduce((a,b)=>a+b,0),out=parts.map(n=>Math.floor(total*n/sum)),left=total-out.reduce((a,b)=>a+b,0);
 const order=parts.map((n,i)=>({i,remainder:total*n%sum})).sort((a,b)=>b.remainder-a.remainder||a.i-b.i);
 for(let i=0;i<left;i++)out[order[i].i]++;
 return out;
}
export function stageFacilities(s,c,kind){
 if(c.network)return c.network[kind].map(id=>s.industry.facilities[id]);
 const ids=kind==='source'?c.facilities.slice(0,1):kind==='processor'?c.facilities.slice(-1):c.facilities.slice(1,-1);
 return ids.map(id=>s.industry.facilities[id]);
}

// Opening-market schemas are independent authoring data, not seeded personal
// identities. Existing custom family, transport-asset and recipe contracts are
// not silently cloned. Their specialized resource/title allocation is distinct.
export function validateOpeningMarket(def,market){
 if(!market||!['local-retail','exchange'].includes(market.channel)||
   (market.channel==='local-retail')!==!!def.localRetail||def.outside||def.directSource||
   def.transportPolicy||def.processorRecipe||def.openingFamilies||def.businessInput||def.durableRetail||
   def.nodes.length!==3||Object.keys(market.stages||{}).length!==def.nodes.length||
   !def.nodes.every(n=>{const q=market.stages[n.id];return q&&['farm','smallTrade','concentrated'].includes(q.profile)&&typeof q.label==='string'&&q.label.trim().length>0;}))throw Error('Invalid ordinary competitive opening market '+def.id);
 return market;
}
export function openingMarket(def){
 const q=def.openingMarket??authored[def.id];
 return q?validateOpeningMarket(def,q):null;
}

// All equal-priced sellers are compared by useful quantity, not excess stock.
// The independent buyer's seeded tie choice changes with the period, without
// allocating a quota or forcing a purchase.
export function rankNetworkSuppliers(s,buyer,sellers,item,wanted){
 const rng=new Rng((s.seed^Math.imul(s.week+1,0x9e3779b1)^Math.imul(buyer.id+1,0x85ebca6b))>>>0);
 return rng.shuffle(sellers).sort((a,b)=>Math.min(wanted,b.stock[item]||0)-Math.min(wanted,a.stock[item]||0));
}
