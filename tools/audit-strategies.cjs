'use strict';
// Synthetic economic regression policies; not a balance target or player guide.
const sim=require('../src/simulation/simulation.js');
const {createHash}=require('node:crypto');
const VALIDATORS=['validSave','validIdentities','validAssets','validObligations','validKnowledge','validSocialState','validAgreements','validFamily','validCast','validCohorts','validFacilities','validProjects','validTransport','validLaws'];
const STRATEGIES=['shelter-only','local-wage-and-rest'];
function summarizeTrade(records){
 const byCommodity=Object.create(null);let imports=0,exports=0;
 for(const row of records){
  if(!row||typeof row.key!=='string'||!['import','export','service-sale'].includes(row.type)||
     !Number.isSafeInteger(row.cost)||row.cost<=0||!Number.isSafeInteger(row.quantity)||row.quantity<=0)
   throw Error('Invalid external trade audit row.');
  const totals=byCommodity[row.key]??=( {imports:0,exports:0,importUnits:0,exportUnits:0} );
  if(row.type==='import'){imports+=row.cost;totals.imports+=row.cost;totals.importUnits+=row.quantity;}
  else{exports+=row.cost;totals.exports+=row.cost;totals.exportUnits+=row.quantity;}
 }
 if(!Number.isSafeInteger(imports)||!Number.isSafeInteger(exports))throw Error('Unsafe external trade totals.');
 return {imports,exports,netExternalBalance:imports-exports,byCommodity};
}
function runScenario(background,strategy,days){
 if(!Object.hasOwn(sim.backgrounds,background)||!STRATEGIES.includes(strategy)||!Number.isSafeInteger(days)||days<1||days>365)throw new Error('Invalid scenario parameters.');
 const s=sim.freshCampaign({name:'Boswick',background}),initial=sim.total(s),startCash=s.people[0].cash;
 let shifts=0,bedNights=0,shelterNights=0;
 const jobs=Object.entries(sim.actions).filter(([,a])=>Number.isSafeInteger(a.pay)&&a.pay>0&&!a.risk)
   .sort(([ka,a],[kb,b])=>b.pay-a.pay||a.energy-b.energy||ka.localeCompare(kb));
 for(let i=0;i<days;i++){
  if(strategy==='local-wage-and-rest'){
   for(let attempt=0;attempt<3;attempt++){
    const job=jobs.find(([key])=>sim.available(s,0,key));
    if(!job)break;
    if(!sim.act(s,0,job[0]))throw Error('Work action rejected after availability check.');
    shifts++;
    if(sim.total(s)!==initial)throw Error('Conservation failure after work.');
   }
  }
  const night=strategy==='local-wage-and-rest'&&sim.available(s,0,'rest')?'rest':'shelter';
  if(!sim.act(s,0,night)||s.day!==i+1)throw Error('Day failed to advance.');
  if(night==='rest')bedNights++;else shelterNights++;
  if(sim.total(s)!==initial)throw Error('Conservation failure at day '+s.day);
 }
 const invalid=VALIDATORS.filter(key=>!sim[key](s));
 if(invalid.length)throw Error('Invalid final state: '+invalid.join(', '));
 const trade=summarizeTrade(s.externalTrade??[]);
 if(trade.netExternalBalance!==(s.externalBalance??0))throw Error('External trade rows do not reconcile with external balance.');
 const raw=JSON.stringify(s);
 return {background,strategy,days:s.day,startCash,endCash:s.people[0].cash,shifts,bedNights,shelterNights,
  accountingTotal:sim.total(s),domesticMoney:sim.total(s)-(s.externalBalance??0),externalBalance:s.externalBalance??0,
  trade,distressedFirms:s.enterprises.filter(e=>e.status==='distressed'||e.status==='suspended').length,
  saveBytes:Buffer.byteLength(raw),saveSHA256:createHash('sha256').update(raw).digest('hex'),valid:true};
}
function main(args){
 const value=args.length===0?'365':args.length===1?args[0].match(/^--days=([0-9]+)$/)?.[1]:undefined;
 if(value===undefined||!Number.isSafeInteger(Number(value))||Number(value)<1||Number(value)>365){
  console.error('Usage: node tools/audit-strategies.cjs [--days=1..365]');process.exitCode=2;return;
 }
 for(const background of Object.keys(sim.backgrounds))for(const strategy of STRATEGIES)
  console.log(JSON.stringify(runScenario(background,strategy,Number(value))));
}
if(require.main===module){try{main(process.argv.slice(2));}catch(err){console.error(err.message);process.exitCode=1;}}
module.exports={runScenario,summarizeTrade};
