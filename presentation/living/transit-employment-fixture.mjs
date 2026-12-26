import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {load,save} from '../../reboot/save.mjs';
import {act,actTravelForActor,actTransitWage,actTransitExit,advanceWorld,census} from '../../reboot/game.mjs';
import {observeWardJob} from '../../reboot/ward-production.mjs';
import {clockUnits,forced,isOccupied,calendar} from '../../reboot/action-time.mjs';
import {unappointed} from '../../reboot/employment.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {dayOrder} from './bridge.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),stateHash=s=>sha(JSON.stringify(s));
const checkpointHash='eac0d0b6d50a57c9943c0315e583d27b70e7b35fbd22a487d8040b44ba99feed';
export function transitEmploymentScenario(checkpoint,{cli=false}={}){
 assert.equal(sha(readFileSync(checkpoint)),checkpointHash,'Use the actual pinned y60 checkpoint');
 let s=load(checkpoint);const original=s.playerId,money=census(s).money,packets={},receipts={},proof=[],workerId=826,ownerId=842,routeId=0;
 assert.equal(original,0);assert.equal(s.people[workerId].name,'Vada Betts');assert.equal(s.transport.routes[0].owner,ownerId);
 const p=i=>s.people[i],r=()=>s.transport.routes[routeId];
 const dir=mkdtempSync(join(tmpdir(),'transit-ui-proof-'));
 function capture(tag,actor,state=s){
  const prior=state.playerId;state.playerId=actor;const before=stateHash(state);
  packets[tag]=projectPlayer(state,calendar);assert.equal(stateHash(state),before,'Read-only projected shadow');
  const data=packets[tag].transit_employment;
  assert.ok(!JSON.stringify(data).includes('"budget"')&&!JSON.stringify(data).includes('"unpaidClaims"')&&!JSON.stringify(data).includes('"plannedPayroll"'),'No private employer finance in a player packet');
  state.playerId=prior;return data;
 }
 function available(id){for(let i=0;i<96&&(forced(p(id))||isOccupied(p(id),clockUnits(s)));i++)act(s,'idle 15m');return !forced(p(id))&&!isOccupied(p(id),clockUnits(s));}
 function travel(id,ward){for(let n=0;n<10&&p(id).locationWard!==ward;n++){if(!available(id))return false;actTravelForActor(s,p(id),ward);}return p(id).locationWard===ward;}
 function reject(id,action,arg=''){const old=s.playerId;s.playerId=id;const before=stateHash(s);assert.throws(()=>dayOrder(s,action,arg),/available observed local/);assert.equal(stateHash(s),before);s.playerId=old;}
 function commandProof(actor,cmd,arg,tag,terminal=false){
  const file=join(dir,'life.json'),prior=s.playerId;s.playerId=actor;save(s,file);s.playerId=prior;
  const direct=load(file),line=cmd+(arg?' '+arg:'');const expected=act(direct,line),hash=stateHash(direct);
  const branch=load(file),receipt=dayOrder(branch,cmd,arg);assert.equal(stateHash(branch),hash,'Exact same actor ordinary command vs daybook');
  capture(tag,actor,branch);receipts[tag]=receipt;
  if(cli){
   const r=spawnSync(process.execPath,[fileURLToPath(new URL('./bridge.mjs',import.meta.url)),'life','day-'+cmd,file,arg,'existing'],{encoding:'utf8',timeout:120000,maxBuffer:12_000_000});
   if(r.error)throw r.error;assert.equal(r.status,0,r.stdout+r.stderr);const packet=JSON.parse(r.stdout);assert.ok(!packet.error,packet.error);assert.equal(packet.receipt,receipt);assert.equal(sha(readFileSync(file)),hash,'Bridge process persisted identical state');
   if(terminal){
    // Fresh exact same checkpoint slice, then actual terminal command.
    s.playerId=actor;save(s,file);s.playerId=prior;
    const result=spawnSync(process.execPath,[fileURLToPath(new URL('../../reboot/play.mjs',import.meta.url)),file],{input:line+'\nquit\n',encoding:'utf8',timeout:120000,maxBuffer:12_000_000});
    if(result.error)throw result.error;assert.equal(result.status,0,result.stdout+result.stderr);assert.doesNotMatch(result.stdout,/Rejected:/);assert.equal(sha(readFileSync(file)),hash,'Terminal process persisted identical state');
   }
  }
  proof.push({tag,actor,command:line,hash,terminal:terminal&&cli,bridge:cli});return expected;
 }
 try{
  const remote=capture('remoteWorker',workerId);assert.equal(remote.appointment.rate,2);assert.equal(remote.actions.transitwagerequest,undefined);assert.equal(remote.service.routes.some(x=>x.id===0),false);reject(workerId,'transitwagerequest','6');
  observeWardJob(s,p(workerId));assert.ok(travel(workerId,1)&&available(workerId));
  const local=capture('localWorker',workerId);assert.ok(local.actions.transitwagerequest);assert.equal(local.actions.transitwagerequest.durationUnits,4);assert.ok(local.wages.some(x=>x.paid===2));
  const req=commandProof(workerId,'transitwagerequest','6','requested',true);assert.equal(req.status,'requested');
  const request=actTransitWage(s,p(workerId),'transitwagerequest 6');assert.equal(request.status,'requested');assert.equal(s.playerId,original);
  assert.ok(available(ownerId)&&travel(ownerId,1)&&available(ownerId));
  assert.equal(capture('ownerUnobserved',ownerId).proposals.length,0);reject(ownerId,'transitwageapprove','0 826');
  const outsider=832;assert.equal(p(outsider).locationWard,1);assert.equal(capture('outsider',outsider).proposals.length,0);reject(outsider,'transitwagerefuse','0 826');
  commandProof(ownerId,'transitwages','','ownerObserved');const observation=actTransitWage(s,p(ownerId),'transitwages');assert.ok(observation.notices.some(n=>n.worker===826));
  const ready=capture('ownerReady',ownerId);assert.equal(ready.proposals.length,1);assert.deepEqual(ready.proposals[0].actions,{transitwageapprove:{durationUnits:4},transitwagerefuse:{durationUnits:4}});
  reject(ownerId,'transitwageapprove','0 999');
  const branchPath=join(dir,'predecision.json');save(s,branchPath);
  for(const decision of ['refuse','approve']){
   s=load(branchPath);const tag=decision==='refuse'?'refused':'approved',before=p(workerId).cash;
   const d=commandProof(ownerId,'transitwage'+decision,'0 826',tag,true);
   assert.equal(d.status,tag);const actual=actTransitWage(s,p(ownerId),'transitwage'+decision+' 0 826');assert.equal(actual.status,tag);
   assert.equal(p(workerId).cash,before);assert.equal(census(s).money,money);assert.equal(s.playerId,original);
   const selected=capture(decision==='refuse'?'workerRefused':'workerAgreed',workerId);assert.equal(selected.appointment.ownProposal.status,tag);assert.equal(selected.appointment.rate,2);
   assert.equal(!!selected.appointment.contract,decision==='approve');reject(ownerId,'transitwageapprove','0 826');
  }
  // Accepted term still does not invent pay; wait through actual settlements.
  for(let i=0;i<4;i++)advanceWorld(s,1);
  const paid=capture('workerPaid',workerId);assert.ok(paid.wages.some(x=>x.paid===6));assert.equal(paid.appointment.rate,6);assert.equal(census(s).money,money);
  // Exit and vacancy evidence is an independent untouched y60 branch.
  s=load(checkpoint);assert.ok(available(832));const exitBefore=capture('exitBefore',832);assert.ok(exitBefore.actions.transitresign);
  const capacity=r().capacity;const exit=commandProof(832,'transitresign','','resignation',true);assert.equal(exit.kind,'resignation');const retired=actTransitExit(s,p(832),'transitresign');assert.equal(retired.kind,'resignation');assert.equal(r().capacity,capacity-30);const remainingCapacity=r().capacity;assert.equal(p(832).transitJob,undefined);
  // Actual released worker may observe the vacant post and take it anew.
  // This avoids a fabricated unappointed actor or a scripted grant.
  assert.ok(unappointed(s,p(832))&&available(832));assert.equal(capture('applicantBefore',832).vacancies.length,0);reject(832,'transitapply','0');
  commandProof(832,'transitjobs','','vacancy');const notice=actTransitExit(s,p(832),'transitjobs');assert.ok(notice.notices.some(x=>x.route===0));
  assert.ok(capture('vacancyReady',832).vacancies.some(x=>x.route===0&&x.action));
  const app=commandProof(832,'transitapply','0','applied',true);assert.equal(app.route,0);const restored=actTransitExit(s,p(832),'transitapply 0');assert.equal(restored.route,0);assert.equal(r().capacity,remainingCapacity);assert.equal(census(s).money,money);reject(832,'transitapply','0');
  s=load(checkpoint);assert.equal(p(121).age,78);assert.ok(available(121));assert.ok(capture('retireBefore',121).actions.transitretire);
  assert.equal(commandProof(121,'transitretire','','retirement',true).kind,'retirement');assert.equal(actTransitExit(s,p(121),'transitretire').kind,'retirement');assert.equal(s.playerId,original);assert.equal(census(s).money,money);
  return {packets,fixture:{workerId,ownerId,routeId,applicantId:832,retireId:121,money,checkpointHash,receipts,proof}};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
