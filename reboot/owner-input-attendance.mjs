// The existing timed work reservation is the authority for self-employed
// proprietor attendance. Record the actual named titleholder at their
// operating site's ward; no wage or extra work capacity is granted here.
import {inputs} from './commerce.mjs';
import {lawfulStandaloneFirm} from './market.mjs';
import {clockUnits,UNITS_PER_WEEK,UNITS_PER_DAYPART} from './action-time.mjs';
const alive=p=>p&&!p.dead&&!p.departed;
const own=(s,b,p)=>s.clock&&!!b&&s.firms[b.id]===b&&!b.closed&&lawfulStandaloneFirm(b)&&s.people[p?.id]===p&&alive(p)&&p.age>=18&&!p.sick&&b.owner===p.id&&!(p.restrictedUntil>clockUnits(s));
const targetWard=(s,b)=>s.wards.findIndex(w=>w.name===b.ward);
function eligibleMarket(s,b){
 const item=inputs[b.market];return !!item&&(s.industry?.chains||[]).some(c=>c.businessInput?.item===item);
}
export function recordOwnerInputAttendance(s,p,a,units){
 if(a.action!=='work'||!Number.isSafeInteger(a.firm)||!Number.isSafeInteger(units)||units<=0)return;
 const b=s.firms[a.firm],now=clockUnits(s);if(!own(s,b,p)||!eligibleMarket(s,b)||!p.schedule?.current||p.schedule.current!==a)return;
 const ward=targetWard(s,b);if(ward<0||p.locationWard!==ward||a.start>now||a.until<now+units)return;
 const opening=b.ownerInputAttendance,r=opening?.week===s.week&&opening.person===p.id&&opening.ward===ward?opening:{week:s.week,firm:b.id,person:p.id,ward,units:0,firstUnit:now,lastUnit:now};
 r.units+=units;r.lastUnit=now+units;b.ownerInputAttendance=r;
}
export function ownerInputAttendance(s,b){
 const p=s.people[b?.owner],r=b?.ownerInputAttendance;
 if(!own(s,b,p)||!eligibleMarket(s,b)||!r||r.firm!==b.id||r.person!==p.id||r.ward!==targetWard(s,b)||r.ward<0||!Number.isSafeInteger(r.units)||r.units<=0||![s.week,s.week-1].includes(r.week)||!Number.isSafeInteger(r.firstUnit)||!Number.isSafeInteger(r.lastUnit)||r.firstUnit<(r.week-1)*UNITS_PER_WEEK||r.lastUnit>r.week*UNITS_PER_WEEK||r.lastUnit>clockUnits(s)||r.units>r.lastUnit-r.firstUnit)return null;
 // During a weekly settlement current work still contains the previous
 // period until reset; between settlements lastWeekWork records it.
 const actual=r.week===s.week?p.schedule?.work?.[b.id]||0:Math.max(p.schedule?.work?.[b.id]||0,p.schedule?.lastWeekWork?.[b.id]||0);
 if(Math.round(actual*UNITS_PER_DAYPART)<r.units)return null;
 return {...r};
}
