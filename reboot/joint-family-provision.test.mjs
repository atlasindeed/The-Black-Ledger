import test from 'node:test';import assert from 'node:assert/strict';
import {wardFood} from './ward-production.mjs';import {proposeJointFamilyProvision} from './joint-family-provision.mjs';import {supportEvidence} from './livelihoods.mjs';
function fixture({enabled=true,bread=false,stock=3,refusal=false,prior=true,missingReciprocal=false,remote=false,player=false,otherNeed=false}={}){
 const price=bread?3:4;
 const p={id:0,age:40,homeWard:0,locationWard:remote?1:0,cash:price+2,children:[2],traits:{greed:.2},tastes:{savings:.2},virtue:null};
 const q={id:1,age:40,homeWard:0,locationWard:0,cash:price+2,children:missingReciprocal?[]:[2],traits:{greed:refusal?.99:.2},tastes:{savings:.2},virtue:null};
 const child={id:2,age:10,homeWard:0,locationWard:0,cash:0,parents:[0,1],wardProvision:{week:1,ward:0,fulfilled:!prior,payer:2,paid:0}};
 const bakery={id:7,market:'bread',ward:'Home',cash:0,loaves:bread?stock:0};
 const s={week:2,clock:{units:672},jointFamilyProvision:enabled,playerId:player?0:-1,people:[p,q,child],wards:[{name:'Home'}],firms:[bakery],town:{cash:0},region:{cash:0,stock:{food:bread?0:1},foodPortions:bread?0:stock},transport:{routes:[]},imports:0};
 if(otherNeed){p.children.push(3);q.children.push(3);s.people.push({id:3,age:8,homeWard:0,locationWard:0,cash:0,parents:[0,1],hungry:true});}
 const total=()=>p.cash+q.cash+child.cash+bakery.cash+s.town.cash+s.region.cash;
 return {s,p,q,child,bakery,total,money:total(),price};
}
test('two separately consenting parents jointly pay exactly one actual regional child portion; existing household wallets remain distinct',()=>{
 const {s,p,q,child,total,money}=fixture(),r=wardFood(s,0,3),j=child.wardProvision.jointFamilySupport;
 assert.ok(child.wardProvision.fulfilled);assert.equal(p.cash,0);assert.equal(q.cash,0);assert.equal(child.cash,0);assert.equal(s.region.foodPortions,0);assert.equal(s.region.cash,12);assert.equal(total(),money);
 assert.equal(j.ownFunds,0);assert.equal(j.paid,4);assert.equal(j.source,'region');assert.equal(j.needWeek,1);
 assert.deepEqual(j.contributions.map(x=>[x.person,x.amount,x.cashBefore,x.cashAfter,x.consent]),[[0,2,2,0,{week:2,kind:'voluntary parent provision'}],[1,2,2,0,{week:2,kind:'voluntary parent provision'}]]);
 assert.equal(r.localNamed,0);assert.equal(r.regionalNamed,3);assert.equal(r.unmetNamed,0);assert.equal(r.paid,12);assert.equal(r.customers.length,3);assert.deepEqual(r.customers.find(c=>c.person===2).jointFamilySupport,j);
 assert.equal(supportEvidence(child).jointReceived.paid,4);assert.equal(supportEvidence(p).jointGiven.amount,2);assert.equal(supportEvidence(q).jointGiven.amount,2);assert.equal(proposeJointFamilyProvision(s,child,0,4),null);
});
test('physical local bread needs a smaller actual contribution and one real seller payment',()=>{
 const {s,p,q,child,bakery,total,money}=fixture({bread:true}),r=wardFood(s,0,3),j=child.wardProvision.jointFamilySupport;
 assert.ok(child.wardProvision.fulfilled);assert.equal(j.source,'local');assert.equal(j.paid,3);assert.deepEqual(j.contributions.map(x=>x.amount),[2,1]);assert.equal(bakery.loaves,0);assert.equal(bakery.cash,9);assert.equal(r.localNamed,3);assert.equal(s.region.cash,0);assert.equal(total(),money);
});
test('existing policy remains unchanged if option off, either parent declines or unavailable, no prior unmet need, other child unmet, no physical stock, or no reciprocal relationship',()=>{
 for(const [label,opts] of Object.entries({disabled:{enabled:false},refusal:{refusal:true},noPrior:{prior:false},remote:{remote:true},player:{player:true},noStock:{stock:2},invalidFamily:{missingReciprocal:true},otherNeed:{otherNeed:true}})){
 const {s,p,q,child,total,money}=fixture(opts),r=wardFood(s,0,3);
 assert.equal(child.wardProvision.fulfilled,false,label);assert.equal(child.wardProvision.jointFamilySupport,undefined,label);assert.equal(p.cash,2,label);assert.equal(q.cash,2,label);assert.equal(child.cash,0,label);assert.equal(r.unmetNamed,1,label);assert.equal(total(),money,label);assert.equal(p.lastJointProvisionGiven,undefined,label);assert.equal(q.lastJointProvisionGiven,undefined,label);
 }
});
test('joint contribution uses the existing local staple processor and one physical serving, not an extra regional purchase',()=>{
 const {s,p,q,child,total,money}=fixture({stock:0}),seller={id:0,name:'Local provision counter',ward:0,cash:0,stock:{milk:3},shares:{99:100},owner:99},chain={id:'local',localRetail:true,facilities:[0],goods:['milk'],delivered:0,consumed:{},transfers:0};
 s.industry={facilities:[seller],chains:[chain],journal:[]};const r=wardFood(s,0,3),j=child.wardProvision.jointFamilySupport;
 assert.equal(j.paid,4);assert.equal(j.source,'local');assert.equal(child.wardProvision.item,'milk');assert.equal(seller.stock.milk,0);assert.equal(seller.cash,12);assert.equal(total()+seller.cash,money);assert.equal(r.localStaple,3);assert.equal(r.regionalNamed,0);assert.equal(chain.delivered,3);assert.equal(chain.consumed.milk,3);
 const receipt=s.industry.journal.filter(x=>x.consumer===child.id&&x.purpose==='core');assert.equal(receipt.length,1);assert.equal(receipt[0].amount,4);assert.equal(seller.pending.received['household staple core'],12);assert.equal(p.cash,0);assert.equal(q.cash,0);
});
