// Explicit authored central approach proposal. Paid construction may register
// physical connected work; live travel/traffic remains the existing network.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {lawfulStandaloneFirm} from './market.mjs';
import {clockUnits,WORK_DAYS_PER_WEEK} from './action-time.mjs';
const definition=JSON.parse(readFileSync(new URL('./central-approach-plan.json',import.meta.url),'utf8'));
export const CENTRAL_APPROACH_POLICY='central-approach-permit', CENTRAL_APPROACH_ID=definition.id;
const revisionOf=d=>createHash('sha256').update(JSON.stringify(d)).digest('hex');
const terms=d=>({cost:d.proposedConstruction.contractTotalPence,materials:d.proposedConstruction.materialLots,weeks:d.proposedConstruction.weeks,crew:d.proposedConstruction.crew,dayRate:d.proposedConstruction.dayRatePence});
export const CENTRAL_APPROACH_DEFINITION_REVISION=revisionOf(definition);
export const CENTRAL_APPROACH_PLAN=Object.freeze(terms(definition));
export const CENTRAL_APPROACH_PRICE=definition.proposedAuthority.proposedRightPricePence;
const whole=n=>Number.isSafeInteger(n)&&n>=0;
const alive=p=>p&&!p.dead&&!p.departed;
const eq=(a,b)=>!!a&&!!b&&Math.abs(a.x-b.x)<1e-7&&Math.abs(a.y-b.y)<1e-7;
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const length=p=>p.slice(1).reduce((n,x,i)=>n+len(p[i],x),0);
const samePath=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>eq(x,b[i]));
function onSegment(p,a,b){if(!a||!b)return false;const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy;if(!n)return eq(p,a);const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/n;return t>=-1e-8&&t<=1+1e-8&&Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)<=1e-6;}
function boxDistance(a,b,q){const lo=Math.min(a.y,b.y),hi=Math.max(a.y,b.y),dx=Math.max(q.minX-a.x,a.x-q.maxX,0),dy=Math.max(q.minY-hi,lo-q.maxY,0);return Math.hypot(dx,dy);}
function bankAt(g,x){const pts=g.geography.riverBanks;for(let i=1;i<pts.length;i++)if(x>=pts[i-1][0]&&x<=pts[i][0]){const a=pts[i-1],b=pts[i],t=(x-a[0])/(b[0]-a[0]);return {centre:a[1]+t*(b[1]-a[1]),half:a[2]+t*(b[2]-a[2])};}return null;}
export function centralApproachGeometry(s,def=definition){
 const g=s.spatialLayout;if(!g||g.schema!==def.sourceSpatialSchema||!g.geography||!g.edges||!g.nodes)return null;
 const span=g.geography.crossingSites.find(x=>x.kind==='central');
 if(!span||!samePath(span.span,def.crossing.reservedSpan)||span.traversable||g.edges[def.proposedRoute.edgeId])return null;
 const boxes=[...Object.values(g.plots),...(s.openingHousing?.buildings??[]),...(s.openingInfrastructure?.sites??[]),...(s.developmentParcels?.parcels??[]),...(s.ordinarySources?.land??[])].map(x=>x.bounds);
 if(boxes.some(b=>!b||![b.minX,b.maxX,b.minY,b.maxY].every(Number.isFinite)))return null;
 for(const [v,end] of [[def.north,span.span[0]],[def.south,span.span[1]]]){
  const gate=g.nodes[v.gateNodeId],edge=g.edges[v.existingRoadEdgeId],seg=v.existingRoadSegmentIndex,pts=edge?.polyline;
  if(!gate||!edge||gate.ward!==v.ward||!eq(gate,v.gatePoint)||![edge.from,edge.to].includes(gate.id)||!onSegment(v.bankAttachment,pts?.[seg],pts?.[seg+1]))return null;
  const reused=eq(pts[0],gate)?[...pts.slice(0,seg+1),v.bankAttachment]:[...pts.slice(seg+1).reverse(),v.bankAttachment];
  const spur=v.proposedApproachFromBank,bank=bankAt(g,end.x),clearance=def.proposedClearanceHalfWidthAuthoredMetres;
  if(!samePath(reused,v.reusedRoadFromGate)||!eq(spur[0],v.bankAttachment)||!eq(spur[1],end)||spur[0].x!==spur[1].x||
     !bank||Math.abs(end.y-bank.centre)-bank.half<clearance||boxes.some(b=>boxDistance(spur[0],spur[1],b)<=clearance)||g.nodes[v.futureBankNodeId]||g.nodes[v.futureSpanNodeId])return null;
 }
 const N=def.north,S=def.south,polyline=[...N.reusedRoadFromGate,...N.proposedApproachFromBank.slice(1),span.span[1],...S.proposedApproachFromBank.slice().reverse().slice(1),...S.reusedRoadFromGate.slice().reverse().slice(1)];
 return {edgeId:def.proposedRoute.edgeId,fromNode:N.gateNodeId,toNode:S.gateNodeId,fromWard:N.ward,toWard:S.ward,polyline:structuredClone(polyline),length:length(polyline),northSpur:structuredClone(N.proposedApproachFromBank),southSpur:structuredClone(S.proposedApproachFromBank),traversable:false};
}
function verifiedWork(s,f,{kind,firm,materials,days,rate,crew,phase}){
 const a=f?.construction;if(!a||a.kind!==kind||a.firm!==firm||a.cancelled!=null||a.materials!==materials||a.materialsPaid!==materials*10||a.escrow!==days*rate||a.dayRate!==rate||f.capacityWorkers!==crew||
  ![f.cash,a.paid,a.workerDays,a.remainingDays,a.refunded,a.commissioned].every(whole)||a.refunded||a.workerDays+a.remainingDays!==days||a.paid!==a.workerDays*rate||f.cash+a.paid!==a.escrow||!Array.isArray(a.payments)||
  a.payments.some(x=>!whole(x?.person)||!s.people[x.person]?.name||!whole(x.week)||x.week<a.commissioned||x.week>s.week||!whole(x.days)||!x.days||x.days>WORK_DAYS_PER_WEEK||x.units!==x.days*32||x.wage!==x.days*rate)||
  new Set(a.payments.map(x=>x.week+':'+x.person)).size!==a.payments.length||a.payments.reduce((n,x)=>n+x.days,0)!==a.workerDays||a.payments.reduce((n,x)=>n+x.wage,0)!==a.paid)return false;
 if(phase==='completed')return whole(a.completed)&&a.completed>=a.commissioned&&a.completed<=s.week&&f.closed&&a.remainingDays===0;
 if(phase==='ready')return a.completed==null&&!f.closed&&a.remainingDays===0;
 return a.completed==null&&!f.closed;
}
export function centralBridgeEvidence(s,firm,id){
 const b=s.firms[firm],f=s.industry?.facilities[id];
 if(!b||!f||f.id!==id||f.construction?.kind!=='central'||f.construction.firm!==firm)return null;
 const spec={kind:'central',firm,materials:12,days:360,rate:3,crew:6};
 if(verifiedWork(s,f,{...spec,phase:'completed'})&&s.crossings.filter(c=>c.kind==='central').length===1&&s.crossings.some(c=>c.kind==='central'&&c.firm===firm&&c.capacity===24&&whole(c.toll)&&c.toll<=10))return {contract:f.id,completed:true};
 if(verifiedWork(s,f,{...spec,phase:'active'})&&b.asset?.project?.kind==='central'&&b.asset.project.contract===id&&!s.crossings.some(c=>c.kind==='central'))return {contract:f.id,completed:false};
 return null;
}
export function centralApproachSponsor(s,p,firm){
 const b=s.firms[firm];if(!s.centralApproachWorks||!alive(p)||s.people[p.id]!==p||p.age<18||!b||b.closed||!lawfulStandaloneFirm(b)||b.owner!==p.id||!(b.shares?.[p.id]>50)||!s.propertySites?.sites.some(x=>x.occupant===b.id&&x.ward===b.ward))return null;
 const matches=s.industry.facilities.filter(f=>f.construction?.kind==='central'&&f.construction.firm===firm).map(f=>centralBridgeEvidence(s,firm,f.id)).filter(Boolean);
 return matches.length===1&&centralApproachGeometry(s)?{firm:b.id,bridgeContract:matches[0].contract,completedBridge:matches[0].completed}:null;
}
export function centralApproachPublicProposal(s,c){
 const b=s.firms[c.firm],owner=s.people[b?.owner],sponsor=centralApproachSponsor(s,owner,c.firm);
 return {planId:CENTRAL_APPROACH_ID,definitionRevision:CENTRAL_APPROACH_DEFINITION_REVISION,firm:c.firm,bridgeContract:c.bridgeContract,valid:!!sponsor&&sponsor.bridgeContract===c.bridgeContract,permitPrice:CENTRAL_APPROACH_PRICE,constructionCost:CENTRAL_APPROACH_PLAN.cost,publicExpense:0,scope:'two new dry-bank approaches; private funded named work; completed bridge and both approaches required; travel opening is separate'};
}
function reviewedApproach(r,c,def=definition){const a=r.approach;return a?.valid===true&&a.planId===def.id&&a.definitionRevision===revisionOf(def)&&a.firm===c.firm&&a.bridgeContract===c.bridgeContract&&a.publicExpense===0&&a.permitPrice===def.proposedAuthority.proposedRightPricePence&&a.constructionCost===terms(def).cost;}
export function approveCentralApproach(s,c,reviews){
 if(!s.centralApproachWorks||s.centralApproach||c?.kind!==CENTRAL_APPROACH_POLICY||!s.government.civicPolicyDocket?.cases.includes(c)||!['pending','deferred'].includes(c.status)||!centralApproachPublicProposal(s,c).valid)return null;
 const approved=reviews.filter(r=>r.vote==='approve'&&r.week===s.week&&r.stage==='proposal'&&r.caseId===c.id&&r.role==='councilor'&&whole(r.start)&&whole(r.unit)&&r.unit-r.start===4&&r.unit<=clockUnits(s)&&reviewedApproach(r,c)&&c.reviews.includes(r)&&s.people[r.actor]?.civicJob==='councilor'&&s.people[r.actor]?.qualifications?.commerce===true).map(r=>r.actor);
 if(new Set(approved).size<2)return null;
 const permit={id:'central-approach-permit:'+c.id,caseId:c.id,revision:c.revision,planId:CENTRAL_APPROACH_ID,definitionRevision:CENTRAL_APPROACH_DEFINITION_REVISION,definitionSnapshot:structuredClone(definition),firm:c.firm,bridgeContract:c.bridgeContract,approvedBy:approved,approvedWeek:s.week,approvedUnit:clockUnits(s),grantor:'municipality',price:CENTRAL_APPROACH_PRICE,status:'approved',project:null};
 s.centralApproach=permit;return permit;
}
function approvedDefinition(q){const d=q?.definitionSnapshot;return d&&d.schema===1&&d.crossing?.kind==='central'&&d.id===q.planId&&d.proposedConstruction&&d.proposedAuthority&&d.north&&d.south&&d.proposedRoute&&revisionOf(d)===q.definitionRevision?d:null;}
function validPermitAuthority(s,q){
 const def=approvedDefinition(q);if(!def||q.price!==def.proposedAuthority.proposedRightPricePence||q.grantor!=='municipality'||!Array.isArray(q.approvedBy)||q.approvedBy.length!==2||new Set(q.approvedBy).size!==2)return false;
 const c=s.government.civicPolicyDocket?.cases.find(x=>x.id===q.caseId);
 const votes=c?.reviews.filter(r=>r.vote==='approve'&&r.week===q.approvedWeek&&r.stage==='proposal'&&r.role==='councilor'&&r.caseId===q.caseId&&whole(r.start)&&whole(r.unit)&&r.unit-r.start===4&&r.unit<=q.approvedUnit&&reviewedApproach(r,c,def)).map(r=>r.actor)??[];
 return c?.status==='approved'&&c.kind===CENTRAL_APPROACH_POLICY&&c.permit===q.id&&c.revision===q.revision&&c.firm===q.firm&&c.bridgeContract===q.bridgeContract&&c.resolvedWeek===q.approvedWeek&&c.resolvedUnit===q.approvedUnit&&q.approvedBy.every(id=>votes.includes(id)&&s.people[id]);
}
function validApproachGrant(s,q,f){
 const g=q.grant;return validPermitAuthority(s,q)&&g?.firm===q.firm&&g.price===q.price&&g.contract===f.id&&whole(g.week)&&g.week>=q.approvedWeek&&g.week<=s.week&&whole(g.unit)&&g.unit>=q.approvedUnit&&s.people[g.ownerAtPurchase];
}
export function currentCentralApproachPermit(s,p){
 const q=s.centralApproach;if(!s.centralApproachWorks||q?.status!=='approved'||q.definitionRevision!==CENTRAL_APPROACH_DEFINITION_REVISION||!validPermitAuthority(s,q))return null;
 const sponsor=centralApproachSponsor(s,p,q.firm);
 return sponsor?.bridgeContract===q.bridgeContract?q:null;
}
export function validCentralApproachProject(s,q,f){return !!q&&q===s.centralApproach&&q.status==='building'&&q.project?.contract===f.id&&f.construction?.approach===q.planId&&f.construction?.permit===q.id&&f.construction?.firm===q.firm&&!!s.firms[q.firm]&&validApproachGrant(s,q,f)&&!!centralApproachGeometry(s,q.definitionSnapshot);}
export function completeCentralApproach(s,q,f){
 const a=f.construction,def=approvedDefinition(q);if(!def)return false;const geometry=centralApproachGeometry(s,def),plan=terms(def);
 if(!geometry||!validCentralApproachProject(s,q,f)||
  !verifiedWork(s,f,{kind:'crossing-approach',firm:q.firm,materials:plan.materials,days:plan.weeks*plan.crew*WORK_DAYS_PER_WEEK,rate:plan.dayRate,crew:plan.crew,phase:'ready'}))return false;
 q.status='approach-completed';q.approachCompleted=s.week;q.approachContract=f.id;q.project=null;q.approaches={north:geometry.northSpur,south:geometry.southSpur,contract:f.id,completed:s.week};return true;
}
// Completed approaches are physical reserved corridors even before the
// bridge is connected or opened to travel. Future land checks use only paid
// matching approach evidence, not unapproved proposals or hypothetical edges.
export function centralApproachPhysicalSpurs(s){
 const q=s.centralApproach,f=s.industry?.facilities[q?.approachContract],def=approvedDefinition(q);if(!def)return [];const plan=terms(def);
 if(!q?.approaches||!f||f.construction?.approach!==q.planId||f.construction.permit!==q.id||!validApproachGrant(s,q,f)||q.approachCompleted!==f.construction.completed||
  !samePath(q.approaches.north,def.north.proposedApproachFromBank)||!samePath(q.approaches.south,def.south.proposedApproachFromBank)||
  !verifiedWork(s,f,{kind:'crossing-approach',firm:q.firm,materials:plan.materials,days:plan.weeks*plan.crew*WORK_DAYS_PER_WEEK,rate:plan.dayRate,crew:plan.crew,phase:'completed'}))return [];
 return [q.approaches.north,q.approaches.south];
}
export function refreshCentralApproachConnection(s){
 const q=s.centralApproach;if(!q||q.status!=='approach-completed'||q.connection)return null;
 const def=approvedDefinition(q);if(!def)return null;const bridge=centralBridgeEvidence(s,q.firm,q.bridgeContract),f=s.industry.facilities[q.approachContract],plan=terms(def),geometry=centralApproachGeometry(s,def);
 if(!bridge?.completed||!geometry||f?.construction?.approach!==q.planId||f.construction.permit!==q.id||!validApproachGrant(s,q,f)||q.approachCompleted!==f.construction.completed||!samePath(q.approaches?.north,geometry.northSpur)||!samePath(q.approaches?.south,geometry.southSpur)||!verifiedWork(s,f,{kind:'crossing-approach',firm:q.firm,materials:plan.materials,days:plan.weeks*plan.crew*WORK_DAYS_PER_WEEK,rate:plan.dayRate,crew:plan.crew,phase:'completed'}))return null;
 q.status='connected-work-ready';q.connection={...geometry,status:'built-unopened',firm:q.firm,bridgeContract:q.bridgeContract,approachContract:q.approachContract,permit:q.id,definitionRevision:q.definitionRevision,completedWeek:s.week,traversable:false};return q.connection;
}
