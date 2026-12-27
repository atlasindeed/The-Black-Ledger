import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseAssortmentOffer,recordAssortmentPeriod} from './storefront-assortment.mjs';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {batchProducts,wardrobeProducts} from './wardrobe.mjs';
import {outletPortfolioView} from './industry.mjs';
import {employmentConflicts} from './employment.mjs';
import {save,load} from './save.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('shared assortment choice respects unsold stock, in-transit stock, demand and finite margin',()=>{
 const goods=['grain','meat','potatoes'].map(item=>({item}));
 const terms=()=>({margin:1,cost:3});
 assert.equal(chooseAssortmentOffer(goods,{grain:8},{meat:2},{grain:8,meat:2,potatoes:0},terms).item,'potatoes');
 assert.equal(chooseAssortmentOffer(goods,{grain:8,potatoes:1},{meat:2},{grain:8,meat:2},terms),null);
 const b={};recordAssortmentPeriod(b,1,{grain:{sold:5}});assert.equal(b.assortment.observed.grain,2);
 recordAssortmentPeriod(b,2,{grain:{sold:7}});assert.equal(b.assortment.observed.grain,2);
 recordAssortmentPeriod(b,2,{grain:{sold:90}});assert.equal(b.assortment.cumulative.grain,7);
});
test('ordinary multi-line shops share physical cash, workers, shelf capacity and actual item receipts',()=>{
 const s=startIntegratedExperimental(1851,['storefront-assortments','outlet-portfolio-review']);
 const money=census(s).money;
 advanceWorld(s,26);
 const carts=s.industry.facilities.filter(f=>f.outlet);
 assert(carts.some(f=>Object.values(f.outlet.byGood).filter(r=>r.sold>0).length>=2));
 for(const f of carts){
  const a=f.outlet,lines=Object.values(a.byGood);
  assert.equal(a.sold,lines.reduce((n,x)=>n+x.sold,0));
  assert.equal(a.purchased,lines.reduce((n,x)=>n+x.purchased,0));
  assert.equal(a.arrived,a.sold+(a.householdDrawn||0)+Object.values(f.stock).reduce((n,x)=>n+x,0));
  assert(a.usedUnits<=a.workerUnits);
  assert(Object.values(f.stock).reduce((n,x)=>n+x,0)+a.inTransit.reduce((n,x)=>n+x.quantity,0)<=f.capacity);
  const view=outletPortfolioView(s,s.people[f.owner]).owned.find(x=>x.id===f.id);
  if(view)assert.equal(view.products.reduce((n,x)=>n+x.sold,0),a.sold);
 }
 assert.equal(census(s).money,money);assert.deepEqual(employmentConflicts(s),[]);
 const dir=mkdtempSync(join(tmpdir(),'ledger-assortment-'));try{
  const file=join(dir,'state');save(s,file);const q=load(file);assert.deepEqual(q,s);
  advanceWorld(s,1);advanceWorld(q,1);assert.deepEqual(q,s);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('clothing assortment chooses an authored shared-stock batch rather than inventing a product',()=>{
 const f={stock:{footwear:2,'leather-waistcoat':2,'work-boots':0},footwear:{converted:12,byProduct:{footwear:{sold:2},'work-boots':{sold:8},'leather-waistcoat':{sold:0}}}};
 const batch=batchProducts(f,{week:1,ordinaryStorefrontAssortments:true});
 assert.deepEqual(batch,['footwear','work-boots']);
 assert(batch.every(k=>wardrobeProducts().some(d=>d.product===k)));
 assert.deepEqual(f.stock,{footwear:2,'leather-waistcoat':2,'work-boots':0});
});
