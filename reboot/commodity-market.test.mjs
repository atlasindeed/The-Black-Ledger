import test from 'node:test';import assert from 'node:assert/strict';
import {commodityQuote,tradeCommodity,advanceCommodityMarketPeriod,commodityMarketNotice} from './commodity-market.mjs';
import {startCampaign} from './campaign-start.mjs';import {advanceWorld,census,act} from './game.mjs';import {save,load} from './save.mjs';
import {readFileSync,mkdtempSync,rmSync}from'node:fs';import{join}from'node:path';import{tmpdir}from'node:os';import{spawnSync}from'node:child_process';
const initial=6033006;
function book(){return {ordinaryCommodityPricing:true,week:1};}
const account=(cash,qty=0,capacity=100)=>({cash,stock:{flax:qty},capacity});
function buy(s,seller,buyer,wanted,id=0,ward=4,extra={}){return tradeCommodity(s,{scope:'region',seller,buyer,item:'flax',baseline:6,minimum:4,wanted,buyerId:id,buyerWard:ward,supplierId:'exchange',...extra});}
function next(s){s.week++;advanceCommodityMarketPeriod(s);}
test('actual physical settlement partitions funded demand from cash and capacity blockage; repeated finite inventory never double-counted',()=>{
 const s=book(),seller=account(100,5),a=account(60,0,3),b=account(60),c=account(1);const total=seller.cash+a.cash+b.cash+c.cash;
 assert.deepEqual(buy(s,seller,a,9),{quantity:3,price:6,paid:18});assert.deepEqual(buy(s,seller,b,9,1),{quantity:2,price:6,paid:12});assert.equal(buy(s,seller,c,10,2,5).quantity,0);
 assert.equal(seller.stock.flax,0);assert.equal(a.stock.flax+b.stock.flax+c.stock.flax,5);assert.equal(seller.cash+a.cash+b.cash+c.cash,total);
 const p=s.commodityMarkets['region:flax'].current;assert.equal(p.requested,28);assert.equal(p.fundable,12);assert.equal(p.filled,5);assert.equal(p.capacityBlocked,6);assert.equal(p.cashBlocked,10);assert.equal(p.stockShortage,7);assert.equal(p.suppliers.exchange.offered,5);
 assert.equal(commodityQuote(s,'region','flax',6,{minimum:4}),6);assert.equal(commodityMarketNotice(s,'region','flax'),null);
 next(s);assert.equal(commodityQuote(s,'region','flax',6,{minimum:4}),7);const n=commodityMarketNotice(s,'region','flax',4);assert.equal(n.fundable,12);assert.equal(n.filled,5);assert.equal(n.stockShortage,7);assert.equal(n.paid,30);assert.equal(n.cashBlocked,undefined);assert.equal(n.orders,undefined);assert.equal(commodityMarketNotice(s,'region','flax',7),null);assert.equal(s.commodityMarkets['region:flax'].last.offered,5);
});
test('an unfunded request is not unmet demand; surplus quote declines but never below actual delivery obligation; expired notice not reused',()=>{
 const s=book(),seller=account(100,80),poor=account(0),rich=account(1000);
 buy(s,seller,poor,12);next(s);assert.equal(commodityQuote(s,'region','flax',6,{minimum:4}),6);assert.equal(commodityMarketNotice(s,'region','flax').stockShortage,0);
 for(const expected of [5,4,4]){buy(s,seller,rich,1,1);next(s);assert.equal(commodityQuote(s,'region','flax',6,{minimum:4}),expected);}
 next(s);assert.equal(commodityQuote(s,'region','flax',6,{minimum:4}),4);assert.equal(commodityMarketNotice(s,'region','flax').fundable,0);
 const t=structuredClone(s);assert.throws(()=>buy(s,seller,rich,1,1,4,{quotedPrice:6}),/Stale/);assert.deepEqual(s,t);
 assert.equal(commodityQuote(s,'ward:4','flax',3),3);assert.equal(commodityQuote(s,'region','grain',6,{minimum:4}),6);
});
test('real funded ordinary orders generate observed adaptive quotes and exact terminal save; no price metadata with disabled policy',()=>{
 const s=startCampaign(1851);s.ordinaryCommodityPricing=true;let markets=[];
 for(let w=0;w<8;w++){advanceWorld(s,1);assert.equal(census(s).money,initial);const m=s.commodityMarkets?.['region:flax'];if(m?.last){const p=m.last;assert.equal(p.requested,p.capacityBlocked+p.cashBlocked+p.filled+p.stockShortage);assert.equal(p.fundable,p.filled+p.stockShortage);assert.equal(p.paid,p.filled*p.price);assert.equal(p.orders.reduce((n,r)=>n+r.paid,0),p.paid);markets.push({w:p.week,price:p.price,next:p.nextPrice,funded:p.fundable,filled:p.filled,short:p.stockShortage});}}
 const ordinary=Object.values(s.commodityMarkets);assert.ok(ordinary.length>=2);assert.ok(markets.some(r=>r.price!==r.next)||ordinary.some(x=>x.last?.price!==x.price));
 const dir=mkdtempSync(join(tmpdir(),'ordinary-price-'));try{const path=join(dir,'save');save(s,path);const t=load(path);assert.deepEqual(t,s);const result=spawnSync(process.execPath,[new URL('./play.mjs',import.meta.url).pathname,path],{input:'wait 2\nquit\n',encoding:'utf8',timeout:120000});assert.equal(result.status,0,result.stderr);act(t,'wait 2');assert.deepEqual(load(path),t);assert.equal(census(t).money,initial);}finally{rmSync(dir,{recursive:true,force:true});}
 const off=startCampaign(1851);advanceWorld(off,2);assert.equal(off.commodityMarkets,undefined);console.log(JSON.stringify(markets));
});
test('actual ordinary local coal chain uses same posted market quote and physical transfer; no illicit market registration',()=>{
 const d=JSON.parse(readFileSync(new URL('./industry-local-coal-example.json',import.meta.url)));const s=startCampaign(1851,{extraIndustries:[d]});s.ordinaryCommodityPricing=true;let observed=[];
 for(let w=0;w<8;w++){advanceWorld(s,1);assert.equal(census(s).money,initial);const m=s.commodityMarkets?.['ward:4:coal'];if(m?.current.filled){const c=s.industry.chains.find(x=>x.id===d.id),r=c.businessInputFlow.last;assert.equal(r.price,m.current.orders.at(-1).price);assert.equal(r.quantity*r.price,r.paid);assert.ok(r.supplierWorkers.length);assert.equal(m.current.orders.reduce((n,x)=>n+x.paid,0),m.current.paid);observed.push({week:s.week,price:r.price,qty:r.quantity});}}
 assert.ok(observed.length);assert.ok(Object.values(s.commodityMarkets).every(x=>['flax','grain','coal'].includes(x.item)));console.log(JSON.stringify(observed));
});
