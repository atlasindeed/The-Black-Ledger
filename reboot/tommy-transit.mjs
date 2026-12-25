// Reuse the existing ordinary game campaign as the small-enterprise origin;
// the transport test continues that exact world without granted property or resets.
import { readFileSync } from 'node:fs';
import { start,act,census } from './game.mjs';
import { scheduledCommands } from './replay-timing.mjs';
import { forced } from './action-time.mjs';
import { routeQuote } from './mobility.mjs';
export function tommyTransit(seed=1851){
 const s=start(seed),p=s.people[0],money=census(s).money,commands=[],r=s.transport.routes[0];
 const run=cmd=>{act(s,cmd);commands.push(cmd);};
 let enterprise;
 for(const cmd of scheduledCommands(readFileSync(new URL('./merchant-fixture.txt',import.meta.url),'utf8').trim().split('\n'))){
   run(cmd);enterprise=s.firms.find(b=>b.owner===p.id&&b.market==='opium'&&!b.closed&&s.people.some(q=>q.job===b.id));
   if(enterprise)break;
 }
 if(!enterprise)return {s,commands,outcome:'no operating venue yet',moneyConserved:census(s).money===money};
 const enterpriseWeek=s.week;
 const preserveWorkingCapital=()=>{
   const firm=s.firms[enterprise.id];
   if(!firm.closed&&firm.owner===p.id&&firm.cash<120&&p.cash>=120-firm.cash+20){run('invest '+firm.id+' '+(120-firm.cash));return true;}
   return false;
 };

 for(let i=0;i<500&&(r.shares[p.id]||0)<75;i++){
  if(s.gameOver||!r.offered)break;
  if(forced(p)){run('sleep 2');continue;}
  if(p.sick){run('next');continue;}
  if(preserveWorkingCapital())continue;
  if(p.cash<routeQuote(r)){const b=[10,11,12,13].map(id=>s.firms[id]).find(b=>!b.closed&&b.cash>=24);if(!b){run('next');continue;}run('work '+b.id);}
  else run('transitbuy 0');
 }
 // Next diversify through the other existing route, if the public offering
 // is still available and the same character can fund it.
 const second=s.transport.routes[1];
 if(r.owner===p.id)for(let i=0;i<500&&(second.shares[p.id]||0)<75;i++){
  if(s.gameOver||!second.offered)break;
  if(forced(p)){run('sleep 2');continue;}
  if(p.sick){run('next');continue;}
  if(preserveWorkingCapital())continue;
  if(p.cash<routeQuote(second)){const b=[10,11,12,13].map(id=>s.firms[id]).find(b=>!b.closed&&b.cash>=24);if(!b){run('next');continue;}run('work '+b.id);}
  else run('transitbuy 1');
 }
 if(r.owner===p.id){preserveWorkingCapital();run('wait 1');preserveWorkingCapital();run('wait 1');}
 return {s,commands,enterpriseId:enterprise.id,enterpriseWeek,routeOwner:r.owner,routeStake:r.shares[p.id]||0,routeName:r.name,secondStake:second.shares[p.id]||0,secondDividend:second.lastDistributions?.find(x=>x.holder===String(p.id))?.amount||0,dividend:r.lastDistributions?.find(x=>x.holder===String(p.id))?.amount||0,outcome:r.owner===p.id?(!s.firms[enterprise.id].closed?'operating venue plus transport control':'transport control, venue closed'):'no transport control',moneyConserved:census(s).money===money};
}
