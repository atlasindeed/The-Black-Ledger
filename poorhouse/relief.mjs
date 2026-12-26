import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld,census} from '../reboot/game.mjs';
import {targetedReliefClaims,targetedReliefLimit,settleTargetedRelief} from '../reboot/household-relief.mjs';
import {householdReliefEnvelope} from '../reboot/civic.mjs';
import {evidenceDocument,readerEvidence} from '../reboot/evidence-view.mjs';
import {employmentIdentity} from '../reboot/employment.mjs';
// One shared scenario discretionary envelope over actual current claims and
// the municipality's existing funded payroll-protected relief envelope.
export function reliefSnapshot(s,seed){
 const claims=targetedReliefClaims(s).map(c=>({...c,max:targetedReliefLimit(s,c)})).filter(c=>c.max>0);
 const total=claims.reduce((n,c)=>n+c.max,0),budget=Math.min(householdReliefEnvelope(s),Math.floor(total/2));
 return {id:'relief:'+s.week,seed,week:s.week,budget,claims,state:s};
}
export function reliefRounds(seed=1851,weeks=40){
 const s=startCampaign(seed,{fullWorld:true}),rounds=[];const money=census(s).money;
 for(let i=1;i<=weeks;i++){advanceWorld(s,1);if(census(s).money!==money)throw Error('Unbalanced world');
  const r=reliefSnapshot(s,seed);
  if(r.claims.length>=3&&r.budget>=8&&s.week%13<=10&&s.week%13!==0)rounds.push({...r,state:structuredClone(s)});
 }
 return rounds;
}
export function reliefView(r){
 const s=r.state;
 return {id:r.id,week:r.week,budget:r.budget,horizon:2,households:r.claims.map(c=>{
  const p=s.people[c.recipient],rows=[['Resident',p.name],['Ward',s.wards[c.ward].name],['Age',p.age],['Recorded job',employmentIdentity(s,p)?.role??'No appointment'],['Available cash (d)',p.cash],['Documented missed provisions',c.misses],['Maximum award (d)',c.max]];
  for(const i of c.people){const q=s.people[i];rows.push(['Affected resident',q.name+' · age '+q.age]);}
  return {recipient:c.recipient,max:c.max,document:readerEvidence(evidenceDocument({id:'claim:'+c.recipient,title:'Relief application · '+p.name,source:'Municipal household-need observations',week:r.week,scope:'dossier',rows}),{audience:'dossier',opened:true,throughWeek:r.week})};
 })};
}
function outcome(s,ids){return ids.map(id=>{const p=s.people[id];return {id,name:p.name,hungry:!!p.hungry,dead:!!p.dead,departed:!!p.departed,cash:p.cash,employment:employmentIdentity(s,p)?.role??null};});}
// Return both exact continued states to a server-side caller. The existing
// one-shot game remains a projection of the same actual paid review.
export function advanceReliefReview(r,allocations,{baselineState=r.state,trackedIds=null,comparable=()=>true}={}){

 if(!Array.isArray(allocations))throw Error('Submit a list of awards');
 const baseline=structuredClone(baselineState),choice=structuredClone(r.state),money=census(choice).money;
 const paid=settleTargetedRelief(choice,r.budget,allocations),ids=[...new Set(trackedIds??r.claims.flatMap(c=>c.people))];
 const treasuryBefore=r.state.government.cash;
 if(treasuryBefore-choice.government.cash!==r.budget-paid.remaining||census(choice).money!==money)throw Error('Unbalanced allocation');
 const history=[];
 for(let i=0;i<2;i++){advanceWorld(baseline,1);advanceWorld(choice,1);if([baseline,choice].some(s=>census(s).money!==money))throw Error('Unbalanced future');
  history.push({week:choice.week,without:ids.map(id=>comparable(id)?outcome(baseline,[id])[0]:null),with:outcome(choice,ids)});
 }
 return {choice,baseline,result:{week:r.week,budget:r.budget,spent:r.budget-paid.remaining,unused:paid.remaining,grants:paid.receipts.map(x=>({recipient:x.recipient,name:choice.people[x.recipient].name,amount:x.amount})),history,money}};
}

export function resolveRelief(r,allocations){
 return advanceReliefReview(r,allocations).result;
}
