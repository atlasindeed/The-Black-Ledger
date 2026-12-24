/* Funded profile only: clearing pools purchase actual domestic output before
   residual cash returns to the generic payroll pool. No recurring grants. */
(function(root){
  'use strict';
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const portion=(n,p)=>Math.floor(n/100)*p+Math.floor((n%100)*p/100);
  // Provisional allocation of previously abstract consumer and lodging receipts.
  const preferences={market:{services:50,freight:30,tools:20},lodging:{services:100}};
  function createCommerceClearing({marketPrice}){
    function clearCommerce(s,account,budget){
      const basket=Object.hasOwn(preferences,account)?preferences[account]:null;
      if(!s.householdMarket||!basket||!nat(budget)||!nat(s.funds[account])||budget>s.funds[account]||!Array.isArray(s.ledger))return 0;
      let spent=0;
      const totals=s.commerceClearing??{spent:0,goods:{}};
      if(!nat(totals.spent)||!totals.goods||typeof totals.goods!=='object'||Array.isArray(totals.goods))return 0;
      for(const [key,share] of Object.entries(basket)){
        const price=marketPrice(s,key);
        if(!nat(price)||!price)continue;
        let remaining=portion(budget,share);
        // Rotate amongst producers rather than guarantee the first supplier the market.
        const producers=s.enterprises.filter(b=>nat(b.inventory?.[key])&&b.inventory[key]>0&&b.account!==account);
        if(!producers.length)continue;
        const start=s.day%producers.length;
        for(let i=0;i<producers.length;i++){
          const b=producers[(start+i)%producers.length],cash=s.funds[b.account],sales=b.sales??0;
          if(!nat(cash)||!nat(sales))continue;
          const q=Math.min(b.inventory[key],Math.floor(remaining/price)),cost=q*price;
          const prior=totals.goods[key]??0;
          if(!q||![cost,cash+cost,sales+cost,totals.spent+cost,prior+q].every(nat))continue;
          s.funds[account]-=cost;s.funds[b.account]+=cost;b.inventory[key]-=q;b.sales=sales+cost;
          totals.goods[key]=prior+q;totals.spent+=cost;spent+=cost;remaining-=cost;
          s.ledger.push({day:s.day,person:'City commerce purchase: '+key,account:b.account,amount:-cost});
        }
      }
      if(spent)s.commerceClearing=totals;
      return spent;
    }
    function validCommerceClearing(s){
      const c=s.commerceClearing;
      return c===undefined||!!(s.householdMarket&&c&&nat(c.spent)&&c.goods&&typeof c.goods==='object'&&!Array.isArray(c.goods)&&
        Object.keys(c.goods).every(k=>['tools','freight','services'].includes(k)&&nat(c.goods[k])));
    }
    return {clearCommerce,validCommerceClearing};
  }
  const api={createCommerceClearing};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BlackLedgerCommerceClearing=api;
})(typeof globalThis!=='undefined'?globalThis:this);
