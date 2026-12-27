import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {compileIndustryCatalog} from './industry-definitions.mjs';import {startCampaign} from './campaign-start.mjs';import {prototypeProfile} from './prototype-profile.mjs';import {advanceWorld,census} from './game.mjs';import {verifyRecipeFlow} from './multi-input-production.mjs';import {save,load} from './save.mjs';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8')),definition=read('./industry-ledger-example.json');
function campaign(seed){const profile=prototypeProfile();return startCampaign(seed,{...profile,extraIndustries:[...profile.extraIndustries,definition]});}
test('optional ordinary recipe schema accepts distinct supplemental paid inputs and rejects unsupported definitions',()=>{
 assert.ok(compileIndustryCatalog([definition]).customIds.has(definition.id));
 const two=structuredClone(definition);two.processorRecipe.supplemental.push({item:'coal',units:2});two.processorRecipe.primaryWholesale=25;two.householdDemand.price=27;assert.ok(compileIndustryCatalog([two]).customIds.has(two.id));
 for(const edit of [d=>d.processorRecipe.supplemental.push({item:'timber',units:1}),d=>d.processorRecipe.supplemental[0].units=0,d=>d.processorRecipe.supplemental[0].item='unknown',d=>d.processorRecipe.primaryWholesale=7,d=>d.localRetail=true]){const d=structuredClone(definition);edit(d);assert.throws(()=>compileIndustryCatalog([d]));}
});
for(const seed of [1851,1853])test('actual named source, paid supplemental timber, named labour and paid ledger consumption '+seed,()=>{
 const s=campaign(seed),c=s.industry.chains.find(c=>c.id===definition.id),p=s.industry.facilities[c.facilities.at(-1)],money=census(s).money;
 assert.equal(c.opening,0);assert.equal(c.created,0);assert.equal(c.converted,0);assert.equal(c.byGood[c.main]||0,0);assert.equal(c.recipeFlow,undefined); // no timed primary output before the clock exists
 let witness=false;
 for(let i=0;i<13;i++){
  const prior=c.recipeFlow?.primary??0,before=c.recipeFlow?.supplemental.timber.paid??0;
  advanceWorld(s,1);assert.equal(census(s).money,money);assert.ok(verifyRecipeFlow(c,p));
  const made=(c.recipeFlow?.primary??0)-prior;
  const rawHeld=c.facilities.reduce((n,id)=>n+(s.industry.facilities[id].stock[c.raw]||0),0);
  assert.equal(c.opening+c.created,c.converted+rawHeld);assert.equal(c.converted,Object.values(c.byGood).reduce((n,x)=>n+x,0));
  assert.equal(c.byGood[c.main]||0,(c.durableSales?.[c.main]||0)+(s.region.stock[c.main]||0)+(p.stock[c.main]||0));
  assert.equal(c.byGood[c.goods[1]]||0,(s.region.stock[c.goods[1]]||0)+(p.stock[c.goods[1]]||0));
  if(made){witness=true;assert.ok(p.weekly.length>0);assert.ok(p.weekly.every(id=>s.people[id].lastLawfulPay?.facility===p.id&&s.people[id].lastLawfulPay?.amount>0));const j=s.industry.journal.filter(x=>x.chain===c.id&&x.week===s.week);const material=j.filter(x=>x.kind==='supplemental processor material');assert.equal(material.reduce((n,x)=>n+x.amount,0),c.recipeFlow.supplemental.timber.paid-before);const conversion=j.find(x=>x.kind==='abstract conversion'&&x.item===c.main);assert.equal(conversion.qty,made);assert.deepEqual(conversion.supplementary,[{item:'timber',units:made}]);assert.deepEqual(conversion.actors,p.weekly);}
 }
 assert.ok(witness);assert.ok(c.durableSales[c.main]>0);assert.ok(s.people.some(p=>p.durables?.some(x=>x.item===c.main&&x.paid===11)));
 const dir=mkdtempSync(join(tmpdir(),'multi-input-'));try{const path=join(dir,'save');save(s,path);let other=load(path);assert.equal(JSON.stringify(s),JSON.stringify(other));advanceWorld(s,1);advanceWorld(other,1);assert.equal(JSON.stringify(s),JSON.stringify(other));}finally{rmSync(dir,{recursive:true,force:true});}
});
