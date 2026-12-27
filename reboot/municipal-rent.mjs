import {municipalBudgetCharter,validMunicipalRentBudgetAuthority} from './municipal-budget-review.mjs';
// Fictional reversible municipal appropriation of an existing rent/upkeep
// stream. Firms are not charged an extra penny. Only actual rent received
// by the existing town account may be appropriated; no invented tax base.
import {pay} from './market.mjs';
import {event} from './actor-records.mjs';
const RATE_NUMERATOR=1,RATE_DENOMINATOR=4,TERM=26;
export function settleMunicipalRent(s){
 const g=s.government,p=g.rentPolicy;
 if(!s.clock||!p||s.week<p.effective||s.week>p.until)return null;
 if((p.authority||p.caseId!=null||p.approvedBy)&&!validMunicipalRentBudgetAuthority(s,p))return null;
 const received=s.town.poolLedger?.pending?.received?.rent||0;
 const amount=Math.min(s.town.cash,Math.floor(received*RATE_NUMERATOR/RATE_DENOMINATOR));
 if(amount)pay(s.town,g,amount,'municipal rent appropriation');
 g.rentRevenue=(g.rentRevenue||0)+amount;
 return g.lastRentAppropriation={week:s.week,received,amount,rateNumerator:RATE_NUMERATOR,rateDenominator:RATE_DENOMINATOR,policySince:p.since};
}
export function reviewMunicipalRent(s,reserve,treasury){
 const g=s.government;if(!s.clock||s.week%13!==0)return;
 // Optional named charter is the exclusive authority for new rent law.
 // Existing lawful legacy term may complete; no automatic renewal.
 if(municipalBudgetCharter(s)){if(g.rentPolicy&&s.week>g.rentPolicy.until)delete g.rentPolicy;return;}
 if(g.rentPolicy&&s.week<g.rentPolicy.until)return;
 const prev=g.history.at(-1);
 const low=Number.isSafeInteger(prev?.treasury)&&prev.treasury<reserve&&treasury<reserve;
 if(low){
  g.rentPolicy={kind:'municipal rent appropriation',since:s.week,effective:s.week+1,until:s.week+TERM,rateNumerator:RATE_NUMERATOR,rateDenominator:RATE_DENOMINATOR,reviewReserve:reserve};
  event(s,'Council appropriated one quarter of actual collected rent and upkeep for public services','proclamation',[],{policy:g.rentPolicy.kind,effective:g.rentPolicy.effective,until:g.rentPolicy.until});
 }else if(g.rentPolicy){
  delete g.rentPolicy;
  event(s,'Council allowed the municipal rent appropriation to expire','proclamation',[],{policy:'municipal rent appropriation',expired:true});
 }
}
