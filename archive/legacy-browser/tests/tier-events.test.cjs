const test = require('node:test');
const assert = require('node:assert/strict');
const sim = require('../src/simulation/simulation.js');

function fixture() {
  const s=sim.fresh();
  const n=sim.addBackgroundPerson(s,{name:'B. Test',birthDay:-25*365,place:s.people[0].place});
  const a=sim.addBackgroundPerson(s,{name:'A. Test',birthDay:-25*365,place:s.people[0].place});
  const bg=s.people.findIndex(p=>'person:'+p.id===n);
  const archive=s.people.findIndex(p=>'person:'+p.id===a);
  s.people[archive].tier='archive';
  for(const i of [1,bg,archive]) {
    s.people[i].cash=1;
    s.relationships['0:'+i]={trust:5,lastDay:0};
  }
  let reads=[];
  s.relationships=new Proxy(s.relationships,{get(target,key){if(typeof key==='string')reads.push(key);return Reflect.get(target,key)}});
  return {s,bg,archive,reads,clear(){reads.length=0}};
}

test('1-6.2.4: detailed daily event predicates run only for active cast; background monthly, archives never',()=>{
  const f=fixture(),{s,bg,archive}=f;
  for(let day=1;day<=29;day++){
    s.day=day;f.clear();sim.evaluateEvents(s);
    assert.ok(f.reads.includes('0:1'));
    assert.ok(!f.reads.includes('0:'+bg));
    assert.ok(!f.reads.includes('0:'+archive));
  }
  assert.ok(!s.personalEvents.some(e=>e.person===bg||e.person===archive));
  s.day=30;f.clear();sim.evaluateEvents(s);
  assert.ok(f.reads.includes('0:'+bg));
  assert.ok(!f.reads.includes('0:'+archive));
  assert.ok(s.personalEvents.some(e=>e.person===bg&&e.type==='hardship'));
  const length=s.personalEvents.length;sim.evaluateEvents(s);assert.equal(s.personalEvents.length,length);
  s.day=31;f.clear();sim.evaluateEvents(s);assert.ok(!f.reads.includes('0:'+bg));
  assert.ok(sim.promotePerson(s,'person:'+s.people[bg].id));
  f.clear();sim.evaluateEvents(s);assert.ok(f.reads.includes('0:'+bg));
});

test('5-8.2.3: direct autonomous turn cannot simulate inactive tiers or select inactive peers',()=>{
  const f=fixture(),{s,bg,archive}=f;
  const before=JSON.stringify(s);
  sim.citizenTurn(s,bg);sim.citizenTurn(s,archive);
  assert.equal(JSON.stringify(s),before);
  // Make archived and background peers the only possible local contacts.
  const actor=s.people[1];actor.place=actor.home=s.people[0].place;
  actor.personality='sociable';actor.cash=100;
  s.people.forEach((p,i)=>{if(i!==0&&i!==1&&i!==bg&&i!==archive)p.place=7});
  const old=JSON.stringify([s.people[bg],s.people[archive]]);
  sim.citizenTurn(s,1);
  assert.equal(JSON.stringify([s.people[bg],s.people[archive]]),old);
  assert.equal(sim.relationship(s,1,bg),null);
  assert.equal(sim.relationship(s,1,archive),null);
  assert.equal(sim.socialAvailable(s,0,archive,'talk'),false);
});

test('300 background agents incur only one monthly detailed relationship lookup each',()=>{
  const s=sim.fresh();
  for(let i=0;i<300;i++)assert.ok(sim.addBackgroundPerson(s,{name:'Test '+i,birthDay:-25*365,place:0}));
  let lookups=0;
  s.relationships=new Proxy(s.relationships,{get(o,key){if(/^0:\d+$/.test(String(key))&&Number(String(key).split(':')[1])>=31)lookups++;return Reflect.get(o,key)}});
  for(let day=1;day<=29;day++){s.day=day;sim.evaluateEvents(s);}
  assert.equal(lookups,0);
  s.day=30;sim.evaluateEvents(s);assert.equal(lookups,300);
});

test('background household purchases are monthly; archived people never spend in marketDay',()=>{
 const s=sim.fresh(),p=s.people[0];
 const bg=sim.addBackgroundPerson(s,{name:'B. Market',birthDay:-25*365,place:p.place});
 const ar=sim.addBackgroundPerson(s,{name:'A. Market',birthDay:-25*365,place:p.place});
 const a=sim.resolveEntity(s,bg),b=sim.resolveEntity(s,ar);
 b.tier='archive';
 // Only these two people can afford bread.
 for(const person of s.people)person.cash=0;
 a.cash=b.cash=100;
 const shop=s.enterprises.find(e=>e.id==='rookery-shops');
 shop.inventory.bread=20;
 s.day=1;sim.marketDay(s);assert.equal(sim.resolveEntity(s,bg).cash,100);assert.equal(sim.resolveEntity(s,ar).cash,100);
 s.day=30;sim.marketDay(s);assert.ok(sim.resolveEntity(s,bg).cash<100);assert.equal(sim.resolveEntity(s,ar).cash,100);
});
