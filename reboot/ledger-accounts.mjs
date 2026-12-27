// One registry defines the money counted by both the world ledger and
// geographic capital observations. Holdings/claims are not additional cash.
export function ledgerAccounts(s){
 const rows=[];
 const add=(kind,accounts,outside=()=>false)=>{for(const a of accounts.filter(Boolean))rows.push({kind,account:a,territory:outside(a)?'external':'local'});};
 add('person',s.people??[],a=>!!a.departed);
 add('ward',s.wards??[]);
 add('aggregate household cohort',s.wardHouseholds??[]);
 add('firm',s.firms??[]);
 add('facility',s.industry?.facilities??[],a=>!!a.outside);
 add('forward escrow',s.industry?.forwardOrders??[],a=>a.ownerTerritory==='external');
 add('external trade institution',s.ordinaryExternal?.accounts??[],()=>true);
 add('municipal treasury',[s.government]);add('higher government',[s.federal],()=>true);
 add('transport',s.transport?.routes??[]);
 add('regional exchange',[s.region],()=>true);
 add('town purchasing',[s.town]);add('court',[s.court]);add('bank operations',[s.bank]);add('bank savings',[s.bank?.savings]);
 add('organization',(s.orgs??[]).slice(1));
 return rows;
}
export function capitalBalances(s){
 const balances={local:0,external:0,total:0};
 for(const {account,territory} of ledgerAccounts(s)){balances[territory]+=account.cash;balances.total+=account.cash;}
 return balances;
}
