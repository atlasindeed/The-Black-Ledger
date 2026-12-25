// Actual safe actor-owned projected replay snapshots; no hidden venue facts.
import {start,act,census} from './game.mjs';
import {assignmentProjection,assignmentRoleCatalog} from './assignments.mjs';
import {calendar,clockUnits} from './action-time.mjs';
import {known,venueFor} from './social.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const rb=JSON.parse(readFileSync(new URL('assignment-reception-replays.json',import.meta.url),'utf8'));
function snap(s,command){
 const p=s.people[s.playerId],cal=calendar(s);
 return {command,clock:{unit:clockUnits(s),day:cal.day,hour:cal.hour,minute:cal.minute},player:{id:p.id,name:p.name,cash:p.cash,ward:p.locationWard,homeWard:p.homeWard,residence:p.residence.kind,foodPortions:p.foodStock??0,ownHeat:p.heat,school:p.school},
 presentKnownAdults:s.people.filter(q=>q.id!==p.id&&known(p,q)&&q.locationWard===p.locationWard&&venueFor(s,q)!=null).map(q=>({id:q.id,name:q.name,observedWard:p.locationWard,venue:venueFor(s,q)})),assignments:assignmentProjection(s,p)};
}
const cases=[];
for(const r of rb.cases){const s=start(rb.seed),money=census(s).money;for(const c of r.prerequisites)act(s,c);const rows=[snap(s,null)];for(const c of r.day){act(s,c);rows.push(snap(s,c));}const units=rows.at(-1).clock.unit-rows[0].clock.unit;if(units!==96||census(s).money!==money)throw Error('Replay invariant '+r.name);cases.push({name:r.name,role:r.role,units,moneyConserved:true,rows});}
writeFileSync(process.argv[2]||'assignment-reception-projections.json',JSON.stringify({schema:'blackwater.assignment-role-visual.v1',notice:'Actual ordinary non-transactional adult reception/desk role, no adult or substance services, no hidden facts or exact private positions.',seed:rb.seed,roleCatalog:assignmentRoleCatalog(),cases},null,2)+'\n');
