// Abstract ordinary inventory recipes. Existing carrier supplies one base
// raw lot per output; supplemental lots use finite ordinary regional trade.
import {readFileSync} from 'node:fs';
import {commodityQuote,tradeCommodity} from './commodity-market.mjs';
import {industryTransferPrice} from './industry-production-terms.mjs';
const ordinary=new Set(JSON.parse(readFileSync(new URL('./ordinary-recipe-inputs.json',import.meta.url),'utf8')));
const positive=n=>Number.isSafeInteger(n)&&n>0;
const count=f=>Object.values(f.stock).reduce((n,x)=>n+x,0);
const REGIONAL_BASE=6,REGIONAL_MINIMUM=4;
export function validateProcessorRecipe(d){
 const q=d.processorRecipe;if(!q)return;
 const h=d.householdDemand,a=q.supplemental;
 if(d.outside||d.directSource||d.seasonal||d.localRetail||d.businessInput||d.durableRetail||d.sourceProvision||d.transportPolicy||d.employment!=='ordinary-local'||!h||h.product!==d.main||!positive(h.price)||!positive(q.primaryWholesale)||h.price<q.primaryWholesale||!Array.isArray(a)||!a.length||Object.keys(q).some(k=>!['supplemental','primaryWholesale'].includes(k)))throw Error('Invalid ordinary multi-input processor definition: '+d.id);
 const seen=new Set;
 for(const r of a){if(!r||!ordinary.has(r.item)||seen.has(r.item)||r.item===d.raw||d.goods.includes(r.item)||!positive(r.units)||Object.keys(r).some(k=>!['item','units'].includes(k)))throw Error('Invalid ordinary supplemental input: '+d.id);seen.add(r.item);}
 if(q.primaryWholesale<=industryTransferPrice('carrier')+a.reduce((n,r)=>n+r.units*REGIONAL_BASE,0))throw Error('Primary wholesale must cover nominal material expense: '+d.id);
}
function flow(c){return c.recipeFlow??={primary:0,supplemental:Object.fromEntries(c.processorRecipe.supplemental.map(r=>[r.item,{purchased:0,paid:0,used:0}]))};}
// Preflight all physical inputs and the actual public cash/stock before
// executing any extra purchases. Existing carrier title and pay are unchanged.
export function planRecipeInputs(s,c,p,carrier,paidCapacity,desired,secondaryRoom,receipt){
 const q=c.processorRecipe,basePrice=industryTransferPrice('carrier'),held=p.stock[c.raw]||0,carrierStock=carrier.stock[c.raw]||0;
 if(!s.clock||!p.weekly?.length||paidCapacity<=0)return {primary:0,inbound:s.clock?0:Math.min(paidCapacity,carrierStock)};
 const rows=q.supplemental.map(r=>({...r,price:commodityQuote(s,'region',r.item,REGIONAL_BASE,{minimum:REGIONAL_MINIMUM})}));
 const a=flow(c),wanted=Math.min(paidCapacity,desired,held+carrierStock),rawRoom=Math.max(0,p.capacity-count(p));
 let primary=0,planned=[];
 const marginal=basePrice+rows.reduce((n,r)=>n+r.price*r.units,0);
 if(marginal<q.primaryWholesale)for(let n=wanted;n>0;n--){
  const rawBuy=Math.max(0,n-held),purchases=rows.map(r=>({...r,wanted:Math.max(0,n*r.units-(p.stock[r.item]||0))}));
  const totalRoom=rawBuy+purchases.reduce((v,r)=>v+r.wanted,0),cash=rawBuy*basePrice+purchases.reduce((v,r)=>v+r.wanted*r.price,0);
  if(rawBuy<=carrierStock&&totalRoom<=rawRoom&&cash<=p.cash&&purchases.every(r=>r.wanted<=(s.region.stock[r.item]||0))){primary=n;planned=purchases;break;}
 }
 for(const r of planned)if(r.wanted){
  const order=tradeCommodity(s,{scope:'region',seller:s.region,buyer:p,item:r.item,baseline:REGIONAL_BASE,minimum:REGIONAL_MINIMUM,wanted:r.wanted,category:'ordinary processor materials',buyerWard:p.ward,buyerId:p.id,supplierId:'exchange',quotedPrice:r.price});
  if(order.quantity!==r.wanted)throw Error('Prepared supplemental order lost actual stock or funds');
  const x=a.supplemental[r.item];x.purchased+=order.quantity;x.paid+=order.paid;
  receipt(s,c,'supplemental processor material','regional exchange',p.name,r.item,order.quantity,order.paid,[p.owner,...p.weekly],{facility:p.id,price:order.price});
 }
 const secondary=Math.min(paidCapacity-primary,secondaryRoom),inbound=Math.min(carrierStock,Math.max(0,primary+secondary-held),Math.max(0,p.capacity-count(p)),Math.floor(p.cash/basePrice));
 a.lastPlan={week:s.week,desired,paidCapacity,wanted,primary,inbound,marginal,paidWorkers:[...p.weekly],purchases:planned.map(r=>({item:r.item,units:r.wanted,price:r.price})),blocked:wanted-primary};
 return {primary,inbound};
}
export function consumeRecipeSupplement(s,c,p,n){
 if(!n)return [];
 const a=flow(c),rows=c.processorRecipe.supplemental.map(r=>({item:r.item,units:n*r.units}));
 if(rows.some(r=>(p.stock[r.item]||0)<r.units))throw Error('Missing paid supplemental material');
 for(const r of rows){p.stock[r.item]-=r.units;a.supplemental[r.item].used+=r.units;}
 a.primary+=n;a.lastProduction={week:s.week,units:n,raw:n,supplemental:rows,paidWorkers:[...p.weekly]};return rows;
}
export function verifyRecipeFlow(c,p){
 if(!c.processorRecipe)return true;
 const a=c.recipeFlow;if(!a)return true;
 if(a.primary!==(c.byGood[c.main]||0))throw Error('Recipe primary inventory rollforward mismatch');
 for(const r of c.processorRecipe.supplemental){
  const x=a.supplemental[r.item];if(x.used!==a.primary*r.units||x.purchased-x.used!==(p.stock[r.item]||0))throw Error('Recipe supplemental inventory rollforward mismatch');
 }
 return true;
}
