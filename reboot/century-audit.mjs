// Run from a new canonical world, without any player commands.
// Optional --reload checks the actual serialized save at the halfway point.
import { start, advanceWorld, census } from './game.mjs';
import {startCampaign} from './campaign-start.mjs';
import { save, load } from './save.mjs';
import { ownWorth } from './social.mjs';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
const alive=p=>!p.dead&&!p.departed;
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const count=(s,k)=>s.events.filter(e=>e[2].kind===k).length;
function sample(s,year,founders){
  const living=s.people.filter(alive),adults=living.filter(p=>p.age>=18),children=living.filter(p=>p.age<18),names=new Set(living.map(p=>p.surname||p.name.split(' ').at(-1)));
  const wealth=adults.map(p=>({id:p.id,name:p.name,worth:ownWorth(s,p)})).sort((a,b)=>b.worth-a.worth||a.id-b.id);
  const familyAlive=founders.map(f=>{const seen=new Set([f.id]),todo=[f.id];while(todo.length){const p=s.people[todo.pop()];for(const i of p?.children||[])if(!seen.has(i)){seen.add(i);todo.push(i);}}return {name:f.name,living:[...seen].filter(i=>alive(s.people[i])).length};});
  const c=census(s);
  return {year,hash:digest(s),population:c.population,named:living.length,detailed:c.detailed,adults:adults.length,children:children.length,married:living.filter(p=>p.partner!=null&&alive(s.people[p.partner])).length/2,namedJobs:c.named,aggregateJobs:c.aggregate,liveSurnames:names.size,
    births:count(s,'birth'),deaths:s.people.filter(p=>p.dead>0).length,estateDeaths:count(s,'estate'),marriages:count(s,'marriage'),migrationRemaining:s.migrationPool?.length,
    openBusinesses:c.open,businesses:s.firms.length,reopenings:count(s,'reopening'),foundings:count(s,'founding'),exits:count(s,'business exit'),closures:Object.fromEntries(['no receipts','penalty loss','operating deficit','working capital depleted'].map(reason=>[reason,s.events.filter(e=>e[2].kind==='closure'&&e[2].reason===reason).length])),wardJobs:living.filter(p=>p.wardJob).length,wardPay:sum(s.wards.map(w=>w.production?.namedWages||0)),wardFoodPurchases:sum(s.wards.map(w=>w.production?.namedFood||0)),firms:s.firms.map(f=>({id:f.id,name:f.name,owner:s.people[f.owner]?.name,closed:!!f.closed,cash:f.cash})),
    ...(s.criminalMarkets?{criminal:{
      operating:s.firms.filter(b=>b.illicit&&!b.closed).length,
      belowRent:s.firms.filter(b=>b.illicit&&b.cash<b.rent).length,
      activeGroups:s.orgs.filter(g=>g?.active).length,groupsFormed:s.orgs.filter(Boolean).length,
      convictions:count(s,'conviction'),enterpriseFines:count(s,'fine'),
      customers:living.filter(p=>p.lastControlledWeek===s.week).length,
      dependentResidents:living.filter(p=>Object.values(p.consumption||{}).some(u=>u.dependency)).length,
      wagersAndBookings:count(s,'street service'),propertyLosses:s.stolenLots?.length||0,fences:count(s,'fence'),recoveries:count(s,'reclaim')
    }}:{}),
    money:c.money,town:s.town.cash,region:s.region.cash,adultCash:sum(adults.map(p=>p.cash)),topFiveWorth:sum(wealth.slice(0,5).map(p=>p.worth)),adultWorth:sum(wealth.map(p=>p.worth)),wealthiest:wealth.slice(0,5),founderLineages:familyAlive,gameOver:s.gameOver??null};
}
const full=process.argv.includes('--full-world');
let s=startCampaign(1851,{fullWorld:full});
const years=100,founders=s.people.filter(p=>alive(p)&&p.age>=45&&!p.parents.some(i=>alive(s.people[i]))).map(p=>({id:p.id,name:p.name}));
const snapshots=[sample(s,0,founders)],money=census(s).money;
const dir=mkdtempSync(join(tmpdir(),'century-'));
try{
 for(let year=1;year<=years;year++){
   advanceWorld(s,52);
   if(census(s).money!==money)throw Error('Money changed at year '+year);
   if(year===50&&process.argv.includes('--reload')){const file=join(dir,'checkpoint.json');save(s,file);const before=digest(s);s=load(file);if(digest(s)!==before)throw Error('Reload changed saved world');}
   if(full&&year%5===0)console.error("Year",year,census(s).money);
   snapshots.push(sample(s,year,founders));
 }
 console.log(JSON.stringify({seed:1851,years,elapsedBlocks:s.clock.elapsed,snapshots}));
}finally{rmSync(dir,{recursive:true,force:true});}
