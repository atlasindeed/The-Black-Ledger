import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {start,act,actCentralApproach,advanceWorld,census} from './game.mjs';import {publicDeskSlot} from './public-desk.mjs';import {clockUnits,forced} from './action-time.mjs';import {centralApproachSponsor,centralApproachGeometry,centralBridgeEvidence,refreshCentralApproachConnection,centralApproachPhysicalSpurs} from './central-approach.mjs';import {prepareConstruction} from './property.mjs';import {pay} from './market.mjs';import {sitePath} from './spatial-layout.mjs';import {travelPlan} from './mobility.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),money=6033006;
let cached;
function witness(){
 if(cached)return cached;
 const s=start(1868),p=s.people[0],b=s.firms[12],run=cmd=>{for(let i=0;i<40;i++){if(forced(p))act(s,'sleep 8h');const r=act(s,cmd);if(!r?.forcedRest&&!r?.travelOnly)return r;}throw Error('Unavailable '+cmd);};
 assert.equal(p.cash,6);for(let i=0;i<100&&p.cash<150;i++)run('work 12');for(let i=0;i<3;i++)run('buy 12');assert.equal(b.owner,p.id);for(let i=0;i<8&&s.region.stock.timber<4;i++)run('next');run('expand 12');for(let i=0;i<20&&b.asset.project;i++)run('next');for(let i=0;i<12&&p.cash<1200;i++)run('wait 13');assert.ok(p.cash>=1200);while(s.region.stock.timber<12)run('next');run('central 12');
 s.civicPolicyCharter=true;s.centralApproachWorks=true;const sponsor=centralApproachSponsor(s,p,b.id);assert.ok(sponsor&&!sponsor.completedBridge);const bridge=s.industry.facilities[sponsor.bridgeContract];
 run('go reading-room');for(let i=0;i<500&&!publicDeskSlot(s,p);i++){if(forced(p))run('sleep 8h');else run('idle 15m');}assert.ok(publicDeskSlot(s,p));
 const filed=run('filepolicy central-approach-permit '+b.id),c=s.government.civicPolicyDocket.cases.find(x=>x.id===filed.caseId);assert.equal(c.status,'pending');assert.equal(s.centralApproach,undefined);const pending=structuredClone(s);
 for(let i=0;i<27&&!['approved','refused','expired'].includes(c.status);i++)run('next');
 assert.equal(c.status,'approved');assert.deepEqual(s.centralApproach.approvedBy,[102,100]);assert.ok(c.reviews.every(x=>x.vote==='approve'&&x.role==='councilor'&&x.unit-x.start===4));
 assert.equal(s.centralApproach.status,'approved');assert.equal(s.centralApproach.project,null);assert.ok(!s.centralApproach.connection);assert.ok(bridge.construction.completed==null);
 if(p.locationWard!==0)run('go reading-room');const note=run('readpolicy '+c.id);assert.equal(note.permit,s.centralApproach.id);assert.equal(note.stage,'permit-notice');run('go market');assert.equal(p.locationWard,3);
 cached={pending,approved:structuredClone(s),bridgeId:bridge.id,caseId:c.id};return cached;
}
test('real controlling owner files local proposal, two independently named council reviews authorize right, no automatic approach or live connection',()=>{
 const {pending,approved,bridgeId}=witness();assert.equal(pending.centralApproach,undefined);assert.equal(pending.government.civicPolicyDocket.cases[0].status,'pending');
 const q=structuredClone(pending);act(q,'go market');const before=structuredClone(q);assert.throws(()=>act(q,'buildapproach'));assert.deepEqual(q,before);
 const s=structuredClone(approved),initial=s.industry.facilities.length;advanceWorld(s,1);assert.equal(s.industry.facilities.length,initial);assert.equal(s.centralApproach.status,'approved');assert.equal(s.centralApproach.project,null);assert.equal(s.centralApproach.connection,undefined);assert.ok(centralBridgeEvidence(s,12,bridgeId));assert.equal(census(s).money,money);
});
test('same actual owner commissions as player or explicitly selected NPC, finite permit/material/payroll; wrong or stale authority cannot debit',()=>{
 const {approved}=witness(),a=structuredClone(approved),b=structuredClone(approved),o=a.people[0],p=b.people[0],t=clockUnits(a),graph=hash(a.spatialLayout);
 const other=b.people.find(x=>x.rep&&x.id!==p.id&&!x.dead);b.playerId=other.id;const player=b.playerId;
 const x=act(a,'buildapproach'),y=actCentralApproach(b,p,'buildapproach');assert.equal(a.clock.units,t+4);assert.equal(b.clock.units,t+4);assert.equal(b.playerId,player);
 for(const [s,r] of [[a,x],[b,y]]){const f=s.industry.facilities[r.contract],q=s.centralApproach;assert.equal(r.price,40);assert.equal(r.cost,120);assert.equal(r.materials,4);assert.equal(r.firmCashBefore-r.firmCashAfter,160);assert.equal(f.cash,80);assert.equal(f.construction.remainingDays,40);assert.equal(q.status,'building');assert.equal(q.connection,undefined);assert.equal(hash(s.spatialLayout),graph);assert.equal(census(s).money,money);}
 const attempt=mut=>{const q=structuredClone(approved),p=q.people[0];const actor=mut(q,p)??p,before=structuredClone(q);assert.throws(()=>actCentralApproach(q,actor,'buildapproach'));assert.deepEqual(q,before);};
 attempt((q,p)=>{p.locationWard=1;});
 attempt((q,p)=>{p.knownCivicPolicyCase.evidence.week--;});
 attempt((q,p)=>{p.knownCivicPolicyCase.approach.permitPrice++;});
 attempt(q=>{q.centralApproach.approvedBy=[102];});
 attempt(q=>{q.centralApproach.definitionRevision='unapproved-other-plan';});
 attempt(q=>{q.centralApproach.definitionSnapshot.north.gatePoint.x++;});
 attempt(q=>{q.government.civicPolicyDocket.cases[0].reviews[0].vote='defer';});
 attempt(q=>{q.government.civicPolicyDocket.cases[0].reviews[0].approach.permitPrice++;});
 attempt(q=>{q.firms[12].shares[0]=50;});
 attempt(q=>{const f=q.industry.facilities[q.centralApproach.bridgeContract];f.construction.materialsPaid++;});
 attempt(q=>{q.spatialLayout.nodes['ward:3:gateway:2'].x++;});
 attempt(q=>{const f=q.firms[12];pay(f,q.town,f.cash-159,'fixture actual funds restriction');});
 attempt(q=>{q.region.stock.timber=0;});
 attempt(q=>{const other=q.people.find(x=>x.rep&&x.id!==0&&!x.dead&&!x.sick);other.locationWard=3;return other;});
 const dup=structuredClone(a),before=structuredClone(dup);assert.throws(()=>act(dup,'buildapproach'));assert.deepEqual(dup,before);
});
test('actual approach completes independently before bridge; only both fully paid produce registered nontraversable geometry, exact replay and corruption guards',t=>{
 const {approved,bridgeId}=witness(),s=structuredClone(approved),bridge=s.industry.facilities[bridgeId],r=act(s,'buildapproach'),f=s.industry.facilities[r.contract],q=s.centralApproach,graph=hash(s.spatialLayout),path=sitePath(s.spatialLayout,'site:3:00','site:4:00');
 const dir=mkdtempSync(join(tmpdir(),'approaches-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,'s');save(s,file);const replay=load(file);assert.deepEqual(replay,s);
 let observedIndependent=false;for(let i=0;i<20&&!q.connection;i++){advanceWorld(s,1);advanceWorld(replay,1);assert.deepEqual(replay,s);assert.equal(census(s).money,money);assert.equal(hash(s.spatialLayout),graph);assert.equal(f.construction.escrow,f.construction.paid+f.cash+f.construction.refunded);if(f.construction.completed!=null&&bridge.construction.completed==null){observedIndependent=true;assert.equal(q.status,'approach-completed');assert.equal(q.connection,undefined);assert.equal(centralApproachPhysicalSpurs(s).length,2);}if(!bridge.construction.completed||!f.construction.completed)assert.equal(q.connection,undefined);}
 assert.ok(observedIndependent);assert.ok(q.connection);assert.equal(q.status,'connected-work-ready');assert.equal(q.connection.bridgeContract,bridgeId);assert.equal(q.connection.approachContract,f.id);assert.equal(q.connection.traversable,false);assert.equal(f.construction.workerDays,40);assert.equal(f.construction.paid,80);assert.equal(bridge.construction.workerDays,360);assert.equal(bridge.construction.paid,1080);assert.deepEqual(sitePath(s.spatialLayout,'site:3:00','site:4:00'),path);assert.equal(s.spatialLayout.edges[q.connection.edgeId],undefined);assert.equal(centralApproachPhysicalSpurs(s).length,2);
 const p=s.people.find(p=>p.locationWard===3&&!p.dead&&!p.departed);assert.equal(travelPlan(s,p,4,'walk').route,null);assert.equal(travelPlan(s,p,4,'walk').hops,1);
 const corrupt=mut=>{const a=structuredClone(s);delete a.centralApproach.connection;a.centralApproach.status='approach-completed';mut(a);const before=structuredClone(a);assert.equal(refreshCentralApproachConnection(a),null);assert.deepEqual(a,before);};
 corrupt(x=>{x.industry.facilities[f.id].construction.payments[0].wage++;assert.deepEqual(centralApproachPhysicalSpurs(x),[]);});
 corrupt(x=>{x.industry.facilities[bridgeId].construction.completed=null;});
 corrupt(x=>{x.centralApproach.grant.price++;});
 corrupt(x=>{x.centralApproach.approaches.north[1].y++;});
 corrupt(x=>{x.centralApproach.definitionSnapshot.north.gatePoint.x++;assert.deepEqual(centralApproachPhysicalSpurs(x),[]);});
 corrupt(x=>{x.government.civicPolicyDocket.cases[0].reviews[0].vote='refuse';});
});
test('cancelled or invalidated approach returns only unspent actual escrow to firm, no connected record or material recreation',()=>{
 const {approved}=witness(),s=structuredClone(approved),r=act(s,'buildapproach'),f=s.industry.facilities[r.contract],b=s.firms[12],cash=b.cash,timber=s.region.stock.timber;
 // An actual funded target becomes invalid before work (the authorization
 // witness no longer matches). The existing escrow cancellation is reused.
 s.centralApproach.grant.price++;prepareConstruction(s);assert.equal(f.cash,0);assert.equal(f.construction.refunded,80);assert.equal(f.construction.paid,0);assert.equal(b.cash,cash+80);assert.equal(s.region.stock.timber,timber);assert.ok(f.closed);assert.equal(s.centralApproach.status,'cancelled');assert.equal(s.centralApproach.connection,undefined);assert.equal(census(s).money,money);
});
