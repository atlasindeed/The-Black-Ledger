// Combined personal debt contains a bank component and court balances. All
// ordinary payers settle those same components in the same order.
import {pay} from './market.mjs';
import {event} from './actor-records.mjs';
import {recordCourtPayment} from './justice.mjs';

export function reconcileBankDebt(s,p){
 const prior=p.bankDebt||0,total=p.debt||0,bank=Math.min(prior,total);
 if(prior!==bank){
  // Old saves can contain a bank component larger than total outstanding
  // debt after an incorrectly routed sponsored payment. Keep the recorded
  // total; do not recreate an already-written-off obligation or cash.
  p.bankDebt=bank;
  event(s,p.name+' reconciled a legacy debt balance','debt reconciliation',[p.id],{previousBankDebt:prior,bankDebt:bank,totalDebt:total});
 }
 return bank;
}

export function settleCombinedDebt(s,debtor,payer,limit,{payerType='person'}={}){
 const bankBefore=reconcileBankDebt(s,debtor),totalBefore=debtor.debt||0;
 const paid=Math.min(totalBefore,payer.cash,limit);
 const bankPaid=Math.min(paid,bankBefore),courtPaid=paid-bankPaid;
 if(bankPaid){
  pay(payer,s.bank,bankPaid,'bank debt payment');
  debtor.bankDebt=bankBefore-bankPaid;
 }
 if(courtPaid){
  pay(payer,s.court,courtPaid,'court debt payment');
  recordCourtPayment(s,debtor,payer,courtPaid,totalBefore-bankBefore,payerType);
 }
 if(paid)debtor.debt=totalBefore-paid;
 return {paid,bankPaid,courtPaid};
}
