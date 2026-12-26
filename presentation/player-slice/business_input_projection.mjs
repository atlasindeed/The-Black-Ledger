import {businessInputView} from '../../reboot/local-business-input.mjs';
import {fundedBusinessBuyer} from '../../reboot/industry.mjs';
// Only acquired quotes. Own workplace resources constrain attempted purchases;
// no live supplier stock is read or used to enable these controls.
export function businessInputProjection(s,p){
 if(!(s.industry?.chains||[]).some(c=>c.businessInput))return null;
 const rows=businessInputView(s,p).map(x=>{
  const b=s.firms[x.buyer],space=Math.max(0,b.capacity-Object.values(b.stock).reduce((n,v)=>n+v,0)-(b.freight||[]).reduce((n,v)=>n+v.qty,0));
  return {buyer:x.buyer,name:x.name,canInspect:x.canInspect,current:x.current,
   observed:x.current&&x.observed?{week:x.observed.week,unit:x.observed.unit,offers:x.observed.offers.map(o=>({supplier:o.supplier,name:o.name,item:o.item,price:o.price,quantity:o.quantity,maxAttempt:x.canInspect&&fundedBusinessBuyer(s,b)?Math.max(0,Math.min(o.quantity,space,Math.floor(b.cash/o.price))):0}))}:null};
 });
 const r=p.lastBusinessInput;
 // Actor's own completed purchase receipt only; no private supplier ledger.
 const receipt=r?.observation?.observer===p.id?{buyer:r.buyer,supplier:r.supplier,item:r.item,quantity:r.quantity,price:r.price,paid:r.paid,week:r.week,unit:r.unit,units:r.units}:null;
 return {rows,receipt};
}
