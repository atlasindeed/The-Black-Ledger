import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {load} from '../../reboot/save.mjs';
import {act} from '../../reboot/game.mjs';
import {calendar} from '../../reboot/clock.mjs';
import {startCampaign} from '../../reboot/campaign-start.mjs';
import {developmentProjection} from '../player-slice/development_projection.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {cityMapProjection} from './city-map.mjs';
const names=['before-development','in-progress-development','complete-development'];
const id='development:4:01',siteId='site:4:development-01';
test('ordinary map counts physical registered commercial shells, never the clinic or unapproved land',()=>{
 const s=startCampaign(),m=cityMapProjection(s);
 assert.equal(m.registeredShellCount,64);
 assert.equal(m.plots.filter(p=>p.observed?.type==='public clinic').length,m.plots.length-64);
 assert.equal(m.developmentPlots,undefined);
 assert.equal(projectPlayer(s,calendar).development,undefined);
});
test('actual acquired and paid optional parcel stages, 64/64/65 physical shells and strict observer privacy',{timeout:180000},()=>{
 const external=process.env.BLACKWATER_DEVELOPMENT_FIXTURES;
 const dir=external||mkdtempSync(join(tmpdir(),'development-native-map-'));
 try{
  if(!external){
   const run=spawnSync(process.execPath,[fileURLToPath(new URL('../../reboot/actual-development.mjs',import.meta.url))],{cwd:dir,encoding:'utf8',timeout:150000});
   assert.equal(run.status,0,run.stderr);
  }
  for(let i=0;i<names.length;i++){
   const s=load(join(dir,names[i]+'.save')),p=s.people[s.playerId],before=JSON.stringify(s);
   const d=developmentProjection(s,p),hud=projectPlayer(s,calendar),map=cityMapProjection(s);
   assert.equal(d.length,1);assert.deepEqual(hud.development,d);
   const stage=['quoted-empty','own-funded-works','own-recorded-completion'][i];
   assert.equal(d[0].stage,stage);assert.equal(d[0].parcelId,id);
   assert.equal(map.registeredShellCount,i===2?65:64);
   assert.equal(map.plots.length,map.registeredShellCount+1); // actual public clinic separate
   assert.equal(map.plots.filter(x=>x.siteId===siteId).length,i===2?1:0);
   if(i===2){assert.equal(map.developmentPlots,undefined);assert.deepEqual(map.plots.find(x=>x.siteId===siteId).development,d[0]);assert.equal(d[0].completedWeek,8);}
   else{assert.deepEqual(map.developmentPlots,d);assert.equal(d[0].registered,false);assert(!Object.hasOwn(d[0],'siteId'));}
   if(i===0)assert.deepEqual(d[0].quote,{week:4,price:40,constructionCost:160,materials:8});
   if(i===1)assert.deepEqual(d[0].progress,{commissionedWeek:4,workerDays:10,remainingDays:30});
   assert.deepEqual(d[0].bounds,{minX:78.5,maxX:85.5,minY:-68,maxY:-56});
   assert(!/holderAtPurchase|escrow|workerId|payments|occupiedFirmId|ownerName/.test(JSON.stringify(d)));
   assert.equal(JSON.stringify(s),before);
   // Same exact save, distinct actual actor as observer (test-only viewer
   // selection, not a changed saved actor or substituted world).
   const other=s.people.find(q=>q?.id!==p.id&&!q.dead&&!q.departed&&q.locationWard===4&&!q.knownDevelopment?.[id]);
   assert.ok(other);const observerWorld={...s,playerId:other.id};
   assert.deepEqual(developmentProjection(observerWorld,other),[]);
   assert.equal(projectPlayer(observerWorld,calendar).development,undefined);
   const otherMap=cityMapProjection(observerWorld);
   assert.equal(otherMap.registeredShellCount,map.registeredShellCount);
   assert.equal(otherMap.developmentPlots,undefined);
   assert.equal(otherMap.plots.filter(x=>x.siteId===siteId).length,i===2?1:0);
   assert(!otherMap.plots.find(x=>x.siteId===siteId)?.development);
   // An acquired quote cannot reveal remote status after real travel.
   if(i===0){
    const moved=structuredClone(s);act(moved,'walk 3');
    assert.equal(moved.people[moved.playerId].locationWard,3);
    assert.deepEqual(developmentProjection(moved,moved.people[moved.playerId]),[]);
   }
   // Corrupt record denial is an isolated negative test, not gameplay.
   if(i>0){const bad=structuredClone(s);bad.events=bad.events.filter(e=>!(e[2]?.kind==='project'&&e[2]?.parcel===id));assert.deepEqual(developmentProjection(bad,bad.people[bad.playerId]),[]);}
   console.log(stage,map.registeredShellCount,'physical, actual clinic excluded; other observer gets no development record');
  }
 }finally{if(!external)rmSync(dir,{recursive:true,force:true});}
});
