// Developer replay evidence projected only from the player's own acquired
// records, observed contact and actual clock. No hidden engine state.
import {start,act,census} from './game.mjs';
import {assignmentProjection} from './assignments.mjs';
import {calendar,clockUnits} from './action-time.mjs';
import {known,venueFor} from './social.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const replay=JSON.parse(readFileSync(new URL('assignment-established-day.json',import.meta.url),'utf8'));
const s=start(replay.seed),money=census(s).money;
for(const c of replay.prerequisites)act(s,c);
function snapshot(command){
 const p=s.people[s.playerId],cal=calendar(s);
 const present=s.people.filter(q=>q.id!==p.id&&known(p,q)&&q.locationWard===p.locationWard&&venueFor(s,q)!=null).map(q=>({id:q.id,name:q.name,observedWard:p.locationWard,venue:venueFor(s,q)}));
 return {command,clock:{unit:clockUnits(s),day:cal.day,hour:cal.hour,minute:cal.minute},player:{id:p.id,name:p.name,cash:p.cash,ward:p.locationWard,homeWard:p.homeWard,residence:p.residence.kind,foodPortions:p.foodStock??0,ownHeat:p.heat},presentKnownAdults:present,assignments:assignmentProjection(s,p)};
}
const rows=[snapshot(null)];for(const c of replay.day){act(s,c);rows.push(snapshot(c));}
const result={schema:'blackwater.assignment-day-visual.v1',notice:'Actual public ward-level replay and observed contact, not exact physical position; fictional ordinary assignment, no pressure or collection. Only actor-acquired information.',seed:replay.seed,clockUnits:rows.at(-1).clock.unit-rows[0].clock.unit,moneyConserved:census(s).money===money,rows};
writeFileSync(process.argv[2]||'assignment-established-projection.json',JSON.stringify(result,null,2)+'\n');
