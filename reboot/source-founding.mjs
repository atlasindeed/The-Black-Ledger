// Reusable ordinary paid source opportunities, acquired at an actual local
// public land notice. A funded past order is not a guaranteed future sale.
import {sourceParcel,sourceDefinition,sourceLandCapacity,validSourceLand} from './source-land.mjs';
import {commodityQuote,commodityMarketNotice} from './commodity-market.mjs';
import {establishDirectSource} from './industry.mjs';
import {pay} from './market.mjs';
import {budget as householdBudget} from './business-judgment.mjs';
import {disposition} from './disposition.mjs';
import {actionUnits,clockUnits,timeOf,isOccupied,budget,UNITS_PER_DAY} from './action-time.mjs';
import {event} from './actor-records.mjs';
export const SOURCE_COMMANDS=new Set(['readsource','foundsource','declinesource']);
const ready=(s,p)=>!!s.ordinarySources&&s.people[p?.id]===p&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&!(p.schedule?.fatigue>=8||p.schedule?.awake>=6);
const free=(s,p)=>ready(s,p)&&!isOccupied(p,clockUnits(s));
const local=(s,p,parcel)=>parcel&&p.locationWard===parcel.ward&&parcel.status==='offered'&&validSourceLand(s,parcel);
function publicOffer(s,p){
 const d=sourceDefinition(s,p.definition),item=d?.main;if(!d||p.status!=='offered'||!validSourceLand(s,p))return null;
 const market=commodityMarketNotice(s,'region',item,p.ward);
 if(!market||market.week!==s.week-1||!(market.stockShortage>0)||!(market.fundable>0))return null;
 const localReference=commodityQuote(s,'ward:'+p.ward,item,d.businessInput.price),local=commodityMarketNotice(s,'ward:'+p.ward,item),quote=local?.filled>0?localReference:market.nextPrice,landCapacity=sourceLandCapacity(d,p),production=Math.min(landCapacity,d.limit,d.nodes[0].workers*d.directSource.lotsPerPaidWorker);
 return {parcel:p.id,definition:d.id,item,ward:p.ward,week:s.week,demandWeek:market.week,funded:market.fundable,filled:market.filled,stockShortage:market.stockShortage,price:quote,landPrice:p.price,openingCapital:d.directSource.openingCapital,total:p.price+d.directSource.openingCapital,forecastUnits:Math.min(production,market.stockShortage),payroll:d.nodes[0].workers*d.wageRate,production};
}
const same=(a,b)=>!!a&&!!b&&['parcel','definition','item','ward','week','demandWeek','funded','filled','stockShortage','price','landPrice','openingCapital','total','forecastUnits','payroll','production'].every(k=>a[k]===b[k]);
function acquired(s,p,q){const n=p.knownSourceOpportunities?.[q.id];return same(n,publicOffer(s,q))?n:null;}
export function sourceInvestmentPreference(s,p,offer){
 const account=householdBudget(s,p),d=disposition(p),recent=(p.namedWageEvidence||[]).filter(r=>r.week>=s.week-4&&r.paid>0),returns=(p.namedDividendEvidence||[]).filter(r=>r.week>=s.week-4&&r.paid>0),trade=Object.values(p.workplaces||{}).some(x=>x.ward===offer.ward&&x.week>=s.week-4),experienced=trade||returns.length>0||p.industryJob!=null&&s.industry.facilities[p.industryJob]?.sourceLand;
 const forecast=offer.forecastUnits*offer.price-offer.payroll;
 const result={cash:account.cash,reserve:account.reserve,risk:account.risk,virtue:d.virtue,experienced:!!experienced,forecast,observedFundedShortage:offer.stockShortage,observedFilled:offer.filled,actualRecentWages:recent.length,actualRecentReturns:returns.length};
 const decide=(invest,reason)=>({...result,invest,reason});
 if(account.cash<offer.total)return decide(false,'insufficient actual cash');
 if(account.cash-offer.total<account.reserve)return decide(false,'preserve household reserve');
 if(forecast<=0)return decide(false,'observed funded shortage does not cover ordinary payroll');
 if(account.risk<.35&&!experienced)return decide(false,'prefer saving to uncertain land investment');
 if(d.virtue==='diligence'&&recent.length>=2&&!experienced&&account.risk<.6)return decide(false,'prefer established paid work');
 return decide(true,'accept uncertain productive local investment');
}
export function prepareSource(s,p,line){
 const [action,id,ask,...extra]=line.trim().split(/\s+/),q=sourceParcel(s,id);
 if(!SOURCE_COMMANDS.has(action)||extra.length||ask!=null&&action!=='foundsource'||!free(s,p)||!local(s,p,q))throw Error('Need an available local adult and approved actual land right');
 if(action==='readsource'){if(!publicOffer(s,q))throw Error('No actual local funded source shortage posted');}
 else {const n=acquired(s,p,q);if(!n)throw Error('Need your current acquired local funded source notice');if(action==='foundsource'&&(p.cash<n.total||ask!=null&&(!/^\d+$/.test(ask)||!Number.isSafeInteger(Number(ask))||Number(ask)<=0)))throw Error('Need actual cash and positive owner ask');}
 return {action,parcel:id,ward:q.ward,...(action==='foundsource'?{ask:ask==null?acquired(s,p,q).price:Number(ask)}:{}),units:actionUnits(action)};
}
export function finishSource(s,p,a){
 if(!SOURCE_COMMANDS.has(a.action)||!ready(s,p)||p.locationWard!==a.ward||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action))return null;
 const q=sourceParcel(s,a.parcel),out={parcel:a.parcel,week:s.week,unit:clockUnits(s),action:a.action,status:'lapsed'};
 if(!local(s,p,q)){if(a.action!=='readsource'){p.lastSourceDecision=out;event(s,p.name+' source opportunity lapsed','ordinary source decision',[p.id],out);}return null;}
 if(a.action==='readsource'){const n=publicOffer(s,q);if(!n)return null;(p.knownSourceOpportunities??={})[q.id]={...n,unit:clockUnits(s)};event(s,p.name+' observed an approved productive land right','ordinary source observation',[p.id],n);return p.knownSourceOpportunities[q.id];}
 const n=acquired(s,p,q);if(!n){p.lastSourceDecision=out;return out;}
 if(a.action==='declinesource'){out.status='declined';out.reason=a.sourceJudgment?.reason??'voluntary refusal';}
 else if(p.cash>=n.total&&Number.isSafeInteger(a.ask)&&a.ask>0){
  const d=sourceDefinition(s,q.definition);pay(p,s.government,n.landPrice,'municipal productive land right');const f=establishDirectSource(s,p,d,q);
  f.commodityAsk={week:s.week,unit:clockUnits(s),owner:p.id,facility:f.id,item:d.main,price:a.ask,previous:null,reason:'initial proprietor ask from acquired public source notice',observedUnit:n.unit,observedReference:n.price,observedCost:null};
  q.status='held';q.facility=f.id;q.right={facility:f.id,holderAtPurchase:p.id,week:s.week,unit:clockUnits(s),price:n.landPrice};
  Object.assign(out,{status:'founded',facility:f.id,paidLand:n.landPrice,workingCapital:n.openingCapital,ask:a.ask});
 }
 if(a.sourceJudgment)out.judgment=a.sourceJudgment;
 p.lastSourceDecision=out;event(s,p.name+' completed a productive source decision','ordinary source decision',[p.id],out);return out;
}
// Same validator for direct player/NPC actions and autonomous choices; only
// actual local visible approved opportunity is inspected. No founder IDs or
// private firm facts used. Actors may independently refuse or compete.
export function chooseSource(s,p){
 if(!free(s,p)||p.id===s.playerId||!s.ordinarySources)return null;
 const t=timeOf(clockUnits(s));if(t.weekday!==6||t.dayUnit<32||t.dayUnit+actionUnits('foundsource')>48||budget(['sleep','prepare','eat','shop',actionUnits('readsource'),actionUnits('foundsource')])>UNITS_PER_DAY)return null;
 const list=s.ordinarySources.land.filter(q=>local(s,p,q)&&publicOffer(s,q)&&!(p.lastSourceDecision?.week===s.week&&p.lastSourceDecision.parcel===q.id));
 for(const q of list){
  const n=acquired(s,p,q);
  if(!n){try{return prepareSource(s,p,'readsource '+q.id);}catch{continue;}}
  const judgment=sourceInvestmentPreference(s,p,n);
  try{return {...prepareSource(s,p,(judgment.invest?'foundsource':'declinesource')+' '+q.id),sourceJudgment:judgment};}catch{continue;}
 }
 return null;
}
