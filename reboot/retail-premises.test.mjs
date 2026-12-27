import test from 'node:test';
import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {commercialLocationEvidence,retailPremiseOffers,retailLeaseQuote} from './retail-premises.mjs';
import {registeredSiteEvolutionFrame} from './registered-site-evolution.mjs';
import {cityMapProjection} from '../presentation/living/city-map.mjs';
import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
for(const seed of [1851,1853])test('retail districts record actual vendor presence, evaluate compatible business frontage and preserve finite shops '+seed,()=>{
 const s=startIntegratedExperimental(seed,['outlet-portfolio-review','retail-premises','storefront-assortments']);const money=census(s).money;
 const first=retailPremiseOffers(s,6),freight=retailPremiseOffers(s,6,'freight-hub');assert(first.length&&freight.length);assert(!first.some(x=>x.plot.template==='warehouse'));assert(freight.some(x=>x.plot.template==='warehouse'));
 const actual=structuredClone(s);commercialLocationEvidence(s,6);assert.deepEqual(s,actual);
 advanceWorld(s,26);const outlets=s.industry.facilities.filter(f=>f.outlet),open=outlets.filter(f=>!f.closed);
 assert(open.length&&open.some(f=>f.outlet.sold>0));const locations=new Set();
 for(const f of open){
  const a=f.outlet;
  assert.equal(a.streetDistrict.ward,f.ward);
  if(!a.site)continue;
  const site=s.propertySites.sites.find(x=>x.id===a.site);assert(site);assert.equal(site.workshop,f.id);assert.equal(site.occupant,null);assert.equal(site.ward,s.wards[f.ward].name);assert(!locations.has(site.id));locations.add(site.id);
  assert(f.capacity>a.cartCapacity&&a.rentPaid>=0);
 }
 const frame=registeredSiteEvolutionFrame(s);assert.equal(frame.sites.filter(x=>x.facilityOccupant?.market==='provisions').length,locations.size);assert.equal(census(s).money,money);
 const p=s.people[s.playerId],cart=open.find(f=>!f.outlet.site&&f.outlet.openForWeek===s.week);assert(cart);p.locationWard=cart.ward;
 const projection=cityMapProjection(s);assert(projection.retailMarkers.some(r=>r.facility===cart.id));assert(projection.retailMarkers.every(r=>r.ward===p.locationWard));
 const q=retailLeaseQuote(s,p,cart);assert.equal(q.eligible,false);
 const d=mkdtempSync(join(tmpdir(),'ledger-retail-site-'));try{const path=join(d,'save');save(s,path);const q=load(path);assert.deepEqual(q,s);advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);assert.equal(census(s).money,money);}finally{rmSync(d,{recursive:true,force:true})}
});
