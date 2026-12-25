// Actual actor-owned voluntary lawful weekend proof. No employer accounts,
// concealed records, standing salary policy inference or exact positions.
import {start,act,census} from './game.mjs';
import {assignmentProjection} from './assignments.mjs';
import {clockUnits,calendar} from './action-time.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const f=JSON.parse(readFileSync(new URL('assignment-supplement-replay.json',import.meta.url),'utf8'));
const s=start(f.seed),p=s.people[s.playerId],money=census(s).money,rows=[];
function snap(stage){
 const t=calendar(s);rows.push({stage,clock:{unit:clockUnits(s),day:t.day,weekday:t.weekday,hour:t.hour,minute:t.minute},player:{id:p.id,name:p.name,cash:p.cash,ward:p.locationWard,homeWard:p.homeWard,job:p.job,standingAttendance:{...p.schedule.work},standingDailyUnits:p.schedule.workDayUnits,priorStandingAttendance:{...p.schedule.lastWeekWork}},assignments:assignmentProjection(s,p)});
}
for(const c of f.standingPrerequisites)act(s,c);snap('actual prior standing routine');
for(const c of f.toOffer)act(s,c);snap('voluntary distinct lawful offer');
for(const c of f.weekdayArrival)act(s,c);snap('weekday arrival');
const u=clockUnits(s);try{act(s,f.weekdayRejected);throw Error('Expected rejection');}catch(e){if(!/off-duty weekend/.test(e.message))throw e;}if(clockUnits(s)!==u)throw Error('Unexpected time grant');snap('weekday rejection, no time/pay');
for(const c of f.toWeekend)act(s,c);snap('weekend actual arrival');
act(s,f.weekendShift);snap('paid supplemental shift, no standing work credit');
if(census(s).money!==money)throw Error('Ledger mismatch');
writeFileSync(process.argv[2]||'assignment-supplement-projection.json',JSON.stringify({schema:'blackwater.lawful-weekend-supplement-visual.v1',notice:'Actual separate lawful casual weekend shift and actor own standing attendance. No hidden employer records, no exact coordinates.',moneyConserved:true,rows},null,2)+'\n');
