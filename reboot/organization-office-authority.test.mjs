import test from 'node:test';
import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';
import {act,census} from './game.mjs';
import {authorize,mandateView} from './delegation.mjs';
import {death} from './lives.mjs';
import {reconcileCorporateOfficeDeath} from './organizations.mjs';
import {enableCorporateTitleCustody} from './corporate-custody.mjs';
import {controls} from './commerce.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
const control=(s,p)=>{s.playerId=p.id;s.dynasty=[p.id];p.residence??={kind:'unrecorded'};};
function actualCompany(seed,withCustody=false){
 const s=startCampaign(seed),chief=s.people[14],member=s.people[13],heir=s.people[16],money=census(s).money;
 if(withCustody)enableCorporateTitleCustody(s);
 control(s,chief);
 for(const cmd of ['loan','charter company MossTrade','dues 58','recruit 13','sleep 8h','branch freight 3'])act(s,cmd);
 const b=s.firms.at(-1),g=s.orgs.at(-1);assert.equal(b.corporate,true);assert.equal(b.illicit,false);assert.equal(b.owner,chief.id);assert.equal(g.leader,chief.id);
 control(s,member);for(const cmd of ['sleep 8h','work '+b.id,'sleep 8h','work '+b.id,'sleep 8h','apply '+b.id])act(s,cmd);
 control(s,chief);act(s,'sleep 8h');act(s,'hire '+b.id);const manager=s.people.find(q=>q.job===b.id&&q.id!==member.id);assert.ok(manager&&manager.id!==chief.id);
 act(s,'delegate firm:'+b.id+' '+manager.id+' 19');assert.equal(b.authority.owner,chief.id);assert.equal(b.authority.manager,manager.id);
 assert.equal(member.house,g.id);assert.equal(member.job,b.id);assert.equal(manager.house,0);assert.equal(census(s).money,money);
 return {s,chief,member,manager,heir,b,g,money};
}
for(const seed of [1851,1853])for(const mode of ['withdraw','death'])test('actual lawful company office successor does not inherit old personal working-capital mandate, '+mode+' seed '+seed,()=>{
 const {s,chief,member,manager,heir,b,g,money}=actualCompany(seed),opening={chief:chief.cash,member:member.cash,firm:b.cash,org:g.cash},initialAuthority=structuredClone(b.authority),dir=mkdtempSync(tmpdir()+'/office-authority-');
 if(mode==='death')chief.health.ageWeeks=chief.health.baseline*52; // controlled mortality only
 try{
  save(s,dir+'/before');const replay=load(dir+'/before');assert.deepEqual(replay,s);const change=mode==='withdraw'?'leave':'next';act(s,change);act(replay,change);assert.deepEqual(replay,s);
  assert.equal(g.leader,member.id);assert.equal(b.owner,member.id);assert.deepEqual(b.shares,{[member.id]:100});assert.equal(b.corporate,true);
  assert.equal(b.authority,undefined);assert.equal(controls(s,chief,b),false);assert.equal(controls(s,member,b),true);assert.equal(member.job,b.id);assert.equal(manager.job,b.id);
  const event=s.events.findLast(e=>e[2].kind==='succession'&&e[2].org===g.id)[2];assert.equal(event.previousLeader,chief.id);assert.equal(event.newLeader,member.id);assert.equal(event.reason,mode==='withdraw'?'membership withdrawal':'death');
  const recorded=event.representativeChanges.find(x=>x.firm===b.id);assert.equal(recorded.ownerAfter,member.id);assert.equal(recorded.expiredAuthority.owner,chief.id);assert.equal(recorded.expiredAuthority.manager,manager.id);assert.equal(recorded.expiredAuthority.limit,19);
  assert.match(mandateView(s,member),new RegExp('firm:'+b.id+' [^\\n]+direct management'));assert.doesNotMatch(mandateView(s,member),/limit 19d/);
  if(mode==='withdraw'){assert.equal(recorded.ownerBefore,chief.id);assert.deepEqual(recorded.expiredAuthority,initialAuthority);assert.deepEqual({chief:chief.cash,member:member.cash,firm:b.cash,org:g.cash},opening);assert.equal(chief.house,0);}
  else {assert.ok(s.people[chief.id].dead);assert.equal(s.playerId,heir.id);assert.equal(s.estateRegistry.at(-1).settlement.recipient,heir.id);assert.equal(heir.house,0);assert.equal(recorded.expiredAuthority.lastWeek,s.week);}
  assert.equal(census(s).money,money);save(s,dir+'/transition');assert.deepEqual(load(dir+'/transition'),s);
  // No automatic new authority: former director cannot recreate it; the
  // actual current director can freely authorize a distinct real employee.
  assert.throws(()=>authorize(s,s.people[chief.id],'firm:'+b.id,manager.id,11),/controlled lawful enterprise/);
  const open=[member.cash,b.cash,g.cash];authorize(s,member,'firm:'+b.id,manager.id,11);
  assert.equal(b.authority.owner,member.id);assert.equal(b.authority.manager,manager.id);assert.equal(b.authority.limit,11);assert.equal(b.authority.total,0);assert.deepEqual([member.cash,b.cash,g.cash],open);assert.equal(census(s).money,money);
  save(s,dir+'/new-mandate');assert.deepEqual(load(dir+'/new-mandate'),s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

for(const seed of [1851,1853])test('corporate-only title remains organization property under actual active office succession, seed '+seed,()=>{
 const {s,chief,member,manager,heir,b,g,money}=actualCompany(seed,true),org=g.id,initialAuthority=structuredClone(b.authority);
 chief.health.ageWeeks=chief.health.baseline*52;
 const dir=mkdtempSync(tmpdir()+'/corp-office-integrated-');
 try{
  save(s,dir+'/before');const replay=load(dir+'/before');act(s,'next');act(replay,'next');assert.deepEqual(s,replay);
  assert.ok(s.people[chief.id].dead);assert.equal(s.playerId,heir.id);assert.equal(s.estateRegistry.at(-1).settlement.recipient,heir.id);
  assert.ok(!s.estateRegistry.at(-1).estate.firmHoldings.some(f=>f.firm===b.id));assert.ok(s.estateRegistry.at(-1).corporateRepresentations.some(x=>x.firm===b.id&&x.organization===org));
  assert.equal(g.active,true);assert.equal(g.leader,member.id);assert.equal(b.owner,member.id);assert.deepEqual(b.shares,{[member.id]:100});assert.equal(b.corporate,true);assert.equal(b.corporateCustody,undefined);
  assert.equal(b.authority,undefined);const records=s.events.filter(e=>e[2].kind==='succession'&&e[2].org===org).flatMap(e=>e[2].representativeChanges??[]).filter(x=>x.firm===b.id&&x.expiredAuthority);
  assert.equal(records.length,1);assert.equal(records[0].ownerBefore,chief.id);assert.equal(records[0].ownerAfter,member.id);assert.equal(records[0].expiredAuthority.owner,chief.id);assert.equal(records[0].expiredAuthority.manager,manager.id);assert.equal(records[0].expiredAuthority.limit,initialAuthority.limit);
  assert.equal(controls(s,heir,b),false);assert.equal(controls(s,member,b),true);assert.equal(census(s).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

for(const seed of [1851,1853])test('mid-period corporate officer death reconciles active office immediately, seed '+seed,()=>{
 const {s,chief,member,manager,heir,b,g,money}=actualCompany(seed,true),unit=s.clock.units,groupCash=g.cash,branchCash=b.cash,stock=structuredClone(b.stock),arrears=g.arrears;
 const dir=mkdtempSync(tmpdir()+'/corp-office-midperiod-');
 try{
  save(s,dir+'/before');const replay=load(dir+'/before');
  for(const world of [s,replay]){const dying=world.people[chief.id],firm=world.firms[b.id],org=world.orgs[g.id];
   death(world,dying,'controlled office mortality witness');
   assert.equal(world.clock.units,unit);assert.ok(world.people[chief.id].dead);assert.equal(world.playerId,heir.id);
   assert.equal(org.active,true);assert.equal(org.leader,member.id);assert.equal(firm.owner,member.id);assert.equal(firm.corporate,true);assert.deepEqual(firm.shares,{[member.id]:100});assert.equal(firm.authority,undefined);
   assert.equal(org.cash,groupCash);assert.equal(org.arrears,arrears);assert.equal(firm.cash,branchCash);assert.deepEqual(firm.stock,stock);
   assert.equal(world.estateRegistry.at(-1).settlement.recipient,heir.id);assert.ok(!world.estateRegistry.at(-1).estate.firmHoldings.some(f=>f.firm===b.id));
   assert.equal(controls(world,world.people[heir.id],firm),false);assert.equal(controls(world,world.people[member.id],firm),true);
   const changes=world.events.filter(e=>e[2].kind==='succession'&&e[2].org===org.id);assert.equal(changes.length,1);assert.equal(changes[0][2].reason,'death');const event=changes[0][2].representativeChanges.find(x=>x.firm===firm.id);assert.equal(event.ownerBefore,chief.id);assert.equal(event.ownerAfter,member.id);assert.equal(event.expiredAuthority.owner,chief.id);assert.equal(event.expiredAuthority.manager,manager.id);assert.equal(event.expiredAuthority.limit,19);
   const before=JSON.stringify(world);reconcileCorporateOfficeDeath(world,chief.id);assert.equal(JSON.stringify(world),before);
   assert.equal(census(world).money,money);act(world,'next');assert.equal(world.events.filter(e=>e[2].kind==='succession'&&e[2].org===org.id).length,1);assert.equal(census(world).money,money);
  }
  assert.deepEqual(s,replay);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
