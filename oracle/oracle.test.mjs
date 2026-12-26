import test from 'node:test';import assert from 'node:assert/strict';import {archive,rounds,forecastView,gradeForecast} from './forecast.mjs';import {makeOracle} from './server.mjs';
const data=archive(1851,6),rs=rounds(data);
test('real historical archive is deterministic, forecast packet exposes no future values',()=>{assert.deepEqual(archive(1851,6),data);assert.equal(rs.length,2);const v=forecastView(rs[0]);assert.ok(v.history.every(x=>x.week<=v.week));assert.equal(v.future,undefined);assert.equal(v.throughWeek-v.week,13);});
test('result is actual next quarter, rejects incomplete or invalid prediction',()=>{const r=rs[0],view=forecastView(r);assert.throws(()=>gradeForecast(r,{}));const choices=Object.fromEntries(view.questions.map(q=>[q.key,r.future[q.key]>q.current?'rise':r.future[q.key]<q.current?'fall':'same']));const result=gradeForecast(r,choices);assert.equal(result.correct,result.total);for(const x of result.results)assert.equal(x.after,r.future[x.key]);});
test('ordinary HTTP forecast reveals actual next quarter only on grading',async()=>{const app=makeOracle(data);await new Promise(r=>app.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+app.address().port;try{assert.match(await(await fetch(url)).text(),/Oracle of Blackwater/);const list=await(await fetch(url+'/api/rounds')).json();const v=await(await fetch(url+'/api/round?id='+list[0].id)).json();assert.equal(v.future,undefined);const answers=Object.fromEntries(v.questions.map(q=>[q.key,'rise']));const r=await(await fetch(url+'/api/forecast',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:v.id,answers})})).json();assert.equal(r.total,v.questions.length);assert.equal(r.throughWeek,v.throughWeek);}finally{await new Promise(r=>app.close(r));}});
test('actual conviction forecast penalizes overconfidence under a fixed complete evidence budget',async()=>{
 const {gradeConvictionForecast}=await import('./forecast.mjs');
 const r=rs[0],v=forecastView(r),correct=Object.fromEntries(v.questions.map(q=>[q.key,r.future[q.key]>q.current?'rise':r.future[q.key]<q.current?'fall':'same']));
 assert.deepEqual([v.conviction.budget,v.conviction.min,v.conviction.max],[12,1,3]);
 const balanced=Object.fromEntries(r.questions.map(k=>[k,2])),wrongKey=r.questions[0],rightKey=r.questions[1];
 const wrong={...correct,[wrongKey]:correct[wrongKey]==='rise'?'fall':'rise'};
 const high={...balanced,[wrongKey]:3,[rightKey]:1},low={...balanced,[wrongKey]:1,[rightKey]:3};
 const highScore=gradeConvictionForecast(r,wrong,high),lowScore=gradeConvictionForecast(r,wrong,low),all=gradeConvictionForecast(r,correct,balanced);
 assert.equal(highScore.correct,5);assert.equal(lowScore.correct,5);assert.equal(highScore.conviction.score,0);assert.equal(lowScore.conviction.score,10);
 assert.equal(highScore.conviction.penalty,9);assert.equal(lowScore.conviction.penalty,1);assert.equal(all.conviction.score,12);
 for(const row of highScore.results){assert.equal(row.after,r.future[row.key]);assert.equal(row.convictionScore,row.correct?row.points:-(row.points**2));}
 assert.equal(highScore.conviction.levels.reduce((n,x)=>n+x.count,0),6);assert.equal(highScore.conviction.levels.reduce((n,x)=>n+x.correct,0),5);assert.equal(highScore.conviction.levels.reduce((n,x)=>n+x.score,0),highScore.conviction.score);
 for(const invalid of [{},[],{...balanced,[wrongKey]:3},{...balanced,[wrongKey]:4},{...balanced,[wrongKey]:0},{...balanced,[wrongKey]:1.5},{...balanced,[wrongKey]:'2'},{...balanced,extra:2}])assert.throws(()=>gradeConvictionForecast(r,correct,invalid));
 assert.throws(()=>gradeConvictionForecast(r,{},balanced));
 assert.equal(gradeForecast(r,wrong).conviction,undefined);assert.equal(v.future,undefined);
});
test('conviction HTTP exposes only the rubric before a complete valid commitment; basic endpoint remains exact',async()=>{
 const {gradeConvictionForecast}=await import('./forecast.mjs'),r=rs[0],app=makeOracle(data);
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));const root='http://127.0.0.1:'+app.address().port;
 const post=async(path,b)=>{const resp=await fetch(root+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return {status:resp.status,body:await resp.json()};};
 try{
  const v=await(await fetch(root+'/api/round?id='+r.id)).json();assert.equal(v.future,undefined);assert.equal(v.conviction.score,undefined);
  const answers=Object.fromEntries(r.questions.map(k=>[k,r.future[k]>r.at[k]?'rise':r.future[k]<r.at[k]?'fall':'same'])),confidence=Object.fromEntries(r.questions.map(k=>[k,2]));
  const bad=await post('conviction',{id:r.id,answers,confidence:{...confidence,[r.questions[0]]:3}});assert.equal(bad.status,400);assert.equal(bad.body.results,undefined);assert.equal(bad.body.conviction,undefined);
  const incomplete=await post('conviction',{id:r.id,answers:{},confidence});assert.equal(incomplete.status,400);assert.equal(incomplete.body.results,undefined);
  const result=await post('conviction',{id:r.id,answers,confidence});assert.equal(result.status,200);assert.deepEqual(result.body,gradeConvictionForecast(r,answers,confidence));
  const basic=await post('forecast',{id:r.id,answers});assert.deepEqual(basic.body,gradeForecast(r,answers));
  const after=await(await fetch(root+'/api/round?id='+r.id)).json();assert.deepEqual(after,v);
 }finally{await new Promise(resolve=>app.close(resolve));}
});
