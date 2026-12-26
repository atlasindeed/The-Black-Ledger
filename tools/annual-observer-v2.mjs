// Read-only annual observer for exact pinned full-world runtime. Each annual
// checkpoint is a single atomically renamed directory. Retain two generations.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,existsSync,mkdirSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {startCampaign} from '../reboot/campaign-start.mjs';import {advanceWorld,census} from '../reboot/game.mjs';
import {save,load} from '../reboot/save.mjs';import {occupiesCommercialSite} from '../reboot/property-sites.mjs';
import {earnedReceipts} from '../reboot/business-judgment.mjs';import {capitalBalances} from '../reboot/ledger-accounts.mjs';
const [pin,seedArg,yearsArg,prefix='audit']=process.argv.slice(2);assert.match(pin||'',/^[a-f0-9]{40}$/);
const seed=Number(seedArg||1853),years=Number(yearsArg||100),dir=prefix+'-states';
assert.ok(Number.isSafeInteger(seed)&&Number.isSafeInteger(years)&&years>0);mkdirSync(dir,{recursive:true});
let s,year=0,rows=[],totals={ordinaryClosures:0,otherClosures:0,reopens:0,foundings:0,namedMissed:0,wages:0,receipts:0,earnedFirmReceipts:0,bakeryHouseholdReceipts:0,bakeryGenericSales:0,routeWages:0,routeHungryWeeks:0,transitRequests:0,transitApprovals:0,transitRefusals:0,processorExtra:0,unplaced:0,domesticLots:0,domesticPaid:0,aggregateFoodUnmet:0,aggregateWages:0,namedWageTransfers:0,namedWageEvidence:0,hungryAdultWeeks:0,hungryChildWeeks:0,outletDormancies:0,outletReopenings:0,outletCapital:0,extendedMeals:0,extendedPaid:0,journeys:0,journeyMeals:0,journeyPaid:0,actualShares:0,unservedSearches:0};
const hash=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const generation=()=>readdirSync(dir).filter(n=>/^\d{4}$/.test(n)).sort().reverse();
for(const g of generation()){
 try{const m=JSON.parse(readFileSync(join(dir,g,'meta.json'),'utf8'));assert.equal(m.pin,pin);assert.equal(m.seed,seed);assert.equal(m.year,Number(g));const v=load(join(dir,g,'checkpoint.json'));assert.equal(v.week,m.year*52+1);assert.equal(hash(v),m.hash);assert.deepEqual(m.rows.map(r=>r.year),Array.from({length:m.year+1},(_,i)=>i));assert.equal(census(v).money,6033006);s=v;year=m.year;totals=m.totals;rows=m.rows;break;}catch(e){console.error('Rejected checkpoint '+g+': '+e.message);}
}
if(!s){assert.equal(generation().length,0,'Existing generations invalid: never restart an audit');s=startCampaign(seed,{fullWorld:true});}
const money=census(s).money;assert.equal(money,6033006);
function flushLog(){const temp=prefix+'.jsonl.tmp';writeFileSync(temp,rows.map(x=>JSON.stringify(x)).join('\n')+'\n');renameSync(temp,prefix+'.jsonl');}
const sum=a=>a.reduce((n,x)=>n+(x||0),0);
function row(y){const c=census(s),live=p=>p&&!p.dead&&!p.departed,people=s.people.filter(live),adults=people.filter(p=>p.age>=18),children=people.filter(p=>p.age<18),couples=people.filter(p=>live(s.people[p.partner])&&p.id<p.partner),cash=adults.map(p=>p.cash).sort((a,b)=>a-b),adultTotal=sum(cash),topDecile=sum(cash.slice(-Math.ceil(cash.length/10))),capital=capitalBalances(s);return {pin,seed,year:y,week:s.week,money:c.money,population:c.population,named:c.named,liveNamed:people.length,open:c.open,firmRecords:s.firms.length,hungry:people.filter(p=>p.hungry).length,hungryAdults:adults.filter(p=>p.hungry).length,hungryChildren:children.filter(p=>p.hungry).length,adultCount:adults.length,adultCash:adultTotal,adultMedian:cash[Math.floor((cash.length-1)/2)]??0,adultTopDecileCash:topDecile,adultBottomHalfCash:sum(cash.slice(0,Math.floor(cash.length/2))),adultZeroCash:cash.filter(x=>x===0).length,localCash:capital.local,externalCash:capital.external,town:s.town.cash,government:s.government.cash,governmentSalary:s.government.paid,governmentRent:s.government.rentRevenue||0,governmentRelief:s.government.relief||0,governmentLoans:s.government.loans,region:s.region.cash,marriedCouples:couples.length,splitCouples:couples.filter(p=>p.homeWard!==s.people[p.partner].homeWard).length,children:children.length,wardCash:sum(s.wards.map(x=>x.cash)),outlets:s.industry.facilities.filter(f=>f.outlet).length,staffedOutlets:s.industry.facilities.filter(f=>f.outlet?.openForWeek===s.week&&!f.closed).length,dormantOutlets:s.industry.facilities.filter(f=>f.outlet?.dormantSince!=null).length,transitWageAutonomy:!!s.transitWageAutonomy,...totals};}
function checkpoint(){const h=hash(s),sample={...row(year),hash:h};rows.push(sample);const name=String(year).padStart(4,'0'),target=join(dir,name),temp=join(dir,name+'.tmp');rmSync(temp,{recursive:true,force:true});mkdirSync(temp);save(s,join(temp,'checkpoint.json'));assert.deepEqual(load(join(temp,'checkpoint.json')),s);assert.equal(createHash('sha256').update(readFileSync(join(temp,'checkpoint.json'))).digest('hex'),h);writeFileSync(join(temp,'meta.json'),JSON.stringify({pin,seed,year,hash:h,totals,rows}));renameSync(temp,target);flushLog();for(const old of generation().slice(2))rmSync(join(dir,old),{recursive:true,force:true});console.log(JSON.stringify(sample));}
if(!rows.length)checkpoint();else flushLog();
while(year<years){
 for(let i=0;i<52;i++){
  const n=s.events.length;advanceWorld(s,1);assert.equal(census(s).money,money);
  for(const [,,e] of s.events.slice(n)){
   if(e.kind==='closure'){const b=s.firms[e.firm];if(b&&!b.illicit&&!b.house&&!b.corporate)totals.ordinaryClosures++;else totals.otherClosures++;}
   if(e.kind==='reopening')totals.reopens++;if(e.kind==='founding')totals.foundings++;
   if(e.kind==='outlet dormancy')totals.outletDormancies++;if(e.kind==='outlet reopening'){totals.outletReopenings++;totals.outletCapital+=e.capital;}
   if(e.kind==='provision journey')totals.journeys++;if(e.kind==='provision journey meal'){totals.journeyMeals++;totals.journeyPaid+=e.paid;}
   if(e.kind==='household in-kind meal')totals.actualShares++;
   if(e.kind==='ordinary processor supply expansion')totals.processorExtra+=e.actualExtra;
   if(e.kind==='omnibus wage request'&&e.autonomous)totals.transitRequests++;
   if(e.kind==='omnibus wage decision'&&e.autonomous){if(e.status==='approved')totals.transitApprovals++;if(e.status==='refused'||e.status==='declined')totals.transitRefusals++;}
  }
  for(const b of s.firms){if(!b.closed&&!occupiesCommercialSite(s,b))totals.unplaced++;const q=b.statement;if(q?.week!==s.week)continue;totals.wages+=(q.spent.payroll||0)+(q.spent.shift||0);totals.receipts+=q.received.sales||0;totals.earnedFirmReceipts+=sum(Object.entries(q.received).filter(([k])=>earnedReceipts.has(k)).map(([,v])=>v));if(b.market==='bread'){totals.bakeryHouseholdReceipts+=q.received['household bread']||0;totals.bakeryGenericSales+=q.received.sales||0;}}
  totals.routeWages+=sum(s.transport.routes.map(r=>r.lastWages));totals.routeHungryWeeks+=s.people.filter(p=>!p.dead&&!p.departed&&p.transitJob!=null&&p.hungry).length;
  for(const p of s.people){if(!p.dead&&!p.departed&&p.hungry){if(p.age<18)totals.hungryChildWeeks++;else totals.hungryAdultWeeks++;}
   const provision=p.wardProvision;if(provision?.week===s.week&&provision.familySupport&&provision.fulfilled){totals.extendedMeals++;totals.extendedPaid+=provision.paid;}const r=p.namedWageEvidence?.find(x=>x.week===s.week);if(r){totals.namedWageEvidence+=r.paid;totals.namedWageTransfers+=r.sources.reduce((n,x)=>n+x.transfers,0);}}
  totals.namedMissed+=sum(s.wards.map(w=>w.production?.last?.unmetNamed));for(const w of s.wards){const report=w.provisionSearchPublished;if(report?.week===s.week-1)totals.unservedSearches+=report.count;const f=w.production?.last??{};totals.domesticLots+=f.domesticLots||0;totals.domesticPaid+=f.domesticReceipts||0;totals.aggregateFoodUnmet+=f.unmetAggregate||0;totals.aggregateWages+=f.aggregateWages||0;}
 }
 year++;checkpoint();
}
