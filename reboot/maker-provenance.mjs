// Workshop provenance attaches to existing physical stock. No extra stock,
// payment, assigned quality grade or additional productive effort is created.
const enabled=s=>s.ordinaryMakerProvenance===true;
export function enableOrdinaryMakerProvenance(s){
 if(!s.workshops)throw Error('Maker provenance requires ordinary workshops');
 s.ordinaryMakerProvenance=true;
}
function ledger(s,f,input){
 if(!enabled(s))return null;
 return f.workshop.makerProvenance??={version:1,input,sequence:0,unknownRaw:f.stock[input]||0,raw:[],openingStock:Object.fromEntries(Object.entries(f.stock).filter(([k])=>k!==input)),finished:{},produced:0,sold:0};
}
export function beginMakerWork(s,f,input){ledger(s,f,input);}
export function recordMakerInput(s,f,input,source,units,price){
 if(!enabled(s)||units<=0)return;
 const l=ledger(s,f,input);
 // The call follows the actual trade; initialization happened before it.
 l.raw.push({source:source===s.region?'regional exchange':source.name,facility:source===s.region?null:source.id,week:s.week,paidPerLot:price,units});
}
export function recordMakerLabour(s,f){
 if(!enabled(s))return null;
 return f.weekly.map(id=>{
  const p=s.people[id],pay=p.lastLawfulPay;
  if(!pay||pay.week!==s.week||pay.facility!==f.id||!Number.isSafeInteger(pay.amount)||pay.amount<=0)throw Error('Maker must have actual paid workshop attendance');
  const x=(p.paidWorkshopPractice??={})[f.role]??={weeks:0,paid:0};
  const before={...x};x.weeks++;x.paid+=pay.amount;
  return {worker:id,role:f.role,priorPaidWeeks:before.weeks,priorPaidPence:before.paid,paidThisWeek:pay.amount};
 });
}
function takeRaw(l){
 if(l.unknownRaw>0){l.unknownRaw--;return null;}
 const x=l.raw[0];if(!x)throw Error('Missing actual workshop material provenance');
 const {units,...r}=x;x.units--;if(!x.units)l.raw.shift();return r;
}
export function recordMakerOutput(s,f,input,products,{workers,priorCredit,weeklyWages,effort,plannedBatches,batchOrdinal,repairs,workmanship}){
 if(!enabled(s))return;
 const l=ledger(s,f,input),material=takeRaw(l),batch=++l.sequence;
 const source={facility:f.id,maker:f.name,week:s.week,batch,input,material,work:{workers:structuredClone(workers),priorCredit,weeklyWages,effort,plannedBatches,batchOrdinal,repairs,...(workmanship?{workmanship}: {})}};
 for(let i=0;i<products.length;i++){const product=products[i],row={...structuredClone(source),product,unit:i+1};(l.finished[product]??=[]).push(row);l.produced++;}
}
export function visibleMakerOrigin(s,f,product){
 if(!enabled(s))return null;
 const l=f.workshop.makerProvenance;
 if(!l||l.openingStock[product]>0)return null;
 const r=l.finished[product]?.[0];return r?{maker:r.maker,madeWeek:r.week,batch:r.batch,unit:r.unit}:null;
}
export function transferMakerOrigin(s,f,input,product,x){
 if(!enabled(s))return;
 const l=f.workshop.makerProvenance;
 if(!l)throw Error('Maker ledger must initialize before purchase');
 if(l.openingStock[product]>0){l.openingStock[product]--;return;}
 const r=l.finished[product]?.shift();if(!r)throw Error('Missing sold workshop unit provenance');
 x.makerOrigin=r;l.sold++;
}
function makerTitleRecords(s){
 return [...s.people.flatMap(p=>p.durables??[]),...(s.estateRegistry??[]).flatMap(e=>e.settlement?.unclaimedPossessions??[]),...Object.values(s.retiredPossessions?.household??{}),...Object.values(s.retiredPossessions?.maker??{})];
}
export function makerTitleReconciliation(s){
 if(!enabled(s))return [];
 const count={};for(const x of makerTitleRecords(s)){const r=x.makerOrigin;if(r)count[r.facility]=(count[r.facility]||0)+1;}
 return s.industry.facilities.filter(f=>f.workshop?.makerProvenance).map(f=>{const l=f.workshop.makerProvenance,identified=count[f.id]||0;return {facility:f.id,produced:l.produced,stock:l.produced-l.sold,sold:l.sold,identified,unidentifiedSold:l.sold-identified};});
}
export function verifyMakerProvenance(s){
 if(!enabled(s))return true;
 const ids=new Set(),key=r=>[r.facility,r.batch,r.unit].join(':');
 for(const f of s.industry.facilities.filter(f=>f.workshop?.makerProvenance)){
  const l=f.workshop.makerProvenance;
  if(l.unknownRaw+l.raw.reduce((n,r)=>n+r.units,0)!==(f.stock[l.input]||0))throw Error('Workshop material provenance does not match stock');
  if(l.produced-l.sold!==Object.values(l.finished).reduce((n,q)=>n+q.length,0))throw Error('Workshop finished rollforward does not match stock');
  for(const k of new Set([...Object.keys(l.openingStock),...Object.keys(l.finished),...Object.keys(f.stock).filter(k=>k!==l.input)])){
   const q=l.finished[k]??[];
   if((l.openingStock[k]||0)+q.length!==(f.stock[k]||0))throw Error('Workshop product provenance does not match stock');
   for(const r of q){if(r.facility!==f.id||r.product!==k||ids.has(key(r)))throw Error('Duplicate workshop unit provenance');ids.add(key(r));}
  }
 }
 const records=makerTitleRecords(s);
 for(const x of records){const r=x.makerOrigin;if(!r)continue;if(x.item!==r.product||ids.has(key(r))||!s.industry.facilities[r.facility]?.workshop||!r.work||r.work.workers.some(w=>w.paidThisWeek<=0))throw Error('Invalid or duplicate maker unit title');ids.add(key(r));}
 if(makerTitleReconciliation(s).some(r=>r.unidentifiedSold<0))throw Error('Maker sold title count exceeded');
 return true;
}
