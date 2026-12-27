import {readFileSync} from 'node:fs';import {facilityWard} from './information.mjs';import {industryStage} from './industry-definitions.mjs';import {clockUnits,forced,isOccupied} from './action-time.mjs';import {purchaseDurable,durablePurchaseSpace} from './possessions.mjs';import {industryReceipt} from './industry.mjs';
import {durableUseDue,recordDurableItemUse} from './durable-use.mjs';
import {budget,UNITS_PER_DAY} from './action-time.mjs';
import {ordinaryCounterOffers,purchaseFromOrdinaryCounter} from './ordinary-counter.mjs';
const definitions=JSON.parse(readFileSync(new URL('./household-tool-catalog.json',import.meta.url),'utf8')).products;
const def=k=>definitions.find(d=>d.product===k&&d.workRoles?.length);
const present=(s,p)=>s.people[p?.id]===p&&!p.dead&&!p.departed&&p.age>=18;
const available=(s,p)=>present(s,p)&&!p.sick&&!(p.schedule&&forced(p))&&!isOccupied(p,clockUnits(s))&&!(p.restrictedUntil>clockUnits(s));
const owned=(p,id)=>p.durables?.find(x=>x.id===id&&x.owner===p.id&&x.type==='person'&&x.holder===p.id&&def(x.item));
const staffed=(s,f)=>!!f.weekly?.length&&(f.weeklyWeek===s.week||s.week===1&&f.statement?.week===1&&f.statement.spent?.["industrial payroll"]>0);
const due=(s,x)=>x.replaceWeek<=s.week||durableUseDue(s,x);
const workRole=(d,f)=>!!d&&!!f&&d.workRoles.some(r=>r.chain===f.chain&&r.stage===industryStage(f));
const purchaseTool=(s,p,q,mode)=>{
 const f=s.industry.facilities[q.facility],d=def(q.product),source=s.industry.facilities[q.source??q.facility];
 const c=s.industry.chains.find(c=>c.facilities.at(-1)===source.id);
 const outcome=q.source==null?null:purchaseFromOrdinaryCounter(s,p,c,d,q,{directStaffed:staffed(s,source)});
 const x=outcome?.item??purchaseDurable(s,{payer:p,seller:f,definition:d,price:q.price,fittedFor:p.id});
 if(mode==='explicit'&&x.replaced&&p.selectedTool===x.replaced)delete p.selectedTool;
 if(outcome)industryReceipt(s,c,'ordinary durable counter wholesale',source.name,f.name,q.product,1,q.wholesale,[source.owner,f.owner],{supplier:source.id,facility:f.id,units:outcome.transfer.units,workers:outcome.transfer.workers,...(outcome.transfer.authorization?{authorization:outcome.transfer.authorization}:{})});
 c.delivered++;
 const ledger=c.durableRetailSales??={units:0,receipts:0};
 ledger.units++;ledger.receipts+=q.price;
 if(outcome){ledger.counterUnits=(ledger.counterUnits??0)+1;ledger.wholesaleReceipts=(ledger.wholesaleReceipts??0)+q.wholesale;}
 ledger.last={week:s.week,actor:p.id,facility:f.id,item:x.id,paid:q.price,mode,...(outcome?{source:source.id,wholesale:q.wholesale,serviceUnits:outcome.transfer.units}:{}),...(x.replaced?{replaced:x.replaced}:{})};
 industryReceipt(s,c,'household durable tool purchase',f.name,p.name,q.product,1,q.price,[f.owner,p.id],{facility:f.id,possession:x.id,mode,...(outcome?{source:source.id,wholesale:q.wholesale}:{}),...(x.replaced?{replaced:x.replaced}:{})});
 return ledger.last;
};
// Weekly ordinary household purchases share the explicit counter sale and
// carried-title checks. The coarse market visit must fit after paid commute,
// essentials and rest; a detailed actor still uses the timed command path.
function provisionSettled(s,p){
 const children=(p.children??[]).map(id=>s.people[id]).filter(q=>q&&!q.dead&&!q.departed&&!q.rep&&q.age<18&&q.homeWard===p.homeWard);
 return [p,...children].every(q=>q.wardProvision?.week===s.week&&q.wardProvision.fulfilled);
}
export function settleOrdinaryToolDemand(s){
 if(s.ordinaryTools!==true||s.ordinaryOpportunityPolicy!==true||!s.clock)return;
 for(const p of s.people){
  if(p.id===s.playerId||p.rep||!available(s,p)||p.locationWard!==p.homeWard||!provisionSettled(s,p))continue;
  const f=s.industry.facilities[p.industryJob];
  if(!f||f.closed||f.outside||!f.workers.includes(p.id)||p.lastLawfulPay?.week!==s.week||p.lastLawfulPay.facility!==f.id||p.lastLawfulPay.amount<=0)continue;
  const commute=p.lastCommute;
  if(commute?.week!==s.week||commute.days<=0||budget(['sleep','work','work','eat','prepare',2,1,Math.ceil(commute.units/commute.days)])>UNITS_PER_DAY)continue;
  const selected=owned(p,p.selectedTool);
  if(selected&&!due(s,selected)&&workRole(def(selected.item),f))continue;
  const serviceable=(p.durables??[]).find(x=>owned(p,x.id)===x&&!due(s,x)&&workRole(def(x.item),f));
  if(serviceable){p.selectedTool=serviceable.id;continue;}
  const offers=toolOffers(s,p).filter(q=>q.available&&workRole(def(q.product),f)&&p.cash>=q.price+(def(q.product).replacementReserve??0));
  offers.sort((a,b)=>a.price-b.price||a.facility-b.facility||a.product.localeCompare(b.product));
  if(!offers.length)continue;
  const sale=purchaseTool(s,p,offers[0],'weekly workplace demand');
  p.selectedTool=sale.item;
 }
}

