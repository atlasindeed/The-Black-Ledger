// All characters reserve the same integer quarter-hour clock.
export const UNITS_PER_HOUR=4,UNITS_PER_DAY=96,UNITS_PER_WEEK=672,UNITS_PER_DAYPART=16,WORK_DAYS_PER_WEEK=5;
const durations={sleep:32,'forced rest':16,recovery:4,idle:1,prepare:2,eat:2,buybread:2,work:16,shift:16,shop:2,visit:4,meet:4,court:4,gift:2,meal:2,familyvisit:8,askfamily:8,reconcile:8,researchfamily:4,study:16,publicapply:4,publicresign:2,rentroom:4,familyhome:4,loan:4,delegate:2,listshare:4,buyshare:4,industryinvest:4,transitbuy:4,exercise:4,go:0};
export function actionUnits(activity){
 const a=typeof activity==='string'?{action:activity}:activity;
 if(!a?.action)throw Error('Action duration needs an action');
 if(a.action==='travel')return a.route==null?4:Math.min(5,Math.max(2,3+(a.hops||1)-1));
 return durations[a.action]??16;
}
export function timeOf(units){
 if(!Number.isSafeInteger(units)||units<0)throw Error('Invalid quarter-hour clock');
 const dayUnit=units%UNITS_PER_DAY,minutes=dayUnit*15;
 return {day:Math.floor(units/UNITS_PER_DAY)+1,weekday:Math.floor(units/UNITS_PER_DAY)%7+1,week:Math.floor(units/UNITS_PER_WEEK)+1,hour:Math.floor(minutes/60),minute:minutes%60,dayUnit,block:Math.floor(dayUnit/UNITS_PER_DAYPART)};
}
export function reserveActor(p,activity,start,units=actionUnits(activity)){
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(units)||units<=0)throw Error('Invalid action reservation');
 const a=p.schedule??={};if(a.busyUntil>start)throw Error('Actor is already occupied');
 a.current={...(typeof activity==='string'?{action:activity}:activity),start,until:start+units};a.busyUntil=start+units;return a.current;
}
export function budget(actions){return actions.reduce((n,a)=>n+(typeof a==='number'?a:actionUnits(a)),0);}
export const PUBLIC_VENUES={market:3,garden:5,'reading-room':0};
export const venueAt=ward=>Object.keys(PUBLIC_VENUES).find(k=>PUBLIC_VENUES[k]===ward)??null;
// A deterministic leisure preference, not a location. The scheduler must travel.
// A weekly community market day gives different households a common public
// destination; every actor still travels and can choose or decline to attend.
export const preferredVenue=(person,day)=>day%7===0?'market':Object.keys(PUBLIC_VENUES)[(person.id+day)%3];
