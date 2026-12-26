// Read-only owner-entitled ordinary facility witness. No inferred closure.
import {industryPolicy} from './industry-definitions.mjs';
const paid=n=>Number.isSafeInteger(n)&&n>0?n:0;
const payrollCategories=new Set(['industrial payroll','construction payroll']);
const earnedCategories=new Set(['goods','local business inputs','staple wholesale dispatch','staple forward sale','household provisions','household staple core','household staple extra','household staple stocked','household staple aggregate','footwear sale','durable household goods']);
const funding=k=>k.includes('capital')||k==='construction escrow'||k==='staple forward refund';
const total=(rows,keys)=>Object.entries(rows||{}).reduce((n,[k,v])=>n+(keys.has(k)?paid(v):0),0);
const newer=(a,b)=>!a||b.week>a.week?b:a;
const produces=new Set(['abstract conversion','farm output','source household output','forward order finished']);
const journalSales=new Set(['delivered','transport departure','exchange sale','local business input','local business supply','cobbler leather purchase','outlet dispatch','household consumption','household durable tool purchase','household provision stock','aggregate household consumption','forward raw delivery','forward order finished']);
export function ownerFacilityActivity(s,f,viewer){
 if(!f||s.industry?.facilities[f.id]!==f||!viewer||s.people[viewer.id]!==viewer||f.outside||!(industryPolicy(f).local||f.construction)||!paid(f.shares?.[viewer.id]))return null;
 const st=f.statement,received=st?.received||{},spent=st?.spent||{},week=st?.week??null;
 const payroll=st?total(spent,payrollCategories):null,receipts=st?total(received,earnedCategories):null;
 const unclassified=st?Object.entries(received).reduce((n,[k,v])=>n+(earnedCategories.has(k)||funding(k)?0:paid(v)),0):null;
 const workByWeek=new Map();
 for(const p of s.people)for(const row of p.namedWageEvidence||[])for(const line of row.sources||[])if(line.employer===f.id&&['industrial','construction'].includes(line.channel)&&paid(line.paid))workByWeek.set(row.week,(workByWeek.get(row.week)||0)+line.paid);
 const latest=[...workByWeek].sort((a,b)=>b[0]-a[0])[0];
 let lastPay=latest?{week:latest[0],amount:latest[1],source:'retained named wage records; possibly partial'}:null;
 if(payroll>0&&(!lastPay||week>=lastPay.week))lastPay={week,amount:payroll,source:'closed statement'};
 let output=null,sale=receipts>0?{week,amount:receipts,source:'closed statement'}:null;
 // Older journal entries name their counterparty, not its ID. Require
 // unique exact name and chain, or explicit facility/supplier identity.
 const unique=s.industry.facilities.filter(x=>x.name===f.name).length===1&&!s.firms.some(x=>x.name===f.name);
 for(const row of s.industry.journal||[]){
  const explicit=row.supplier===f.id||row.facility===f.id;
  const from=(explicit||unique&&row.chain===f.chain)&&row.from===f.name;
  if(from&&produces.has(row.kind)&&row.qty>0&&row.actors?.length)output=newer(output,{week:row.week,item:row.item,quantity:row.qty,source:'retained production record'});
  if(from&&journalSales.has(row.kind)&&paid(row.amount))sale=newer(sale,{week:row.week,amount:row.amount,source:'retained trade receipt; one transaction'});
 }
 const production=f.footwear?.lastProduction;if(production?.units>0)output=newer(output,{week:production.week,item:'wardrobe goods',quantity:production.units,source:'recorded workshop production'});
 const lastSale=f.footwear?.lastSale;if(lastSale?.paid>0)sale=newer(sale,{week:lastSale.week,amount:lastSale.paid,source:'recorded workshop sale; one transaction'});
 const activity=!st?'unknown; no closed statement':payroll>0&&receipts>0?'paid work and trade receipts':payroll>0?'paid work; no recorded trade receipts':receipts>0?'trade receipts; no recorded payroll':unclassified>0?'unclassified receipt; work/trade activity uncertain':'no paid work or trade receipts recorded';
 const pending=f.pending?{payroll:total(f.pending.spent,payrollCategories),tradeReceipts:total(f.pending.received,earnedCategories)}:null;
 return {facility:f.id,registration:f.closed?'closed':'registered open',activity,statement:st?{week,payroll,tradeReceipts:receipts,unclassifiedReceipts:unclassified,closingCash:st.closing}:null,pending,stock:{...f.stock},lastRecordedPaidWork:lastPay,lastRecordedOutput:output,lastRecordedTradeReceipt:sale,historyScope:'bounded retained records; missing history unknown'};
}
export function ownerFacilityActivityText(s,f,viewer){
 const a=ownerFacilityActivity(s,f,viewer);if(!a)return '';
 const st=a.statement,dated=x=>x?'week '+x.week+' ('+(x.amount!=null?x.amount+'d; ':x.quantity!=null?x.quantity+' '+x.item+'; ':'')+x.source+')':'unknown in retained records';
 return ' · '+a.registration+' · '+(st?'last closed week '+st.week+': '+a.activity+'; payroll '+st.payroll+'d; trade receipts '+st.tradeReceipts+'d'+(st.unclassifiedReceipts?'; unclassified '+st.unclassifiedReceipts+'d':''):a.activity)+' · latest recorded paid work '+dated(a.lastRecordedPaidWork)+' · latest recorded output '+dated(a.lastRecordedOutput)+' · latest recorded trade receipt '+dated(a.lastRecordedTradeReceipt)+(a.pending?' · unclosed entries: payroll '+a.pending.payroll+'d, trade receipts '+a.pending.tradeReceipts+'d':'');
}
