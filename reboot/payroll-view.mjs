// Directly entitled business ledger or a person's own paid receipt.
// No employee private cash balances, health details or unrelated firms leak.
export function standingPayrollView(s,p,b){
 if(!p||s.people[p.id]!==p||p.dead||p.departed||!b||s.firms[b.id]!==b)return null;
 const r=b.payrollReceipt;if(!r)return null;
 const manager=(b.deputy===p.id||b.plan?.manager===p.id)&&p.job===b.id;
 const access=b.owner===p.id||manager;
 const rows=access?r.employees:r.employees.filter(x=>x.person===p.id);
 if(!access&&!rows.length)return null;
 return {firm:b.id,week:r.week,unit:r.unit,access:access?'business ledger':'own receipt',...(access?{rent:r.rent,paid:r.paid}:{}),employees:rows.map(x=>({person:x.person,name:s.people[x.person]?.name??'Recorded resident',due:x.due,paid:x.paid,recordedWorkUnits:x.recordedWorkUnits}))};
}
