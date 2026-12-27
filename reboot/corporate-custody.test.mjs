import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,census} from './game.mjs';
import {enableCorporateTitleCustody,verifyCorporateCustody} from './corporate-custody.mjs';
import {cleanPersonalEstate,death,heirs} from './lives.mjs';
import {organizations,reconcileCorporateOfficeDeath} from './organizations.mjs';
import {beneficialTitleAccount,registeredOwner,controllingOwnerId,hasRegisteredBusinessInterest,personalFirmTitle} from './title-holder.mjs';
import {trade} from './market.mjs';
import {authorize} from './delegation.mjs';
import {ordinaryTitleAvailable} from './ordinary-opportunity.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const control=(s,p)=>{s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};};
const run=(s,commands)=>{for(const c of commands)act(s,c);};
const replay=(s,fn)=>{const dir=mkdtempSync(join(tmpdir(),'corp-custody-'));try{const path=join(dir,'save');save(s,path);const r=load(path);assert.deepEqual(r,s);fn(s);fn(r);assert.deepEqual(s,r);}finally{rmSync(dir,{recursive:true,force:true});}};
for(const seed of [1851,1853]){
 test('actual corporate branch is not a personal probate inheritance '+seed,()=>{
  const initial=startCampaign(seed),p=initial.people[15];control(initial,p);
  run(initial,['work 12','sleep 8h','charter company MayTrade','dues 40','sleep 8h','branch freight 3']);
  const firm=initial.firms.at(-1),g=initial.orgs.at(-1),money=census(initial).money;
  assert.equal(firm.cash,100);assert.equal(p.cash,5);assert.equal(p.debt,0);assert.deepEqual(heirs(initial,p),[]);
  const old=structuredClone(initial),s=structuredClone(initial);enableCorporateTitleCustody(s);
  assert.equal(cleanPersonalEstate(old,old.people[p.id]),false);assert.equal(cleanPersonalEstate(s,s.people[p.id]),true);assert.equal(hasRegisteredBusinessInterest(s,s.people[p.id]),false);
  for(const [state,wanted] of [[structuredClone(old),60],[structuredClone(s),40]]){const debtor=state.people[p.id],before=debtor.cash,bank=state.bank.cash;act(state,'loan');assert.equal(debtor.cash,before+wanted);assert.equal(state.bank.cash,bank-wanted);assert.equal(census(state).money,money);}
  death(old,old.people[p.id],'controlled probate witness');organizations(old);
  assert.notEqual(old.firms[firm.id].owner,p.id);assert.equal(old.firms[firm.id].corporate,false);assert.equal(old.firms[firm.id].cash,100);
  assert.equal(old.estateRegistry.at(-1).estate.firmHoldings[0].corporate,true);
  replay(s,world=>{const q=world.people[p.id],town=world.town.cash;death(world,q,'controlled probate witness');assert.equal(world.town.cash,town+5);organizations(world);
   const b=world.firms[firm.id],org=world.orgs[g.id],e=world.estateRegistry.at(-1);
   assert.equal(e.settlement.recipient,null);assert.equal(e.settlement.transferredCash,5);
   assert.deepEqual(e.estate.firmHoldings,[]);assert.deepEqual(e.corporateRepresentations,[{firm:b.id,organization:org.id,representative:p.id,beneficialAccount:'organization'}]);
   assert.equal(b.corporate,true);assert.equal(b.cash,100);assert.equal(b.owner,p.id);assert.equal(org.active,false);
   assert.equal(registeredOwner(world,b),undefined);assert.equal(controllingOwnerId(world,'firm',b),null);assert.equal(beneficialTitleAccount(world,'firm',b,p.id),org);assert.ok(verifyCorporateCustody(world));assert.equal(census(world).money,money);
  });
 });
 test('mid-period actual company dissolution settles standing payroll once and retains paid stock and treasury '+seed,()=>{
  const s=startCampaign(seed),chief=s.people[14],worker=s.people[13];enableCorporateTitleCustody(s);control(s,chief);const money=census(s).money;
  run(s,['loan','charter company MossTrade','dues 58','sleep 8h','branch freight 3']);
  const b=s.firms.at(-1),g=s.orgs.at(-1);assert.equal(b.corporate,true);assert.equal(g.cash,18);
  const coal=s.region.stock.coal,region=s.region.cash;assert.ok(coal>=2);
  // Real finite coal and funds transfer through the shared ordinary ledger.
  assert.equal(trade(s.region,b,'coal',3,2),2);assert.equal(s.region.stock.coal,coal-2);assert.equal(s.region.cash,region+6);
  control(s,worker);run(s,['sleep 8h','work '+b.id,'sleep 8h','work '+b.id,'sleep 8h','apply '+b.id]);
  assert.equal(worker.job,b.id);assert.equal(worker.house,0);
  control(s,chief);run(s,['idle 1h','idle 1h','idle 1h','idle 1h','idle 1h']);
  const recorded=Math.round((worker.schedule.work[b.id]||0)*16);assert.ok(recorded>0);const branchCash=b.cash,groupCash=g.cash,branchStock=structuredClone(b.stock);assert.ok(branchStock.coal>0);assert.equal(worker.job,b.id);authorize(s,chief,'firm:'+b.id,worker.id,19);assert.equal(b.authority.limit,19);
  replay(s,world=>{act(world,'leave');const f=world.firms[b.id],org=world.orgs[g.id],p=world.people[worker.id],former=world.people[chief.id];
   assert.equal(org.active,false);assert.equal(org.cash,groupCash);assert.equal(f.cash,branchCash);assert.deepEqual(f.stock,branchStock);assert.equal(f.corporate,true);
   assert.equal(f.corporateCustody.pendingPayroll,true);assert.equal(f.corporateCustody.priorWork[0].recordedWorkUnits,recorded);assert.equal(f.authority,undefined);const revocations=world.events.filter(e=>e[2].kind==='office vacancy'&&e[2].org===org.id).flatMap(e=>e[2].representativeChanges??[]).filter(x=>x.firm===f.id&&x.expiredAuthority);assert.equal(revocations.length,1);assert.equal(revocations[0].expiredAuthority.limit,19);assert.equal(revocations[0].expiredAuthority.owner,chief.id);assert.equal(revocations[0].expiredAuthority.manager,worker.id);assert.equal(f.corporateCustody.expiredAuthority,undefined);
   assert.equal(p.job,f.id);assert.equal(controllingOwnerId(world,'firm',f),null);assert.equal(personalFirmTitle(world,f,former),false);assert.equal(personalFirmTitle(world,world.firms[13],former),true);assert.equal(hasRegisteredBusinessInterest(world,former),true);assert.equal(ordinaryTitleAvailable(world,former),false);
   act(world,'next');const receipt=f.payrollReceipt,employee=receipt.employees.find(x=>x.person===p.id);
   assert.equal(employee.recordedWorkUnits,recorded);assert.equal(employee.paid,12);assert.equal(employee.workerClosing-employee.workerOpening,12);
   assert.equal(f.cash,branchCash-receipt.paid-receipt.rent);assert.deepEqual(f.stock,branchStock);assert.equal(p.job,null);assert.equal(f.corporateCustody.pendingPayroll,false);assert.equal(org.cash,groupCash);
   const retained=f.cash;act(world,'next');assert.equal(f.cash,retained);assert.deepEqual(f.stock,branchStock);assert.equal(f.corporate,true);assert.ok(f.closed);assert.equal(f.payrollReceipt.week,receipt.week);assert.ok(verifyCorporateCustody(world));assert.equal(census(world).money,money);
  });
 });
}

