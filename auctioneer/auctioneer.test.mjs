import test from 'node:test';import assert from 'node:assert/strict';import {appraisalArchive,lots,lotView,gradeAppraisal} from './appraisal.mjs';import {makeAuctioneer} from './server.mjs';
const history=appraisalArchive(1851,26),list=lots(history),r=list[0];
test('real books, known named staff and four dated statements; no later values exposed',()=>{assert.ok(list.length>4);assert.deepEqual(appraisalArchive(1851,26),history);const v=lotView(r);assert.equal(v.future,undefined);assert.ok(v.past.every(x=>x.week<=v.week));assert.equal(v.past.length,4);assert.equal(v.document.asOf.week,v.week);});
test('actual subsequent distributions, not synthetic valuation, grade exact and invalid forecasts',()=>{const actual=r.future.reduce((n,v)=>n+v.distribution,0);assert.equal(gradeAppraisal(r,actual).score,100);assert.equal(gradeAppraisal(r,actual).realized,actual);assert.throws(()=>gradeAppraisal(r,-1));assert.throws(()=>gradeAppraisal(r,0.25));assert.equal(r.future.length,13);});
test('HTTP inspection hides the sealed result and resolves actual books',async()=>{const server=makeAuctioneer(history);await new Promise(f=>server.listen(0,'127.0.0.1',f));const url='http://127.0.0.1:'+server.address().port;try{assert.match(await(await fetch(url)).text(),/The Auctioneer/);const script=await(await fetch(url+'/app.js')).text();assert.doesNotThrow(()=>new Function(script));const v=await(await fetch(url+'/api/lot?id='+r.id)).json();assert.deepEqual(v,lotView(r));const rr=await fetch(url+'/api/appraise',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:r.id,bid:100})});assert.equal(rr.status,200);assert.deepEqual(await rr.json(),gradeAppraisal(r,100));}finally{await new Promise(f=>server.close(f));}});
test('same-date comparative dossiers seal all three actual returns and grade order including ties',async()=>{
 const {comparisons,comparisonView,gradeComparison}=await import('./comparison.mjs');
 const groups=comparisons(list);assert.ok(groups.length>0);
 const realized=l=>l.future.reduce((n,x)=>n+x.distribution,0);
 const group=groups.find(g=>new Set(g.lots.map(realized)).size>1);assert.ok(group,'actual comparative timeline needs differing outcomes');
 const v=comparisonView(group);assert.equal(v.lots.length,3);assert.ok(v.lots.every(l=>l.week===group.week&&l.horizon===13&&l.past.length===4&&l.past.every(p=>p.week<=group.week)));
 assert.doesNotMatch(JSON.stringify(v),/"future"|"realized"|"actualOrder"/);
 // Alter sealed futures, not prior records: chosen group and prior projection must remain exact.
 const scrambled=structuredClone(list);for(const l of scrambled)for(const f of l.future)f.distribution+=100;
 assert.deepEqual(comparisons(scrambled).map(comparisonView),groups.map(comparisonView));
 const exact=group.lots.map(l=>({id:l.id,bid:realized(l)})),grade=gradeComparison(group,exact);
 assert.equal(grade.correctPairs,3);assert.equal(grade.meanScore,100);assert.equal(grade.totalAbsoluteError,0);
 for(const g of grade.grades){const {name,...record}=g;assert.deepEqual(record,gradeAppraisal(group.lots.find(l=>l.id===g.id),g.bid));assert.equal(g.future[0].week,group.week+1);assert.equal(g.future.at(-1).week,group.week+13);}
 const reverse=exact.map(x=>({...x,bid:10000000-x.bid})),wrong=gradeComparison(group,reverse);assert.ok(wrong.correctPairs<3);
 for(const bad of [exact.slice(1),[exact[0],exact[0],exact[1]],[...exact.slice(1),{id:'unavailable',bid:1}],[...exact.slice(1),{id:exact[0].id,bid:1.5}]])assert.throws(()=>gradeComparison(group,bad));
 const server=makeAuctioneer(history);await new Promise(f=>server.listen(0,'127.0.0.1',f));const url='http://127.0.0.1:'+server.address().port;
 try{const summaries=await(await fetch(url+'/api/comparisons')).json();assert.ok(summaries.some(x=>x.id===group.id&&x.count===3));assert.deepEqual(await(await fetch(url+'/api/comparison?id='+group.id)).json(),v);const post=estimates=>fetch(url+'/api/compare',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:group.id,estimates})});const invalid=await post(exact.slice(0,2));assert.equal(invalid.status,400);assert.doesNotMatch(await invalid.text(),/"realized"|"future"/);assert.deepEqual(await(await post(exact)).json(),grade);assert.deepEqual(await(await post(reverse)).json(),wrong);
 }finally{await new Promise(f=>server.close(f));}
});
