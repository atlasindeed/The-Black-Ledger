import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from '../reboot/campaign-start.mjs';import {advanceWorld,census} from '../reboot/game.mjs';
import {evidenceDocument,readerEvidence} from '../reboot/evidence-view.mjs';
import {estateRegistry} from '../reboot/estate-evidence.mjs';import {caseProjection} from '../missing-heir/cases.mjs';
import {newsroom,editions,editionView,gradeEdition} from './news.mjs';import {makeGazette} from './server.mjs';
const s=startCampaign(1851);const cash=census(s).money;advanceWorld(s,104);const cases=editions(s);
test('shared disclosure boundary keeps sealed evidence from both readers, and unopened dossier bodies private',()=>{
 const d=evidenceDocument({id:'sealed',title:'Private receipt',source:'court',week:1,scope:'sealed',rows:[['Beneficiary','SEALED']]});
 for(const audience of ['dossier','public'])assert.equal(readerEvidence(d,{audience,opened:true}),null);
 const r=evidenceDocument({...d,week:d.asOf.week,unit:d.asOf.unit,scope:'dossier'});assert.equal(readerEvidence(r,{audience:'public',opened:true}),null);assert.equal(readerEvidence(r,{audience:'dossier'}).rows,undefined);
 assert.equal(readerEvidence({...r,scope:'public'},{audience:'public',throughWeek:0}),null);
 const actual=estateRegistry(s)[0];assert.ok(actual);assert.equal(caseProjection(actual).settlement,undefined);
 const obituary=newsroom(s).find(x=>x.document.id==='obituary:'+actual.id);assert.ok(obituary);assert.doesNotMatch(JSON.stringify(obituary.document),/settlement|recipient|transferredCash/);
});
test('actual full-world issues offer scarce space and retrospective score from actual public followups',()=>{
 assert.ok(cases.length>=3);assert.equal(census(s).money,cash);const e=cases[0],v=editionView(e);
 assert.ok(v.stories.length>v.slots);assert.ok(v.stories.every(x=>x.asOf.week===e.week));assert.doesNotMatch(JSON.stringify(v),/followups|settlement|(?:private credit)/);
 const ids=v.stories.slice(0,v.slots).map(x=>x.id);assert.throws(()=>gradeEdition(s,e,[ids[0]]));assert.throws(()=>gradeEdition(s,e,ids.map(()=>ids[0])));const r=gradeEdition(s,e,ids);assert.ok(r.score<=r.possible&&r.score>0);assert.equal(r.throughWeek,e.week+13);assert.deepEqual(gradeEdition(JSON.parse(JSON.stringify(s)),e,ids),r);
});
test('real HTTP game serves editions, rejects unavailable story and grades actual publication',async()=>{
 const app=makeGazette(s);await new Promise(r=>app.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+app.address().port;
 try{assert.match(await (await fetch(url)).text(),/Blackwater Gazette/);const list=await (await fetch(url+'/api/issues')).json();assert.equal(list.length,cases.length);
 for(const issue of list.slice(0,3)){const v=await (await fetch(url+'/api/issue?week='+issue.week)).json(),selected=v.stories.slice(0,v.slots).map(x=>x.id);const post=body=>fetch(url+'/api/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal((await post({week:issue.week,selected:['not-current']})).status,400);assert.equal((await (await post({week:issue.week,selected})).json()).stories.length,v.slots);}
 }finally{await new Promise(r=>app.close(r));}
});
test('three actual consecutive editions preserve publication history, correction cost and staged hindsight',async()=>{
 const {runStarts,beginRun,runView,publishRun,reviewRun}=await import('./editorial-run.mjs');
 const {relatedNews,rankEdition}=await import('./news.mjs');
 const map=new Map(cases.map(e=>[e.week,e])),start=runStarts(map).find(w=>map.get(w).items.some(a=>map.get(w+1).items.some(b=>relatedNews(a,b))));assert.ok(start);
 const e0=map.get(start),e1=map.get(start+1),e2=map.get(start+2),prior=e0.items.find(a=>e1.items.some(b=>relatedNews(a,b))&&e1.items.some(b=>!relatedNews(a,b))),bad=e1.items.find(b=>!relatedNews(prior,b)),good=e1.items.find(b=>relatedNews(prior,b));
 const choose=(e,first,n=editionView(e).slots)=>[first,...e.items.filter(x=>x!==first)].slice(0,n).map(x=>x.document.id);
 const a=beginRun(map,start),initial=runView(s,map,a);assert.equal(initial.throughWeek,start);assert.deepEqual(initial.published,[]);assert.ok(initial.current.stories.every(x=>x.asOf.week===start));assert.throws(()=>reviewRun(s,map,a));
 const first=choose(e0,prior),step1=publishRun(s,map,a,{week:start,selected:first});assert.equal(step1.current.week,start+1);assert.equal(step1.published[0].result.throughWeek,start+1);assert.ok(step1.published[0].followups.every(group=>group.records.every(record=>record.week>start&&record.week<=start+1)));assert.throws(()=>publishRun(s,map,a,{week:start,selected:first}));
 const before=JSON.stringify(a);assert.throws(()=>publishRun(s,map,a,{week:start+1,selected:choose(e1,bad),link:{prior:'not-printed',current:bad.document.id}}));assert.equal(JSON.stringify(a),before);
 const step2=publishRun(s,map,a,{week:start+1,selected:choose(e1,bad),link:{prior:prior.document.id,current:bad.document.id}});assert.equal(step2.openCorrections.length,1);assert.equal(step2.current.week,start+2);assert.equal(step2.published[0].result.throughWeek,start+2);
 assert.throws(()=>publishRun(s,map,a,{week:start+2,selected:choose(e2,e2.items[0]),correction:step2.openCorrections[0].id}));
 const third=choose(e2,e2.items[0],editionView(e2).slots-1),step3=publishRun(s,map,a,{week:start+2,selected:third,correction:step2.openCorrections[0].id});assert.equal(step3.finished,true);assert.equal(step3.reviewed,false);assert.equal(step3.totals.corrections,1);assert.equal(step3.totals.unresolved,0);assert.equal(step3.published[2].selected.length,editionView(e2).slots-1);
 const final=reviewRun(s,map,a);assert.equal(final.throughWeek,start+15);assert.equal(final.reviewed,true);assert.ok(final.published.some(p=>p.followups.some(group=>group.records.length>0)));for(const p of final.published)assert.ok(p.followups.every(group=>group.records.every(record=>record.week>p.week&&record.week<=p.week+13)));for(const p of final.published)assert.deepEqual(p.result,rankEdition(s,map.get(p.week),p.selected.map(x=>x.id),p.week+13,editionView(map.get(p.week)).slots));assert.ok(final.totals.score>=step3.totals.score);assert.equal(census(s).money,cash);
 const app=makeGazette(s);await new Promise(r=>app.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+app.address().port;
 try{const post=async(path,body)=>fetch(url+'/api/run/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const api0=await(await post('start',{week:start})).json();assert.equal(api0.week,start);assert.equal((await post('review',{id:api0.id})).status,400);
 const api1=await(await post('publish',{id:api0.id,week:start,selected:first})).json();assert.equal(api1.current.week,start+1);const api2=await(await post('publish',{id:api0.id,week:start+1,selected:choose(e1,good),link:{prior:prior.document.id,current:good.document.id}})).json();assert.equal(api2.totals.accurateLinks,1);assert.equal(api2.openCorrections.length,0);
 const api3=await(await post('publish',{id:api0.id,week:start+2,selected:choose(e2,e2.items[0])})).json();assert.equal(api3.finished,true);assert.equal(api3.reviewed,false);const api4=await(await post('review',{id:api0.id})).json();assert.equal(api4.reviewed,true);assert.equal(api4.throughWeek,start+15);assert.equal((await post('publish',{id:api0.id,week:start+2,selected:[]})).status,400);
 }finally{await new Promise(r=>app.close(r));}
});
