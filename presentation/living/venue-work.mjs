// Fictional authored public frontage, distinct from concealed venue activity.
// Only the original public tavern label is authored here. Do not infer that
// every private market, owner, employee or affiliation has a public sign.
import {readFileSync} from 'node:fs';
import {act} from '../../reboot/game.mjs';
import {eligible,vacancies} from '../../reboot/careers.mjs';
import {clockUnits,isOccupied,actionUnits} from '../../reboot/action-time.mjs';
import {wageEvidence} from '../../reboot/named-income.mjs';
const descriptors=JSON.parse(readFileSync(new URL('venue-frontages.json',import.meta.url),'utf8'));
const actor=s=>s.people[s.playerId];
function localFrontage(s,p,siteId){
 const sign=descriptors.find(x=>x.siteId===siteId&&x.advertisedType==='tavern');
 if(!sign||!p||p.dead||p.departed||s.gameOver)return null;
 const site=s.propertySites?.sites.find(x=>x.id===siteId);
 const b=s.firms[site?.occupant];
 if(!site||site.ward!==s.wards[p.locationWard]?.name||!b||b.id!==sign.firmId||b.closed||b.name!==sign.advertisedName||b.ward!==site.ward)return null;
 return {site,b,sign};
}
function receipt(p,b){
 return wageEvidence(p).flatMap(x=>x.sources.filter(y=>y.channel==='casual firm'&&y.employer===b.id)).reduce((t,r)=>({paid:t.paid+r.paid,shifts:t.shifts+r.transfers}),{paid:0,shifts:0});
}
function actorAvailable(s,p){
 const now=clockUnits(s);
 return !!p.rep&&p.age>=18&&!p.sick&&!(p.restrictedUntil>now)&&!isOccupied(p,now)&&!(p.schedule?.awake>=6||p.schedule?.fatigue>=8);
}
export function observeVenueFrontage(s,siteId){
 const p=actor(s),f=localFrontage(s,p,siteId);
 if(!f)throw Error('Visit the actual public tavern frontage.');
 // Ordinary public observation: no clock advancement or payment.
 const r={siteId:siteId,name:f.sign.advertisedName,kind:f.sign.advertisedType,ward:p.locationWard,revision:f.site.revision,firm:f.b.id,week:s.week,unit:clockUnits(s)};
 (p.knownVenueFrontages??={})[siteId]=r;
 return publicRecord(r);
}
const publicRecord=r=>({siteId:r.siteId,name:r.name,kind:r.kind,ward:r.ward,week:r.week,unit:r.unit});
function current(s,p,f){
 const r=p.knownVenueFrontages?.[f.site.id];
 return !!r&&r.week===s.week&&r.unit===clockUnits(s)&&r.revision===f.site.revision&&r.firm===f.b.id&&r.name===f.sign.advertisedName&&r.kind===f.sign.advertisedType&&r.ward===p.locationWard;
}
function allowed(s,p,b){
 const available=actorAvailable(s,p),earned=receipt(p,b),capable=available&&eligible(p,b)&&p.job===null;
 // Affiliation is own earned eligibility, never a public affiliation list.
 const joined=!!b.house&&p.house===b.house;
 return {earned,joined,
  shift:capable,
  affiliation:capable&&earned.shifts>0&&!p.house&&!!b.house&&!!s.orgs[b.house]?.active&&(p.rep[b.house]||0)>=2,
  appointment:capable&&earned.shifts>0&&joined&&vacancies(s,b)>0&&(p.rep[b.house]||0)>=2&&(p.trust[b.owner]||0)>=1
 };
}
export function venueWorkView(s){
 const p=actor(s),nearby=[],observed=[];
 for(const sign of descriptors){
  const f=localFrontage(s,p,sign.siteId);
  if(!f)continue;
  // Until the viewer actually reads the local frontage, expose only its
  // selectable physical site. No identity is claimed from remote knowledge.
  nearby.push({siteId:f.site.id,label:'Public frontage',observe:true});
  if(!current(s,p,f))continue;
  const q=allowed(s,p,f.b),r=p.knownVenueFrontages[f.site.id];
  observed.push({...publicRecord(r),earned:{...q.earned},affiliationHeld:q.joined,appointed:p.job===f.b.id,
   actions:{shift:q.shift,affiliation:q.affiliation,appointment:q.appointment},
   minutes:{shift:actionUnits('work')*15,affiliation:actionUnits('join')*15,appointment:actionUnits('apply')*15}});
 }
 return {nearby,observed};
}
export function venueWorkAction(s,action,siteId){
 if(action==='observe')return {observation:observeVenueFrontage(s,siteId)};
 const p=actor(s),f=localFrontage(s,p,siteId);
 if(!f||!current(s,p,f))throw Error('A current locally observed public frontage is required.');
 const q=allowed(s,p,f.b);
 if(!['shift','affiliation','appointment'].includes(action)||!q[action])throw Error('This local venue action is not currently available.');
 // Fixed mapping to the same validated fictional game commands, no arbitrary
 // actor, target, command text, violent interaction or hidden goods action.
 const command=action==='shift'?'work '+f.b.id:action==='affiliation'?'join '+f.b.house:'apply '+f.b.id;
 const result=act(s,command),after=receipt(p,f.b);
 return {action,forcedRest:!!result?.forcedRest,actualWage:after.paid-q.earned.paid,appointed:p.job===f.b.id,affiliationHeld:!!f.b.house&&p.house===f.b.house};
}
