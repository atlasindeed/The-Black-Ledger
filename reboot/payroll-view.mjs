import {firmWageClaimView} from './standing-firm-claims.mjs';
// Directly entitled business ledger or a person's own paid receipt.
// No employee private cash balances, health details or unrelated firms leak.
export function standingPayrollView(s,p,b){
 if(!p||s.people[p.id]!==p||p.dead||p.departed||!b||s.firms[b.id]!==b)return null;
 const r=b.payrollReceipt;
 const manager=(b.deputy===p.id||b.plan?.manager===p.id)&&p.job===b.id;
 const access=b.owner===p.id||manager;
 const rows=access?(r?.employees||[]):(r?.employees||[]).filter(x=>x.person===p.id);
 const visibleClaims=firmWageClaimView(b,access?null:p.id);
 if(!r&&!visibleClaims.length)return null;
 if(!access&&!rows.length&&!visibleClaims.length)return null;
 return {firm:b.id,week:r?.week??null,unit:r?.unit??null,access:access?'business ledger':'own receipt',...(access?{rent:r?.rent??0,paid:r?.paid??0}:{}),employees:rows.map(x=>({person:x.person,name:s.people[x.person]?.name??'Recorded resident',due:x.due,paid:x.paid,recordedWorkUnits:x.recordedWorkUnits})),...(visibleClaims.length?{claims:visibleClaims}:{})};
}
