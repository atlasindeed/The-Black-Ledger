import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,act,actPremise,census} from './game.mjs';
import {found} from './commerce.mjs';
import {pay} from './market.mjs';
import {syncPropertySites,availableCommercialSite,retainedCommercialSite,occupiesCommercialSite} from './property-sites.mjs';
import {syncPremises} from './premise-world.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';

const assertPhysical=s=>{
  const active=s.firms.filter(b=>!b.closed), ids=new Set();
  for(const b of active){assert.ok(occupiesCommercialSite(s,b),'open firm '+b.id+' has no parcel');}
  for(const x of s.propertySites.sites.filter(x=>x.occupant!=null)){
    assert.ok(!ids.has(x.occupant),'duplicate occupancy');ids.add(x.occupant);
    assert.equal(s.firms[x.occupant].ward,x.ward);assert.ok(!s.firms[x.occupant].closed);
  }
};

test('actual mapped founding fills finite ward frontage; same owner can found elsewhere without a citywide cap',()=>{
 const s=startCampaign(),p=s.people[s.playerId],money=census(s).money,ward=p.locationWard;
 const count=s.propertySites.sites.filter(x=>x.ward===s.wards[ward].name&&!x.occupant&&x.priorFirm==null).length;
 pay(s.town,p,100*(count+2));
 for(let i=0;i<count;i++)found(s,p,'cloth',ward);
 assertPhysical(s);
 const before=structuredClone(s);
 assert.throws(()=>found(s,p,'cloth',ward),/No available commercial premises/);
 assert.deepEqual(s,before);
 const elsewhere=s.wards.findIndex(w=>availableCommercialSite(s,w.name,s.firms.length));
 assert.notEqual(elsewhere,ward);
 assert.throws(()=>found(s,p,'cloth',elsewhere),/Visit the selected ward/);
 assert.throws(()=>act(s,'found cloth '+elsewhere),/Visit the selected ward/);
 assert.deepEqual(s,before);
 for(let i=0;i<8&&p.locationWard!==elsewhere;i++)act(s,'walk '+elsewhere);
 assert.equal(p.locationWard,elsewhere);
 found(s,p,'cloth',elsewhere);
 assertPhysical(s);assert.equal(census(s).money,money);
});

test('closing a title reserves its physical shell; another founder cannot displace it',()=>{
 const s=startCampaign(),p=s.people[s.playerId],money=census(s).money,ward=p.locationWard;
 pay(s.town,p,1800);
 let b;
 while(availableCommercialSite(s,s.wards[ward].name,s.firms.length))b=found(s,p,'cloth',ward);
 const site=retainedCommercialSite(s,b);
 syncPremises(s);
 b.closed=4;syncPropertySites(s);syncPremises(s);
 assert.equal(site.occupant,null);assert.equal(site.priorFirm,b.id);
 assert.equal(availableCommercialSite(s,b.ward,s.firms.length),null);
 const before=structuredClone(s);
 assert.throws(()=>found(s,p,'cloth',ward),/No available/);
 assert.deepEqual(s,before);
 // Same funded owner reopens the exact closed location through the normal
 // command; no duplicate building or generated title appears.
 const cash=p.cash, firmCash=b.cash;
 actPremise(s,p,'reopenpremise '+b.id);
 assert.equal(b.closed,0);assert.equal(site.occupant,b.id);
 assert.equal(p.cash,cash-240);assert.equal(b.cash,firmCash+240);
 assertPhysical(s);assert.equal(census(s).money,money);
});

test('old unplaced operating account migrates to a closed retained ledger, never earns ghost receipts',()=>{
 const s=startCampaign(),p=s.people[s.playerId],money=census(s).money,ward=p.locationWard;
 pay(s.town,p,1600);
 let b;
 while(availableCommercialSite(s,s.wards[ward].name,s.firms.length))b=found(s,p,'cloth',ward);
 // Reconstruct the former defect as a funded but never-mapped operating
 // account, exactly the structure old saves could have contained.
 const ghost=structuredClone(b);ghost.id=s.firms.length;ghost.name='Unmapped historical account';ghost.cash=0;ghost.closed=0;ghost.stock={};delete ghost.premise;
 pay(p,ghost,100);s.firms.push(ghost);
 syncPremises(s);
 const dir=mkdtempSync(tmpdir()+'/premise-integrity-');
 try {
  save(s,dir+'/old.json');const t=load(dir+'/old.json');
  const migrated=t.firms[ghost.id];assert.ok(migrated.closed);assert.equal(migrated.cash,100);
  assert.equal(migrated.closureReason,'no physical premises');
  assert.equal(migrated.premise.state.open,false);
  assert.equal(migrated.premise.siteId,null);
  assertPhysical(t);
  for(let i=0;i<5;i++){advanceWorld(t,1);assertPhysical(t);assert.ok(migrated.closed);assert.equal(migrated.statement.received.sales??0,0);}
  assert.equal(census(t).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('unattended 104-week campaign has zero unplaced operating firm-weeks, preserved money, and exact restart',()=>{
 const s=startCampaign(),money=census(s).money;let foundings=0;
 const dir=mkdtempSync(tmpdir()+'/premise-integrity-');
 try{
  for(let i=0;i<104;i++){
   advanceWorld(s,1);assertPhysical(s);assert.equal(census(s).money,money);
   if(i===51){save(s,dir+'/save');const t=load(dir+'/save');assert.deepEqual(t,s);}
  }
  foundings=s.firms.length-14;assert.ok(foundings>0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
