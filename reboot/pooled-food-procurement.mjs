// Deterministic proportional allocation for one buyer's already funded and
// physically available collective order. Rotate exact fractional ties so
// the same ward does not receive all rounding benefits indefinitely.
const whole=n=>Number.isSafeInteger(n)&&n>=0;
function apportion(weights,total,rotation){
 if(!Array.isArray(weights)||!weights.length||!weights.every(whole)||!whole(total)||!whole(rotation))throw Error('Invalid pooled procurement allocation');
 const requested=weights.reduce((n,x)=>n+x,0);
 if(!whole(requested)||total>requested)throw Error('Pooled procurement exceeds requested quantity');
 if(!requested)return weights.map(()=>0);
 const parts=weights.map((w,i)=>{
  const product=w*total;if(!whole(product))throw Error('Pooled procurement allocation overflow');
  return {i,quantity:Math.floor(product/requested),remainder:product%requested};
 });
 let remaining=total-parts.reduce((n,p)=>n+p.quantity,0);
 const origin=rotation%weights.length,order=parts.slice().sort((a,b)=>b.remainder-a.remainder||(a.i-origin+weights.length)%weights.length-(b.i-origin+weights.length)%weights.length);
 for(const p of order)if(remaining&&p.quantity<weights[p.i]){p.quantity++;remaining--;}
 if(remaining)throw Error('Unallocated pooled procurement remainder');
 return parts.map(p=>p.quantity);
}
export function planPooledFoodProcurement(requests,availableFunds,availablePortions,price,rotation){
 if(!Array.isArray(requests)||!requests.length||!requests.every(whole)||![availableFunds,availablePortions,price,rotation].every(whole)||!price)throw Error('Invalid pooled procurement orders');
 const requested=requests.reduce((n,x)=>n+x,0);
 if(!whole(requested))throw Error('Pooled procurement request overflow');
 const fundable=Math.min(requested,Math.floor(availableFunds/price)),allocated=Math.min(fundable,availablePortions);
 const fundedRows=apportion(requests,fundable,rotation),allocatedRows=apportion(fundedRows,allocated,rotation);
 return {requested,fundable,allocated,orders:requests.map((wanted,ward)=>({ward,wanted,fundable:fundedRows[ward],allocated:allocatedRows[ward]}))};
}

// Multiple independent paid order limits, no pooled grant or cross-ward draw.
export function planCohortFoodProcurement(requests,budgets,availablePortions,price,rotation){
 if(!Array.isArray(requests)||!Array.isArray(budgets)||requests.length!==budgets.length||!requests.every(whole)||!budgets.every(whole)||![availablePortions,price,rotation].every(whole)||!price)throw Error('Invalid cohort food orders');
 const fundedRows=requests.map((q,i)=>Math.min(q,Math.floor(budgets[i]/price))),requested=requests.reduce((n,x)=>n+x,0),fundable=fundedRows.reduce((n,x)=>n+x,0),allocated=Math.min(fundable,availablePortions),allocatedRows=apportion(fundedRows,allocated,rotation);
 return {requested,fundable,allocated,orders:requests.map((wanted,ward)=>({ward,wanted,fundable:fundedRows[ward],allocated:allocatedRows[ward]}))};
}
