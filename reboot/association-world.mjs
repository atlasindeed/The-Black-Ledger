// Optional, isolated simulation candidate. A fictional club affiliation is an
// actor relationship; its review is not a job, quest, or crime technique.
import {pay} from './market.mjs';
import {event} from "./actor-records.mjs";
import {depart} from './organizations.mjs';
import {actionUnits,timeOf} from './action-time.mjs';

export const ASSOCIATION_COMMANDS=new Set(['readassociation','associationreply']);
const now=s=>s.clock?.units??0;
const period=s=>Math.floor((s.week-1)/4);
const live=p=>p?.rep&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!p.barred;
const choices=['renew','decline','withdraw'];
const DUES=2;
export function enableAssociationWorld(s){s.associationWorld??={enabled:true};return s;}
function reject(ok,message){if(!ok)throw Error(message);}
function venue(s,p,id){
 const b=s.firms[id],g=s.orgs[p.house];
 reject(live(p)&&s.people[p.id]===p,'Actor is unavailable');
 reject(g?.active&&b&&!b.closed&&b.org===g.id,'No available association notice');
 // Membership alone does not grant knowledge of a remote property. A member
 // has firsthand access only at a venue at which they work or own a share.
 reject(p.job===id||b.owner===p.id||(b.shares?.[p.id]||0)>0,'No established connection to that venue');
 reject(p.locationWard===s.wards.findIndex(w=>w.name===b.ward),'Visit the known venue in person');
 return {b,g};
}
function readiness(s,p){const a=p.schedule||{};reject(!a.current||a.current.until<=now(s)||['idle','leisure','recovery'].includes(a.current.action),'Actor is occupied');reject((a.fatigue||0)<8&&(a.awake||0)<6,'Actor needs rest');}
export function prepareAssociation(s,p,line){
 reject(s.associationWorld?.enabled,'Association world is not enabled');
 const [cmd,site,decision,...extra]=line.trim().split(/\s+/),id=Number(site);
 reject(ASSOCIATION_COMMANDS.has(cmd)&&site!=null&&Number.isSafeInteger(id)&&id>=0&&!extra.length,'Choose a known venue and one response');
 const {g}=venue(s,p,id);
 readiness(s,p);
 const old=p.associationNotice;
 if(cmd==='readassociation'){
  reject(decision==null,'Use readassociation VENUE');
  reject(!old||old.period!==period(s)||old.org!==g.id,'Already read this period’s notice');
 }else{
  reject(choices.includes(decision),'Choose renew, decline or withdraw');
  reject(old&&old.period===period(s)&&old.org===g.id&&old.site===id,'Read this notice in person first');
  reject(!old.response,'Already responded to this notice');
  if(decision==='renew')reject(p.cash>=old.dues,'Cannot afford the optional dues');
 }
 return {action:cmd,site:id,org:g.id,period:period(s),...(decision?{decision}:{}),units:actionUnits(cmd)};
}
// Settle at completion, not initiation. Expired local notices never result
// in payment or resignation. Both player and NPC use this exact function.
export function finishAssociation(s,p,act){
 if(!ASSOCIATION_COMMANDS.has(act.action))return;
 try{
  const {b,g}=venue(s,p,act.site);
  reject(act.period===period(s)&&act.org===g.id,'Notice changed during the appointment');
  if(act.action==='readassociation'){
   p.associationNotice={site:b.id,venue:b.name,org:g.id,name:g.name,period:act.period,dues:DUES,observedUnit:now(s)};
   event(s,p.name+' read a membership review at '+b.name,'association notice',[p.id],{org:g.id,firm:b.id});
   return;
  }
  const n=p.associationNotice;
  reject(n&&n.org===g.id&&n.site===b.id&&n.period===act.period&&!n.response,'Notice is no longer current');
  if(act.decision==='renew')reject(p.cash>=n.dues,'Cannot afford the optional dues');
  const beforeJob=p.job,beforeOrg=p.house;
  if(act.decision==='renew')pay(p,g,n.dues,'voluntary association dues');
  if(act.decision==='withdraw')depart(s,p);
  const outcome={site:b.id,org:g.id,period:n.period,observedUnit:n.observedUnit,unit:now(s),response:act.decision,amount:act.decision==='renew'?n.dues:0,beforeJob,afterJob:p.job,beforeOrg,afterOrg:p.house};
  n.response=act.decision;
  (p.associationHistory??=[]).push(outcome);
  event(s,p.name+' chose '+act.decision+' at '+b.name,'association response',[p.id],outcome);
 }catch(e){
  (p.associationHistory??=[]).push({site:act.site,org:act.org,period:act.period,unit:now(s),response:'lapsed',reason:e.message,amount:0});
 }
}
// No hidden accounts, targets, wealth or incident details enter this choice.
// The actor sees the same specific notice and may simply decline.
export function chooseAssociation(s,p){
 if(!s.associationWorld?.enabled||!live(p)||!p.house||p.id===s.playerId)return null;
 const t=timeOf(now(s));if(t.dayUnit<68||t.dayUnit>=80)return null;
 const n=p.associationNotice;
 if(n?.period===period(s)&&n.org===p.house){
  if(n.response)return null;
  const decision=(p.record>0&&p.traits?.pride<.55&&p.job!=null)?'withdraw':p.cash>=n.dues+8&&(p.rep[p.house]||0)>=1?'renew':'decline';
  try{return prepareAssociation(s,p,'associationreply '+n.site+' '+decision);}catch{return null;}
 }
 const b=s.firms.find(b=>b.org===p.house&&!b.closed&&(b.owner===p.id||p.job===b.id||(b.shares?.[p.id]||0)>0)&&p.locationWard===s.wards.findIndex(w=>w.name===b.ward));
 if(!b)return null;
 try{return prepareAssociation(s,p,'readassociation '+b.id);}catch{return null;}
}
export function associationView(s,p){
 const n=p.associationNotice;
 const incidents=(p.incidentChoices||[]).slice(-8).map(h=>h.unit+' · '+h.offence+' · '+h.outcome);
 if(!n)return ['No membership notice acquired. Read at a known affiliated workplace.',...incidents].join('\n');
 return ['Membership review · '+n.name+' · '+n.venue,'Observed unit '+n.observedUnit+' · period '+n.period,'Optional dues '+n.dues+'d · '+(n.response||'awaiting decision'),...(p.associationHistory||[]).slice(-8).map(h=>h.unit+' · '+h.response+' · '+h.amount+'d'),...incidents].join('\n');
}

