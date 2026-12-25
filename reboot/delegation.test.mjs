import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census,act,advanceWorld} from './game.mjs';
import {pay} from './market.mjs';
import {buyTransit,routeQuote} from './mobility.mjs';
import {authorize,delegationWeek,listShare,takeListedShare,listingView,mandateView} from './delegation.mjs';
test('actual employee may use a bounded approved working-capital mandate only at work',()=>{
 const s=start(),p=s.people[0],money=census(s).money,r=s.transport.routes[0],manager=s.people[r.workers[0]];
 pay(s.town,p,500);for(let i=0;i<3;i++)buyTransit(s,p,r);
 authorize(s,p,'route:0',manager.id,10);assert.match(mandateView(s,p),/limit 10d/);
 pay(r,s.town,r.cash-5);
 manager.homeWard=7;manager.locationWard=7;manager.lastCommute={week:s.week,home:7,work:0,days:0};
 const before=p.cash;delegationWeek(s);assert.equal(p.cash,before);
 manager.homeWard=0;manager.locationWard=0;manager.lastCommute={week:s.week,home:0,work:0,days:5};delegationWeek(s);
 assert.equal(p.cash,before-10);assert.equal(r.cash,15);assert.equal(r.authority.total,10);
 delegationWeek(s);assert.equal(r.authority.total,10);authorize(s,p,'route:0',manager.id,0);assert.equal(r.authority,undefined);assert.equal(census(s).money,money);
});
test('only a willing listed share can change hands, with money going to its actual seller',()=>{
 const s=start(),p=s.people[0],r=s.transport.routes[0],q=s.people.find(q=>!q.dead&&!q.departed&&q.age>=18&&q.id!==p.id),money=census(s).money;
 pay(s.town,p,500);buyTransit(s,p,r);p.locationWard=0;q.homeWard=0;q.locationWard=0;pay(s.town,q,200);
 assert.throws(()=>takeListedShare(s,q,'route:0',p.id));const before=p.cash;listShare(s,p,'route:0',75);assert.match(listingView(s,q),/75d/);takeListedShare(s,q,'route:0',p.id);
 assert.equal(p.cash,before+75);assert.equal(r.shares[p.id],0);assert.equal(r.shares[q.id],25);assert.equal(r.shares.public,75);assert.equal(census(s).money,money);
});
test('ordinary six-penny start earns an actual route stake and appoints one named staff member',()=>{
 const s=start(),p=s.people[0],r=s.transport.routes[0],money=census(s).money;
 for(let i=0;i<500&&(r.shares[p.id]||0)<75;i++){if(p.schedule.fatigue>=8||p.schedule.awake>=8){act(s,'sleep 2');continue;}if(p.sick){act(s,'next');continue;}if(p.cash<routeQuote(r)){const firm=[10,11,12,13].map(i=>s.firms[i]).find(b=>!b.closed&&b.cash>=24);act(s,firm?'work '+firm.id:'next');}else act(s,'transitbuy 0');}
 assert.ok(r.shares[p.id]>=75&&r.owner===p.id);
 if(p.schedule.fatigue>=8||p.schedule.awake>=8)act(s,'sleep 2');const manager=r.workers[0];act(s,'delegate route:0 '+manager+' 20');assert.equal(r.authority.manager,manager);assert.equal(r.authority.limit,20);advanceWorld(s,2);assert.equal(census(s).money,money);
});
test('NPC proprietor uses the same named manager mandate and bounded funding rule',()=>{
 const s=start(),r=s.transport.routes[1],owner=s.people[r.owner],manager=s.people[r.workers[0]],money=census(s).money;
 s.week=4;pay(s.town,owner,80);pay(r,s.town,r.cash-5);
 manager.homeWard=r.wards[0];manager.locationWard=r.wards[0];manager.lastCommute={week:4,home:r.wards[0],work:r.wards[0],days:5};
 delegationWeek(s);
 assert.ok(r.authority&&r.workers.includes(r.authority.manager));assert.equal(r.authority.owner,owner.id);assert.ok(r.authority.total>0&&r.authority.total<=r.authority.limit);assert.equal(census(s).money,money);
});
test('an NPC holder can voluntarily advertise a share to the player using the same listing contract',()=>{
 const s=start(),p=s.people[0],r=s.transport.routes[0],q=s.people.find(q=>!q.dead&&!q.departed&&q.age>=18&&q.id!==p.id),money=census(s).money;
 pay(s.town,q,routeQuote(r));buyTransit(s,q,r);q.homeWard=0;q.locationWard=0;p.locationWard=0;pay(s.town,p,200);
 const before=q.cash;listShare(s,q,'route:0',70);assert.match(listingView(s,p),/70d/);act(s,'buyshare route:0 '+q.id);assert.equal(r.shares[p.id],25);assert.equal(q.cash,before+70);assert.equal(census(s).money,money);
});
