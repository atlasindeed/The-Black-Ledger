// Three real, continuous committee dockets over six simulated weeks.
// The control is one sustained no-extra-award history, not a new baseline
// at each review. Normal engine relief and everything else still run.
import {reliefSnapshot,reliefView,advanceReliefReview} from './relief.mjs';
import {householdReliefEnvelope} from '../reboot/civic.mjs';
export const ADMINISTRATION_PERIODS=3;
export function beginAdministration(round){
 return {seed:round.seed,origin:round.id,initialWeek:round.week,initialCount:round.state.people.length,
  choice:structuredClone(round.state),baseline:structuredClone(round.state),tracked:[],periods:[]};
}
export function administrationView(admin){
 const finished=admin.periods.length===ADMINISTRATION_PERIODS;
 const r=finished?null:reliefSnapshot(admin.choice,admin.seed);
 return {origin:admin.origin,initialWeek:admin.initialWeek,period:admin.periods.length+(finished?0:1),totalPeriods:ADMINISTRATION_PERIODS,
  finished,week:admin.choice.week,treasury:admin.choice.government.cash,envelope:householdReliefEnvelope(admin.choice),
  cumulativeSpent:admin.periods.reduce((n,p)=>n+p.spent,0),periods:admin.periods.map(p=>structuredClone(p)),
  review:r?reliefView(r):null,comparison:'Same initial city with no extra committee awards; ordinary automatic relief remains active. Later new residents are not paired to another timeline by ID.'};
}
export function advanceAdministration(admin,period,allocations){
 if(admin.periods.length>=ADMINISTRATION_PERIODS)throw Error('The three-review administration has ended');
 if(period!==admin.periods.length+1)throw Error('This review is stale; use the current administration docket');
 const r=reliefSnapshot(admin.choice,admin.seed),tracked=[...new Set([...admin.tracked,...r.claims.flatMap(c=>c.people)])];
 const treasuryBefore=admin.choice.government.cash,envelope=householdReliefEnvelope(admin.choice);
 // Validation, ordinary payment, and both true futures are performed on
 // clones; a failed or stale submission cannot mutate the live session.
 const step=advanceReliefReview(r,allocations,{baselineState:admin.baseline,trackedIds:tracked,comparable:id=>id<admin.initialCount});
 const result={period,throughWeek:step.choice.week,treasuryBefore,envelope,treasuryAfterAward:treasuryBefore-step.result.spent,
  treasuryAfterPeriod:step.choice.government.cash,baselineTreasuryAfterPeriod:step.baseline.government.cash,
  requested:allocations.map(a=>({recipient:a.recipient,amount:a.amount})),...step.result};
 // Keep a compact record of actual committed choices and outcomes; the
 // current docket is rebuilt from the choice state's actual later claims.
 admin.choice=step.choice;admin.baseline=step.baseline;admin.tracked=tracked;admin.periods.push(result);
 return administrationView(admin);
}
