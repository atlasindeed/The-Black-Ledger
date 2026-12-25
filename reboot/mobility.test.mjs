import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';
import {routeQuote,transitView} from './mobility.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
test('walking and omnibus trips cost a real block; round-trip ticket transfers real fare once',()=>{
 const s=start(),p=s.people[0],money=census(s).money,r=s.transport.routes[0],before=r.cash;
 assert.equal(p.locationWard,2);assert.equal(p.cash,6);
 act(s,'ride 0 0');assert.equal(p.locationWard,0);assert.equal(s.clock.elapsed,1);assert.equal(p.cash,5);assert.equal(r.cash,before+1);
 act(s,'ride 0 2');assert.equal(p.locationWard,2);assert.equal(s.clock.elapsed,2);assert.equal(p.cash,5);
 act(s,'walk 4');assert.equal(p.locationWard,3);assert.equal(s.clock.elapsed,3);
 assert.equal(census(s).money,money);assert.match(transitView(s,p),/Crown Omnibus/);
});
test('a six-penny newcomer can work toward actual public omnibus shares and receive funded fares',()=>{
 const s=start(),p=s.people[0],money=census(s).money,r=s.transport.routes[0];
 const run=cmd=>{if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 2');act(s,cmd);};
 for(let i=0;i<500&&(r.shares[p.id]||0)<75;i++){
  if(p.sick){run('next');continue;}
  if(p.cash<routeQuote(r)){const b=[10,11,12,13].map(i=>s.firms[i]).find(b=>!b.closed&&b.cash>=24);if(!b){run('next');continue;}run('work '+b.id);}
  else run('transitbuy 0');
 }
 assert.ok(r.shares[p.id]>=75);assert.equal(r.owner,p.id);
 advanceWorld(s,3);
 assert.ok(r.rides>0&&r.lastRiders.length>0);assert.ok(r.lastDistributions.some(x=>x.holder===String(p.id)&&x.amount>0));assert.equal(census(s).money,money);
});
test('location, title, paid passenger records and schedules replay after save/load',()=>{
 const s=start();act(s,'ride 0 0');advanceWorld(s,4);const dir=mkdtempSync(tmpdir()+'/transit-');try{const file=dir+'/s';save(s,file);const t=load(file);assert.deepEqual(s,t);advanceWorld(s,4);advanceWorld(t,4);assert.deepEqual(s,t);}finally{rmSync(dir,{recursive:true,force:true});}
});

test('fresh Tommy acceptance route traverses a single saved city and diversifies into both omnibus services',async()=>{
 const {tommyTransit}=await import('./tommy-transit.mjs'),{execFileSync}=await import('node:child_process'),{fileURLToPath}=await import('node:url');
 const r=tommyTransit();assert.equal(r.outcome,'operating venue plus transport control');assert.equal(r.routeStake,75);assert.equal(r.secondStake,75);assert.ok(r.dividend>0&&r.secondDividend>0&&r.moneyConserved);
 const dir=mkdtempSync(tmpdir()+'/tommy-');try{const file=dir+'/save';const cli=fileURLToPath(new URL('play.mjs',import.meta.url));const out=execFileSync(process.execPath,[cli,file],{input:[...r.commands,'transit','quit',''].join('\n'),encoding:'utf8',maxBuffer:8*1024*1024});assert.doesNotMatch(out,/Rejected:/);assert.match(out,/Crown Omnibus/);assert.deepEqual(load(file),r.s);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('an advertised share transfer never takes a non-listing holder’s existing title',async()=>{
 const {buyTransit,routeQuote}=await import('./mobility.mjs'),{pay}=await import('./market.mjs');const s=start(),r=s.transport.routes[0],p=s.people[s.playerId],q=s.people.find(q=>!q.dead&&!q.departed&&q.age>=18&&q.id!==p.id),money=census(s).money;
 pay(s.town,p,routeQuote(r));buyTransit(s,p,r);
 pay(s.town,q,routeQuote(r));buyTransit(s,q,r);
 assert.equal(r.shares[p.id],25);assert.equal(r.shares[q.id],25);assert.equal(r.shares.public,50);assert.equal(r.offered,50);assert.equal(census(s).money,money);
});
