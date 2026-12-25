import {available,visiblePeople} from './social.mjs';
import {calendar} from './clock.mjs';
import test from 'node:test';import assert from 'node:assert/strict';
import {start,act,census,advanceWorld} from './game.mjs';import {child,eligibleHeirs,detail} from './lives.mjs';import {pay} from './market.mjs';
test('a real co-located social visit occupies both characters’ shared action slot and builds mutual trust',()=>{
 const s=start(),p=s.people[s.playerId],q=s.people[1];
 function find(predicate){for(let i=0;i<300;i++){if(predicate())return;let d=calendar(s);if(d.dayUnit<24||d.dayUnit>=88||p.schedule.awake>=5)act(s,'sleep 4h');else if(i%2===0)act(s,'idle 1h');else act(s,'go '+['market','garden','reading-room'][Math.floor(i/2)%3]);}throw Error('No actual meeting in search window');}
 find(()=>visiblePeople(s,p).some(x=>x.id===q.id));act(s,'meet 1');find(()=>available(s,q));assert.equal(q.locationWard,p.locationWard);
 const before=s.clock.units;act(s,'visit 1');assert.equal(s.clock.units,before+4);assert.equal(p.trust[q.id],2);assert.ok(q.trust[p.id]>=2);assert.equal(q.schedule.last.unit,p.schedule.last.unit);assert.equal(q.schedule.last.action,'visit');
 find(()=>available(s,q));act(s,'marry 1');assert.equal(p.partner,q.id);assert.equal(q.partner,p.id);
});
test('children can be financially supported and enrolled with named parent-funded tuition',()=>{const s=start(),p=s.people[s.playerId],money=census(s).money;pay(s.town,p,50);child(s,p,null);const q=s.people[p.children[0]];q.age=7;q.health.ageWeeks=7*52;const balance=q.cash;act(s,`fund ${q.id} 10`);assert.equal(q.cash,balance+10);const school=s.firms[13].cash;act(s,`educate ${q.id}`);assert.equal(q.school,1);assert.equal(q.schoolYears,1);assert.equal(s.firms[13].cash,school+16);const before=structuredClone(s);assert.throws(()=>act(s,`educate ${q.id}`));assert.deepEqual(s,before);assert.equal(census(s).money,money);assert.equal(eligibleHeirs(s,p).length,0);});
test('the detail cap does not prevent children from existing; background children retain lineage and age toward adulthood',()=>{const s=start(),p=s.people[0];for(const q of s.people.filter(q=>!q.rep&&!q.dead).slice(0,10))detail(q);child(s,p,null);const q=s.people[p.children.at(-1)];assert.ok(!q.rep);assert.deepEqual(q.parents,[p.id]);assert.equal(q.age,0);advanceWorld(s,52);assert.equal(s.people[q.id].age,1);assert.deepEqual(s.people[q.id].parents,[p.id]);});
test('ordinary background families form, have named children, and preserve cash',()=>{const s=start(),money=census(s).money;for(let i=0;i<12;i++)advanceWorld(s,52);const births=s.events.filter(e=>e[2].kind==='birth'),marriages=s.events.filter(e=>e[2].kind==='marriage');assert.ok(births.length>12);assert.ok(marriages.length>12);assert.ok(s.people.some(p=>!p.rep&&!p.dead&&p.age<18&&p.parents?.length));assert.equal(census(s).money,money);});

test('bulk calendar batches preserve the exact outcome of weekly close commands',()=>{const a=start(),b=start();advanceWorld(a,3);for(let i=0;i<3;i++)act(b,'next');assert.deepEqual(a,b);});