for(const seed of [1851,1853])test('mid-period sole corporate officer death immediately enters retained custody, seed '+seed,()=>{
 const s=startCampaign(seed),p=s.people[15];enableCorporateTitleCustody(s);control(s,p);
 run(s,['work 12','sleep 8h','charter company MayTrade','dues 40','sleep 8h','branch freight 3']);
 const b=s.firms.at(-1),g=s.orgs.at(-1),money=census(s).money;assert.equal(trade(s.region,b,'coal',3,2),2);control(s,s.people[0]);const unit=s.clock.units,town=s.town.cash;
 replay(s,world=>{death(world,world.people[p.id],'controlled vacancy witness');const f=world.firms[b.id],org=world.orgs[g.id],estate=world.estateRegistry.at(-1);
  assert.equal(world.clock.units,unit);assert.equal(world.town.cash,town+5);assert.equal(estate.settlement.recipient,null);assert.deepEqual(estate.estate.firmHoldings,[]);
  assert.equal(org.active,false);assert.equal(org.leader,null);assert.equal(f.corporate,true);assert.ok(f.closed);assert.equal(f.cash,94);assert.equal(f.stock.coal,2);assert.equal(org.cash,0);assert.equal(f.corporateCustody.representative,p.id);assert.equal(controllingOwnerId(world,'firm',f),null);assert.ok(verifyCorporateCustody(world));
  const before=JSON.stringify(world);reconcileCorporateOfficeDeath(world,p.id);assert.equal(JSON.stringify(world),before);
  act(world,'next');assert.equal(f.cash,94);assert.equal(f.stock.coal,2);assert.equal(org.cash,0);assert.equal(world.events.filter(e=>e[2].kind==='office vacancy'&&e[2].org===org.id).length,1);assert.equal(world.events.filter(e=>e[2].kind==='dissolution'&&e[2].org===org.id).length,1);assert.equal(census(world).money,money);
 });
});
