import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,census} from './game.mjs';
import {assessOrdinaryOpportunity,ordinaryCoarseCandidate,ordinaryTitleAvailable} from './ordinary-opportunity.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';
test('ordinary admission is identity-blind, independent of scheduler capability, and preserves genuine constraints',()=>{
 const s=startCampaign(1851,{ordinaryOpportunityPolicy:true});const p=s.people.find(p=>p.id>=40&&p.id<66&&ordinaryCoarseCandidate(s,p,{}));assert.ok(p);
 const mimic={...p,id:999999};assert.deepEqual(assessOrdinaryOpportunity(s,p),assessOrdinaryOpportunity(s,mimic));
 const detailed={...p,rep:{}};assert.equal(assessOrdinaryOpportunity(s,detailed).eligible,true);assert.equal(assessOrdinaryOpportunity(s,detailed).execution,'awaiting timed adapter');assert.equal(ordinaryCoarseCandidate(s,detailed),false);
 for(const changed of [{age:17},{age:65},{sick:true},{dead:true},{departed:true},{job:1},{civicJob:'clerk'},{industryJob:1},{transitJob:1}])assert.equal(assessOrdinaryOpportunity(s,{...p,...changed}).eligible,false,JSON.stringify(changed));
 for(const opts of [{owner:p.id},{funded:false},{qualified:false},{commuteDays:0},{retirement:true}])assert.equal(assessOrdinaryOpportunity(s,p,opts).eligible,false);
 assert.equal(ordinaryCoarseCandidate({...s,playerId:p.id},p),false);assert.equal(assessOrdinaryOpportunity({...s,playerId:p.id},p).eligible,true);
 // Existing explicit cooperative appointment remains protected independently of the old opt-in flag.
 const ward=0;const appointed={...p,wardJob:{ward,since:s.week,role:'weaver'},wardApplication:{ward,week:s.week}};
 assert.equal(assessOrdinaryOpportunity(s,appointed).eligible,false);
});
test('shuttered lawful title permits consideration, operating or nonlawful title does not',()=>{
 const s=startCampaign(1851,{ordinaryOpportunityPolicy:true}),b=s.firms.find(f=>!f.illicit&&!f.house&&!f.corporate),p=s.people[b.owner];
 assert.equal(ordinaryTitleAvailable(s,p),false);
 const candidate=structuredClone(s);candidate.firms.filter(f=>f.owner===p.id).forEach(f=>f.closed=true);
 assert.equal(ordinaryTitleAvailable(candidate,candidate.people[p.id]),true);
 candidate.firms[b.id].illicit=true;assert.equal(ordinaryTitleAvailable(candidate,candidate.people[p.id]),false);
 assert.equal(ordinaryTitleAvailable({...candidate,premiseWorld:undefined},candidate.people[p.id]),false);
});
test('normal multi-seed funded attendance produces previously excluded lawful workers, exact save/reload and conservation',()=>{
 const evidence=[];
 for(const seed of [1851,1853]){
  const s=startCampaign(seed,{ordinaryOpportunityPolicy:true});const starting=s.people.filter(p=>p.id<66&&ordinaryCoarseCandidate(s,p)).map(p=>p.id);assert.ok(starting.length>=2);
  const paid=new Set();
  for(let i=0;i<12;i++){
   advanceWorld(s,1);assert.equal(census(s).money,6033006);
   for(const p of s.people){if(p.id>=66||p.rep)continue;for(const row of p.namedWageEvidence||[]){if(row.week!==s.week||!row.paid)continue;
    for(const src of row.sources){if(src.channel!=='industrial')continue;assert.equal(p.lastCommute.week,s.week);assert.ok(p.lastCommute.days>0);assert.ok(src.paid>0);paid.add(p.id);}
   }}
   for(const p of s.people.filter(p=>p.ordinaryTransitHireWeek===s.week))assert.ok(!(p.namedWageEvidence||[]).some(r=>r.week===s.week&&r.sources.some(src=>src.channel==='omnibus')));
  }
  assert.ok(paid.size>=1);evidence.push([...paid].sort((a,b)=>a-b));
  const dir=mkdtempSync(tmpdir()+'/opportunity-');try{save(s,dir+'/save');const t=load(dir+'/save');assert.deepEqual(t,s);advanceWorld(s,2);advanceWorld(t,2);assert.deepEqual(t,s);}finally{rmSync(dir,{recursive:true,force:true});}
 }
 assert.notDeepEqual(evidence[0],evidence[1]);
});
