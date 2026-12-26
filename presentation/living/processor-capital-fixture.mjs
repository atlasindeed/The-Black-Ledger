import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {load,save} from '../../reboot/save.mjs';
import {act,actTravelForActor,actProcessorCapital,census} from '../../reboot/game.mjs';
import {isOccupied,forced,clockUnits,calendar} from '../../reboot/action-time.mjs';
import {processorCapitalView,prepareProcessorCapital} from '../../reboot/processor-capital.mjs';
import {projectPlayer} from '../player-slice/player_projection.mjs';
import {dayOrder} from './bridge.mjs';
const digest=x=>createHash('sha256').update(x).digest('hex');
const stateHash=s=>digest(JSON.stringify(s));
const checkpointHash='eac0d0b6d50a57c9943c0315e583d27b70e7b35fbd22a487d8040b44ba99feed';
export function processorCapitalScenario(checkpoint,{cli=false}={}){
 assert.equal(digest(readFileSync(checkpoint)),checkpointHash,'Use the actual pinned y60 checkpoint; no invented scenario');
 let s=load(checkpoint);const originalPlayer=s.playerId,ownerId=s.industry.facilities[17].owner,investorId=5,id=17,money=census(s).money,packets={};
 assert.equal(originalPlayer,0);assert.equal(ownerId,853);assert.equal(s.people[investorId].name,'Will Cole');
 const f=()=>s.industry.facilities[id],p=i=>s.people[i],shares=JSON.stringify(f().shares),opening=f().cash;
 function capture(tag,actor){
  const prior=s.playerId;s.playerId=actor;
  const before=stateHash(s);packets[tag]=projectPlayer(s,calendar);assert.equal(stateHash(s),before,'Projection is read-only');
  const view=packets[tag].processor_capital;
  for(const x of view.opportunities){
   assert.deepEqual(Object.keys(x).sort(),['actions','cash','controller','id','name','ownConsent','share'].sort());
   for(const a of Object.values(x.actions))assert.deepEqual(Object.keys(a).sort(),['cost','durationUnits','inputs','wages'].sort());
  }
  if(view.receipt)assert.ok(!('owner' in view.receipt)&&!('contributor' in view.receipt));
  s.playerId=prior;return view.opportunities.find(x=>x.id===id);
 }
 function available(i){for(let n=0;n<96&&(isOccupied(p(i),clockUnits(s))||forced(p(i)));n++)act(s,'idle 15m');return !isOccupied(p(i),clockUnits(s))&&!forced(p(i));}
 function travel(i,d){for(let n=0;n<10&&p(i).locationWard!==d;n++){if(!available(i))return false;actTravelForActor(s,p(i),d);}return p(i).locationWard===d;}
 function reject(actor,cmd,rx){
  const prior=s.playerId;s.playerId=actor;const before=stateHash(s);
  assert.throws(()=>dayOrder(s,cmd,String(id)),rx);assert.equal(stateHash(s),before);s.playerId=prior;
 }
 const dir=mkdtempSync(join(tmpdir(),'processor-capital-ui-'));
 try{
  const path=join(dir,'life.json');
  // Designate an already present ordinary actor as the UI viewer on a branch
  // of the same actual save. No money, title, inventory or pose is granted.
  // Restore the original actor after each independent ordinary command replay.
  function commandProof(actor,cmd,tag){
   const prior=s.playerId;s.playerId=actor;save(s,path);s=load(path);
   const expected=act(s,cmd+' '+id),expectedHash=stateHash(s);
   s=load(path);const receipt=dayOrder(s,cmd,String(id));assert.equal(stateHash(s),expectedHash,'UI exact terminal replay');
   capture(tag,actor);
   if(cli){
    const r=spawnSync(process.execPath,[fileURLToPath(new URL('./bridge.mjs',import.meta.url)),'life','day-'+cmd,path,String(id),'existing'],{encoding:'utf8',timeout:120000,maxBuffer:10_000_000});
    if(r.error)throw r.error;assert.equal(r.status,0,r.stdout+r.stderr);
    const packet=JSON.parse(r.stdout);assert.ok(!packet.error,packet.error);assert.equal(packet.receipt,receipt);
    assert.equal(digest(readFileSync(path)),expectedHash,'Bridge process persisted identical ordinary result');
    // Restore the input state after the CLI overwrote it: use an untouched
    // original save prepared independently below for the actual NPC route.
   }
   s=load(join(dir,'unchanged.json'));assert.equal(s.playerId,prior);
   return {expected,receipt};
  }
  assert.equal(capture('remote',investorId),undefined);reject(investorId,'fundwork',/available local titled/);
  assert.ok(travel(ownerId,3)&&available(ownerId));
  const owner=capture('owner',ownerId);assert.equal(owner.share,75);assert.equal(owner.cash,2);assert.equal(owner.controller,true);assert.deepEqual(owner.actions.offercapital,{cost:108,wages:30,inputs:80,durationUnits:4});assert.equal(owner.actions.fundwork,undefined);
  reject(originalPlayer,'offercapital',/available local titled/);
  save(s,join(dir,'unchanged.json'));const beforeOwner=clockUnits(s),ownerCash=p(ownerId).cash;
  const offered=commandProof(ownerId,'offercapital','offered');assert.match(offered.receipt,/108d.*No payment or title transfer/);
  const actualOffer=actProcessorCapital(s,p(ownerId),'offercapital '+id);assert.equal(actualOffer.cost,108);assert.equal(clockUnits(s),beforeOwner+4);assert.equal(f().cash,opening);assert.equal(p(ownerId).cash,ownerCash);
  assert.equal(capture('consented',ownerId).ownConsent.cost,108);
  assert.ok(travel(investorId,3)&&available(investorId));
  const ready=capture('ready',investorId);assert.equal(ready.share,25);assert.equal(ready.cash,2);assert.equal(ready.controller,false);assert.equal(ready.ownConsent,null);assert.deepEqual(ready.actions.fundwork,{cost:108,wages:30,inputs:80,durationUnits:4});assert.deepEqual(ready.actions.declinecapital,ready.actions.fundwork);assert.equal(ready.actions.offercapital,undefined);
  const stranger=s.people.find(q=>q.id!==investorId&&q.id!==ownerId&&q.age>=18&&!q.dead&&!q.departed&&q.locationWard===3&&!(f().shares[q.id]>0)&&q.rep);
  assert.ok(stranger);assert.equal(capture('outsider',stranger.id),undefined);reject(stranger.id,'fundwork',/available local titled/);
  const investorCash=p(investorId).cash,investorUnit=clockUnits(s);save(s,join(dir,'unchanged.json'));
  const declined=commandProof(investorId,'declinecapital','declined');assert.match(declined.receipt,/No payment or title transfer/);assert.equal(declined.expected.capital,0);assert.equal(packets.declined.processor_capital.receipt.decision,'declined');assert.equal(packets.declined.cash,investorCash);
  const funded=commandProof(investorId,'fundwork','funded');assert.match(funded.receipt,/108d.*2d → 110d.*Title unchanged; sales not guaranteed/);assert.equal(funded.expected.capital,108);assert.equal(packets.funded.processor_capital.receipt.decision,'funded');assert.equal(packets.funded.cash,investorCash-108);
  const r=actProcessorCapital(s,p(investorId),'fundwork '+id);assert.equal(r.capital,108);assert.equal(clockUnits(s),investorUnit+4);assert.equal(p(investorId).cash,investorCash-108);assert.equal(f().cash,110);assert.equal(JSON.stringify(f().shares),shares);assert.equal(s.playerId,originalPlayer);assert.equal(census(s).money,money);
  capture('actualFunded',investorId);assert.equal(packets.actualFunded.processor_capital.receipt.capital,108);reject(investorId,'fundwork',/available local titled/);
  return {packets,fixture:{id,ownerId,investorId,ownerCash,investorCash,opening,closing:f().cash,capital:r.capital,wages:r.wagesBudget,inputs:r.inputsBudget,beforeUnit:investorUnit,afterUnit:clockUnits(s),offerReceipt:offered.receipt,declineReceipt:declined.receipt,fundReceipt:funded.receipt,money,checkpointHash}};
 }finally{rmSync(dir,{recursive:true,force:true});}
}
