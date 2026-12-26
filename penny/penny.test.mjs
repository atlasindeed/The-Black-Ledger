import test from 'node:test';import assert from 'node:assert/strict';import {deductionArchive,deductionView,solveDeduction} from './deduction.mjs';import {makePenny} from './server.mjs';
const rounds=deductionArchive(1851,52),r=rounds[0],evidence=['clue:0','clue:1','clue:2'];
test('actual life event archives are deterministic; every case uniquely corroborated across multiple domains',()=>{assert.ok(rounds.length>0);assert.deepEqual(deductionArchive(1851,52),rounds);for(const r of rounds){const v=deductionView(r);assert.equal(v.target,undefined);assert.ok(v.candidates.length>=3);assert.ok(new Set(v.clues.map(x=>x.domain)).size>=2);const successes=v.candidates.filter(x=>solveDeduction(r,x.id,evidence).correct);assert.equal(successes.length,1);assert.equal(successes[0].id,r.target);}});
test('incomplete evidence rejected; wrong resident does not reveal actual answer',()=>{assert.throws(()=>solveDeduction(r,r.target,['clue:0']));const wrong=r.candidates.find(x=>x.id!==r.target),bad=solveDeduction(r,wrong.id,evidence);assert.equal(bad.correct,false);assert.equal(bad.resident,undefined);assert.ok(bad.links.some(x=>!x.matched));assert.ok(solveDeduction(r,r.target,evidence).correct);});
test('actual HTTP page, JavaScript syntax and adjudication with sealed identity',async()=>{const server=makePenny(rounds);await new Promise(f=>server.listen(0,'127.0.0.1',f));const url='http://127.0.0.1:'+server.address().port;try{assert.match(await(await fetch(url)).text(),/A Penny for Your Thoughts/);const script=await(await fetch(url+'/app.js')).text();assert.doesNotThrow(()=>new Function(script));const v=await(await fetch(url+'/api/case?id='+r.id)).json();assert.deepEqual(v,deductionView(r));const response=await fetch(url+'/api/solve',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,candidate:r.target,evidence})});assert.equal(response.status,200);assert.equal((await response.json()).correct,true);}finally{await new Promise(f=>server.close(f));}});
function actualProof(r){
 const v=deductionView(r),candidate=v.candidates.find(x=>x.id===r.target);
 const support=v.clues.map(c=>({clue:c.id,entry:candidate.entries.find(e=>e.week===c.week&&e.domain===c.domain).ref}));
 const contradictions=v.candidates.filter(p=>p.id!==candidate.id).map(p=>({candidate:p.id,clue:v.clues.find(c=>!p.entries.some(e=>e.week===c.week&&e.domain===c.domain)).id}));
 return {v,candidate,support,contradictions};
}
test('actual rigorous biography proof cites distinct dated entries and excludes every recorded alternative without exposing hidden answer',async()=>{
 const {crossExaminationAvailable,solveCrossExamination}=await import('./deduction.mjs');
 for(const r of rounds){
  assert.equal(crossExaminationAvailable(r),true);
  const {v,candidate,support,contradictions}=actualProof(r);
  assert.equal(v.crossExaminationAvailable,true);assert.equal(v.target,undefined);
  assert.equal(new Set(candidate.entries.map(e=>e.ref)).size,candidate.entries.length);
  assert.ok(v.candidates.every(p=>p.entries.every(e=>e.ref.startsWith('entry:'+p.id+':'))));
  const result=solveCrossExamination(r,candidate.id,support,contradictions);assert.equal(result.correct,true);assert.equal(result.support.length,3);assert.equal(result.contradictions.length,v.candidates.length-1);
  assert.throws(()=>solveCrossExamination(r,candidate.id,support.slice(1),contradictions));
  assert.throws(()=>solveCrossExamination(r,candidate.id,support,contradictions.slice(1)));
  assert.throws(()=>solveCrossExamination(r,candidate.id,support.map(()=>support[0]),contradictions));
  assert.throws(()=>solveCrossExamination(r,candidate.id,[...support.slice(0,2),{clue:support[2].clue,entry:'invented'}],contradictions));
  assert.throws(()=>solveCrossExamination(r,candidate.id,support,[...contradictions.slice(1),{candidate:candidate.id,clue:'clue:0'}]));
  const mixed=support.map((x,i)=>({...x,entry:support[(i+1)%support.length].entry}));
  const wrong=solveCrossExamination(r,candidate.id,mixed,contradictions);assert.equal(wrong.correct,false);assert.equal(wrong.resident,undefined);assert.equal(wrong.support,undefined);assert.equal(wrong.contradictions,undefined);
  const decoy=v.candidates.find(x=>x.id===contradictions[0].candidate),shared=v.clues.find(c=>decoy.entries.some(e=>e.week===c.week&&e.domain===c.domain));assert.ok(shared);
  const falseExclusion=solveCrossExamination(r,candidate.id,support,contradictions.map((x,i)=>i===0?{...x,clue:shared.id}:x));
  assert.equal(falseExclusion.correct,false);assert.equal(falseExclusion.resident,undefined);
 }
});
test('cross-examination HTTP only accepts complete actual proof; old endpoint stays compatible',async()=>{
 const {solveCrossExamination}=await import('./deduction.mjs'),{v,candidate,support,contradictions}=actualProof(r),app=makePenny(rounds);
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));const root='http://127.0.0.1:'+app.address().port;
 const post=async(path,b)=>{const resp=await fetch(root+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return {status:resp.status,body:await resp.json()};};
 try{
  const actual=await(await fetch(root+'/api/case?id='+r.id)).json();assert.deepEqual(actual,v);assert.equal(actual.target,undefined);
  const proof={id:r.id,candidate:candidate.id,support,contradictions};
  const invalid=await post('cross-examine',{...proof,support:support.slice(1)});assert.equal(invalid.status,400);assert.equal(invalid.body.resident,undefined);
  const bad=await post('cross-examine',{...proof,support:support.map((x,i)=>({...x,entry:support[(i+1)%support.length].entry}))});assert.equal(bad.body.correct,false);assert.equal(bad.body.resident,undefined);assert.equal(bad.body.support,undefined);
  const exact=await post('cross-examine',proof);assert.equal(exact.status,200);assert.deepEqual(exact.body,solveCrossExamination(r,candidate.id,support,contradictions));
  const legacy=await post('solve',{id:r.id,candidate:candidate.id,evidence});assert.deepEqual(legacy.body,solveDeduction(r,candidate.id,evidence));
  const after=await(await fetch(root+'/api/case?id='+r.id)).json();assert.deepEqual(after,v);
 }finally{await new Promise(resolve=>app.close(resolve));}
});
