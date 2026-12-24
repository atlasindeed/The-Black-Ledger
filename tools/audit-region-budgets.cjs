'use strict';
// This replays OBSERVED trade requests against hypothetical finite regional purses.
// It does not feed rejected requests back into the city economy, so it is NOT a balance forecast.
const sim=require('../src/simulation/simulation.js'),{planRegionalTrade}=require('../src/simulation/regional-budget-plan.js');
function projectTradeBudget({days,openingPerRegion}){
 if(!Number.isSafeInteger(days)||days<1||days>365||!Number.isSafeInteger(openingPerRegion)||openingPerRegion<0)
  throw new Error('Invalid projection parameters.');
 const s=sim.freshCampaign(),ids=sim.regionalTradeOffers(s).map(r=>r.region);
 if(!Number.isSafeInteger(ids.length*openingPerRegion))throw Error('Unsafe opening funding.');
 let balances=Object.fromEntries(ids.map(id=>[id,openingPerRegion]));
 let imports=0,exports=0,requestedImports=0,requestedExports=0,unfilledImports=0,unfilledExports=0,offset=0;
 const starting=ids.length*openingPerRegion;
 for(let day=1;day<=days;day++){
  if(!sim.act(s,0,'shelter'))throw Error('Baseline fixture did not advance.');
  let offers=sim.regionalTradeOffers(s);
  const rows=s.externalTrade??[];
  for(;offset<rows.length;offset++){
   const row=rows[offset];
   if(!row||row.day!==s.day||!Number.isSafeInteger(row.quantity)||row.quantity<1||
      !Number.isSafeInteger(row.cost)||row.cost<1||row.cost%row.quantity!==0||
      !['import','export','service-sale'].includes(row.type))throw Error('Unsupported historical row.');
   const direction=row.type==='import'?'import':'export',price=row.cost/row.quantity;
   const plan=planRegionalTrade(offers,balances,{direction,key:row.key,quantity:row.quantity,price,buyerBudget:row.cost});
   if(!plan)throw Error('Invalid allocation plan.');
   offers=plan.offers;balances=plan.balances;
   if(direction==='import'){requestedImports+=row.cost;imports+=plan.total;unfilledImports+=plan.unfilled;}
   else{requestedExports+=row.cost;exports+=plan.total;unfilledExports+=plan.unfilled;}
  }
 }
 const ending=Object.values(balances).reduce((n,x)=>n+x,0),projectedNet=exports-imports,observedNet=requestedExports-requestedImports;
 if(![ending,imports,exports,requestedImports,requestedExports,projectedNet,observedNet].every(Number.isSafeInteger)||
    ending!==starting-projectedNet||observedNet!==-(s.externalBalance??0)||Object.values(balances).some(n=>n<0))
  throw Error('Projection accounting failed.');
 return {kind:'historical-request-replay-not-simulation',days,openingPerRegion,starting,ending,balances,
  requestedImports,requestedExports,imports,exports,unfilledImports,unfilledExports,projectedNet,observedNet};
}
function main(args){
 let days=365,openingPerRegion=null,seen=new Set();
 for(const arg of args){
  const m=arg.match(/^--(days|opening-per-region)=([0-9]+)$/);
  if(!m||seen.has(m[1]))throw Error('Usage: node tools/audit-region-budgets.cjs --opening-per-region=INTEGER [--days=1..365]');
  seen.add(m[1]);
  if(m[1]==='days')days=Number(m[2]);else openingPerRegion=Number(m[2]);
 }
 if(openingPerRegion===null)throw Error('Supply explicit hypothetical opening-per-region funding; no default is assumed.');
 console.log(JSON.stringify(projectTradeBudget({days,openingPerRegion}),null,2));
}
if(require.main===module){try{main(process.argv.slice(2));}catch(err){console.error(err.message);process.exitCode=1;}}
module.exports={projectTradeBudget};
