import test from 'node:test';
import assert from 'node:assert/strict';
import {start,act} from './game.mjs';
import {scenePresence,stageSceneSlots,compileSceneSlots,sceneFrame,publicVenueFrame} from './scene-presence.mjs';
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

// The adapter does not change time, activity, or membership. This paired week
// uses two ordinary fresh full-world states and samples the exact 192 pauses.
test('public venue adapter projects all actual Monday and Sunday membership without inventing a stage or changing history',async()=>{
 const {startCampaign}=await import('./campaign-start.mjs'),{census}=await import('./game.mjs'),{clockUnits,PUBLIC_VENUES}=await import('./action-time.mjs');
 const {advanceUnits}=await import('./clock.mjs');const {createHash}=await import('node:crypto');
 const digest=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex');
 const candidate=startCampaign(1851),control=startCampaign(1851),money=census(candidate).money,counts={monday:{market:0,garden:0,'reading-room':0},sunday:{market:0,garden:0,'reading-room':0}};
 let observerChecks=0;const distinct={monday:{market:new Set(),garden:new Set(),'reading-room':new Set()},sunday:{market:new Set(),garden:new Set(),'reading-room':new Set()}};
 for(let n=0;n<672;n++){
  assert.equal(clockUnits(candidate),n);assert.equal(clockUnits(control),n);
  if(n<96||n>=576){
   const day=n<96?'monday':'sunday',before=digest(candidate);assert.equal(before,digest(control));
   for(const [venue,ward] of Object.entries(PUBLIC_VENUES)){
    const original=scenePresence(control,{venue,ward}),view=publicVenueFrame(candidate,{mode:'developer',venue});
    assert.equal(view.schema,'blackwater.public-venue-presence.v1');assert.deepEqual(view.scope,{id:'venue:'+venue,venue,ward,siteId:null,locationAuthority:'ward-level public venue'});assert.deepEqual(view.presence,original);counts[day][venue]+=original.people.length;for(const p of original.people)distinct[day][venue].add(p.actorId);
    if(venue==='market'){const old=sceneFrame(control,{mode:'developer',ward,venue});assert.equal(view.staging.status,'authored');assert.equal(view.staging.templateId,old.templateId);assert.deepEqual(view.staging.layout,old.layout);}
    else {assert.deepEqual(view.staging,{status:'not-authored',templateId:null,layout:null});assert.ok(view.presence.people.every(p=>!('anchor' in p)&&!('pose' in p)&&p.artAnchorOnly));}
    if(original.people.length){
     const viewer=original.people[0].actorId,player=publicVenueFrame(candidate,{mode:'player',venue,viewerId:viewer});
     assert.deepEqual(player.presence,scenePresence(control,{ward,venue,viewerId:viewer}));assert.ok(!('untrackedInWard' in player.presence));assert.ok(player.presence.people.every(p=>p.identityKnown||p.name===null));observerChecks++;
     const outsider=control.people.find(p=>!p.dead&&!p.departed&&!original.people.some(q=>q.actorId===p.id));assert.throws(()=>publicVenueFrame(candidate,{mode:'player',venue,viewerId:outsider.id}),/no current reservation/);
    }
   }
   assert.equal(digest(candidate),before,'read-only public venue projection changed simulation');
  }
  if(n===671)break;
  for(const state of [candidate,control]){advanceUnits(state,()=>{throw Error('Unexpected weekly settlement');},1);assert.equal(census(state).money,money);}
 }
 assert.equal(digest(candidate),digest(control));
 assert.deepEqual(counts,{monday:{market:167,garden:307,'reading-room':356},sunday:{market:1185,garden:0,'reading-room':0}});
 assert.deepEqual(Object.fromEntries(Object.entries(distinct.monday).map(([k,v])=>[k,v.size])),{market:7,garden:12,'reading-room':17});
 assert.ok(observerChecks>0);
 console.log('PUBLIC_VENUE_PAIRED',JSON.stringify({counts,distinct:Object.fromEntries(Object.entries(distinct).map(([d,v])=>[d,Object.fromEntries(Object.entries(v).map(([k,s])=>[k,s.size]))])),observerChecks,finalHash:digest(candidate),money}));
});
test('ordinary sixpence player reaches actual garden and reading-room and only receives presence in their current venue',async()=>{
 const {startCampaign}=await import('./campaign-start.mjs'),{clockUnits}=await import('./action-time.mjs'),{dayOrder,step}=await import('../presentation/living/bridge.mjs'),{census}=await import('./game.mjs');
 const s=startCampaign(1851),p=s.people[s.playerId],money=census(s).money;
 for(const [action,arg] of [['walk','3'],['work','12'],['work','12'],['rentroom','']])dayOrder(s,action,arg);
 assert.equal(p.residence.kind,'rented');
 const observed={};
 while(clockUnits(s)<300&&(!observed.garden||!observed['reading-room'])){
  step(s);const a=p.schedule?.current;if(!['garden','reading-room'].includes(a?.venue)||a.start>clockUnits(s)||a.until<=clockUnits(s)||observed[a.venue])continue;
  const before=structuredClone(s),f=publicVenueFrame(s,{mode:'player',venue:a.venue,viewerId:p.id});
  assert.equal(f.staging.status,'not-authored');assert.equal(f.staging.layout,null);assert.equal(f.scope.siteId,null);assert.ok(f.presence.people.some(q=>q.actorId===p.id&&q.identityKnown));
  assert.ok(!('untrackedInWard' in f.presence));assert.ok(f.presence.people.every(q=>q.identityKnown||q.name===null));
  assert.throws(()=>publicVenueFrame(s,{mode:'player',venue:a.venue==='garden'?'reading-room':'garden',viewerId:p.id}),/no current reservation/);
  assert.throws(()=>publicVenueFrame(s,{mode:'player',venue:a.venue,ward:7,viewerId:p.id}),/does not belong/);
  assert.throws(()=>publicVenueFrame(s,{mode:'developer',venue:'street'}),/recorded public venue/);
  assert.throws(()=>publicVenueFrame(s,{mode:'player',venue:a.venue}),/explicit/);
  assert.deepEqual(s,before);
  observed[a.venue]={unit:clockUnits(s),ward:f.scope.ward,actual:f.presence.people.length,anonymous:f.presence.people.filter(q=>!q.identityKnown).length,staging:f.staging.status};
 }
 assert.ok(observed.garden&&observed['reading-room']);assert.equal(census(s).money,money);
 console.log('PUBLIC_VENUE_PLAYER',JSON.stringify(observed));
});
