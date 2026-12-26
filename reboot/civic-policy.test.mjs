import test from 'node:test';import assert from'node:assert/strict';
import{startCampaign}from'./campaign-start.mjs';import{act,actCivicPolicy,advanceWorld,census}from'./game.mjs';import{clockUnits}from'./action-time.mjs';import{civicReviewVote,civicPolicyView}from'./civic-policy.mjs';import{save,load}from'./save.mjs';import{mkdtempSync,rmSync}from'node:fs';import{tmpdir}from'node:os';import{join,dirname}from'node:path';import{fileURLToPath}from'node:url';import{spawnSync}from'node:child_process';
const here=dirname(fileURLToPath(import.meta.url));
function filed(seed){const s=startCampaign(seed);s.civicPolicyCharter=true;act(s,'sleep 8h');act(s,'go reading-room');const at=clockUnits(s),r=act(s,'filepolicy ordinary-period-tax');assert.equal(at+4,r.unit);assert.equal(s.people[0].locationWard,0);return s;}
test('local actual clerk intake, player cannot dictate council vote, real independent defer and refuse, no automatic taxes',()=>{
 const disabled=startCampaign(1851);assert.equal(disabled.government.civicPolicyDocket,undefined);assert.throws(()=>act(disabled,'filepolicy ordinary-period-tax'));
 const remote=startCampaign(1851);remote.civicPolicyCharter=true;const n=clockUnits(remote);assert.throws(()=>act(remote,'filepolicy ordinary-period-tax'));assert.equal(clockUnits(remote),n);
 const s=filed(1851),money=census(s).money;assert.equal(s.government.civicPolicyDocket.cases[0].status,'pending');assert.equal(s.government.civicPolicyDocket.proclamations.length,0);assert.throws(()=>act(s,'filepolicy ordinary-period-tax'));act(s,'readpolicy 1');assert.throws(()=>act(s,'reviewpolicy 1 approve'));
 advanceWorld(s,12);const c=s.government.civicPolicyDocket.cases[0];assert.equal(c.status,'deferred');assert.deepEqual(c.reviews.map(x=>x.vote),['approve','defer']);assert.equal(s.government.civicPolicyDocket.proclamations.length,0);assert.equal(s.government.ordinaryPeriodTax,undefined);
 for(const x of c.reviews){const p=s.people[x.actor];assert.equal(p.lastCivicReviewJourney.ended-p.lastCivicReviewJourney.started,38);assert.equal(p.lastCivicReviewJourney.location,p.homeWard);assert.equal(x.unit-x.start,4);assert.equal(x.evidence.week,x.week);assert.ok(!p.rep);}
 assert.equal(census(s).money,money);
 const t=filed(1856);advanceWorld(t,12);const d=t.government.civicPolicyDocket.cases[0];assert.equal(d.status,'refused');assert.ok(d.reviews.some(x=>x.vote==='refuse'));assert.equal(t.government.civicPolicyDocket.proclamations.length,0);assert.equal(t.government.ordinaryPeriodTax,undefined);assert.equal(census(t).money,money);
});
test('selected naturally favorable seed gives actual dated approval and scheduled named review; complete future periods only and expiry resumes legacy',()=>{
 const s=filed(1868),money=census(s).money;const taxes=[];
 for(let i=0;i<44;i++){
  advanceWorld(s,1);assert.equal(census(s).money,money);
  if(s.week<17)assert.equal(s.government.ordinaryPeriodTax,undefined);
  const r=s.government.ordinaryPeriodTax?.lastReview;if(r?.week===s.week){assert.ok(r.complete);taxes.push(r.week);assert.equal(r.weeks.length,4);}
 }
 const d=s.government.civicPolicyDocket,c=d.cases[0],law=d.proclamations[0];assert.equal(c.status,'approved');assert.equal(d.proclamations.length,1);assert.equal(law.decisionWeek,12);assert.deepEqual(law.approvedBy,[102,100]);assert.equal(law.effectiveWeek,17);assert.equal(law.until,40);assert.equal(law.reviewWeek,25);assert.deepEqual(law.review.reviewedBy,[102,100]);assert.equal(law.review.recommendation,'continue until existing expiry');assert.deepEqual(taxes,[20,24,28,32,36,40]);assert.equal(s.government.ordinaryPeriodTax.lastReview.week,40);assert.ok(!s.ordinaryPeriodTaxBasis);
 assert.equal(c.reviews.filter(r=>r.stage==='scheduled-review').length,2);assert.equal(census(s).money,money);
});
test('actual named councilor direct actor parity with autonomous same read/review clock; no player identity substitution; mid-journey replay exact',()=>{
 const s=filed(1868);advanceWorld(s,11);const meeting=11*672+5*96+24;act(s,'idle '+(meeting-clockUnits(s))+'u');assert.equal(clockUnits(s),meeting);
 const a=structuredClone(s),b=structuredClone(s),f=b.people[102];assert.equal(f.locationWard,0);assert.equal(b.playerId,0);assert.throws(()=>actCivicPolicy(b,b.people[100],'readpolicy 1')); // actual remote councilor
 const note=actCivicPolicy(b,f,'readpolicy 1');assert.equal(note.evidence.unit,meeting+2);const vote=civicReviewVote(f,note),r=actCivicPolicy(b,f,'reviewpolicy 1 '+vote);assert.equal(r.unit,meeting+6);assert.equal(b.playerId,0);
 act(a,'idle 6u');const auto=a.people[102].lastCivicPolicyReview;assert.deepEqual(r,auto);assert.equal(clockUnits(a),clockUnits(b));assert.equal(census(a).money,census(b).money);
 const t=structuredClone(s);act(t,'idle 2u');const w=t.people[100];assert.ok(w.civicReviewJourney);assert.equal(w.locationWard,4);assert.equal(w.schedule.current.action,'travel');
 const dir=mkdtempSync(join(tmpdir(),'civic-journey-'));try{save(t,join(dir,'s'));const replay=load(join(dir,'s'));assert.deepEqual(replay,t);act(t,'idle 38u');act(replay,'idle 38u');assert.deepEqual(t,replay);assert.equal(t.people[100].locationWard,4);assert.equal(t.people[100].lastCivicReviewJourney.status,'returned from standing review');assert.equal(census(t).money,6033006);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('actual terminal uses same pre-enabled fresh charter case and future law; no persistent tax selection',()=>{
 const dir=mkdtempSync(join(tmpdir(),'civic-policy-terminal-'));try{const s=startCampaign(1868);s.civicPolicyCharter=true;const path=join(dir,'case');save(s,path);
 const commands=['sleep 8h','go reading-room','filepolicy ordinary-period-tax','policy','wait 12'];const raw=spawnSync(process.execPath,[join(here,'play.mjs'),path],{input:[...commands,'quit'].join('\n')+'\n',encoding:'utf8',timeout:120000});assert.equal(raw.status,0,raw.stderr);assert.doesNotMatch(raw.stdout,/Rejected:/);
 for(const x of commands.filter(x=>x!=='policy'))act(s,x);assert.deepEqual(load(path),s);assert.equal(s.government.civicPolicyDocket.cases[0].status,'approved');assert.equal(s.government.ordinaryPeriodTax,undefined);assert.equal(census(s).money,6033006);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
