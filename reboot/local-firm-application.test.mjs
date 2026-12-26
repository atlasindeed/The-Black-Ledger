import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actLocalApplication,census} from './game.mjs';
import {prepareLocalApplication} from './local-firm-application.mjs';
import {clockUnits,calendar} from './action-time.mjs';
test('controlled negative eligibility and stale local public vacancy; invalid requests preserve all cash, time and state',()=>{
 const s=startCampaign(1851),p=s.people[0];s.teacherTrainingPolicy=true;s.teacherJobApplicationPolicy=true;
 while(p.locationWard!==5)act(s,'walk 5');let t=calendar(s);if(t.dayUnit<32)act(s,'sleep '+(32-t.dayUnit)+'u');else if(t.dayUnit>44)act(s,'sleep '+(128-t.dayUnit)+'u');
 const now=clockUnits(s),r=actLocalApplication(s,p,'readjob 13');assert.equal(clockUnits(s),now+2);assert.equal(r.firm,13);assert.ok(r.vacancies>0);
 const initial=JSON.stringify(s);assert.throws(()=>actLocalApplication(s,p,'apply 13'));assert.equal(JSON.stringify(s),initial);
 // Controlled setup isolates each rejection; the actual campaign path earns qualification/contact separately.
 const b=s.firms[13];p.qualifications={...p.qualifications,teaching:true};p.rep[b.house]=2;p.trust[b.owner]=1;
 const a=prepareLocalApplication(s,p,'apply 13');assert.equal(a.units,16);
 for(const mutation of [
  (x,q)=>{q.locationWard=2},(x,q)=>{q.knownLocalJobOffer.week--},
  (x,q)=>{q.trust[b.owner]=0},(x,q)=>{q.rep[b.house]=1},
  (x,q)=>{q.civicJob='clerk'},(x,q)=>{x.firms[13].closed=1},
  (x,q)=>{x.town.cash+=x.firms[13].cash;x.firms[13].cash=0},
  (x,q)=>{x.teacherJobApplicationPolicy=false}
 ]){const x=structuredClone(s),q=x.people[p.id];mutation(x,q);const before=JSON.stringify(x);assert.throws(()=>actLocalApplication(x,q,'apply 13'));assert.equal(JSON.stringify(x),before);assert.equal(census(x).money,census(s).money);}
});
