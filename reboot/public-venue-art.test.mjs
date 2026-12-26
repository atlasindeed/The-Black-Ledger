import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';
import {clockUnits} from './action-time.mjs';
import {census} from './game.mjs';
import {publicVenueFrame,compileSceneSlots} from './scene-presence.mjs';
import {compilePublicVenueStudy,stagePublicVenueStudy} from './public-venue-art.mjs';
import {step,dayOrder} from '../presentation/living/bridge.mjs';
const dir=new URL('../presentation/public-venues/',import.meta.url);
const indices=JSON.parse(readFileSync(new URL('studies.json',dir),'utf8'));
const byVenue=Object.fromEntries(indices.map(i=>[i.venue,{index:i,bytes:readFileSync(new URL(i.anchorsFile,dir))}]));
const digest=x=>createHash('sha256').update(x).digest('hex'),stateHash=s=>digest(JSON.stringify(s));
const fitted=(s,opt)=>{const x=byVenue[opt.venue];return stagePublicVenueStudy(s,opt,x.index,x.bytes);};
test('exact original art-only manifest bytes compile to accepted clearance anchors and refuse altered data',()=>{
 assert.deepEqual(indices.map(i=>[i.venue,i.acceptedAnchors]),[['reading-room',7],['garden',15]]);
 const cast=JSON.parse(readFileSync(new URL('../presentation/living/cast.json',import.meta.url),'utf8'));
 for(const {index,bytes} of Object.values(byVenue)){
  assert.equal(digest(bytes),index.anchorManifestSha256);const {study,slots}=compilePublicVenueStudy(index,bytes);assert.equal(slots.length,index.acceptedAnchors);
  assert.deepEqual(slots.map(x=>x.anchor),study.accepted);
  for(const s of slots){assert(s.poses.every(p=>Array.isArray(cast.poses[p])));assert.equal(s.radius,.43);}
  assert.throws(()=>compilePublicVenueStudy(index,Buffer.concat([bytes,Buffer.from(' ')])),/hash does not match/);
  // Check the separately retained actual original geometry bytes when the
  // caller provides that asset package. Nothing here claims a live import.
  if(process.env.BLACKWATER_PUBLIC_VENUE_ASSET_ROOT){
   const asset=readFileSync(join(process.env.BLACKWATER_PUBLIC_VENUE_ASSET_ROOT,index.geometryFile));
   assert.equal(asset.length,index.geometryBytes);assert.equal(digest(asset),index.geometrySha256);
  }
 }
 assert.equal(compileSceneSlots('market-hall-study').length,54);
 assert.equal(compileSceneSlots('ordinary-workshop').length,14);
});
test('actual full-world garden and reading-room members fill only verified art slots, with exact overflow and no state change',()=>{
 const candidate=startCampaign(1851),control=startCampaign(1851),money=census(candidate).money;
 const counts={monday:{garden:{actual:0,staged:0,omitted:0,peak:0,peakOmitted:0},'reading-room':{actual:0,staged:0,omitted:0,peak:0,peakOmitted:0}},sunday:{garden:{actual:0,staged:0,omitted:0,peak:0,peakOmitted:0},'reading-room':{actual:0,staged:0,omitted:0,peak:0,peakOmitted:0}}};
 let overflowObservers=0;
 for(let n=0;n<672;n++){
  if(n<96||n>=576){
   const d=n<96?'monday':'sunday',before=stateHash(candidate);assert.equal(before,stateHash(control));
   for(const venue of Object.keys(byVenue)){
    const scope={mode:'developer',venue},base=publicVenueFrame(control,scope),frame=fitted(candidate,scope),{index,bytes}=byVenue[venue];
    assert.deepEqual(frame.presence,base.presence);assert.deepEqual(frame.scope,base.scope);
    assert.equal(base.staging.status,'not-authored');assert.equal(frame.study.status,'study-binding-only');assert.equal(frame.study.rendered,false);assert.equal(frame.scope.siteId,null);
    const members=base.presence.people.map(x=>x.actorId),posed=frame.layout.posed.map(x=>x.actorId),omitted=frame.layout.omitted;
    assert.equal(new Set([...posed,...omitted]).size,members.length);assert.deepEqual([...posed,...omitted].sort((a,b)=>a-b),members);assert.equal(posed.length,Math.min(members.length,index.acceptedAnchors));assert.equal(omitted.length,Math.max(0,members.length-index.acceptedAnchors));
    const {slots}=compilePublicVenueStudy(index,bytes);for(const p of frame.layout.posed){assert(p.illustrative);const slot=slots.find(x=>x.id===p.slotId);assert.deepEqual(p.anchor,slot.anchor);assert(slot.poses.includes(p.pose));}
    assert.deepEqual(fitted(candidate,scope),frame);
    const a=counts[d][venue];a.actual+=members.length;a.staged+=posed.length;a.omitted+=omitted.length;a.peak=Math.max(a.peak,members.length);a.peakOmitted=Math.max(a.peakOmitted,omitted.length);
    if(omitted.length){
     const viewer=omitted.at(-1),player=fitted(candidate,{mode:'player',venue,viewerId:viewer});assert.equal(player.layout.posed[0].actorId,viewer);assert.equal(player.layout.omitted.length,omitted.length);assert.equal(player.presence.untrackedInWard,undefined);assert.ok(player.presence.people.every(x=>x.identityKnown||x.name===null));overflowObservers++;
    }
   }
   assert.equal(stateHash(candidate),before);
  }
  if(n===671)break;step(candidate);step(control);assert.equal(census(candidate).money,money);assert.equal(census(control).money,money);
 }
 assert.equal(stateHash(candidate),stateHash(control));
 assert.equal(counts.monday.garden.actual,307);assert.equal(counts.monday['reading-room'].actual,356);assert.equal(counts.sunday.garden.actual,0);assert.equal(counts.sunday['reading-room'].actual,0);
 assert.equal(counts.monday.garden.omitted,0);assert.ok(counts.monday['reading-room'].omitted>0&&overflowObservers>0);
 console.log('VENUE_STUDY_PAIRED',JSON.stringify({counts,overflowObservers,finalHash:stateHash(candidate),money,externalGeometryVerified:!!process.env.BLACKWATER_PUBLIC_VENUE_ASSET_ROOT}));
});
test('ordinary player arrives at two actual public venues; viewer-local binding never fabricates people or location',()=>{
 const s=startCampaign(1851),p=s.people[s.playerId],found={},money=census(s).money;
 for(const [action,arg] of [['walk','3'],['work','12'],['work','12'],['rentroom','']])dayOrder(s,action,arg);
 while(clockUnits(s)<300&&Object.keys(found).length<2){
  step(s);const a=p.schedule?.current;if(!byVenue[a?.venue]||a.start>clockUnits(s)||a.until<=clockUnits(s)||found[a.venue])continue;
  const before=stateHash(s),view=fitted(s,{mode:'player',venue:a.venue,viewerId:p.id});
  assert.equal(view.study.rendered,false);assert.equal(view.scope.siteId,null);assert.equal(view.presence.untrackedInWard,undefined);assert.ok(view.presence.people.every(q=>q.identityKnown||q.name===null));assert.equal(view.layout.posed[0].actorId,p.id);
  const other=a.venue==='garden'?'reading-room':'garden';assert.throws(()=>fitted(s,{mode:'player',venue:other,viewerId:p.id}),/no current reservation/);
  assert.throws(()=>fitted(s,{mode:'player',venue:a.venue,viewerId:p.id,ward:7}),/does not belong/);
  assert.throws(()=>stagePublicVenueStudy(s,{mode:'player',venue:a.venue,viewerId:p.id},byVenue[other].index,byVenue[other].bytes),/does not match/);
  assert.equal(stateHash(s),before);
  found[a.venue]={unit:clockUnits(s),members:view.presence.people.length,staged:view.layout.posed.length,omitted:view.layout.omitted.length,anonymous:view.presence.people.filter(q=>!q.identityKnown).length,scope:view.scope.id,rendered:view.study.rendered};
 }
 assert.equal(Object.keys(found).length,2);assert.equal(census(s).money,money);
 console.log('VENUE_STUDY_PLAYER',JSON.stringify(found));
});
