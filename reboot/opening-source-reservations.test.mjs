import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
import {startCampaign} from './campaign-start.mjs';import {startHistoricalSources} from './historical-source-start.mjs';import {prototypeProfile} from './prototype-profile.mjs';import {ordinarySourceCatalog,validSourceLand} from './source-land.mjs';import {initOpeningInfrastructure} from './site-coverage.mjs';import {census} from './game.mjs';import {save,load} from './save.mjs';
const read=n=>JSON.parse(readFileSync(new URL(n,import.meta.url),'utf8')), field=read('./prototype-source-field.json'),historic=read('./industry-flax-history-example.json'),def=read('./industry-ledger-example.json');
const catalog=()=>{const c=ordinarySourceCatalog();c.land=c.land.map(p=>p.ward===field.ward?structuredClone(field):p);return c;};
const withoutProjection=s=>{const {openingInfrastructure,...state}=s;return state;};
const options=()=>{const profile=prototypeProfile();return {...profile,extraIndustries:[historic,...profile.extraIndustries,def],sourceOpeningItems:[historic.main]};};
test('source rights reserve authored land and frontage before fresh premises placement; infeasible facility is unplaced and no existing site or finances move',()=>{
 const c=catalog(),seed=1853,opts=options(),original=startCampaign(seed,opts),reserved=startCampaign(seed,{...opts,openingLandReservations:c.land});
 assert.equal(validSourceLand(original,c.land.find(p=>p.id==='agriculture:2:01')),false);
 assert.ok(original.openingInfrastructure.sites.some(x=>x.sourceKey==='facility:25'));
 assert.ok(c.land.every(p=>validSourceLand(reserved,p)));
 assert.ok(!reserved.openingInfrastructure.sites.some(x=>x.sourceKey==='facility:25'));
 assert.ok(reserved.openingInfrastructure.unplaced.some(x=>x.sourceKey==='facility:25'));
 assert.deepEqual(withoutProjection(reserved),withoutProjection(original));
 for(const p of reserved.openingInfrastructure.sites)assert.deepEqual(p,original.openingInfrastructure.sites.find(x=>x.sourceKey===p.sourceKey));
 assert.equal(census(reserved).money,6033006);
});
test('real historical-source start retains all approved land and uses its genuine paid historical field even when recipe adds facilities; old save projections immutable',t=>{
 const c=catalog(),profile=prototypeProfile(),s=startHistoricalSources(1853,{...profile,sourceCatalog:c,extraIndustries:[...profile.extraIndustries,def]});
 assert.equal(s.ordinarySources.land.length,c.land.length);
 assert.ok(s.ordinarySources.land.every(p=>validSourceLand(s,p)));
 const field=s.ordinarySources.land.find(p=>p.status==='held');assert.equal(field.id,'agriculture:5:prototype-01');assert.equal(field.right.price,40);assert.equal(s.industry.facilities[field.facility].sourceLand,field.id);
 assert.ok(s.industry.facilities.some(f=>f.chain===def.id&&f.id===25));
 assert.ok(s.openingInfrastructure.unplaced.some(x=>x.sourceKey==='facility:25'));
 assert.equal(census(s).money,6033006);
 const dir=mkdtempSync(join(tmpdir(),'reserved-source-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,'state');save(s,file);const a=load(file);assert.deepEqual(a,s);
 assert.equal(initOpeningInfrastructure(a,[]),a.openingInfrastructure);assert.deepEqual(a,s);
});
test('when actual free geometry already fits, explicit source reservations leave complete opening state unchanged',()=>{
 const c=catalog(),opts=options(),seed=1851;
 assert.deepEqual(startCampaign(seed,{...opts,openingLandReservations:c.land}),startCampaign(seed,opts));
});