export function toolOffers(s,p){if(s.ordinaryTools!==true||!present(s,p))return [];return s.industry.chains.flatMap(c=>{const q=c.durableRetail,d=q&&def(q.product),f=d&&s.industry.facilities[c.facilities.at(-1)];if(!f||f.closed||facilityWard(f)!==p.locationWard)return [];const open=staffed(s,f);return [{facility:f.id,seller:f.name,product:d.product,label:d.label,stock:f.stock[d.product]||0,price:q.price,staffed:open,available:open&&available(s,p)&&p.cash>=q.price&&(f.stock[d.product]||0)>0&&durablePurchaseSpace(s,p,d,{fittedFor:p.id}).affordable},...ordinaryCounterOffers(s,p,c,d,{directStaffed:open})];});}
export function toolView(s,p){return (p.durables??[]).filter(x=>def(x.item)&&x.owner===p.id).map(x=>({id:x.id,label:x.label,selected:p.selectedTool===x.id,due:due(s,x),conditionUnits:x.wearUse?.weightedUnits??0,canSelect:available(s,p)&&owned(p,x.id)===x&&!due(s,x)&&p.selectedTool!==x.id}));}
export function toolAccessView(s,p){
 if(s.ordinaryTools!==true)return null;
 return {offers:toolOffers(s,p).map(({facility,seller,product,label,stock,price,staffed,available})=>({facility,seller,product,label,stock,price,staffed,available})),owned:toolView(s,p),canClear:available(s,p)&&p.selectedTool!=null};
}
export function ordinaryToolAction(s,p,line,advance){const [cmd,arg,product,...rest]=line.trim().split(/\s+/);if(s.ordinaryTools!==true||!available(s,p)||rest.length)throw Error('Ordinary tool action unavailable');
 const before=clockUnits(s),temporary=!p.rep&&!p.schedule;
 if(cmd==='buytool'){const q=toolOffers(s,p).find(q=>String(q.facility)===arg&&q.product===product&&q.available);if(!q)throw Error('Need actual local tool stock, funds and carrying room');advance(p,{action:'prepare'},2);if(temporary&&!p.schedule?.current)delete p.schedule;if(clockUnits(s)!==before+2||!present(s,p))return {status:'interrupted'};const current=toolOffers(s,p).find(r=>r.facility===q.facility&&r.product===q.product&&r.available);if(!current)return {status:'unavailable'};return purchaseTool(s,p,current,'explicit');}
 if(cmd==='selecttool'&&arg&&!product){const x=owned(p,arg);if(!x||due(s,x)||p.selectedTool===x.id)throw Error('Need own carried serviceable unselected tool');advance(p,{action:'prepare'},1);if(temporary&&!p.schedule?.current)delete p.schedule;if(clockUnits(s)!==before+1||!present(s,p)||owned(p,arg)!==x||due(s,x))return {status:'interrupted'};p.selectedTool=x.id;return {item:x.id,selected:true};}
 if(cmd==='cleartool'&&!arg){advance(p,{action:'prepare'},1);if(temporary&&!p.schedule?.current)delete p.schedule;if(clockUnits(s)!==before+1||!present(s,p))return {status:'interrupted'};delete p.selectedTool;return {selected:false};}throw Error('Use buytool FACILITY PRODUCT, selecttool ID or cleartool');}
export function recordPaidToolWork(s,p,f,units,paid){if(s.ordinaryTools!==true||!present(s,p)||!Number.isSafeInteger(paid)||paid<=0||p.lastLawfulPay?.week!==s.week||p.lastLawfulPay?.facility!==f.id||p.lastLawfulPay?.amount!==paid||!f.workers.includes(p.id)||f.outside||f.closed)return;const x=owned(p,p.selectedTool),d=x&&def(x.item);if(!x||due(s,x)||!workRole(d,f))return;const old=x.wearUse?.workUnits??0;recordDurableItemUse(s,p,x,'work',units,'paid tool work:'+f.id);if((x.wearUse?.workUnits??0)>old)x.lastToolWork={week:s.week,facility:f.id,paid,units:x.wearUse.workUnits-old};}
