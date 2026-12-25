import test from 'node:test';
import assert from 'node:assert/strict';
import {start} from './game.mjs';
import {detail} from './lives.mjs';
import {disposition} from './disposition.mjs';

test('every living seeded resident has the exact same disposition before and after detail promotion, without changing the world',()=>{
 const s=start(),before=structuredClone(s),people=s.people.filter(p=>!p.dead&&!p.departed);
 let coarse=0;
 for(const p of people){
  const view=disposition(p),d=detail(structuredClone(p));
  if(!p.rep)coarse++;
  assert.deepEqual(view,{traits:d.traits,tastes:d.tastes,virtue:d.virtue});
  assert.ok(Object.values(view.traits).every(v=>v>=0&&v<=1));
  assert.ok([null,'mercy','charity','diligence'].includes(view.virtue));
  view.traits.greed=-100;assert.ok(disposition(p).traits.greed>=0,'projection is not a handle to mutable trait state');
 }
 assert.ok(coarse>200);assert.deepEqual(s,before);
});
