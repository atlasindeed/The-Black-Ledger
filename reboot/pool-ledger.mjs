// Shared non-shareholding account statements: record actual transfers through
// the existing pay primitive. Keep cumulative categories and latest statement,
// not an unbounded copy of individual transactions. No extra wallet is created.
export function enablePoolLedger(s){
 for(const [role,a] of Object.entries({town:s.town,region:s.region,court:s.court,bank:s.bank,municipal:s.government,federal:s.federal,...Object.fromEntries((s.wardHouseholds??[]).map(a=>['ward household:'+a.ward,a]))})){
  if(!a||a.poolLedger)continue;
  a.poolLedger={role,firstWeek:s.week,firstCash:a.cash,periods:0,received:{},spent:{},pending:{opening:a.cash,received:{},spent:{}}};
 }
}
export function recordPoolTransfer(a,delta,category){
 const l=a.poolLedger;if(!l||!delta)return;
 const row=delta>0?'received':'spent',value=Math.abs(delta);
 l.pending??={opening:a.cash,received:{},spent:{}};
 l.pending[row][category]=(l.pending[row][category]||0)+value;
}
const sum=xs=>Object.values(xs).reduce((n,x)=>n+x,0);
export function closePoolLedgers(s){
 for(const a of [s.town,s.region,s.court,s.bank,s.government,s.federal,...(s.wardHouseholds??[])]){
  const l=a?.poolLedger;if(!l)continue;
  const p=l.pending??{opening:a.cash,received:{},spent:{}};
  const reconciled=p.opening+sum(p.received)-sum(p.spent);
  if(reconciled!==a.cash)throw Error('Pool account does not reconcile: '+l.role);
  for(const type of ['received','spent'])for(const [category,value] of Object.entries(p[type]))l[type][category]=(l[type][category]||0)+value;
  l.last={week:s.week,...p,closing:a.cash};l.periods++;
  if(l.firstCash+sum(l.received)-sum(l.spent)!==a.cash)throw Error('Pool cumulative ledger does not reconcile: '+l.role);
  delete l.pending;
 }
}
