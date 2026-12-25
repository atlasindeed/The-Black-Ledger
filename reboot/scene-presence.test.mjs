import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act} from './game.mjs';
import {scenePresence,stageSceneSlots,compileSceneSlots,sceneFrame} from './scene-presence.mjs';
function weekend(){const s=start();act(s,'idle 157h');act(s,'idle 15m');return s;}
test('a frozen actual market reservation provides named developer cast with no state mutation',()=>{
 const s=weekend(),before=structuredClone(s),v=scenePresence(s,{ward:3,venue:'market'});
 assert.equal(v.time.weekday,7);assert.equal(v.time.hour,13);assert.equal(v.time.minute,15);assert.equal(v.people.length,39);
 assert.ok(v.people.every(p=>p.name&&p.from<=v.unit&&p.until>v.unit&&p.venue==='market'));
 const slots=Array.from({length:39},(_,id)=>({id:'slot-'+id,pose:id%2?'standing':'leaning'}));
 const a=stageSceneSlots(v,slots,'market-entrance'),b=stageSceneSlots(v,slots,'market-entrance');
 assert.deepEqual(a,b);assert.equal(new Set(a.posed.map(p=>p.slotId)).size,39);assert.equal(a.omitted.length,0);assert.deepEqual(s,before);
});
test('a player-facing cast needs actual venue presence and reveals only acquired identities',()=>{
 const s=weekend(),v=scenePresence(s,{ward:3,venue:'market'}),observer=v.people[0].actorId;
 const player=scenePresence(s,{ward:3,venue:'market',viewerId:observer});
 assert.equal(player.people.length,39);assert.ok(player.people.some(p=>!p.identityKnown&&p.name===null));
 assert.ok(player.people.find(p=>p.actorId===observer).identityKnown);
 assert.throws(()=>scenePresence(s,{ward:3,venue:'market',viewerId:s.playerId}),/no current reservation/);
 assert.equal(scenePresence(s,{ward:2,venue:'market'}).people.length,0);
 const bounded=stageSceneSlots(v,[{id:'foreground'}]);assert.equal(bounded.posed.length,1);assert.equal(bounded.omitted.length,38);
});

test('authored crowd clusters fill an actual cast, prioritize focus, and avoid intersecting anchors',()=>{
 const s=weekend(),before=structuredClone(s),v=scenePresence(s,{ward:3,venue:'market'}),slots=compileSceneSlots('market-hall-study');
 const focus=v.people.at(-1).actorId,layout=stageSceneSlots(v,slots,'market-hall-study',focus);
 assert.equal(layout.posed.length,39);assert.equal(layout.omitted.length,0);assert.equal(layout.posed[0].actorId,focus);assert.equal(layout.posed[0].layer,'foreground');
 for(let i=0;i<layout.posed.length;i++)for(let j=i+1;j<layout.posed.length;j++){const a=layout.posed[i].anchor,b=layout.posed[j].anchor;assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>=.86);}
 assert.ok(layout.posed.some(a=>a.group==='left-counter')&&layout.posed.some(a=>a.group==='right-counter'));assert.deepEqual(s,before);assert.ok(v.people.every(p=>p.purpose==='leisure'));
});

test('actual bakery proprietor is present only at her registered workplace during the real paid work schedule; art anchors require matching action',()=>{
 const s=start();act(s,'idle 9h');
 const firm=s.firms[12],site=s.propertySites.sites.find(x=>x.occupant===firm.id),before=structuredClone(s);
 assert.ok(site);const v=scenePresence(s,{ward:3,venue:'workplace',siteId:site.id});
 assert.equal(v.siteId,site.id);assert.equal(v.buildingId,site.buildingId);
 assert.ok(v.people.some(p=>p.actorId===firm.owner&&p.purpose==='work'));
 assert.ok(v.people.every(p=>s.people[p.actorId].schedule.current.firm===firm.id));
 const slots=compileSceneSlots('ordinary-workshop');
 assert.ok(slots.every(a=>a.actions.includes('work')));
 const staged=stageSceneSlots(v,slots,site.id,firm.owner);
 assert.equal(staged.omitted.length,0);assert.equal(staged.posed[0].actorId,firm.owner);
 const own=scenePresence(s,{ward:3,venue:'workplace',siteId:site.id,viewerId:firm.owner});
 assert.ok(own.people.some(p=>p.actorId===firm.owner&&p.identityKnown));
 assert.throws(()=>scenePresence(s,{ward:3,venue:'workplace',siteId:site.id,viewerId:s.playerId}),/no current reservation/);
 assert.throws(()=>scenePresence(s,{ward:2,venue:'workplace',siteId:site.id}),/does not belong/);
 assert.deepEqual(s,before);
 const vacant=s.propertySites.sites.find(x=>x.ward===site.ward&&x.occupant==null);
 assert.equal(scenePresence(s,{ward:3,venue:'workplace',siteId:vacant.id}).people.length,0);
 act(s,'idle 10h');assert.ok(!scenePresence(s,{ward:3,venue:'workplace',siteId:site.id}).people.some(p=>p.actorId===firm.owner));
});
test('purpose restrictions apply deterministically to scene staging and never invent an activity',()=>{
 const s=weekend(),v=scenePresence(s,{ward:3,venue:'market'}),slots=compileSceneSlots('ordinary-workshop');
 const staged=stageSceneSlots(v,slots);
 assert.equal(staged.posed.length,0);assert.equal(staged.omitted.length,v.people.length);
});

test('single versioned renderer frame binds existing actual cast, registered site and compatible slots without revealing private actor identity',()=>{
 const s=start();act(s,'idle 9h');const site=s.propertySites.sites.find(x=>x.occupant===12),owner=s.firms[12].owner,before=structuredClone(s);
 const frame=sceneFrame(s,{mode:'developer',ward:3,venue:'workplace',siteId:site.id,focusActorId:owner});
 assert.equal(frame.schema,'blackwater.scene-frame.v1');assert.equal(frame.templateId,'ordinary-workshop');
 assert.equal(frame.presence.buildingId,site.buildingId);assert.equal(frame.layout.posed[0].actorId,owner);
 assert.deepEqual(sceneFrame(s,{mode:'developer',ward:3,venue:'workplace',siteId:site.id,focusActorId:owner}),frame);
 assert.throws(()=>sceneFrame(s,{mode:'player',ward:3,venue:'workplace',siteId:site.id}),/explicit/);
 assert.throws(()=>sceneFrame(s,{mode:'developer',ward:3,venue:'workplace',siteId:site.id,templateId:'market-hall-study'}),/matching/);
 assert.throws(()=>sceneFrame(s,{mode:'developer',ward:3,venue:'workplace',siteId:site.id,focusActorId:s.playerId}),/not present/);
 assert.deepEqual(s,before);
 const market=weekend(),people=scenePresence(market,{ward:3,venue:'market'}).people;
 const player=sceneFrame(market,{mode:'player',ward:3,venue:'market',viewerId:people[0].actorId});
 assert.ok(player.presence.people.some(p=>!p.identityKnown&&p.name===null));assert.ok(!('untrackedInWard' in player.presence));
 assert.equal(player.layout.posed.length+player.layout.omitted.length,player.presence.people.length);
});
