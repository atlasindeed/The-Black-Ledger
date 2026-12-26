import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from '../reboot/campaign-start.mjs';
import {advanceWorld} from '../reboot/game.mjs';
import {death} from '../reboot/lives.mjs';
import {estateRegistry, probateRelationship} from '../reboot/estate-evidence.mjs';
import {playableCases,caseProjection,caseDocuments,verifyClaim,rivalReason} from './cases.mjs';
import {makeCourt} from './server.mjs';
const s=startCampaign(1851);advanceWorld(s,104);
const cases=playableCases(s);
test('real unattended estates are recorded from both actual transfer and death',()=>{
 assert.ok(estateRegistry(s).length>=8);assert.ok(cases.length>=4);
 for(const e of estateRegistry(s)){
  assert.equal(s.people[e.subject.id].dead,e.week);
  assert.equal(e.estate.cash,e.settlement.transferredCash);
  if(e.settlement.recipient!=null)assert.ok(e.candidates.some(q=>q.id===e.settlement.recipient));
 }
 assert.deepEqual(playableCases(JSON.parse(JSON.stringify(s))),cases);
});
test('case projection never discloses sealed recipient or settlement',()=>{
 for(const e of cases){const view=caseProjection(e);assert.equal(view.settlement,undefined);assert.equal(view.recipient,undefined);assert.equal(view.candidates.length,e.candidates.length);assert.ok(view.documents.every(d=>d.rows===undefined));assert.ok(!JSON.stringify(caseDocuments(e)).includes('"recipient"'));}
});
test('multiple actual cases reject guesses without acquired evidence and accept exact validated finding',()=>{
 for(const e of cases){const q=e.candidates.find(q=>q.id===e.settlement.recipient),rival=e.candidates.find(x=>x.id!==q.id&&rivalReason(e,q,x)!=null),claim={personId:q.id,basis:probateRelationship(e,q),cash:e.estate.cash,rivalId:rival.id,rivalReason:rivalReason(e,q,rival)};assert.equal(verifyClaim(e,[],claim).accepted,false);
 const opened=caseDocuments(e).map(d=>d.id);assert.equal(verifyClaim(e,opened,claim).accepted,true);
 const other=e.candidates.find(x=>x.id!==claim.personId);assert.equal(verifyClaim(e,opened,{...claim,personId:other.id}).accepted,false);
 assert.equal(verifyClaim(e,opened,{...claim,cash:claim.cash+1}).accepted,false);assert.equal(verifyClaim(e,opened,{...claim,rivalReason:claim.rivalReason==='deceased'?'age':'deceased'}).accepted,false);}
});
test('ordinary runtime death records exact detailed transfer and relation without altering cash',()=>{
 const t=startCampaign(1851);const p=t.people.find(q=>q.rep&&q.id!==t.playerId&&q.children?.some(i=>t.people[i]&&!t.people[i].dead)&&q.cash>0);
 assert.ok(p);const cash=p.cash,id=p.id;const before=t.people.reduce((n,q)=>n+(q.cash||0),0);death(t,p,'test lifecycle boundary');
 const e=estateRegistry(t).at(-1);assert.equal(e.subject.id,id);assert.equal(e.mode,'detailed');assert.equal(e.settlement.transferredCash,cash);assert.equal(t.people.reduce((n,q)=>n+(q.cash||0),0),before);assert.equal(t.people[id].dead,t.week);
});
test('HTTP entry point serves actual casebook and holds evidence server-side',async()=>{
 const server=makeCourt(s);await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const post=async(path,b)=>(await fetch(url+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})).json();
 try{assert.match(await (await fetch(url)).text(),/The Missing Heir/);const list=await (await fetch(url+'/api/cases')).json();assert.equal(list.length,cases.length);
 for(const e of cases.slice(0,3)){const p=await post('begin',{caseId:e.id});assert.equal(p.recipient,undefined);const q=e.candidates.find(q=>q.id===e.settlement.recipient),rival=e.candidates.find(x=>x.id!==q.id&&rivalReason(e,q,x)!=null),claim={personId:q.id,basis:probateRelationship(e,q),cash:e.estate.cash,rivalId:rival.id,rivalReason:rivalReason(e,q,rival)};assert.equal((await post('claim',{session:p.session,claim})).accepted,false);
 for(const d of p.documents){const got=await post('document',{session:p.session,documentId:d.id});assert.equal(got.id,d.id);assert.ok(got.rows.length);}
 assert.equal((await post('claim',{session:p.session,claim})).accepted,true);
 }
 }finally{await new Promise(r=>server.close(r));}
});
test('full audit uses only actual classifiable competing estates and requires every independent reason and document',async()=>{
 const {fullAuditAvailable,verifyFullClaim}=await import('./cases.mjs');
 const available=cases.filter(fullAuditAvailable),unavailable=cases.filter(e=>!fullAuditAvailable(e));
 assert.ok(available.length>=2);assert.ok(unavailable.length>=1);
 for(const e of available){
  const q=e.candidates.find(x=>x.id===e.settlement.recipient),rivals=e.candidates.filter(x=>x.id!==q.id),opened=caseDocuments(e).map(d=>d.id);
  const claim={personId:q.id,basis:probateRelationship(e,q),cash:e.settlement.transferredCash,rivals:rivals.map(x=>({personId:x.id,reason:rivalReason(e,q,x)}))};
  const projection=caseProjection(e);assert.equal(projection.fullAuditAvailable,true);assert.ok(!JSON.stringify(projection).includes('"reason"'));assert.equal(projection.settlement,undefined);
  assert.equal(verifyFullClaim(e,opened.slice(0,-1),claim).accepted,false);
  for(const variant of [
   {...claim,rivals:claim.rivals.slice(1)},
   {...claim,rivals:claim.rivals.map(()=>claim.rivals[0])},
   {...claim,rivals:[{personId:q.id,reason:'deceased'},...claim.rivals.slice(1)]},
   {...claim,rivals:[{personId:9999999,reason:'deceased'},...claim.rivals.slice(1)]},
   {...claim,rivals:[{...claim.rivals[0],reason:'unmodelled'},...claim.rivals.slice(1)]},
   {...claim,cash:claim.cash+1},
   {...claim,rivals:claim.rivals.map((r,i)=>i===0?{...r,reason:r.reason==='deceased'?'age':'deceased'}:r)},
  ]){const reject=verifyFullClaim(e,opened,variant);assert.equal(reject.accepted,false);assert.equal(reject.competingClaims,undefined);assert.equal(reject.name,undefined);}
  const result=verifyFullClaim(e,opened,claim);assert.equal(result.accepted,true);assert.equal(result.competingClaims.length,rivals.length);assert.equal(result.cash,e.settlement.transferredCash);assert.equal(result.debt,e.settlement.transferredDebt);assert.equal(result.filesOpened,result.totalFiles);
 }
 for(const e of unavailable){assert.equal(caseProjection(e).fullAuditAvailable,false);assert.equal(verifyFullClaim(e,caseDocuments(e).map(d=>d.id),{}).accepted,false);}
});
test('full audit API uses server-held inspected records, independently of ordinary route and forged opened IDs',async()=>{
 const {fullAuditAvailable}=await import('./cases.mjs'),e=cases.find(fullAuditAvailable),q=e.candidates.find(x=>x.id===e.settlement.recipient);
 const claim={personId:q.id,basis:probateRelationship(e,q),cash:e.settlement.transferredCash,rivals:e.candidates.filter(x=>x.id!==q.id).map(x=>({personId:x.id,reason:rivalReason(e,q,x)}))};
 const server=makeCourt(s);await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const post=async(path,body)=>(await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})).json();
 try{
  const begin=await post('begin',{caseId:e.id});assert.equal(begin.fullAuditAvailable,true);assert.equal(begin.settlement,undefined);
  const unopened=await post('audit',{session:begin.session,claim,opened:caseDocuments(e).map(d=>d.id)});assert.equal(unopened.accepted,false);assert.ok(unopened.missingDocuments.length>0);
  const other=await post('begin',{caseId:e.id});for(const d of begin.documents)await post('document',{session:other.session,documentId:d.id});
  assert.equal((await post('audit',{session:begin.session,claim})).accepted,false);
  const incomplete=await post('audit',{session:other.session,claim:{...claim,rivals:claim.rivals.slice(1)}});assert.equal(incomplete.accepted,false);
  const wrong=await post('audit',{session:other.session,claim:{...claim,rivals:claim.rivals.map((r,i)=>i===0?{...r,reason:r.reason==='deceased'?'age':'deceased'}:r)}});assert.equal(wrong.accepted,false);assert.equal(wrong.competingClaims,undefined);
  const result=await post('audit',{session:other.session,claim});assert.equal(result.accepted,true);assert.equal(result.competingClaims.length,e.candidates.length-1);assert.equal(result.cash,e.settlement.transferredCash);
  const simple=await post('claim',{session:other.session,claim:{personId:claim.personId,basis:claim.basis,cash:claim.cash,rivalId:claim.rivals[0].personId,rivalReason:claim.rivals[0].reason}});assert.equal(simple.accepted,true);
 }finally{await new Promise(r=>server.close(r));}
});
