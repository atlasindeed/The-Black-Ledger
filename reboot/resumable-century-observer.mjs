// Read-only observation of a pinned simulation; no actions, grants or outcome changes.
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {startPrototype,startIntegratedExperimental} from './prototype-profile.mjs';
import {campaignSeed} from './campaign-arguments.mjs';
import {selectCampaignExperiments} from './campaign-experiments.mjs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {ledgerAccounts} from './ledger-accounts.mjs';
import {employmentConflicts} from './employment.mjs';
import {verifyMakerProvenance} from './maker-provenance.mjs';
import {verifyOrdinaryExternal} from './ordinary-external.mjs';
import {advanceWorld,census} from './game.mjs';
import {verifyPossessions,ownedPossessions} from './possessions.mjs';
import {verifySavings} from './savings.mjs';
import {verifyMunicipalTenure} from './municipal-tenure.mjs';
import {verifyWardHouseholdWallets} from './ward-household-wallet.mjs';
import {save,load} from './save.mjs';
import {ownWorth} from './social.mjs';
import {keyOf} from './commerce.mjs';
import {mkdtempSync,rmSync,appendFileSync,readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const rawArgs=process.argv.slice(2),args=[],experimentNames=[];
for(let i=0;i<rawArgs.length;i++){if(rawArgs[i]==='--experiment')experimentNames.push(rawArgs[++i]);else args.push(rawArgs[i]);}
const experiments=selectCampaignExperiments(experimentNames),checkpointIndex=args.indexOf('--checkpoint-dir');
let checkpointDir=null;
if(checkpointIndex>=0){
 assert(checkpointIndex===args.length-2&&args[checkpointIndex+1]&&!args[checkpointIndex+1].startsWith('--'),'--checkpoint-dir must be followed by a directory');
 checkpointDir=args[checkpointIndex+1];args.splice(checkpointIndex,2);
}
assert(args.length<=7,'Usage: node reboot/resumable-century-observer.mjs POLICY YEARS SEED EVENTS [RESUME_SAVE RESUME_LOG RESUME_EVENTS] [--checkpoint-dir DIR] [--experiment NAME ...]');
const [policy='full', y='100',seed='1851',eventFile='events.jsonl',resumeSave,resumeLog,resumeEvents]=args;
assert(!existsSync(eventFile),'Choose a new event output file for each run');
assert(['full','ordinary','prototype','experimental'].includes(policy),'Choose full, ordinary, prototype or experimental');
assert(!experiments.length||policy==='experimental','Experiments select the experimental campaign only');
const years=Number(y),seedNumber=campaignSeed(seed);assert(Number.isSafeInteger(years)&&years>0&&years<=200);
assert((resumeSave&&resumeLog&&resumeEvents)||(!resumeSave&&!resumeLog&&!resumeEvents),'Resume requires all three matching saved artifacts');
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const runtimeDir=fileURLToPath(new URL('.',import.meta.url));
function runtimeFingerprint(){
 const digest=createHash('sha256');
 function visit(dir,prefix=''){
  for(const entry of readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const name=prefix+entry.name;
   if(entry.isDirectory()&&entry.name==='vendor')visit(join(dir,entry.name),name+'/');
   else if(entry.isFile()&&/\.(mjs|json)$/.test(entry.name)&&!entry.name.endsWith('.test.mjs')){
    digest.update(name).update('\0').update(readFileSync(join(dir,entry.name))).update('\0');
   }
  }
 }
 visit(runtimeDir);return digest.digest('hex');
}
const sourceHash=runtimeFingerprint();
const open=()=>policy==='prototype'?startPrototype(seedNumber):policy==='experimental'?startIntegratedExperimental(seedNumber,experiments):startCampaign(seedNumber,{fullWorld:policy==='full'});
let s=resumeSave?load(resumeSave):open();const money=census(s).money;
assert.ok(Number.isSafeInteger(s.seed)&&s.seed>=0);
assert.equal(!!s.criminalMarkets,policy!=='ordinary');
assert.deepEqual(s.experimentalAddons??[],experiments,'Resume requires the same experiment selection');
if(policy==='prototype'||policy==='experimental')assert.ok(s.workshops&&s.ordinaryExternal&&s.ordinaryProprietorChoice);
if(policy==='experimental')assert.ok(s.chronologicalCommutes&&s.aggregateEmploymentReporting&&s.industrialEarnedExit);
if(checkpointDir)mkdirSync(checkpointDir,{recursive:true});
const dir=mkdtempSync(join(tmpdir(),'blackwater-century-'));
const checkpointPath=year=>join(checkpointDir||dir,checkpointDir?policy+'-'+seedNumber+'-year-'+String(year).padStart(3,'0')+'.save':'save');
const checkFreeCheckpoints=first=>{if(checkpointDir)for(let year=first;year<=years;year++)assert(!existsSync(checkpointPath(year)),'Checkpoint already exists: '+checkpointPath(year));};
const checkpoint=year=>{const file=checkpointPath(year);if(checkpointDir)assert(!existsSync(file),'Checkpoint already exists');save(s,file);return file;};
function verifyState(){
 const accounts=ledgerAccounts(s).map(a=>a.account);
 assert.equal(accounts.length,new Set(accounts).size);
 assert.ok(accounts.every(a=>Number.isSafeInteger(a.cash)&&a.cash>=0));
 assert.equal(census(s).money,money);
 assert.deepEqual(employmentConflicts(s),[]);
 assert.ok(verifyPossessions(s)&&verifySavings(s)&&verifyMakerProvenance(s));
 if(s.ordinaryExternal)assert.ok(verifyOrdinaryExternal(s));
 if(s.municipalTenure)assert.ok(verifyMunicipalTenure(s));
 if(s.wardHouseholds)assert.ok(verifyWardHouseholdWallets(s));
}
const count=(o,k,n=1)=>o[k]=(o[k]||0)+n;
let totals={closures:0,reopens:0,voluntary:0,automatic:0,reopenedWithin52:0,closedWithin52:0,foundings:0,reasons:{},wages:0,receipts:0};
let lastClose={},lastReopen={},reopenByFirm={},reopenByActor={},closureScreen={},annual={};
let observed={fromYear:1,hungryPersonWeeks:0,unfulfilledNamedPersonWeeks:0,namedIndustrialPaidPersonWeeks:0};
function funds(){return {people:s.people.reduce((n,p)=>n+p.cash,0),town:s.town.cash,local:s.government.cash,region:s.region.cash,federal:s.federal.cash,wards:s.wards.reduce((n,p)=>n+p.cash,0),firms:s.firms.reduce((n,p)=>n+p.cash,0),savings:s.bank.savings?.cash??0};}
function summary(year,nextHash=null){
 const c=census(s);const living=s.people.filter(p=>!p.dead&&!p.departed);let worth=living.filter(p=>p.age>=18).map(p=>ownWorth(s,p)).sort((a,b)=>a-b);
 console.log(JSON.stringify({policy,seed:seedNumber,year,week:s.week,...(experiments.length?{experiments}:{}),sourceHash,stateHash:hash(s),nextHash,observed,...c,hungry:living.filter(p=>p.hungry).length,living:living.length,worth:[0,.5,.9,1].map(q=>worth[Math.floor(q*(worth.length-1))]),cash:funds(),totalFirms:s.firms.length,...totals,closureScreen,topRepeatedSites:Object.entries(reopenByFirm).sort((a,b)=>b[1]-a[1]).slice(0,5),topRepeatedInvestors:Object.entries(reopenByActor).sort((a,b)=>b[1]-a[1]).slice(0,5),annual}));
 annual={};
}
let startYear=1;
if(resumeSave){
 assert(resumeLog&&resumeEvents);
 assert(!existsSync(eventFile),"choose a new output events file");
 const history=readFileSync(resumeLog,'utf8').trim().split('\n').filter(x=>x.startsWith('{')).map(JSON.parse);
 const state=history.at(-1);assert.equal(state.week,s.week);assert.equal(state.money,money);
 assert.equal(state.policy,policy);assert.equal(state.seed,seedNumber);assert.deepEqual(state.experiments??[],experiments);assert.equal(s.week,state.year*52+1);assert(years>state.year);
 if(state.sourceHash)assert.equal(state.sourceHash,sourceHash,'Resume requires exact observed runtime fingerprint');
 if(state.stateHash)assert.equal(hash(s),state.stateHash,'Resume save does not match logged state hash');
 observed=state.observed?structuredClone(state.observed):{fromYear:state.year+1,hungryPersonWeeks:0,unfulfilledNamedPersonWeeks:0,namedIndustrialPaidPersonWeeks:0};
 for(const k of Object.keys(totals))totals[k]=state[k];
 closureScreen=state.closureScreen;
 const events=readFileSync(resumeEvents,'utf8').trim().split('\n').filter(Boolean).map(JSON.parse);
 for(const row of events){
  assert(row.week<=state.week);
  if(row.kind==='closure')lastClose[row.firm]=row.week;
  else if(row.kind==='reopening'){lastReopen[row.firm]=row.week;count(reopenByFirm,row.firm);if(row.actor!=null)count(reopenByActor,row.actor);}
 }
 assert.equal(events.filter(r=>r.kind==='closure').length,totals.closures);
 assert.equal(events.filter(r=>r.kind==='reopening').length,totals.reopens);
 startYear=state.year+1;checkFreeCheckpoints(startYear);
 writeFileSync(eventFile,events.length?events.map(JSON.stringify).join('\n')+'\n':'',{flag:'wx'});
 for(const row of history)console.log(JSON.stringify(row));
}
try{
 if(!resumeSave){checkFreeCheckpoints(0);verifyState();writeFileSync(eventFile,'',{flag:'wx'});if(checkpointDir)checkpoint(0);summary(0);}
 for(let year=startYear;year<=years;year++){
  for(let w=0;w<52;w++){
   let i=s.events.length;advanceWorld(s,1);assert.equal(census(s).money,money);
   const living=s.people.filter(p=>!p.dead&&!p.departed);
   observed.hungryPersonWeeks+=living.filter(p=>p.hungry).length;
   observed.unfulfilledNamedPersonWeeks+=living.filter(p=>p.wardProvision?.week===s.week&&!p.wardProvision.fulfilled).length;
   observed.namedIndustrialPaidPersonWeeks+=living.filter(p=>p.lastLawfulPay?.week===s.week&&p.lastLawfulPay.amount>0).length;
   for(const b of s.firms){let st=b.statement;assert.equal(st.week,s.week);assert.equal(st.opening+Object.values(st.received).reduce((n,x)=>n+x,0)-Object.values(st.spent).reduce((n,x)=>n+x,0),st.closing);let wages=(st.spent.payroll||0)+(st.spent.shift||0);totals.wages+=wages;totals.receipts+=st.received.sales||0;count(annual,'wages',wages);count(annual,'salesReceipts',st.received.sales||0);}
   const records=[];
   for(const [week,,e] of s.events.slice(i)){
    if(e.kind==='founding'){totals.foundings++;count(annual,'foundings');}
    if(e.kind!=='closure'&&e.kind!=='reopening')continue;
    let b=s.firms[e.firm],p=s.people[e.actors?.[0]??b.owner],st=b.statement;
    let row={week,kind:e.kind,firm:b.id,market:b.market,actor:p?.id,owner:b.owner,ownerCashEnd:s.people[b.owner]?.cash,firmCashEnd:b.cash,stockEnd:b.stock[b.market]||0,remainingDemandEnd:s.demand[keyOf(b)]??null,paidLabor:(st?.spent?.payroll||0)+(st?.spent?.shift||0),receipts:e.receipts??null,expenses:e.expenses??null,reason:e.reason??null,voluntary:!!e.voluntary,cost:e.cost??null};
    if(e.kind==='closure'){
     totals.closures++;count(totals.reasons,e.reason);count(annual,'closures');count(annual,'close:'+e.reason);if(lastReopen[b.id]!=null){row.sinceReopen=week-lastReopen[b.id];if(row.sinceReopen<=52)totals.closedWithin52++;}
     lastClose[b.id]=week;
     if(e.reason==='no receipts')count(closureScreen,[(row.stockEnd>0?'stock':'empty'),(row.paidLabor>0?'paid':'unpaid'),(row.remainingDemandEnd>0?'remaining demand':'no/unknown demand')].join(' / '));
    }else{
     totals.reopens++;count(annual,'reopens');if(e.voluntary){totals.voluntary++;count(annual,'voluntary');}else{totals.automatic++;count(annual,'automatic');}
     count(reopenByFirm,b.id);if(p)count(reopenByActor,p.id);
     if(lastClose[b.id]!=null){row.sinceClose=week-lastClose[b.id];if(row.sinceClose<=52)totals.reopenedWithin52++;}
     lastReopen[b.id]=week;
    }
    records.push(row);
   }
   if(records.length)appendFileSync(eventFile,records.map(r=>JSON.stringify(r)).join('\n')+'\n');
  }
  verifyState();
  let nextHash=null;
  if(checkpointDir||year%25===0||year===years){const f=checkpoint(year);let t=load(f);assert.deepEqual(t,s);advanceWorld(s,1);advanceWorld(t,1);assert.deepEqual(t,s);nextHash=hash(t);t=null;s=load(f);verifyState();}
  summary(year,nextHash);
 }
 console.log('PASS '+policy+' '+years+'-year ledger and exact checkpoint reload; outcomes not economic success criteria.');
}finally{rmSync(dir,{recursive:true,force:true});}
