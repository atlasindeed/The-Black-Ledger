// A read-only staging contract. It never advances the clock, creates an actor,
// changes a reservation or invents physical coordinates. The art client may
// choose an illustrative pose for an actually present person.
import {clockUnits,timeOf,PUBLIC_VENUES} from './action-time.mjs';
import {playerChoices} from './street-book.mjs';
import {known} from './social.mjs';
import {readFileSync} from 'node:fs';
const templates=JSON.parse(readFileSync(new URL('./scene-slot-templates.json',import.meta.url),'utf8'));
const alive=p=>p&&!p.dead&&!p.departed;
const hash=(t)=>{let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function currentReservation(s,p){
 const now=clockUnits(s),a=p.schedule?.current;
 return a&&a.start<=now&&a.until>now?a:null;
}
const publicActions=new Set(['leisure','buybread','buyprovision','shop','visit','meet']);
function sceneScope(s,ward,venue,siteId){
 if(siteId==null){
  if(venue==='workplace')throw Error('A workplace scene requires an occupied registered site');
  return {ward,venue,accept:a=>a?.venue===venue&&publicActions.has(a.action)};
 }
 if(venue!=='workplace'||typeof siteId!=='string')throw Error('A registered site requires workplace scope');
 const site=s.propertySites?.sites.find(x=>x.id===siteId);
 if(!site||site.ward!==s.wards[ward].name)throw Error('The registered site does not belong to this ward');
 const firm=site.occupant==null?null:s.firms[site.occupant];
 // An actual work reservation names the firm. Occupancy identifies its current
 // building; these are not independently fabricated room coordinates.
 return {ward,venue,siteId:site.id,buildingId:site.buildingId,accept:a=>!!firm&&!firm.closed&&a?.action==='work'&&a.firm===firm.id};
}
function venuePresent(s,p,scope){
 return p.locationWard===scope.ward&&scope.accept(currentReservation(s,p));
}
export function scenePresence(s,{ward,venue,viewerId=null,siteId=null}){
 if(!Number.isSafeInteger(ward)||!s.wards[ward]||typeof venue!=='string'||!venue)throw Error('An explicit ward and venue are required');
 const scope=sceneScope(s,ward,venue,siteId);
 const viewer=viewerId==null?null:s.people[viewerId];
 if(viewerId!=null&&(!alive(viewer)||!venuePresent(s,viewer,scope)))throw Error('The viewer has no current reservation at that venue');
 const now=clockUnits(s);
 const people=s.people.filter(p=>alive(p)&&venuePresent(s,p,scope)).map(p=>{
  const a=currentReservation(s,p),identityKnown=viewer==null||known(viewer,p);
  return {actorId:p.id,name:identityKnown?p.name:null,identityKnown,ward,venue,action:a.action,purpose:viewer==null?(a.purpose??a.action):a.action,from:a.start,until:a.until,artAnchorOnly:true};
 }).sort((a,b)=>a.actorId-b.actorId);
 // Coarse commute records describe settlement, not a precise present public
 // location. Report the blind spot instead of populating a scene by guesswork.
 const untracked=s.people.filter(p=>alive(p)&&!p.rep&&p.locationWard===ward&&!currentReservation(s,p)).length;
 return {unit:now,time:timeOf(now),ward,venue,...(scope.siteId?{siteId:scope.siteId,buildingId:scope.buildingId}:{}),viewerId,people,...(viewer==null?{untrackedInWard:untracked}:{})};
}
// Authored clusters are reusable scene-local art definitions, not navigation.
export function compileSceneSlots(templateId){
 const template=templates[templateId];if(!template)throw Error('Unknown scene template');
 return compileSceneTemplate(template);
}
export function compileSceneTemplate(template){
 return template.groups.flatMap(g=>g.offsets.map((offset,i)=>({id:g.id+':'+i,group:g.id,layer:g.layer,priority:g.priority,focus:!!g.focus,anchor:[g.origin[0]+offset[0],g.origin[1]+offset[1],g.origin[2]],radius:g.radius??.43,poses:g.poses,...(g.actions?{actions:g.actions}:{})})));
}
function noOverlap(a,b){
 if(!a.anchor||!b.anchor)return true;
 return Math.hypot(a.anchor[0]-b.anchor[0],a.anchor[1]-b.anchor[1])>=(a.radius??.4)+(b.radius??.4);
}
export function stageSceneSlots(presence,slots,sceneKey='default',focusActorId=null){
 if(!Array.isArray(slots)||slots.some(s=>!s||typeof s.id!=='string'||s.anchor&&(!Array.isArray(s.anchor)||s.anchor.length!==3||!s.anchor.every(Number.isFinite))||s.radius!=null&&(!Number.isFinite(s.radius)||s.radius<=0))||new Set(slots.map(s=>s.id)).size!==slots.length)throw Error('Scene slots need unique IDs and valid anchors');
 const available=slots.map(s=>({...s})).sort((a,b)=>(a.priority??0)-(b.priority??0)||a.id.localeCompare(b.id));
 const posed=[],used=[],omitted=[];
 const people=[...presence.people].sort((a,b)=>Number(b.actorId===focusActorId)-Number(a.actorId===focusActorId)||a.actorId-b.actorId);
 for(const person of people){
  let eligible=available.filter(s=>(!s.actions||s.actions.includes(person.action))&&used.every(u=>noOverlap(s,u)));
  if(person.actorId===focusActorId&&eligible.some(s=>s.focus))eligible=eligible.filter(s=>s.focus);
  if(!eligible.length){omitted.push(person.actorId);continue;}
  const priority=eligible[0].priority??0;eligible=eligible.filter(s=>(s.priority??0)===priority);
  const seed=hash([presence.unit,sceneKey,person.actorId].join(':'));
  const slot=eligible[seed%eligible.length];available.splice(available.indexOf(slot),1);used.push(slot);
  const options=slot.poses?.length?slot.poses:[slot.pose??'standing'];
  posed.push({actorId:person.actorId,slotId:slot.id,pose:options[hash(seed+':pose')%options.length],...(slot.anchor?{anchor:slot.anchor,group:slot.group,layer:slot.layer}:{}),illustrative:true});
 }
 return {unit:presence.unit,venue:presence.venue,posed,omitted};
}

// The one renderer-facing contract packages the same frozen scope and
// authored layout, rather than teaching a client to infer actor presence.
export function sceneFrame(s,{mode,ward,venue,siteId=null,viewerId=null,templateId=null,focusActorId=null}){
 if(!['developer','player'].includes(mode)||mode==='developer'&&viewerId!=null||mode==='player'&&!Number.isSafeInteger(viewerId))throw Error('Choose explicit developer or player scene scope');
 const presence=scenePresence(s,{ward,venue,siteId,viewerId});
 const selected=templateId??Object.keys(templates).find(id=>templates[id].venue===venue);
 if(!selected||templates[selected]?.venue!==venue)throw Error('No matching authored scene template');
 if(focusActorId!=null&&!presence.people.some(p=>p.actorId===focusActorId))throw Error('Focus actor is not present');
 const slots=compileSceneSlots(selected),layout=stageSceneSlots(presence,slots,siteId??venue,focusActorId);
 const choices=mode==='player'?playerChoices(s,s.people[viewerId],new Set(layout.posed.map(x=>x.actorId))):{};
 return {schema:'blackwater.scene-frame.v1',mode,templateId:selected,presence,layout,...choices};
}

// Public venues already have canonical ward-level keys and actual timed
// reservations. Expose that membership even where authored stage art does
// not exist. This remains a logical scene scope, never a parcel, waypoint,
// street coordinate, or permission to observe from another venue.
export function publicVenueFrame(s,{mode,venue,ward=null,viewerId=null}){
 if(!['developer','player'].includes(mode)||mode==='developer'&&viewerId!=null||mode==='player'&&!Number.isSafeInteger(viewerId))throw Error('Choose explicit developer or player scene scope');
 if(typeof venue!=='string'||!Object.hasOwn(PUBLIC_VENUES,venue))throw Error('Choose a recorded public venue');
 const canonicalWard=PUBLIC_VENUES[venue];
 if(ward!==null&&ward!==canonicalWard)throw Error('The public venue does not belong to this ward');
 const scope={ward:canonicalWard,venue,viewerId},templateId=Object.keys(templates).find(id=>templates[id].venue===venue)??null;
 // For an already authored venue, use the exact existing stage contract.
 // Otherwise do not synthesize a generic pose, room, anchor or slot.
 const staged=templateId?sceneFrame(s,{...scope,mode,templateId}):null;
 const presence=staged?.presence??scenePresence(s,scope);
 return {schema:'blackwater.public-venue-presence.v1',mode,scope:{id:'venue:'+venue,venue,ward:canonicalWard,siteId:null,locationAuthority:'ward-level public venue'},
  presence,staging:staged?{status:'authored',templateId,layout:staged.layout}:{status:'not-authored',templateId:null,layout:null}};
}
