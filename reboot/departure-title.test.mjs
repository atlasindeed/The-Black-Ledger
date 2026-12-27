import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {start,act,census,advanceWorld} from './game.mjs';
import {startCampaign} from './campaign-start.mjs';
import {streetCourtship} from './scenario-courtship.mjs';
import {routeQuote} from './mobility.mjs';
import {takeListedShare} from './delegation.mjs';
import {hasRegisteredBusinessInterest} from './title-holder.mjs';
import {save,load} from './save.mjs';

function actualMarriedHousehold(seed,fullWorld=false){
 const reference=streetCourtship(seed,'depart');assert.equal(reference.outcome,'left city');
 const s=fullWorld?startCampaign(seed):start(seed);for(const cmd of reference.commands.slice(0,-1))act(s,cmd);
 const p=s.people[0],q=s.people[p.partner];assert.equal(q.partner,p.id);assert.equal(s.social.relations['0:'+q.id].status,'married');
 return {s,p,q,money:census(s).money};
}
function meetSpouse(s,p,q){
 if(p.schedule.awake>=5)act(s,'sleep 8h');
 for(let i=0;i<8&&p.locationWard!==q.locationWard;i++)act(s,p.schedule.awake>=5?'sleep 8h':'walk '+q.locationWard);
 assert.equal(p.locationWard,q.locationWard);
}
function checkRejection(s,p,q){
 const before=structuredClone(s);assert.throws(()=>act(s,'leavecity'),/Settle debts, business ownership and positions before departure/);
 assert.deepEqual(s,before);assert.equal(s.gameOver,undefined);assert.equal(p.departed,undefined);assert.equal(q.departed,undefined);
}

test('actual married resident must settle his funded omnibus stake before departing; voluntary sale enables normal departure',()=>{
 const {s,p,q,money}=actualMarriedHousehold(1900),r=s.transport.routes[0];
 for(let i=0;i<100&&p.cash<routeQuote(r);i++)act(s,p.schedule.fatigue>=7||p.schedule.awake>=5?'sleep 8h':'work 10');
 const quote=routeQuote(r);assert.equal(quote,119);const funds=p.cash;
 act(s,'transitbuy 0');assert.equal(r.shares[p.id],25);assert.equal(r.shares.public,75);assert.equal(p.cash,funds-quote);assert.equal(p.cash,9);
 meetSpouse(s,p,q);assert.equal(hasRegisteredBusinessInterest(s,p),true);assert.equal(hasRegisteredBusinessInterest(s,q),false);
 const dir=mkdtempSync(tmpdir()+'/departure-title-');
 try{
  save(s,dir+'/owned');const other=load(dir+'/owned');assert.deepEqual(other,s);
  checkRejection(s,p,q);checkRejection(other,other.people[p.id],other.people[q.id]);
  const sell=(state)=>{
   const a=state.people[p.id],b=state.people[q.id],route=state.transport.routes[r.id];
   for(let i=0;i<8&&a.locationWard!==0;i++)act(state,a.schedule.awake>=5?'sleep 8h':'walk 0');
   if(a.schedule.awake>=5)act(state,'sleep 8h');
   act(state,'listshare route:0 75');
   const buyer=state.people.find(h=>h.id!==a.id&&h.id!==b.id&&h.age>=18&&!h.dead&&!h.departed&&h.cash>=75&&h.locationWard===0);
   assert.equal(buyer.id,40);const cash=a.cash,buyCash=buyer.cash;
   // Existing actual NPC voluntary purchase contract, at its real accessible listing.
   takeListedShare(state,buyer,'route:0',a.id);assert.equal(a.cash,cash+75);assert.equal(buyer.cash,buyCash-75);
   assert.equal(route.shares[a.id],0);assert.equal(route.shares[buyer.id],25);assert.equal(route.shares.public,75);
   assert.equal(hasRegisteredBusinessInterest(state,a),false);meetSpouse(state,a,b);act(state,'leavecity');
   assert.equal(state.gameOver.type,'departure');assert.equal(state.people[a.id].cash,0);assert.equal(census(state).money,money);
  };
  sell(s);sell(other);assert.deepEqual(other,s);
  save(s,dir+'/departed');assert.deepEqual(load(dir+'/departed'),s);
  advanceWorld(s,2);advanceWorld(other,2);assert.deepEqual(other,s);assert.equal(s.people[p.id].cash,0);assert.equal(census(s).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('actual spouse’s independently funded industrial minority also prevents departure without taking her title',()=>{
 const {s,p,q,money}=actualMarriedHousehold(1901),f=s.industry.facilities[17],owner=f.owner;
 assert.equal(q.cash,102);assert.equal(q.knownOffers[17].quote,77);
 // Change active viewpoint for one ordinary command, using only the spouse's actual money/notice.
 s.playerId=q.id;s.dynasty=[q.id];q.residence??={kind:'unrecorded'};act(s,'industryinvest 17');s.playerId=p.id;s.dynasty=[p.id];
 assert.equal(q.cash,25);assert.equal(f.shares[q.id],25);assert.equal(f.shares[owner],75);assert.equal(f.owner,owner);
 meetSpouse(s,p,q);assert.equal(hasRegisteredBusinessInterest(s,p),false);assert.equal(hasRegisteredBusinessInterest(s,q),true);
 const dir=mkdtempSync(tmpdir()+'/spouse-title-');
 try{
  save(s,dir+'/owned');const other=load(dir+'/owned');assert.deepEqual(other,s);
  checkRejection(s,p,q);checkRejection(other,other.people[p.id],other.people[q.id]);
  assert.deepEqual(other,s);assert.equal(f.shares[q.id],25);assert.equal(q.cash,25);assert.equal(census(s).money,money);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

for(const seed of [1900,1901])test('full-world household cannot depart with an actual funded title, seed '+seed,()=>{
 const {s,p,q,money}=actualMarriedHousehold(seed,true);
 if(seed===1900){const r=s.transport.routes[0];for(let i=0;i<100&&p.cash<routeQuote(r);i++)act(s,p.schedule.fatigue>=7||p.schedule.awake>=5?'sleep 8h':'work 10');act(s,'transitbuy 0');assert.equal(r.shares[p.id],25);}
 else {const f=s.industry.facilities[17],cash=q.cash,price=q.knownOffers[17].quote;s.playerId=q.id;s.dynasty=[q.id];q.residence??={kind:'unrecorded'};act(s,'industryinvest 17');s.playerId=p.id;s.dynasty=[p.id];assert.equal(f.shares[q.id],25);assert.equal(q.cash,cash-price);}
 meetSpouse(s,p,q);const dir=mkdtempSync(tmpdir()+'/full-title-');
 try{save(s,dir+'/before');const other=load(dir+'/before');assert.deepEqual(other,s);checkRejection(s,p,q);checkRejection(other,other.people[p.id],other.people[q.id]);assert.deepEqual(other,s);assert.equal(census(s).money,money);}
 finally{rmSync(dir,{recursive:true,force:true});}
});
