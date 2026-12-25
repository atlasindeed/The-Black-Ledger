import test from 'node:test';
import assert from 'node:assert/strict';
import { start, act, census } from './game.mjs';
import { calendar, BLOCKS, WEEK_BLOCKS, initClock } from './clock.mjs';
import { save, load } from './save.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

test('six dayparts represent 96 units; 672 units settle a week', () => {
  const s = start(), initial = census(s).money;
  for (const label of BLOCKS) { assert.equal(calendar(s).label, label); act(s, 'idle 1'); }
  assert.equal(calendar(s).day, 2);
  assert.equal(s.clock.units,96);
  assert.equal(s.week, 1);
  act(s, 'next');
  assert.equal(s.clock.elapsed, WEEK_BLOCKS);
  assert.equal(s.clock.units,672);
  assert.equal(s.week, 2);
  assert.equal(census(s).money, initial);
  const a = s.clock.lastWeekAggregate;
  assert.ok(a.sleep > a.work && a.work > 0 && a.idle > 0);
  assert.equal(s.people[1].schedule.last.block, 41);
});
test('ordinary actions consume their duration; bad commands consume nothing', () => {
  const s = start();
  const old = structuredClone(s);
  assert.throws(()=>act(s,'nonexistent'));
  assert.deepEqual(s,old);
  act(s,'loan');
  assert.equal(s.clock.units,4);
  assert.equal(s.people[0].schedule.last.action,'loan');
  assert.equal(s.people[1].schedule.current.action,'sleep');
  assert.ok(s.people[1].schedule.current.until>4);
  act(s,'sleep 2');
  assert.equal(s.clock.units,36);
  assert.equal(s.people[0].schedule.awake,0);
  assert.equal(s.people[0].schedule.fatigue,0);
});
test('sleep pressure persists across a day and exhaustion forces rest before ordinary action', () => {
 const s=start(),p=s.people[0];act(s,'idle 32h');assert.equal(p.schedule.awake,8);assert.equal(p.schedule.lastDaySleep,0);
 const before=p.cash;const result=act(s,'loan');assert.equal(p.cash,before);assert.equal(result.forcedRest,true);
 assert.equal(s.clock.units,144);assert.equal(p.schedule.last.action,'forced rest');assert.ok(p.sick>0);
 act(s,'sleep 8h');assert.equal(p.schedule.fatigue,0);
});
test('employees use their own scheduled work blocks; the owner can spend a different action', () => {
  const s=start(), p=s.people[0], f=s.firms[10];
  const employee=s.people.find(q=>q.rep&&!q.job&&q.id!==0&&q.id!==f.owner&&q.age>=18);
  employee.job=f.id;
  act(s,'sleep 8h');
  act(s,'loan');
  assert.equal(p.schedule.last.action,'loan');
  assert.ok(['travel','work','idle'].includes(employee.schedule.current?.action||employee.schedule.last?.action));
  assert.equal(s.clock.units,36);
  const destination=s.wards.findIndex(w=>w.name===f.ward);
  for(let i=0;i<12&&!employee.schedule.work[f.id];i++)act(s,'idle 1');
  assert.ok(employee.schedule.work[f.id]>0);
  assert.equal(employee.locationWard,destination);
});
test('midday save reload and old weekly save migration preserve funds and calendar', () => {
  const dir=mkdtempSync(tmpdir()+'/clock-'), path=dir+'/save.json';
  try {
    const s=start(), old=structuredClone(s);
    delete old.clock;
    for(const p of old.people) delete p.schedule;
    save(old,path);
    const migrated=load(path);
    assert.equal(migrated.clock.elapsed,0);
    assert.equal(census(migrated).money,census(old).money);
    act(s,'sleep 2'); act(s,'loan');
    save(s,path);
    const restored=load(path);
    assert.deepEqual(restored,s);
    for (const line of ['idle 3','sleep 2','next','wait 2']) {act(s,line); act(restored,line);}
    assert.deepEqual(restored,s);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('midweek legacy aggregate units are converted exactly once',()=>{
 const s=start();delete s.clock.units;s.clock.elapsed=9;s.clock.aggregate={sleep:10,work:4,idle:8};s.clock.lastWeekAggregate={sleep:30,work:10,idle:20};
 initClock(s);assert.equal(s.clock.units,144);assert.deepEqual(s.clock.aggregate,{sleep:160,work:64,idle:128});assert.deepEqual(s.clock.lastWeekAggregate,{sleep:480,work:160,idle:320});
 const before=structuredClone(s.clock);initClock(s);assert.deepEqual(s.clock,before);
});
