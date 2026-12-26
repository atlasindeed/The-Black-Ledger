// A shared evidence receipt at existing successful named-payroll boundaries.
// This is not an additional payment, account, wage formula, or eligibility tool.
import {pay} from './market.mjs';
const channels=new Set(['standing firm','casual firm','industrial','cooperative','public','omnibus','construction']);
export function payNamedWage(s,from,p,amount,category,channel,employer){
 if(s.people[p?.id]!==p||!Number.isSafeInteger(s.week)||!channels.has(channel)||!Number.isSafeInteger(amount)||amount<0)throw Error('Invalid named payment receipt');
 const paid=pay(from,p,amount,category);
 if(!paid)return paid;
 recordEvidence(p,'namedWageEvidence',s.week,{channel,employer,category},paid);
 return paid;
}
function recordEvidence(p,field,week,key,paid){
 // Retain only the last four dated weeks in which a payment was recorded.
 // Missing or older records are unknown, never reconstructed.
 const rows=(p[field]??=[]);
 let row=rows.find(x=>x.week===week);
 if(!row){row={week,paid:0,sources:[]};rows.push(row);}
 let source=row.sources.find(x=>x.channel===key.channel&&x.employer===key.employer&&x.category===key.category);
 if(!source){source={...key,paid:0,transfers:0};row.sources.push(source);}
 source.paid+=paid;source.transfers++;row.paid+=paid;
 while(rows.length>4)rows.shift();
}
export function wageEvidence(p){return (p.namedWageEvidence??[]).map(row=>({week:row.week,paid:row.paid,sources:row.sources.map(x=>({...x}))}));}

// Existing asset settlement, not a new distribution rule. Corporate and
// municipal recipient accounts retain their actual ordinary pay() only.
// Named recipients record cash actually received, never a title estimate.
export function payNamedDividend(s,from,to,amount,channel){
 const account=channel==='firm'?s.firms[from?.id]:channel==='industrial'?s.industry?.facilities[from?.id]:channel==='omnibus'?s.transport?.routes[from?.id]:null;
 const category=channel==='omnibus'?'omnibus dividend':'dividend',named=to&&s.people[to.id]===to;
 const institutional=channel==='firm'&&from?.corporate&&to===s.orgs?.[from.org]||channel==='omnibus'&&to===s.government&&(amount===0||from?.shares?.public>0);
 if(account!==from||!account||!Number.isSafeInteger(s.week)||!Number.isSafeInteger(amount)||amount<0||!named&&!institutional||named&&amount>0&&!(from.shares?.[to.id]>0))throw Error('Invalid actual dividend settlement');
 const paid=pay(from,to,amount,category);
 if(named&&paid)recordEvidence(to,'namedDividendEvidence',s.week,{channel,employer:from.id,category,name:from.name},paid);
 return paid;
}
export function dividendEvidence(p){return (p.namedDividendEvidence??[]).map(row=>({week:row.week,paid:row.paid,sources:row.sources.map(x=>({...x}))}));}
