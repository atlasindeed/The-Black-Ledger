import {budget} from './business-judgment.mjs';
import {industryTransferPrice,PROCESSOR_RAW_PER_WORKER} from './industry-production-terms.mjs';
import {industryStage} from './industry-definitions.mjs';

const saleKinds=new Set(['household consumption','household provision stock','aggregate household consumption','outlet dispatch','local business supply','forward order finished']);
const rawStock=(f,item)=>f.stock[item]||0;
// Existing paid shift and ordinary carrier terms bound every real purchase.
// A possible safety buffer requires a prior funded physical shortfall, then
// actual paid finished demand and current surplus corporate working capital.
export function inventoryReserveQuote(s,c,f,carrier,paidCapacity,required){
 const rawBefore=rawStock(f,c.raw),carrierBefore=rawStock(carrier,c.raw),cashBefore=f.cash,room=Math.max(0,f.capacity-Object.values(f.stock).reduce((n,v)=>n+v,0)),price=industryTransferPrice(industryStage(carrier)),need=Math.max(0,required-rawBefore);
 const ordinaryWanted=Math.min(paidCapacity,carrierBefore,need);
 const row={week:s.week,owner:f.owner,rawBefore,carrierBefore,cashBefore,room,price,paidCapacity,required,need,ordinaryWanted,wanted:ordinaryWanted,reserveTarget:0,reservePurchase:0};
 if(s.ordinaryInventoryReserve!==true||s.ordinaryStockAwareProcurement!==true||!c.localRetail)return row;
 const shortage=f.lastFundedRawShortage,p=s.people[f.owner];
 if(!shortage||shortage.week>=s.week||shortage.week<s.week-13||!p||p.dead||p.departed||p.age<18||f.corporate||!(f.shares?.[p.id]>50)||budget(s,p).risk<.35)return row;
 const paid=s.industry.journal.filter(r=>r.week===s.week-1&&r.chain===c.id&&r.from===f.name&&c.goods.includes(r.item)&&saleKinds.has(r.kind)&&r.amount>0).reduce((n,r)=>n+r.qty,0);
 const target=Math.min(PROCESSOR_RAW_PER_WORKER,shortage.shortfall,paid),payroll=Math.ceil(paidCapacity/PROCESSOR_RAW_PER_WORKER)*(c.wageRate??6);
 // Current work is funded first; retain an additional actual shift's wage
 // capacity before placing any uncommitted forward-looking inventory.
 if(!target||!required||carrierBefore<need||room<need||cashBefore<need*price+payroll)return row;
 const extra=Math.max(0,required+target-rawBefore-need),affordable=Math.floor((cashBefore-need*price-payroll)/price);
 const reservePurchase=Math.min(extra,affordable,Math.max(0,paidCapacity-need),Math.max(0,room-need),Math.max(0,carrierBefore-need));
 return {...row,reserveTarget:target,reservePurchase,wanted:ordinaryWanted+reservePurchase,priorShortage:shortage.week,priorPaidSales:paid,nextPayrollReserve:payroll};
}

export function recordInventoryReserve(s,c,f,quote){
 if(s.ordinaryInventoryReserve!==true||s.ordinaryStockAwareProcurement!==true||!c.localRetail)return;
 const rawAfter=rawStock(f,c.raw),purchased=Math.max(0,rawAfter-quote.rawBefore),shortfall=Math.max(0,quote.required-rawAfter);
 // Record actual funded physical shortage, never a lack of cash or storage.
 if(shortfall&&quote.carrierBefore<quote.need&&quote.cashBefore>=quote.need*quote.price&&quote.room>=quote.need)
  f.lastFundedRawShortage={week:s.week,shortfall,required:quote.required,rawBefore:quote.rawBefore,carrierBefore:quote.carrierBefore,cashBefore:quote.cashBefore,price:quote.price};
 f.lastInventoryReserve={...quote,purchased,rawAvailable:rawAfter,shortfall,actualReserve:Math.max(0,purchased-quote.need)};
}
