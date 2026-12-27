import {actionUnits,clockUnits,forced,isOccupied} from './action-time.mjs';
import {CENTRAL_APPROACH_POLICY,CENTRAL_APPROACH_PLAN} from './central-approach.mjs';
import {centralApproachFundingQuote,commissionCentralApproach} from './property.mjs';
const local=(s,p)=>!!p&&s.people[p.id]===p&&p.rep&&!p.dead&&!p.departed&&p.age>=18&&!p.sick&&!(p.restrictedUntil>clockUnits(s))&&p.locationWard===3;
function known(s,p,q){const n=p.knownCivicPolicyCase;return n?.kind===CENTRAL_APPROACH_POLICY&&n.stage==='permit-notice'&&n.id===q.caseId&&n.revision===q.revision&&n.permit===q.id&&n.evidence?.week===s.week&&n.approach?.valid===true&&n.approach.firm===q.firm&&n.approach.planId===q.planId&&n.approach.definitionRevision===q.definitionRevision&&n.approach.bridgeContract===q.bridgeContract&&n.approach.permitPrice===q.price&&n.approach.constructionCost===CENTRAL_APPROACH_PLAN.cost;}
export function prepareCentralApproach(s,p,line){
 if(line.trim()!=='buildapproach'||!local(s,p)||forced(p)||isOccupied(p,clockUnits(s)))throw Error('Visit the Market Ward central approach site as its available owner');
 const q=centralApproachFundingQuote(s,p);if(!known(s,p,q))throw Error('Need current acquired approved municipal approach right notice');
 return {action:'buildapproach',permit:q.id,firm:q.firm,ward:p.locationWard,units:actionUnits('buildapproach')};
}
export function finishCentralApproach(s,p,a){
 if(a.action!=='buildapproach'||!local(s,p)||p.locationWard!==a.ward||p.schedule?.current!==a||a.until!==clockUnits(s)||a.until-a.start!==actionUnits(a.action))return null;
 let q;try{q=centralApproachFundingQuote(s,p);if(a.permit!==q.id||a.firm!==q.firm||!known(s,p,q))return null;}catch{return null;}
 const b=s.firms[q.firm],firmCashBefore=b.cash,f=commissionCentralApproach(s,p);
 return p.lastCentralApproach={permit:q.id,firm:b.id,contract:f.id,week:s.week,unit:clockUnits(s),price:q.price,cost:f.construction.materialsPaid+f.construction.escrow,materials:f.construction.materials,firmCashBefore,firmCashAfter:b.cash};
}
