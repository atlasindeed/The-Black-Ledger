import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census} from './game.mjs';
import {civicWeek,publicStudy} from './civic.mjs';
import {pay} from './market.mjs';
test('autonomous civic training respects closure and resumes ordinary paid study on reopening',()=>{
 const s=start(),school=s.firms[13],money=census(s).money;
 const p=s.people.find(p=>!p.dead&&!p.departed&&p.age>=18&&p.age<60&&p.id!==s.playerId&&!p.civicJob&&p.job==null&&!p.industryJob&&p.transitJob==null&&!p.rep&&p.cash>=32);
 assert.ok(p);p.school=1;assert.ok(!p.qualifications?.law);
 const player=s.people.find(x=>x.id===s.playerId);player.school=1;pay(s.town,player,32);
 s.week=4;school.closed=1;const cash=p.cash,tuition=school.pending?.received?.['professional tuition']||0,playerCash=player.cash;
 assert.throws(()=>publicStudy(s,player,'law'),/schooling/);assert.equal(player.cash,playerCash);
 assert.doesNotThrow(()=>civicWeek(s));assert.equal(p.cash,cash);assert.equal(p.training,undefined);assert.equal(p.qualifications,undefined);assert.equal(school.pending?.received?.['professional tuition']||0,tuition);assert.equal(census(s).money,money);
 s.week=8;school.closed=0;civicWeek(s);
 assert.equal(p.cash,cash-16);assert.deepEqual(p.training.law,{terms:1,lastWeek:8});assert.equal(school.pending.received['professional tuition'],tuition+16);assert.equal(p.qualifications,undefined);assert.equal(census(s).money,money);
});
