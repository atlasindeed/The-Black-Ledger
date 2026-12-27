import test from 'node:test';import assert from 'node:assert/strict';
import {startIntegratedExperimental} from './prototype-profile.mjs';
import {advanceWorld,census} from './game.mjs';
import {stageFacilities} from './establishment-priors.mjs';
import {employmentConflicts} from './employment.mjs';
for(const seed of [1851,1853])test('competitive meat and leather markets '+seed,()=>{
 const s=startIntegratedExperimental(seed,['competitive-staple-network','competitive-exchange-network','coproduct-allocation']);
 const c=s.industry.chains.find(c=>c.id==='livestock'),money=census(s).money,initial=c.converted;
 assert.ok(c.network);for(const k of ['source','carrier','processor'])assert.ok(stageFacilities(s,c,k).length>=2);
 assert.equal(c.facilities.reduce((n,id)=>n+s.industry.facilities[id].capacityWorkers,0),13);
 for(let i=0;i<13;i++){advanceWorld(s,1);assert.equal(census(s).money,money);assert.equal(c.opening+c.created,c.converted+c.facilities.reduce((n,id)=>n+(s.industry.facilities[id].stock[c.raw]||0),0));assert.deepEqual(employmentConflicts(s),[]);}
 assert.ok(c.converted>initial);assert.ok(c.byGood.meat>0);assert.ok(c.byGood.leather>0);
 const traded=s.industry.journal.filter(j=>j.chain==='livestock'&&j.supplier!=null&&j.kind==='delivered');assert.ok(new Set(traded.map(j=>j.buyer)).size>1);
 console.log(JSON.stringify({seed,week:s.week,meat:c.byGood.meat,leather:c.byGood.leather,delivered:c.delivered,wages:c.wages,workshops:s.industry.facilities.filter(f=>f.footwear).map(f=>({id:f.id,made:f.footwear.made,materials:f.footwear.materialsPaid,namedLeather:f.footwear.namedLeather})),processors:stageFacilities(s,c,'processor').map(f=>({id:f.id,cash:f.cash,paid:f.weekly.length}))}));
});
