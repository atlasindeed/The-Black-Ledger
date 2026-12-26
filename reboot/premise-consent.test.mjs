import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,actPremise,census,advanceWorld} from './game.mjs';
import {pay} from './market.mjs';
import {found} from './commerce.mjs';
import {syncPropertySites} from './property-sites.mjs';
import {syncPremises,preparePremise} from './premise-world.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
function caseStudy(){
 const s=startCampaign(),p=s.people[0],q=s.people[1],money=census(s).money;
 pay(s.town,p,300);pay(s.town,q,40);
 const b=found(s,p,'cloth',p.locationWard);
 // This fixture has an actual paid quarter share and keeps the ledger conserved.
 pay(q,p,40,'equity');b.shares[p.id]=75;b.shares[q.id]=25;
 b.closed=4;syncPropertySites(s);syncPremises(s);
 // Explicit local address fixture for timed consent validation.
 q.locationWard=p.locationWard;
 s.clock.units=28;s.clock.elapsed=1;
 return{s,p,q,b,money};
}
test('minority owner voluntarily posts a real share; controlling owner pays actual seller then reuses sole empty title',()=>{
 const {s,p,q,b,money}=caseStudy(),id=b.id,site=b.premise.siteId;
 assert.throws(()=>preparePremise(s,p,'reusepremise '+id+' freight'));
 const oldQ=q.cash,oldP=p.cash;
 const a=actPremise(s,q,'listpremise '+id+' 20');assert.equal(a.outcome,'completed');
 assert.equal(b.premise.listing.owner,q.id);assert.equal(b.premise.listing.share,25);
 const before=structuredClone(s);
 assert.throws(()=>preparePremise(s,p,'buypremise '+id),/acquired/);
 assert.throws(()=>preparePremise(s,p,'listpremise '+id+' 30'),/Another shareholder/);
 assert.deepEqual(s,before);
 act(s,'readpremise '+id);
 const offer=act(s,'buypremise '+id);
 assert.equal(offer.outcome,'completed');assert.equal(offer.amount,20);assert.equal(offer.seller,q.id);
 assert.equal(b.owner,p.id);assert.deepEqual(b.shares,{[p.id]:100});
 assert.equal(q.cash,oldQ+20);assert.equal(p.cash,oldP-20);
 const result=act(s,'reusepremise '+id+' freight');assert.equal(result.outcome,'completed');
 assert.equal(s.firms[result.successorFirm].premise.siteId,site);assert.equal(census(s).money,money);
 const d=mkdtempSync(tmpdir()+'/minority-title-');try{save(s,d+'/save');assert.deepEqual(load(d+'/save'),s);}finally{rmSync(d,{recursive:true,force:true});}
});
test('buying a minority holding does not transfer control or associated organization',()=>{
 const {s,p,q,b,money}=caseStudy(),r=s.people[2];pay(s.town,r,50);r.locationWard=p.locationWard;
 b.org=1;b.house=1;syncPremises(s);
 actPremise(s,q,'listpremise '+b.id+' 20');
 actPremise(s,r,'readpremise '+b.id);
 const oldR=r.cash,oldQ=q.cash;
 const out=actPremise(s,r,'buypremise '+b.id);
 assert.equal(out.outcome,'completed');assert.equal(out.seller,q.id);
 assert.equal(r.cash,oldR-20);assert.equal(q.cash,oldQ+20);
 assert.equal(b.owner,p.id);assert.equal(b.org,1);assert.equal(b.house,1);
 assert.deepEqual(b.shares,{[p.id]:75,[r.id]:25});
 assert.throws(()=>preparePremise(s,p,'retirepremise '+b.id));
 assert.equal(census(s).money,money);
});
