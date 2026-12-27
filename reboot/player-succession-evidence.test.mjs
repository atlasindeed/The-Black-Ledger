import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {start,act,census} from './game.mjs';
import {streetCourtship} from './scenario-courtship.mjs';
import {death,heirs,eligibleHeirs} from './lives.mjs';
import {syncPremises} from './premise-world.mjs';
import {describe,timeline} from './story.mjs';
import {save,load} from './save.mjs';
import {policyText} from '../missing-heir/cases.mjs';

for(const [seed,ending] of [[1851,'remain'],[1900,'depart']])test('actual disinherited adult continues play while actual separate heir receives estate, seed '+seed,()=>{
 const x=streetCourtship(seed,ending);let s;
 if(ending==='depart'){s=start(seed);for(const cmd of x.commands.slice(0,-1))act(s,cmd);}else s=x.s;
 const successor=s.people[s.people[0].partner],p=s.people[successor.parents[0]],heir=s.people[successor.parents[1]],money=census(s).money;
 assert.ok(successor.age>=18&&p.children.includes(successor.id)&&p.excludedChildren.includes(successor.id));
 assert.equal(p.partner,heir.id);assert.equal(eligibleHeirs(s,p)[0].id,successor.id);
 assert.ok(s.events.some(e=>e[2].kind==='disinheritance'&&e[2].actors.includes(p.id)&&e[2].actors.includes(successor.id)));
 const cash=[p.cash,heir.cash,successor.cash],titles=s.firms.filter(b=>b.owner===p.id).map(b=>b.id);
 assert.ok(titles.length);assert.equal(heirs(s,p).filter(i=>!p.excludedChildren.includes(i.id)).find(i=>i.age>=18).id,heir.id);
 s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};
 const dir=mkdtempSync(tmpdir()+'/succession-evidence-');
 try{
  save(s,dir+'/before');const other=load(dir+'/before');assert.deepEqual(other,s);
  for(const row of [s,other]){death(row,row.people[p.id],'estate regression fixture');syncPremises(row);}
  assert.deepEqual(s,other);const probate=s.estateRegistry.at(-1),row=s.events.findLast(x=>x[2].kind==='player succession');
  assert.equal(probate.settlement.recipient,heir.id);assert.equal(probate.settlement.playerSuccessor,successor.id);
  assert.equal(s.playerId,successor.id);assert.equal(s.gameOver,undefined);assert.equal(s.people[successor.id].cash,cash[2]);assert.equal(s.people[heir.id].cash,cash[0]+cash[1]);
  assert.ok(titles.every(id=>s.firms[id].owner===heir.id&&s.firms[id].shares[heir.id]>0&&!(s.firms[id].shares[successor.id]>0)));
  assert.equal(row[2].playerSuccessor,successor.id);assert.equal(row[2].estateRecipient,heir.id);
  const expected=successor.name+' is now the player character. The estate settlement named '+heir.name+' as recipient.';
  assert.equal(describe(s,row),expected);assert.ok(timeline(s).includes(expected));assert.doesNotMatch(row[1],/inherited the family estate/);
  assert.match(policyText.detailed,/exclusion bars that child from inheriting the estate, not from continuing the family story/);
  save(s,dir+'/after');assert.deepEqual(load(dir+'/after'),s);
  // Legacy event text may be false, but archived settlement can establish
  // the real separate recipient. The saved raw legacy event stays unchanged.
  const legacy=structuredClone(s),oldRow=legacy.events.findLast(x=>x[2].kind==='player succession');
  delete oldRow[2].playerSuccessor;delete oldRow[2].estateRecipient;oldRow[1]=successor.name+' inherited the family estate and is now the player character';
  save(legacy,dir+'/legacy');const reopened=load(dir+'/legacy');assert.deepEqual(reopened,legacy);
  assert.equal(describe(reopened,reopened.events.findLast(x=>x[2].kind==='player succession')),expected);
  assert.ok(timeline(reopened).includes(expected));assert.deepEqual(reopened,legacy);
  // An older save without the matching registry is not guessed or rewritten.
  const noArchive=structuredClone(legacy);noArchive.estateRegistry=[];assert.equal(describe(noArchive,oldRow),oldRow[1]+'.');
  assert.equal(census(s).money,money);
  if(seed===1851){
   const out=execFileSync(process.execPath,['play.mjs',dir+'/after'],{input:'family\ntimeline\nquit\n',encoding:'utf8'});
   assert.match(out,/Adult children eligible for player succession/);assert.ok(out.includes(expected));assert.deepEqual(load(dir+'/after'),s);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
