import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {registeredSiteEvolutionFrame,registeredSiteEvolutionSequence} from './registered-site-evolution.mjs';
test('actual fresh campaign registered shell observations are read-only and deterministic',()=>{
 const s=startCampaign(1853),before=JSON.stringify(s),f=registeredSiteEvolutionFrame(s);
 assert.equal(JSON.stringify(s),before);assert.deepEqual(f,registeredSiteEvolutionFrame(s));
 assert.equal(f.sites.length,s.propertySites.sites.length);
 assert.equal(f.statusCounts['operating-registered'],s.propertySites.sites.filter(r=>r.occupant!=null).length);
 assert.equal(new Set(f.sites.map(r=>r.buildingId)).size,f.sites.length);
 const row=f.sites.find(r=>r.occupant);
 assert.equal(row.geometry.status,'authored-candidate-linked');
 row.geometry.center.x=99999;row.retainedRevisions[0].week=99999;
 assert.equal(JSON.stringify(s),before);
});
test('missing or inconsistent art linkage is explicit and never invented',()=>{
 const s=startCampaign(1853),site=s.propertySites.sites[0],plot=s.spatialLayout.plots[site.id];
 plot.buildingId='different-art';
 assert.deepEqual(registeredSiteEvolutionFrame(s).sites.find(r=>r.siteId===site.id).geometry,{status:'unverified-plot-link'});
 delete s.spatialLayout.plots[site.id];
 assert.deepEqual(registeredSiteEvolutionFrame(s).sites.find(r=>r.siteId===site.id).geometry,{status:'no-recorded-plot'});
});
test('sequence rejects nonchronological archives and represents missing bounded history without filling it',()=>{
 const s=startCampaign(1853),later=structuredClone(s);
 assert.throws(()=>registeredSiteEvolutionSequence([{label:'a',state:s},{label:'b',state:s}]),/strictly chronological/);
 // Controlled projection fixture, not asserted as a real campaign change.
 later.week++;later.clock.units++;
 const site=later.propertySites.sites.find(x=>x.revision>0);
 site.revision+=4;site.transitions=[{week:later.week,kind:'vacated',firm:site.occupant}];
 site.occupant=null;
 const f=registeredSiteEvolutionSequence([{label:'a',state:s},{label:'b',state:later}]);
 const h=f.recordedRevisions.find(r=>r.siteId===site.id);
 assert.equal(h.records.length,2);assert.deepEqual(h.missingRanges,[[2,4]]);
 assert.equal(f.changes[0].observedChanges.some(r=>r.siteId===site.id),true);
});
