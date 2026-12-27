// All characters reserve the same integer quarter-hour clock.
export const UNITS_PER_HOUR=4,UNITS_PER_DAY=96,UNITS_PER_WEEK=672,UNITS_PER_DAYPART=16,WORK_DAYS_PER_WEEK=5;
const durations={leaseoutlet:4,postindustrialwage:4,transitrestartreview:2,transitrestart:4,postworkoffer:4,readworkoffer:2,applyworkoffer:4,readexternal:2,tradeexternal:4,readfreight:2,orderfreight:4,readcommodityask:2,setcommodityask:4,readsource:2,foundsource:4,declinesource:2,readpolicy:2,reviewpolicy:4,readdevelopment:2,builddevelopment:4,buildapproach:4,offerchildlesson:2,childlesson:16,readjob:2,readtraining:2,localtraining:16,industryresign:2,offerlesson:2,staffedstudy:16,inspectbusinessinput:2,buybusinessinput:4,offercapital:4,fundwork:4,declinecapital:4,transitcapacity:2,transitexpand:4,transitwages:2,transitwagerequest:4,transitwageapprove:4,transitwagerefuse:4,transitresign:2,transitretire:2,transitjobs:2,transitapply:4,fundstall:4,searchprovision:2,shareprovision:2,wardapply:4,wardresign:4,consultclinic:4,holdpremise:2,listpremise:4,readpremise:2,buypremise:4,reopenpremise:4,closepremise:4,retirepremise:4,reusepremise:16,incidentchoice:4,readassociation:2,associationreply:4,sleep:32,'forced rest':16,recovery:4,idle:1,prepare:2,eat:2,buybread:2,buyshoes:2,buyprovision:2,takeprovision:2,retainprovision:2,openstall:4,reopenstall:4,forwardorder:4,forwardcancel:2,work:16,shift:16,shop:2,visit:4,meet:4,court:4,gift:2,meal:2,familyvisit:8,askfamily:8,reconcile:8,researchfamily:4,study:16,publicapply:4,publicresign:2,lawfulapply:4,lawfulresign:2,rentroom:4,familyhome:4,loan:4,delegate:2,listshare:4,buyshare:4,industryinvest:4,transitbuy:4,exercise:4,go:0};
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


export function schedule(p){
 const a=p.schedule??={fatigue:0,awake:0,slept:0,last:null,work:{}};
 a.work??={};a.fatigue??=0;a.awake??=0;a.slept??=0;a.workDayUnits??=0;return a;
}

export const BLOCKS=['Early morning','Morning','Noon','Afternoon','Evening','Late night'];
export const WEEK_BLOCKS=42;
export const clockUnits=s=>s.clock.units??s.clock.elapsed*UNITS_PER_DAYPART;
export function calendar(s){const t=timeOf(clockUnits(s));return {...t,label:BLOCKS[t.block]};}
export function forced(p){const a=schedule(p);return a.fatigue>=8||a.awake>=6;}
export function fatigued(p){const a=schedule(p);return a.fatigue>=6||a.awake>=5;}
export function isOccupied(p,now){const a=p.schedule?.current;return !!a&&a.until>now&&!['idle','recovery','leisure'].includes(a.action);}
export function attended(s,p,firm){return !s.clock||(schedule(p).work[firm]||0)>0;}
