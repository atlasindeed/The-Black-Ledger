/* Experimental monthly aggregate household basket. All quantities are abstract
   commodity units, not literal daily subsistence; coefficients are provisional. */
(function(root) {
  'use strict';
  const nat=n=>Number.isSafeInteger(n)&&n>=0;
  const portion=(n,percent)=>Math.floor(n/100)*percent+Math.floor((n%100)*percent/100);
  // Budget shares prioritize essentials. Unspent money remains in the wallet.
  const basket=[
    {key:'bread',peoplePerUnit:1,share:60,local:'rookery-shops'},
    {key:'coal',peoplePerUnit:10,share:30},
    {key:'tea',peoplePerUnit:20,share:10}
  ];
  function createHouseholdMarket({marketPrice,settleRegionalHouseholdImport}) {
    function configureHouseholdMarket(s) {
      if(s.day!==0||!s.regionalFunding||s.householdMarket!==undefined||!s.cohorts?.length)return false;
      s.householdMarket={version:1,lastDay:null,districts:[]};
      return true;
    }
    const due=s=>!!s.householdMarket&&s.day>0&&s.day%30===0&&s.householdMarket.lastDay!==s.day;
    function demandLines(s,c) {
      const cash=s.funds['households:'+c.district],budget=Math.min(cash,portion(c.income,80));
      return basket.map(g=>{
        const price=marketPrice(s,g.key),demand=Math.ceil(c.population/g.peoplePerUnit),
          allocation=portion(budget,g.share);
        return {...g,demand,price,allocation,affordable:Math.min(demand,Math.floor(allocation/price))};
      });
    }
    function householdDemand(s) {
      const demand={};
      if(due(s))for(const c of s.cohorts)for(const g of demandLines(s,c))demand[g.key]=(demand[g.key]??0)+g.affordable;
      return demand;
    }
    function buyLocal(s,district,g) {
      const business=s.enterprises.find(b=>b.id===g.local),account='households:'+district;
      if(!business?.inventory||!nat(s.funds[account])||!nat(s.funds[business.account])||!nat(business.inventory?.[g.key]??0)||!nat(business.sales??0))return null;
      const filled=Math.min(g.affordable,business.inventory[g.key]??0,Math.floor(s.funds[account]/g.price));
      const total=filled*g.price;
      if(!filled||!nat(total)||!nat(s.funds[business.account]+total)||!nat((business.sales??0)+total))return null;
      s.funds[account]-=total;s.funds[business.account]+=total;
      business.inventory[g.key]-=filled;business.sales=(business.sales??0)+total;
      return {filled,total};
    }
    function settleHouseholdMarket(s) {
      if(!due(s))return false;
      const rows=[];
      // Rotate the first district monthly so a fixed order doesn't monopolize scarce stock.
      const count=s.cohorts.length,start=Math.floor(s.day/30)%count;
      for(let i=0;i<count;i++){
        const c=s.cohorts[(i+start)%count],lines=demandLines(s,c),goods={};
        let spent=0;
        for(const g of lines){
          const result=!g.affordable?null:g.local?buyLocal(s,c.district,g):
            settleRegionalHouseholdImport(s,{district:c.district,key:g.key,quantity:g.affordable,price:g.price,budget:g.allocation});
          const purchased=result?.filled??0,cost=result?.total??0;
          goods[g.key]={demand:g.demand,affordable:g.affordable,purchased,unmet:g.demand-purchased,price:g.price,spent:cost};
          spent+=cost;
        }
        c.consumption=spent;rows.push({district:c.district,goods,spent});
      }
      s.householdMarket={version:1,lastDay:s.day,districts:rows};
      return true;
    }
    function validHouseholdMarket(s) {
      const m=s.householdMarket;
      if(m===undefined)return true;
      if(!m||m.version!==1||!s.regionalFunding||!Array.isArray(s.cohorts)||!s.cohorts.length||!Array.isArray(m.districts))return false;
      if(m.lastDay===null)return m.districts.length===0;
      if(!nat(m.lastDay)||m.lastDay===0||m.lastDay%30!==0||m.lastDay>s.day||m.districts.length!==s.cohorts.length)return false;
      const seen=new Set();
      for(const r of m.districts){
        if(!r||seen.has(r.district)||!s.cohorts.some(c=>c.district===r.district)||!r.goods||Object.keys(r.goods).length!==basket.length||!nat(r.spent))return false;
        seen.add(r.district);let sum=0;
        for(const {key} of basket){
          const g=r.goods[key];if(!g||![g.demand,g.affordable,g.purchased,g.unmet,g.price,g.spent].every(nat)||!g.price||
            g.affordable>g.demand||g.purchased>g.affordable||g.unmet!==g.demand-g.purchased||g.spent!==g.purchased*g.price)return false;
          sum+=g.spent;
        }
        if(sum!==r.spent)return false;
      }
      return true;
    }
    return {configureHouseholdMarket,householdDemand,settleHouseholdMarket,validHouseholdMarket};
  }
  const api={createHouseholdMarket};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.BlackLedgerHouseholdMarket=api;
})(typeof globalThis!=='undefined'?globalThis:this);
