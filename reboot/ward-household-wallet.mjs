// Fresh optional representative ward household cash, distinct from cooperative
// working capital and named persons. Only paid wages establish opening income.
export function initWardHouseholdWallets(s){
 if(s.week!==0||s.wardHouseholds)throw Error('Ward household accounts require fresh opening before settlement');
 s.wardHouseholds=s.wards.map((w,ward)=>({ward,cash:0,capacity:10000,stock:{}}));
}
export function aggregateHouseholdPayer(s,i){
 if(!s.wardHouseholds)return s.town;
 const a=s.wardHouseholds[i];if(a?.ward!==i||!Number.isSafeInteger(a.cash)||a.cash<0||s.wardHouseholds.length!==s.wards.length)throw Error('Invalid aggregate household cash authority');
 return a;
}
export const isAggregateHouseholdPayer=(s,payer,ward)=>payer===aggregateHouseholdPayer(s,ward);
export const cohortHouseholdsEnabled=s=>Array.isArray(s.wardHouseholds);

// An aggregate household's cash is the sum of actual earned credits less
// its recorded purchases. It is never part of the employer's capital.
export function verifyWardHouseholdWallets(s){
 if(s.wardHouseholds===undefined)return true;
 if(!Array.isArray(s.wardHouseholds)||s.wardHouseholds.length!==s.wards.length)throw Error('Invalid ward household register');
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const received=new Set(['aggregate cooperative payroll']),spent=new Set(['aggregate food imports','household bread','household staple aggregate','aggregate textile replacement']);
 function total(row,allowed){if(!row||typeof row!=='object'||Array.isArray(row)||Object.entries(row).some(([k,v])=>!allowed.has(k)||!integer(v)))throw Error('Invalid ward household settlement category');return Object.values(row).reduce((n,v)=>n+v,0);}
 for(const [i,w] of s.wardHouseholds.entries()){
  if(!w||w.ward!==i||!integer(w.cash)||!integer(w.capacity)||!w.stock||Object.values(w.stock).some(n=>!integer(n)))throw Error('Invalid ward household account');
  const l=w.poolLedger;
  if(!l){if(s.week===0&&w.cash===0)continue;throw Error('Missing ward household wage ledger');}
  if(l.role!=='ward household:'+i||l.firstCash!==0||!integer(l.periods))throw Error('Invalid ward household wage authority');
  let cash=total(l.received,received)-total(l.spent,spent);
  if(l.pending){if(l.pending.opening!==cash)throw Error('Ward household pending opening does not reconcile');cash+=total(l.pending.received,received)-total(l.pending.spent,spent);}
  if(cash!==w.cash)throw Error('Ward household cash does not reconcile with earned wages and purchases');
 }
 return true;
}
