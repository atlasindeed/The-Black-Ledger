import {readFileSync} from 'node:fs';
import {budget} from './business-judgment.mjs';
const entries=JSON.parse(readFileSync(new URL('./maker-quality-catalog.json',import.meta.url),'utf8'));
const byBase=new Map(),byVariant=new Map();
for(const row of entries){
 const q=row.variant;
 if(!row.baseProduct||byBase.has(row.baseProduct)||!q?.product||byVariant.has(q.product)||q.product===row.baseProduct||q.slot!==null||!Number.isSafeInteger(row.baseServiceWeeks)||!Number.isSafeInteger(q.serviceWeeks)||q.serviceWeeks<=row.baseServiceWeeks||!Number.isSafeInteger(q.price)||q.price<1||!Number.isSafeInteger(q.workUnits)||q.workUnits<2||q.materialLots!==1)throw Error('Invalid maker workmanship definition');
 byBase.set(row.baseProduct,Object.freeze(row));byVariant.set(q.product,Object.freeze(row));
}
export const makerQualityEnabled=s=>s.ordinaryMakerQuality===true;
export function enableMakerQuality(s){
 if(!s.workshops||!s.ordinaryMakerProvenance||!s.ordinaryDurableLifecycle)throw Error('Maker quality requires workshop provenance and durable service life');
 s.ordinaryMakerQuality=true;
}
export const qualityByBase=(s,k)=>makerQualityEnabled(s)?byBase.get(k)??null:null;
export const qualityDefinition=(s,k)=>makerQualityEnabled(s)?byVariant.get(k)?.variant??null:null;
export const qualityFamily=k=>byVariant.get(k)?.baseProduct??k;
export function matchingDurableFamily(s,a,b){return a===b||makerQualityEnabled(s)&&qualityFamily(a)===qualityFamily(b);}
export function qualityServiceWeeks(k){return byVariant.get(k)?.variant.serviceWeeks??null;}
export function chooseWorkmanship(s,p,h,available,ordinary){
 const row=qualityByBase(s,h.product);
 if(!row)return {offer:null,interested:false,missed:false};
 const q=row.variant,reserve=budget(s,p).reserve;
 // This is the buyer's own current cash and a posted local quote. The
 // proprietor receives only aggregate actual shopper interest afterwards.
 const quoted=available.filter(x=>x.product===q.product).sort((a,b)=>a.price-b.price||a.facility-b.facility);
 const affordable=quoted.filter(x=>p.cash>=x.price+reserve);
 const basePrice=ordinary?.price??h.price;
 const better=affordable.filter(x=>x.price*row.baseServiceWeeks<basePrice*q.serviceWeeks);
 const offer=better.find(x=>x.stock>0)??null;
 return {offer,interested:better.length>0,missed:better.length>0&&!offer,reserve,ordinaryPrice:basePrice,ordinaryLocallyVisible:!!ordinary,premiumPrice:quoted[0]?.price??null,premiumStockVisible:quoted.some(x=>x.stock>0),reason:offer?'lower service-life cost within household reserve':!quoted.length?'no local workmanship quote':!affordable.length?'household reserve':!better.length?'ordinary price per service week':'premium out of stock'};
}

export function recordWorkmanshipChoice(s,x,choice,beforeCash,ordinaryRegionAvailable){
 if(!choice||choice.premiumPrice==null)return;
 x.workmanshipChoice={week:s.week,beforeCash,reserve:choice.reserve,ordinaryPrice:choice.ordinaryPrice,ordinaryLocallyVisible:choice.ordinaryLocallyVisible,ordinaryRegionAvailable,premiumPrice:choice.premiumPrice,premiumStockVisible:choice.premiumStockVisible,reason:choice.reason};
}