// Existing abstract theft card, not a new procedure. An established
// workplace creates a fictional choice only, not knowledge of its inventory.
// No list of potential victims or stock is generated.
import {encounter} from './encounters.mjs';
export const INCIDENT_COMMAND='incidentchoice';
function incidentVenue(s,p,id){
 const b=s.firms[id];
 reject(live(p)&&s.people[p.id]===p,'Actor is unavailable');
 reject(b&&!b.closed&&p.job===id&&b.owner!==p.id,'No established workplace encounter');
 reject(p.locationWard===s.wards.findIndex(w=>w.name===b.ward),'Visit your workplace in person');
 return b;
}
export function prepareIncident(s,p,line){
 reject(s.associationWorld?.enabled,'Association world is not enabled');
 const [cmd,site,choice,...extra]=line.trim().split(/\s+/),id=Number(site);
 reject(cmd===INCIDENT_COMMAND&&site!=null&&Number.isSafeInteger(id)&&!extra.length&&['attempt','decline'].includes(choice),'Choose an established workplace and attempt or decline');
 incidentVenue(s,p,id);readiness(s,p);
 reject(!p.incidentChoices?.some(x=>x.period===period(s)),'Already made this period’s encounter decision');
 return {action:cmd,site:id,choice,period:period(s),units:actionUnits(choice==='attempt'?'theft':'incidentchoice')};
}
export function finishIncident(s,p,act){
 if(act.action!==INCIDENT_COMMAND)return;
 const result={period:act.period,firm:act.site,unit:now(s),choice:act.choice,offence:'theft'};
 try{
  incidentVenue(s,p,act.site);
  reject(act.period===period(s),'Encounter expired');
  if(act.choice==='attempt'){
   const at=s.events.length;
   encounter(s,p,'theft',act.site);
   const card=s.events.slice(at).find(e=>e[2].kind==='theft'&&e[2].actors.includes(p.id));
   result.outcome=card?.[2].success?'property loss':'failed draw';
   result.item=card?.[2].item??null;
   result.record=p.record;
  }else result.outcome='declined';
 }catch(e){result.outcome='unavailable';}
 (p.incidentChoices??=[]).push(result);
 event(s,p.name+' completed a fictional property encounter decision: '+result.outcome,'incident choice',[p.id],result);
}
export function chooseIncident(s,p){
 if(!s.associationWorld?.enabled||!live(p)||p.id===s.playerId||p.job==null||p.incidentChoices?.some(x=>x.period===period(s)))return null;
 const t=timeOf(now(s));if(t.dayUnit<68||t.dayUnit>=72)return null;
 const choice=p.traits?.greed>.35&&p.virtue!=='diligence'?'attempt':'decline';
 try{return prepareIncident(s,p,INCIDENT_COMMAND+' '+p.job+' '+choice);}catch{return null;}
}
