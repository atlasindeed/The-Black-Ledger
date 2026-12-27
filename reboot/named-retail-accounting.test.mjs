import test from 'node:test';import assert from 'node:assert/strict';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census} from './game.mjs';
import {personal,goods,label} from './commerce.mjs';import {controlled} from './consumption.mjs';
function fixture(k){
 const item=label(k),p={id:0,name:'Seller',rep:{},age:30,cash:0,stock:{[item]:2}},q={id:1,name:'Buyer',age:30,cash:100,health:{wear:0}},s={week:4,seed:1851,criminalMarkets:true,people:[p,q],town:{cash:0},events:[],demand:{[k]:2},industry:{chains:[{id:'apothecary',goods:['opium','laudanum'],consumed:{},transfers:0}],journal:[]}};
 return{s,p,q,item};
}
test('named sale authorizes actual buyer funds, not the unrelated town wallet, for each existing fictional commodity',()=>{
 for(const k of Object.keys(goods)){
  const {s,p,q,item}=fixture(k),total=p.cash+q.cash+s.town.cash,price=goods[k].price-5;
  personal(s,p,'sell',k,1);
  assert.equal(p.stock[item],1);assert.equal(s.demand[k],1);assert.equal(p.cash,price);assert.equal(q.cash,100-price);assert.equal(s.town.cash,0);assert.equal(p.cash+q.cash+s.town.cash,total);assert.equal(q.consumption[item].spent,price);assert.equal(q.consumption[item].purchases,1);
  assert.deepEqual(q.lastControlledPurchase,{week:4,item,quantity:1,paid:price,seller:{kind:'resident',id:0}});
  const chain=s.industry.chains[0];if(chain.goods.includes(item)){assert.deepEqual(chain.consumed,{[item]:1});assert.equal(s.industry.journal[0].item,item);}else{assert.deepEqual(chain.consumed,{});assert.equal(s.industry.journal.length,0);}
  const before=structuredClone(s);assert.throws(()=>personal(s,p,'sell',k,1));assert.deepEqual(s,before);
 }
});
test('funded buyer count is checked atomically before consuming any stock or recording demand',()=>{
 const {s,p,q}=fixture('liquor');s.town.cash=10000;const initial=structuredClone(s);assert.throws(()=>personal(s,p,'sell','liquor',2));assert.deepEqual(s,initial);
 q.cash=0;const second=structuredClone(s);assert.throws(()=>personal(s,p,'sell','liquor',1));assert.deepEqual(s,second);
});
for(const seed of [1851,1853])test('natural venue receipts and household commodity attribution are the actual market, not a different chain: '+seed,()=>{
 const s=startCampaign(seed),money=census(s).money;advanceWorld(s,1);const sold=s.firms.filter(b=>controlled.has(b.market)&&b.lastSale?.week===s.week&&b.lastSale.qty>0);
 assert.ok(sold.some(b=>b.market==='bootleg liquor'));assert.ok(sold.some(b=>b.market==='opium'));const unique=new Set();
 for(const b of sold){const r=b.lastSale;assert.equal(r.item,b.market);assert.equal(r.buyers.length,r.qty);assert.equal(r.amount,b.sales);assert.equal(r.amount,b.statement.received.sales);assert.equal(r.buyers.reduce((n,x)=>n+x.paid,0),b.sales);
 for(const receipt of r.buyers){assert.ok(!unique.has(receipt.person));unique.add(receipt.person);const p=s.people[receipt.person];assert.equal(p.lastControlledPurchase.item,b.market);assert.equal(p.lastControlledPurchase.paid,receipt.paid);assert.deepEqual(p.lastControlledPurchase.seller,{kind:'firm',id:b.id});assert.equal(p.lastControlledPurchase.week,s.week);}
 if(b.market==='bootleg liquor')assert.ok(!s.industry.journal.some(x=>x.week===s.week&&x.kind==='venue'&&x.from===b.name));
 }
 assert.equal(census(s).money,money);
});
