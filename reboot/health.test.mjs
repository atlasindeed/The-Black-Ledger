import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';
import {child,eligibleHeirs,detail} from './lives.mjs';
import {healthWeek,visibleHealth,initHealth} from './health.mjs';
import {pay} from './market.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {timeline} from './story.mjs';
const nearDeath=(p)=>{p.age=p.health.baseline-1;p.health.ageWeeks=p.health.baseline*52-1;p.health.wear=0;};
function grown(s,p,adopt=false){
  if(adopt)pay(s.town,p,30);
  child(s,p,null,adopt);
  const q=s.people[p.children.at(-1)];q.age=22;q.health.ageWeeks=22*52;return q;
}
test('hidden lifecycle die is seeded, bounded, persisted; display never exposes countdown',()=>{
  const lives=new Set();for(let seed=1;seed<=100;seed++){const s=start(seed);lives.add(s.people[0].health.baseline);assert.ok(s.people[0].health.baseline>=60&&s.people[0].health.baseline<=110);assert.deepEqual(s.people[0].health,start(seed).people[0].health);assert.ok(!('baseline' in visibleHealth(s.people[0])));}
  assert.ok(lives.size>30);
});
test('balanced creation traits are seven continuous scores; rare virtues are exclusive',()=>{
  let extreme=0,total=0,virtues=0;
  for(let i=1;i<=800;i++){const p=detail({id:i});const v=Object.values(p.traits);assert.equal(v.length,7);for(const x of v){assert.ok(x>=0&&x<=1);total++;if(x>=.9)extreme++;}if(p.virtue){virtues++;assert.ok(['mercy','charity','diligence'].includes(p.virtue));}}
  assert.ok(extreme/total<.06);assert.ok(virtues>5&&virtues<50);
});
test('habit extremes and prolonged deprivation accumulate more fictional wear than a balanced life',()=>{
  const s=start(),p=s.people[0];const safe=structuredClone(p),rough=structuredClone(p);
  safe.health.habits={alcohol:0,tobacco:0,substances:0,overeating:0,activity:.5};rough.health.habits={alcohol:1,tobacco:1,substances:1,overeating:1,activity:0};rough.hungry=true;
  for(let i=0;i<52;i++){healthWeek(s,safe,()=>{});healthWeek(s,rough,()=>{});}
  assert.ok(rough.health.wear>safe.health.wear);
});
test('biological family can inherit predisposition; adoption does not replace existing genetic profile',()=>{
  let inherited=0;for(let seed=1;seed<=40;seed++){const s=start(seed),p=s.people[0],q=s.people[1];p.health.variants=['familial frailty'];q.health.variants=['familial frailty'];child(s,p,q);const kid=s.people[p.children[0]];assert.deepEqual(kid.biologicalParents,[p.id,q.id]);if(kid.health.variants.includes('familial frailty'))inherited++;}
  assert.ok(inherited>15&&inherited<40);
  const s=start(),p=s.people[0],candidate=s.people.find(q=>!q.rep&&!q.dead&&q.age<16);const before=structuredClone(candidate.health);grown(s,p,true);assert.deepEqual(candidate.health.variants,before.variants);assert.equal(candidate.adopted,true);
});
test('adult blood heir resumes same world with inherited estate and own identity, abilities and account',()=>{
  const s=start(),p=s.people[0],kid=grown(s,p),money=census(s).money;
  kid.skill=3;kid.school=1;kid.trust[1]=1;
  const b=s.firms[10];const old=b.owner;b.owner=p.id;b.shares={[p.id]:100};
  p.skill=99;p.record=5;p.trust[1]=12;
  nearDeath(p);act(s,'next');
  assert.equal(s.playerId,kid.id);assert.deepEqual(s.dynasty,[0,kid.id]);assert.ok(s.people[0].dead);assert.equal(b.owner,kid.id);assert.equal(b.shares[kid.id],100);assert.ok(kid.skill>=3&&kid.skill<10);assert.equal(kid.record,0);assert.ok(kid.trust[1]<12);assert.notEqual(old,kid.id);assert.equal(census(s).money,money);assert.ok(!s.gameOver);
  const before=s.clock.elapsed;act(s,'sleep 1');assert.equal(kid.schedule.last.action,'sleep');assert.equal(s.clock.elapsed,before+1);assert.match(timeline(s),/inherited the family estate/);
});
test('adult adopted heir qualifies; minor child, spouse or unrelated adult never prevents game over',()=>{
  const s=start(),p=s.people[0],kid=grown(s,p,true);assert.deepEqual(eligibleHeirs(s,p).map(q=>q.id),[kid.id]);nearDeath(p);act(s,'next');assert.equal(s.playerId,kid.id);
  const t=start(),a=t.people[0];child(t,a,null,false);const minor=t.people[a.children[0]];assert.ok(minor.age<18);a.partner=1;t.people[1].partner=a.id;nearDeath(a);act(t,'next');assert.ok(t.gameOver);assert.throws(()=>act(t,'sleep 1'),/dynasty has ended/);const w=t.week;advanceWorld(t,1);assert.equal(t.week,w+1);
});
test('succession and health state reload exactly midweek',()=>{
  const dir=mkdtempSync(tmpdir()+'/heir-'),path=dir+'/save';try{const s=start(),p=s.people[0];grown(s,p);nearDeath(p);act(s,'next');act(s,'sleep 1');save(s,path);const t=load(path);assert.deepEqual(s,t);act(s,'idle 1');act(t,'idle 1');assert.deepEqual(s,t);}finally{rmSync(dir,{recursive:true,force:true});}
});
