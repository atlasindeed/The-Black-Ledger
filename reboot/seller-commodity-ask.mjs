// A reference is not a compelled selling price. An independently owned
// ordinary physical supplier keeps its standing offer until a qualified
// local titleholder acts through the same clock as every other actor.
import {commodityMarketNotice,commodityQuote} from './commodity-market.mjs';
import {facilityWard} from './information.mjs';
import {actionUnits,budget,clockUnits,isOccupied,timeOf} from './action-time.mjs';
import {homeWard} from './mobility.mjs';
import {disposition} from './disposition.mjs';
import {event} from './actor-records.mjs';
import {industryTransferPrice} from './industry-production-terms.mjs';
import {industryPolicy} from './industry-definitions.mjs';
import {uncommittedFinished} from './forward-orders.mjs';
export const SELLER_ASK_COMMANDS=new Set(['readcommodityask','setcommodityask']);
const positive=x=>Number.isSafeInteger(x)&&x>0;
const adult=(s,p)=>s.people[p?.id]===p&&p.age>=18&&!p.dead&&!p.departed&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!(p.schedule?.fatigue>=8||p.schedule?.awake>=6);
const chainFor=(s,f)=>s.industry?.chains.find(c=>(c.businessInput&&s.ordinaryCommodityPricing===true||c.durableRetail&&s.ordinarySharedCounters===true)&&c.facilities.at(-1)===f?.id);
const durable=c=>!!c?.durableRetail;
const terms=c=>durable(c)?{item:c.durableRetail.product,price:industryTransferPrice('processor')}:c.businessInput;
// A standing NPC quote may be explicitly replaced or revoked by its actual
// controlling proprietor. Player-owned stock has no implied wholesale quote.
const durableTitle=(s,c,f)=>s.ordinarySharedCounters===true&&durable(c)&&!!f&&!f.closed&&!f.outside&&c.facilities.at(-1)===f.id&&f.shares?.[f.owner]>50&&adultTitleHolder(s.people[f.owner]);
const adultTitleHolder=p=>!!p&&p.age>=18&&!p.dead&&!p.departed;
export function ordinaryDurableWholesaleListing(s,c,f){
 if(!durableTitle(s,c,f))return null;
 const quote=f.commodityAsk;
 return quote?.owner===f.owner&&quote.channel==='durable wholesale'&&quote.item===c.durableRetail.product?quote:null;
}
export function ordinaryDurableWholesaleAsk(s,c,f){
 if(!durableTitle(s,c,f))return null;
 const quote=ordinaryDurableWholesaleListing(s,c,f);
 if(quote)return quote.revoked!==true&&positive(quote.price)?quote.price:null;
 return f.owner===s.playerId?null:terms(c).price;
}
const currentAsk=(s,c,f)=>durable(c)?ordinaryDurableWholesaleAsk(s,c,f):ordinarySupplierAsk(s,c,f);
const permittedPrice=(c,n)=>positive(n)||durable(c)&&n===0;
export function enableOrdinaryStandingDurableListings(s){
 if(!s.clock||s.ordinaryCommodityPricing!==true||s.ordinarySharedCounters!==true)throw Error('Standing durable listings require ordinary local owner quotes and shared counters');
 s.ordinaryStandingDurableListings=true;return s;
}
function observedDurableCounters(s,ward){
 return s.industry.facilities.filter(f=>{
  const a=f.outlet;if(!a||f.closed||f.outside||f.ward!==ward||a.openForWeek!==s.week||a.remainingUnits<4)return false;
  return a.lastWork?.week===s.week&&a.lastWork.wage>0&&a.lastWork.workers.some(id=>{
   const p=s.people[id];return adultTitleHolder(p)&&!p.sick&&p.industryJob===f.id&&f.weekly.includes(id)&&p.lastLawfulPay?.week===s.week&&p.lastLawfulPay.facility===f.id&&p.lastLawfulPay.amount>0;
  });
 }).map(f=>f.id);
}
const idleDurableStock=(s,c,f)=>durable(c)&&!ordinaryDurableWholesaleListing(s,c,f)&&uncommittedFinished(s,f,c.durableRetail.product)>=c.limit&&f.cash<industryPolicy(f).rate&&!(f.weeklyWeek===s.week&&f.weekly.length);

