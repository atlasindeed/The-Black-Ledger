import test from 'node:test';import assert from 'node:assert/strict';
import {start,advanceWorld,census} from './game.mjs';
import {compileIndustryCatalog} from './industry-definitions.mjs';
import {stageFacilities} from './establishment-priors.mjs';
const definition={id:'apiary-test',raw:'apiary lots',goods:['honey','wax'],main:'honey',limit:20,outside:false,employment:'ordinary-local',localRetail:true,wageRate:6,nodes:[
{id:'source',kind:'source',name:'Apiary',role:'beekeeper',workers:4,ward:6,visual:'farmstead'},
{id:'cart',kind:'carrier',name:'Honey Cartage',role:'cartage worker',workers:3,ward:3,visual:'cartage-office'},
{id:'processor',kind:'processor',name:'Central Honey Works',role:'packer',workers:5,ward:3,visual:'industrial-works'}],
openingMarket:{channel:'local-retail',stages:{source:{profile:'farm',label:'Apiary'},cart:{profile:'smallTrade',label:'Cartage'},processor:{profile:'concentrated',label:'Honey Works'}}}};
test('one data definition selects different establishment concentration at each stage',()=>{
 assert.throws(()=>compileIndustryCatalog([{...definition,openingMarket:{...definition.openingMarket,stages:{...definition.openingMarket.stages,processor:{profile:'undefined',label:'Honey Works'}}}}]),/Invalid ordinary competitive/);
 const s=start(1851,{extraIndustries:[definition],competitiveStapleNetwork:true}),control=start(1851,{extraIndustries:[definition]}),c=s.industry.chains.find(c=>c.id===definition.id),before=census(s).money;
 assert.equal(before,census(control).money);
 assert.ok(stageFacilities(s,c,'source').length>1);assert.ok(stageFacilities(s,c,'carrier').length>1);assert.equal(stageFacilities(s,c,'processor').length,1);
 assert.equal(c.facilities.reduce((n,id)=>n+s.industry.facilities[id].capacityWorkers,0),12);
 for(let i=0;i<4;i++){advanceWorld(s,1);assert.equal(c.opening+c.created,c.converted+c.facilities.reduce((n,id)=>n+(s.industry.facilities[id].stock[c.raw]||0),0));assert.equal(census(s).money,before);}
 assert.ok(c.converted>0);assert.ok(c.delivered>0);
});
