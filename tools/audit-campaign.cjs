'use strict';
// Reproducible, read-only economic endurance diagnostic for the seeded campaign.
const {performance}=require('node:perf_hooks');
const {createHash}=require('node:crypto');
const sim=require('../src/simulation/simulation.js');
const {freshCampaign,act,total,activeCast,backgroundCast}=sim;
const validators=['validSave','validIdentities','validAssets','validObligations','validKnowledge','validSocialState','validAgreements','validFamily','validCast','validCohorts','validFacilities','validProjects','validTransport','validLaws'];

function main(args){
 const value=args.length===0?'365':args.length===1?args[0].match(/^--days=([0-9]+)$/)?.[1]:undefined;
 if(value===undefined||!Number.isSafeInteger(Number(value))||Number(value)<1||Number(value)>3650){
  console.error('Usage: node tools/audit-campaign.cjs [--days=1..3650]');
  process.exitCode=2;return;
 }
 const days=Number(value),s=freshCampaign(),initial=total(s),started=performance.now();
 const metrics=()=>{
  const raw=JSON.stringify(s);
  const invalid=validators.filter(name=>!sim[name](s));
  return {
   day:s.day,elapsedMs:Math.round(performance.now()-started),accountingTotal:total(s),
   domesticMoney:total(s)-(s.externalBalance??0),externalBalance:s.externalBalance??0,
   activePeople:activeCast(s).length,backgroundPeople:backgroundCast(s).length,
   aggregatePopulation:(s.cohorts??[]).reduce((n,c)=>n+c.population,0),
   paidWorkers:(s.staffing??[]).reduce((n,x)=>n+x.paidWorkers,0),
   firms:s.enterprises.length,distressedFirms:s.enterprises.filter(e=>e.status==='distressed'||e.status==='suspended').length,
   ledgerRows:s.ledger.length,eventRows:s.events.length,saveBytes:Buffer.byteLength(raw),
   saveSHA256:createHash('sha256').update(raw).digest('hex'),valid:invalid.length===0,invalid
  };
 };
 const report=()=>{
  const m=metrics();console.log(JSON.stringify(m));
  if(!m.valid||m.accountingTotal!==initial)throw Error('Invalid checkpoint at day '+m.day);
 };
 report();
 for(let i=1;i<=days;i++){
  if(!act(s,0,'shelter'))throw Error('Cannot advance seeded fixture at day '+s.day);
  if(total(s)!==initial)throw Error('Accounting conservation failed at day '+s.day);
  if(i%365===0||i===days)report();
 }
 // Conservation is necessary, not proof of healthy circulation or regional budgets.
}
try{main(process.argv.slice(2));}catch(err){console.error(err.message);process.exitCode=1;}