export function ordinarySupplierAsk(s,c,f){return s.ordinaryCommodityPricing===true&&f.commodityAsk?.owner===f.owner&&positive(f.commodityAsk.price)?f.commodityAsk.price:c.businessInput.price;}
function own(s,p,f){return adult(s,p)&&!!f&&!f.outside&&!f.closed&&!!chainFor(s,f)&&f.owner===p.id&&f.shares?.[p.id]>50&&facilityWard(f)===p.locationWard;}
function observation(s,p,f,c){
 const q=terms(c),item=q.item,ward=facilityWard(f),b=f.statement;
 const relevant=b&&b.week>=s.week-1&&b.week<=s.week;
 const produced=relevant?s.industry.journal.filter(r=>r.chain===c.id&&r.week===b.week&&r.from===f.name&&r.to===f.name&&['abstract conversion','farm output','ordinary source output'].includes(r.kind)&&r.qty>0):[];
 const units=produced.reduce((n,r)=>n+r.qty,0),payroll=relevant?b.spent['industrial payroll']||0:0,materials=relevant?b.spent.goods||0:0;
 // Cash-cost indication over all recorded output lots, NOT an imputed
 // inventory valuation or a promise every future unit costs this much.
 const local=commodityMarketNotice(s,'ward:'+ward,item),outside=commodityMarketNotice(s,'region',item,ward);
 return {week:s.week,unit:clockUnits(s),ward,facility:f.id,item,ask:currentAsk(s,c,f),...(durable(c)?{channel:'durable wholesale',retailPrice:c.durableRetail.price,...(s.ordinaryStandingDurableListings===true?{uncommitted:uncommittedFinished(s,f,item),stockTarget:c.limit,payrollNeed:industryPolicy(f).rate,idleStock:idleDurableStock(s,c,f),localPaidCounters:observedDurableCounters(s,ward)}:{})}:{}),onHand:f.stock[item]||0,cash:f.cash,capacity:f.capacity,reference:commodityQuote(s,'ward:'+ward,item,q.price),local,outside,book:relevant?{week:b.week,payroll,materials,producedLots:units,outputCashCost:units?Math.ceil((payroll+materials)/units):null}:null};
}
export function prepareSellerAsk(s,p,line){
 const [action,id,price,...extra]=line.trim().split(/\s+/),f=s.industry?.facilities[Number(id)];
 if(!SELLER_ASK_COMMANDS.has(action)||!/^\d+$/.test(id??'')||extra.length||!own(s,p,f)||isOccupied(p,clockUnits(s)))throw Error('Need an available local controlling ordinary supplier proprietor');
 if(action==='readcommodityask'&&price!=null)throw Error('readcommodityask FACILITY');
 if(action==='setcommodityask'){
  const c=chainFor(s,f),k=p.knownCommodityAsk?.[f.id];if(!/^\d+$/.test(price??'')||!permittedPrice(c,Number(price))||k?.week!==s.week||k.ward!==p.locationWard||k.ask!==currentAsk(s,c,f))throw Error('Need an acquired current local seller quote and valid ask');
 }
 return {action,facility:f.id,ward:p.locationWard,...(price!=null?{price:Number(price)}:{}),units:actionUnits(action)};
}
export function finishSellerAsk(s,p,a){
 const f=s.industry?.facilities[a.facility],c=chainFor(s,f);
 if(!own(s,p,f)||p.locationWard!==a.ward||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action))return null;
 if(a.action==='readcommodityask')return (p.knownCommodityAsk??={})[f.id]=observation(s,p,f,c);
 const k=p.knownCommodityAsk?.[f.id];if(!permittedPrice(c,a.price)||k?.week!==s.week||k.ward!==p.locationWard||k.ask!==currentAsk(s,c,f))return null;
 const r={week:s.week,unit:clockUnits(s),owner:p.id,facility:f.id,item:terms(c).item,price:a.price,previous:k.ask,...(durable(c)?{channel:'durable wholesale',revoked:a.price===0}:{}),reason:a.reason||(durable(c)&&a.price===0?'explicit withdrawal of wholesale offer':k.book?.outputCashCost!=null&&a.price<k.book.outputCashCost?'explicit ask below own observed cash-cost indication':'explicit proprietor ask'),observedUnit:k.unit,observedReference:k.reference,observedCost:k.book?.outputCashCost??null};
 f.commodityAsk=r;p.lastCommodityAsk=r;event(s,p.name+(durable(c)&&a.price===0?' withdrew a durable wholesale offer':' posted an ordinary supplier ask'),'ordinary commodity ask',[p.id],{facility:f.id,item:r.item,price:r.price,week:r.week});return r;
}
// The owner has already read their actual local market and books. Existing
// own savings/risk preferences can choose to hold versus propose a revised
// ask. Only an explicit voluntary below-cost sale/liquidation is allowed;
// automated ordinary decisions never cut below known cash-cost indication.
function chooseBusinessSellerAsk(s,p){
 if(!adult(s,p)||p.id===s.playerId||s.ordinaryCommodityPricing!==true)return null;
 const t=timeOf(clockUnits(s));if(t.weekday!==6||t.dayUnit<68||t.dayUnit>=80)return null;
 const f=s.industry?.facilities.find(f=>own(s,p,f)&&!durable(chainFor(s,f)));if(!f||p.lastCommodityAsk?.week===s.week)return null;
 const k=p.knownCommodityAsk?.[f.id];if(k?.week!==s.week){try{return prepareSellerAsk(s,p,'readcommodityask '+f.id);}catch{return null;}}
 const observed=k.local||k.outside;if(!observed||!k.book?.outputCashCost||!k.onHand)return null;
 const d=disposition(p),risk=(d.traits.greed+d.traits.pride+1-d.tastes.savings)/3;
 const reference=k.local?k.reference:k.outside.nextPrice;
 let proposed=k.ask;
 if(reference>k.ask&&observed.stockShortage>0&&risk>=.35)proposed=reference;
 if(reference<k.ask&&k.onHand*3>=k.capacity&&risk>=.35){
  // This is a surplus-driven reduction, not upward margin repricing.
  // A cost floor above the existing ask rules out a reduction; it does
  // not create a price increase on a falling reference.
  const lower=Math.max(reference,k.book.outputCashCost);if(lower<k.ask)proposed=lower;
 }
 if(proposed===k.ask)return null;
 try{return {...prepareSellerAsk(s,p,'setcommodityask '+f.id+' '+proposed),reason:'own observed paid costs and local offers'};}catch{return null;}
}
function chooseStandingDurableAsk(s,p){
 if(s.ordinaryStandingDurableListings!==true||!adult(s,p)||p.id===s.playerId||s.ordinarySharedCounters!==true||s.ordinaryCommodityPricing!==true)return null;
 const t=timeOf(clockUnits(s));if(t.weekday<6||t.dayUnit<28||t.dayUnit>=80||p.lastCommodityAsk?.week===s.week)return null;
 // A reversible listing need not gamble new capital. The existing saving
 // preference competes with reluctance to spend the owner's time. No actor
 // or product identity selects this behavior.
 const d=disposition(p);if(d.tastes.savings<=d.traits.sloth)return null;
 const f=s.industry.facilities.find(f=>own(s,p,f)&&idleDurableStock(s,chainFor(s,f),f)&&observedDurableCounters(s,facilityWard(f)).length);
 if(!f)return null;const c=chainFor(s,f),k=p.knownCommodityAsk?.[f.id],ask=ordinaryDurableWholesaleAsk(s,c,f);
 if(!positive(ask))return null;
 if(k?.week!==s.week||k.channel!=='durable wholesale'){try{return prepareSellerAsk(s,p,'readcommodityask '+f.id);}catch{return null;}}
 if(k.ask!==ask||!k.idleStock||k.uncommitted<k.stockTarget||k.cash>=k.payrollNeed||!k.localPaidCounters?.length)return null;
 // Preserve the actual existing voluntary passive price; this is permission
 // to honor it during the owner's other commitments, not a price edit.
 try{return {...prepareSellerAsk(s,p,'setcommodityask '+f.id+' '+ask),reason:'own observed idle finished stock and operating reserve; standing local counter permission at existing ask'};}catch{return null;}
}
export function chooseSellerAsk(s,p){return chooseBusinessSellerAsk(s,p)??chooseStandingDurableAsk(s,p);}
export function chooseCoarseSellerAsk(s,p){
 // Temporary scheduler adapter only, not a second eligibility rule. The
 // same read/set actions replace real Saturday leisure, no commute grant.
 if(p?.rep||p?.schedule?.current||p?.locationWard!==homeWard(s,p)||budget(['sleep','eat','prepare','shop',actionUnits('readcommodityask'),actionUnits('setcommodityask')])>96)return null;
 return chooseSellerAsk(s,p);
}
// Owner-only read of previously acquired observation; no current rival books.
export function sellerAskView(s,p){return Object.values(p.knownCommodityAsk||{}).filter(k=>{const f=s.industry?.facilities[k.facility];return own(s,p,f);}).map(k=>({...k,current:k.week===s.week}));}
