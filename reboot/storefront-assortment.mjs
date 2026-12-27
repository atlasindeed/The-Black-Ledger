// Shared assortment selection for finite, accountable retail shelves.
// A previously sold unit is evidence of a customer, not a future order.
// A newly empty line gets one trial unit; further stock needs observed sales.
export function assortmentScore({onHand=0,onOrder=0,sold=0,margin=0}){
 const held=onHand+onOrder;
 if(margin<=0)return -Infinity;
 return (Math.max(1,sold)-held)*margin/(held+1);
}
export function chooseAssortmentOffer(offers,stock,ordered,sales,terms){
 const ranked=offers.map((offer,index)=>{
  const t=terms(offer),item=offer.item;
  return {offer,index,score:assortmentScore({onHand:stock[item]||0,onOrder:ordered[item]||0,sold:sales[item]||0,margin:t.margin}),cost:t.cost};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.cost-b.cost||a.index-b.index);
 return ranked[0]?.offer??null;
}
// Cumulative fulfilled counter records become rolling weekly observations,
// including zero-sale periods. The ledger stays on the same establishment.
export function recordAssortmentPeriod(book,week,byProduct){
 const a=book.assortment??={lastWeek:null,observed:{},cumulative:{},purchases:{}};
 if(a.lastWeek===week)return a;
 for(const item of new Set([...Object.keys(a.cumulative),...Object.keys(byProduct)])){
  const total=byProduct[item]?.sold||0,previous=a.cumulative[item]||0;
  const delta=Math.max(0,total-previous);
  a.observed[item]=a.lastWeek==null?Math.min(delta,2):(a.observed[item]||0)*.5+delta*.5;
  a.cumulative[item]=total;
 }
 a.lastWeek=week;a.purchases={};return a;
}
