import {assortmentScore,recordAssortmentPeriod} from './storefront-assortment.mjs';
import {durableUsePercent} from './durable-use.mjs';
// Data-only period clothing designs and bounded descriptive game attributes.
// No appearance grants: visible outfit data comes only from equipped items.
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('./wardrobe-catalog.json',import.meta.url),'utf8'));
const shop=catalog.cobbler;
const byKey=new Map(shop.products.map(d=>[d.product,Object.freeze(d)]));
if(byKey.size!==shop.products.length)throw Error('Duplicate wardrobe product');
for(const d of shop.products){
 if(!d.product||!d.variant||!d.label||!d.slot||!d.layer||!Array.isArray(d.occupies)||!d.occupies.length||!Number.isSafeInteger(d.price)||d.price<=0||!Number.isSafeInteger(d.serviceWeeks)||d.serviceWeeks<=0||!['fitted','adjustable'].includes(d.fit)||!['comfort','warmth','formality'].every(k=>Number.isSafeInteger(d[k])&&d[k]>=0&&d[k]<=100)||d.householdDemand&&(!Number.isSafeInteger(d.householdDemand.cadence)||d.householdDemand.cadence<1||!Number.isSafeInteger(d.householdDemand.reserve)||d.householdDemand.reserve<0))throw Error('Invalid wardrobe product');
}
for(const b of [...shop.openingBatches,...shop.batches])if(b.length!==2||b.some(k=>!byKey.has(k)))throw Error('Invalid wardrobe batch');
export const wardrobeDesign=k=>byKey.get(k)??null;
export const wardrobeProducts=()=>[...byKey.values()];
export const footwearDesigns=()=>wardrobeProducts().filter(d=>d.category==='footwear');
// Stock category partition: these are the shop's actual saleable units.
export const wardrobeStock=f=>wardrobeProducts().reduce((n,d)=>n+(f?.stock?.[d.product]||0),0);
export const footwearStock=f=>footwearDesigns().reduce((n,d)=>n+(f?.stock?.[d.product]||0),0);
export function batchProducts(f,s=null){
 const n=f.footwear.converted;
 let batch=n<shop.openingBatches.length?shop.openingBatches[n]:shop.batches[(n-shop.openingBatches.length)%shop.batches.length];
 if(s?.ordinaryStorefrontAssortments===true&&n>=shop.openingBatches.length){
  const a=recordAssortmentPeriod(f.footwear,s.week,f.footwear.byProduct||{});
  // Only choose existing authored production batches. The base footwear unit
  // remains; select the complementary product by observed counter sales.
  const rank=b=>{const k=b[1],stock=f.stock[k]||0,sold=a.observed[k]||0;return stock===0&&sold>=2?assortmentScore({onHand:stock,sold,margin:1}):-Infinity;};
  const cycle=(n-shop.openingBatches.length)%shop.batches.length;
  const best=[...shop.batches.slice(cycle),...shop.batches.slice(0,cycle)].sort((x,y)=>rank(y)-rank(x))[0];
  if(rank(best)>0)batch=best;
 }
 return batch.map(k=>k!=='footwear'&&(f.stock[k]||0)>=shop.displayLimit?'footwear':k);
}
const sizeFor=p=>String(p.age<13?'child':p.age<18?'youth':'adult')+'-'+['small','medium','large'][Math.abs(p.personalitySeed??p.id)%3];
export function garmentSnapshot(d,p){
 if(!d.variant)return {};
 return {variant:d.variant,category:d.category,layer:d.layer,occupies:[...d.occupies],material:d.material,comfort:d.comfort,warmth:d.warmth,formality:d.formality,virtualCoverage:d.virtualCoverage,serviceWeeks:d.serviceWeeks,fit:d.fit==='fitted'?{kind:'fitted',size:sizeFor(p)}:{kind:'adjustable'},...(d.visual?{visual:{...d.visual}}:{})};
}
export const fitMatches=(p,x)=>!x.fit||x.fit.kind!=='fitted'||x.fit.size===sizeFor(p);
export function itemDesign(x){return x.variant?x:wardrobeDesign(x.item)??x;}
export const occupiedSlots=x=>x.occupies??(x.slot?[x.slot==='feet'?'feet:outer':x.slot]:[]);
export const conflicts=(a,b)=>occupiedSlots(a).some(k=>occupiedSlots(b).includes(k));
export function garmentCondition(s,x){
 if(!Number.isSafeInteger(x.replaceWeek)||x.replaceWeek<=x.boughtWeek)return null;
 const calendar=Math.max(0,Math.min(100,Math.round(100*(x.replaceWeek-s.week)/(x.replaceWeek-x.boughtWeek))));return Math.min(calendar,durableUsePercent(s,x)??100);
}
export function wardrobeAppearance(s,p){
 return (p.durables??[]).filter(x=>x.equipped&&x.type==='person'&&x.holder===p.id).map(x=>{
  const d=itemDesign(x),conditionPercent=garmentCondition(s,x);
  const visual=d.visual?{...d.visual,roughness:Math.min(1,d.visual.roughness+(1-d.visual.roughness)*(1-(conditionPercent??100)/100)*.5)}:null;
  return {label:x.label,variant:d.variant??x.item,slot:x.slot,...(visual?{visual}:{})};
 });
}
export function outfitView(s,p){
 const worn=(p.durables??[]).filter(x=>x.equipped&&x.type==='person'&&x.holder===p.id),zones={};
 const grades=worn.map(itemDesign).filter(x=>Number.isSafeInteger(x.comfort));
 for(const x of grades){const z=x.virtualCoverage??x.slot;zones[z]=Math.max(zones[z]||0,x.warmth);}
 const mean=k=>grades.length?Math.round(grades.reduce((n,x)=>n+x[k],0)/grades.length):null;
 return {slots:worn.map(x=>({slot:x.slot,layer:itemDesign(x).layer??'ordinary',id:x.id,label:x.label})),comfort:mean('comfort'),formality:mean('formality'),warmthCoverage:zones};
}
