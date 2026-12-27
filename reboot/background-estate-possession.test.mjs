import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,census} from './game.mjs';
import {heirs} from './lives.mjs';
import {verifyPossessions} from './possessions.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

test('background residents leave actual purchased durable property to heirs or recorded probate custody',()=>{
 const opening=startCampaign(1851);
 advanceWorld(opening,50);
 assert.equal(opening.week,51);
 const candidates=opening.people.filter(p=>!p.dead&&!p.departed&&!p.rep&&p.durables?.length);
 const dir=mkdtempSync(tmpdir()+'/background-estate-');
 try{
  for(const hasHeir of [true,false]){
   const original=candidates.find(p=>!!heirs(opening,p).length===hasHeir);
   assert.ok(original,'an actual resident with a purchased possession');
   const s=structuredClone(opening),p=s.people[original.id],heir=heirs(s,p)[0],amount=census(s).money;
   const before=p.durables.map(x=>x.id);
   // Controlled mortality only; property, money, kinship and time came from ordinary play.
   p.health.wear=Math.max(p.health.wear,p.health.baseline*52*100-p.health.ageWeeks*100);
   advanceWorld(s,1);
   assert.equal(s.people[p.id].dead,52);
   const estate=s.estateRegistry.find(e=>e.subject.id===p.id);
   assert.equal(estate.settlement.recipient,heir?.id??null);
   for(const id of before){
    assert.ok(estate.estate.possessions.some(x=>x.id===id));
    const holding=hasHeir?s.people[heir.id].durables?.find(x=>x.id===id):estate.settlement.unclaimedPossessions.find(x=>x.id===id);
    assert.ok(holding);assert.equal(holding.owner,heir?.id??p.id);assert.equal(holding.type,'estate');assert.equal(holding.holder,p.id);assert.equal(holding.equipped,false);
    const matches=s.people.flatMap(q=>q.durables??[]).filter(x=>x.id===id).length;
    assert.equal(matches,hasHeir?1:0);
   }
   assert.equal(census(s).money,amount);assert.equal(verifyPossessions(s),true);
   const file=dir+'/'+hasHeir+'.json';save(s,file);assert.deepEqual(load(file),s);
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
});
