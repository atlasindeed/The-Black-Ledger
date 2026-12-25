import test from 'node:test';
import assert from 'node:assert/strict';
import {start,census,advanceWorld} from './game.mjs';
import {syncPropertySites} from './property-sites.mjs';
import {enablePremiseWorld} from './premise-world.mjs';
import {enableAssociationWorld} from './association-world.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';import {join} from 'node:path';

test('fresh opening binds actual simulation to persistent city and preserves title reservation',()=>{
 const s=start(1851);enablePremiseWorld(s);enableAssociationWorld(s);s.incidentResponsePolicy=true;
 assert.equal(s.openingHousing.buildings.length,130);assert.equal(s.openingInfrastructure.sites.length,23);assert.equal(s.propertySites.sites.length,64);
 assert.equal(Object.keys(s.openingHousing.anchors).length,340);
 const f=s.firms.find(b=>!b.closed);const site=s.propertySites.sites.find(x=>x.occupant===f.id);assert.ok(site);
 // Controlled test fixture: simulate a shuttered premise and a different firm's arrival.
 const owner=f.owner;f.closed=1;syncPropertySites(s);assert.equal(site.occupant,null);
 const competitor=structuredClone(f);competitor.id=s.firms.length;competitor.closed=0;delete competitor.premise;s.firms.push(competitor);syncPropertySites(s);
 assert.equal(site.occupant,null);assert.equal(site.priorFirm,f.id);assert.equal(f.owner,owner);
 f.closed=0;syncPropertySites(s);assert.equal(site.occupant,f.id);assert.equal(site.buildingId,s.spatialLayout.plots[site.id].buildingId);
});
test('all enabled, real city records survive identical 5-week midpoint save/reload',()=>{
 let a=start(1851),b=start(1851);for(const s of [a,b]){enablePremiseWorld(s);enableAssociationWorld(s);s.incidentResponsePolicy=true;}
 const dir=mkdtempSync(join(tmpdir(),'blackwater-combined-'));try{advanceWorld(a,5);advanceWorld(b,2);save(b,join(dir,'b.json'));b=load(join(dir,'b.json'));advanceWorld(b,3);assert.deepEqual(a,b);assert.equal(census(a).money,6033006);}finally{rmSync(dir,{recursive:true,force:true});}
});
