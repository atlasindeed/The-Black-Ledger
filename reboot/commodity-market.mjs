// Ordinary lawful physical commodity market. Price evidence is an executed
// purchase attempt, never a forecast of persons' private intentions. Keep
// the latest closed period plus current receipts; no unbounded market log.
import {trade} from './market.mjs';
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const positive=n=>whole(n)&&n>0;
const validScope=x=>typeof x==='string'&&(x==='region'||/^ward:\d+$/.test(x));
const validItem=x=>typeof x==='string'&&x.length>0;
const key=(scope,item)=>`${scope}:${item}`;
const totals=()=>({requested:0,fundable:0,filled:0,capacityBlocked:0,cashBlocked:0,stockShortage:0,paid:0,attempts:0});
const period=week=>({week,...totals(),suppliers:{},byWard:{},orders:[]});
export function commodityQuote(s,scope,item,baseline,{minimum=1}={}){
 if(!validScope(scope)||!validItem(item)||!positive(baseline)||!positive(minimum)||baseline<minimum)throw Error('Invalid ordinary commodity quote');
 if(s.ordinaryCommodityPricing!==true)return baseline;
 const m=s.commodityMarkets?.[key(scope,item)];return m?.price??baseline;
}
function market(s,scope,item,baseline,minimum){
 s.commodityMarkets??={};const id=key(scope,item);
 const m=s.commodityMarkets[id]??={scope,item,price:baseline,minimum,current:period(s.week)};
 if(m.minimum!==minimum||m.current.week!==s.week)throw Error('Ordinary commodity period or delivery obligation mismatch');
 return m;
}
function add(to,row){for(const k of Object.keys(totals()))to[k]+=row[k];}
// Actual finite offer before settlement, including only unreserved goods if
// the upstream industry defines reservations. Repeated orders at the same
// supplier do not re-count its entire stock as newly offered each time.
function supply(p,supplier,available,filled){
 const row=p.suppliers[supplier]??={offered:0,filled:0,lastRemaining:0};
 row.offered=Math.max(row.offered,row.filled+available);
 row.filled+=filled;row.lastRemaining=available-filled;
}
// Caller already validates lawful authority, workplace and real purchase
// intent; we do not create eligibility, stock, accounts, or bids. Exact
// local offers can constrain available stock/room before shared trade().
export function tradeCommodity(s,{scope,seller,buyer,item,baseline,wanted,category='goods',minimum=1,available,room,buyerWard,buyerId,supplierId,quotedPrice,ask}){
 const reference=commodityQuote(s,scope,item,baseline,{minimum}),price=ask??reference;
 if(!positive(price)||price<minimum||!whole(wanted)||!seller||!buyer||seller===buyer||!seller.stock||!buyer.stock||!whole(seller.cash)||!whole(buyer.cash)||!whole(buyer.capacity))throw Error('Invalid ordinary physical purchase');
 const sellerStock=seller.stock[item]||0,actualRoom=Math.max(0,buyer.capacity-Object.values(buyer.stock).reduce((n,x)=>n+x,0));
 available??=sellerStock;room??=actualRoom;
 if(!whole(sellerStock)||!whole(available)||available>sellerStock||!whole(room)||room>actualRoom||quotedPrice!=null&&price!==quotedPrice)throw Error('Stale or invalid ordinary offer');
 if(s.ordinaryCommodityPricing===true&&wanted>0&&(!whole(buyerWard)||!whole(buyerId)||!supplierId||typeof supplierId!=='string'))throw Error('Actual ordinary market identities required');
 const existing=s.commodityMarkets?.[key(scope,item)];if(s.ordinaryCommodityPricing===true&&wanted>0&&existing&&(existing.minimum!==minimum||existing.current.week!==s.week))throw Error('Ordinary commodity period or delivery obligation mismatch');
 const capacityEligible=Math.min(wanted,room),fundable=Math.min(capacityEligible,Math.floor(buyer.cash/price));
 const expected=Math.min(fundable,available),cashBefore=buyer.cash,buyerStockBefore=buyer.stock[item]||0;
 // Use the existing common ledger/physical transfer boundary, not new funds.
 const quantity=trade(seller,buyer,item,price,expected,category);
 if(quantity!==expected||buyer.cash!==cashBefore-price*quantity||seller.stock[item]!==sellerStock-quantity||buyer.stock[item]!==buyerStockBefore+quantity)throw Error('Commodity settlement mismatch');
 const paid=price*quantity;
 if(s.ordinaryCommodityPricing===true&&wanted>0){
  const m=market(s,scope,item,baseline,minimum),p=m.current;
  const row={week:s.week,buyer:buyerId,buyerWard,supplier:supplierId,requested:wanted,fundable,filled:quantity,capacityBlocked:wanted-capacityEligible,cashBlocked:capacityEligible-fundable,stockShortage:fundable-quantity,paid,attempts:1,price,available,room,cashBefore};
  add(p,row);add(p.byWard[buyerWard]??=totals(),row);supply(p,supplierId,available,quantity);p.orders.push(row);
 }
 return {quantity,price,paid};
}
// Price response is deliberately bounded by an integer tick and at most a
// fifth of the previous quote (one penny minimum). A real unmet funded
// quantity can raise it; only a real observed offer surplus with fulfilled
// trade can lower it. No orders or cash/room blockage alone cannot raise it.
function review(m,week){
 const p=m.current,offered=Object.values(p.suppliers).reduce((n,r)=>n+r.offered,0),unsold=Object.values(p.suppliers).reduce((n,r)=>n+r.lastRemaining,0);
 const tick=Math.max(1,Math.floor(m.price/5));let change=0,reason='insufficient observed price pressure';
 if(p.stockShortage>0&&p.stockShortage*4>=p.fundable){change=tick;reason='funded stock shortage';}
 else if(p.stockShortage===0&&p.filled>0&&unsold*4>=offered){change=-tick;reason='observed unsold offered stock';}
 const nextPrice=Math.max(m.minimum,m.price+change);
 if(!positive(nextPrice))throw Error('Commodity price overflow');
 const paidPrices=p.orders.filter(o=>o.filled>0).map(o=>o.price);
 m.last={week:p.week,price:m.price,settledPriceRange:paidPrices.length?[Math.min(...paidPrices),Math.max(...paidPrices)]:null,nextPrice,effectiveWeek:week,reason,offered,unsold,...Object.fromEntries(Object.keys(totals()).map(k=>[k,p[k]])),byWard:p.byWard,orders:p.orders};
 m.price=nextPrice;m.current=period(week);
}
export function advanceCommodityMarketPeriod(s){
 if(s.ordinaryCommodityPricing!==true)return;
 for(const m of Object.values(s.commodityMarkets||{}))if(m.current.week<s.week){
  if(m.current.week!==s.week-1)throw Error('Skipped ordinary market period');
  review(m,s.week);
 }
}
// Public notice adapter; caller must establish local observation and elapsed
// time. Never returns private wallets, named buyer orders, or live future bids.
export function commodityMarketNotice(s,scope,item,ward=null){
 if(!validScope(scope)||!validItem(item)||ward!=null&&!whole(ward))throw Error('Invalid commodity notice');
 if(s.ordinaryCommodityPricing!==true)return null;
 const m=s.commodityMarkets?.[key(scope,item)],r=m?.last;if(!r||r.week!==s.week-1)return null;
 const counts=ward==null?r:r.byWard[ward];if(!counts)return null;
 return {scope,item,week:r.week,price:r.price,nextPrice:r.nextPrice,effectiveWeek:r.effectiveWeek,...(ward==null?{offered:r.offered,unsold:r.unsold,reason:r.reason,settledPriceRange:r.settledPriceRange}:{ward}),...Object.fromEntries(['fundable','filled','stockShortage','paid'].map(k=>[k,counts[k]]))};
}
