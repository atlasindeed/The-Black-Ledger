// Evidence only: actual earned but unpaid public wages are obligations, not
// another cash account, a new payment, an automatic loan, or an estate rule.
// Start at the next actual settlement in an older save, never reconstruct its
// missing historical liabilities. Keep all outstanding dated claims.
export function recordPublicSalaryLiability(s,receipt){
 const g=s.government,previous=g.publicSalaryLiability;
 if(previous&&receipt.week<=previous.lastWeek)return previous;
 const rows=receipt.employees.map(r=>{
  const earned=Math.floor(r.due*r.attendance);
  if(!Number.isSafeInteger(earned)||!Number.isSafeInteger(r.paid)||earned<0||r.paid<0||r.paid>earned)throw Error('Invalid public salary settlement');
  return {week:receipt.week,person:r.person,role:r.role,earned,paid:r.paid,outstanding:earned-r.paid};
 });
 const earned=rows.reduce((n,r)=>n+r.earned,0),paid=rows.reduce((n,r)=>n+r.paid,0),outstanding=earned-paid;
 if(paid!==receipt.total)throw Error('Public salary obligation does not reconcile to paid payroll');
 const l=previous??{firstWeek:receipt.week,lastWeek:receipt.week-1,periods:0,earned:0,paid:0,outstanding:0,claims:[]};
 l.lastWeek=receipt.week;l.periods++;l.earned+=earned;l.paid+=paid;l.outstanding+=outstanding;
 l.last={week:receipt.week,earned,paid,outstanding};
 l.claims.push(...rows.filter(r=>r.outstanding>0));
 if(l.earned!==l.paid+l.outstanding||l.outstanding!==l.claims.reduce((n,r)=>n+r.outstanding,0))throw Error('Public salary liability evidence does not reconcile');
 g.publicSalaryLiability=l;return l;
}
// Own receipts only. A title change, dismissal or death does not erase
// previously recorded earned claims or imply who may inherit them.
export function ownPublicSalaryClaims(s,p){
 if(!p||s.people?.[p.id]!==p)return [];
 return (s.government?.publicSalaryLiability?.claims??[]).filter(r=>r.person===p.id).map(r=>({...r}));
}
