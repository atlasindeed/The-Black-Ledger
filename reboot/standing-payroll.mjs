import {recordStandingFirmClaims} from './standing-firm-claims.mjs';
import {linkLessonPayroll} from './staffed-education.mjs';
import {payNamedWage} from './named-income.mjs';
// Shared settlement for existing standing commercial appointments. No new wage,
// eligibility, or absence policy is implied. The receipt records named actual
// transfers and the detailed clock's recorded work-unit evidence.
import {pay,payroll} from './market.mjs';
import {clockUnits} from './action-time.mjs';
export function settleStandingPayroll(s,b,crew){
 const {wage,rent}=payroll(b,crew),opening=b.cash;
 pay(b,s.town,rent,'rent');
 const employees=[];
 for(const p of crew){
  const due=b.rate+4*p.rank,amount=wage.get(p.id),workerOpening=p.cash;
  const scheduled=s.clock?Math.round((p.schedule?.work?.[b.id]||0)*16):null;
  const paid=payNamedWage(s,b,p,amount,'payroll','standing firm',b.id);
  employees.push({person:p.id,due,paid,workerOpening,workerClosing:p.cash,recordedWorkUnits:scheduled,sick:!!p.sick});
 }
 b.payrollReceipt={week:s.week,unit:s.clock?clockUnits(s):null,firm:b.id,opening,rent,employees,paid:employees.reduce((sum,x)=>sum+x.paid,0),closing:b.cash};
 recordStandingFirmClaims(s,b,b.payrollReceipt);
 linkLessonPayroll(b,b.payrollReceipt);
 return {wage,rent};
}
