import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {startCampaign} from './campaign-start.mjs';
import {advanceWorld,act,census} from './game.mjs';
import {save,load} from './save.mjs';
import {registeredOwnerId,registeredOwner,controllingOwnerId,beneficialTitleAccount} from './title-holder.mjs';
import {authorize,mandateView} from './delegation.mjs';
import {controls} from './commerce.mjs';
import {postedTransitSeller} from './mobility.mjs';

for(const seed of [1851,1853])test('ordinary title and public beneficiary boundaries preserve actual player and NPC authority, seed '+seed,()=>{
 const s=startCampaign(seed),money=census(s).money;
 advanceWorld(s,4);
 const b=s.firms[10],r=s.transport.routes[1],publicRoute=s.transport.routes[0],f=s.industry.facilities[3],owner=s.people[11],staff=s.people.find(p=>p.job===b.id),driver=s.people[r.workers[0]],grower=s.people[f.owner];
 assert.ok(staff&&driver&&grower);
 assert.equal(registeredOwner(s,b),owner);assert.equal(registeredOwner(s,r),owner);assert.equal(registeredOwnerId(publicRoute),null);assert.equal(registeredOwner(s,publicRoute),undefined);
 assert.equal(controllingOwnerId(s,'firm',b),owner.id);assert.equal(beneficialTitleAccount(s,'firm',b,String(owner.id)),owner);
 assert.equal(beneficialTitleAccount(s,'industry',f,String(grower.id)),grower);assert.equal(beneficialTitleAccount(s,'route',publicRoute,'public'),s.government);
 assert.equal(postedTransitSeller(s,r).account,owner);assert.equal(postedTransitSeller(s,publicRoute).account,s.government);
 assert.equal(controls(s,owner,b),true);assert.equal(controls(s,staff,b),false);
 const npc=structuredClone(s),player=structuredClone(s);player.playerId=owner.id;player.dynasty=[owner.id];player.people[owner.id].residence??={kind:"unrecorded"};
 const dir=mkdtempSync(tmpdir()+'/title-holder-');
 try{
  save(npc,dir+'/npc');save(player,dir+'/player');
  const nr=load(dir+'/npc'),pr=load(dir+'/player');
  const issue=(state,asPlayer)=>{
   const p=state.people[owner.id],q=state.people[staff.id],bus=state.people[driver.id],a=state.firms[b.id],t=state.transport.routes[r.id];
   const shares=structuredClone([a.shares,t.shares]),cash=[p.cash,a.cash,t.cash];
   assert.throws(()=>authorize(state,q,'firm:'+a.id,staff.id,19),/controlled lawful enterprise/);
   assert.throws(()=>authorize(state,bus,'route:'+t.id,driver.id,13),/controlled lawful enterprise/);
   if(asPlayer){act(state,'delegate firm:'+a.id+' '+q.id+' 19');act(state,'delegate route:'+t.id+' '+bus.id+' 13');}
   else {authorize(state,p,'firm:'+a.id,q.id,19);authorize(state,p,'route:'+t.id,bus.id,13);}
   assert.deepEqual([a.shares,t.shares],shares);assert.deepEqual([p.cash,a.cash,t.cash],cash);
   assert.equal(a.authority.manager,q.id);assert.equal(a.authority.limit,19);assert.equal(t.authority.manager,bus.id);assert.equal(t.authority.limit,13);
   assert.match(mandateView(state,p),/firm:10.*limit 19d/);assert.match(mandateView(state,p),/route:1.*limit 13d/);
   assert.equal(census(state).money,money);
  };
  issue(npc,false);issue(nr,false);issue(player,true);issue(pr,true);
  assert.deepEqual(npc,nr);assert.deepEqual(player,pr);
  assert.deepEqual(npc.firms[b.id].authority,player.firms[b.id].authority);
  assert.deepEqual(npc.transport.routes[r.id].authority,player.transport.routes[r.id].authority);
  save(player,dir+'/issued');assert.deepEqual(load(dir+'/issued'),player);
  for(const [a,b] of [[npc,nr],[player,pr]]){advanceWorld(a,2);advanceWorld(b,2);assert.deepEqual(a,b);assert.equal(census(a).money,money);}
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('corporate operating authority and actual beneficiary are distinct, not an assumed personal distribution',()=>{
 const s=startCampaign(1851),chief=s.people[14];s.playerId=chief.id;s.dynasty=[chief.id];chief.residence??={kind:'unrecorded'};
 for(const cmd of ['loan','charter company MossTrade','dues 58','recruit 13','sleep 8h','branch freight 3'])act(s,cmd);
 const b=s.firms.at(-1),g=s.orgs.at(-1);
 assert.equal(b.corporate,true);assert.equal(registeredOwner(s,b),chief);
 assert.equal(controllingOwnerId(s,'firm',b),chief.id);assert.equal(beneficialTitleAccount(s,'firm',b,String(chief.id)),g);assert.notEqual(g,chief);
 assert.equal(controls(s,chief,b),true);
});
