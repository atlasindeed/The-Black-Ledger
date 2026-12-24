const assert=require('node:assert/strict');const a=require('../src/simulation/simulation.js');const s=a.fresh();const total=a.total(s);const mill=s.enterprises.find(b=>b.id==='market-traders'),shop=s.enterprises.find(b=>b.id==='rookery-shops');// Core recipes must remain backed by registered, positive integer-price commodities.
const catalogIds=a.commodityRegistry.map(c=>c.id);
assert.equal(new Set(catalogIds).size,catalogIds.length,'Duplicate commodity IDs');
assert.equal(Object.keys(a.commodities).length,catalogIds.length,'Registry/price table mismatch');
for(const id of ['grain','flour','bread','freight','coal','iron','tools','services']){
 assert.ok(Object.hasOwn(a.commodities,id),`Missing core commodity: ${id}`);
}
for(const [enterprise,recipe] of Object.entries(a.recipes)){
 for(const [key,quantity] of Object.entries({...recipe.inputs,...recipe.outputs})){
  assert.ok(Number.isSafeInteger(a.commodities[key])&&a.commodities[key]>0,`Unknown or invalid commodity ${key} in ${enterprise}`);
  assert.ok(Number.isSafeInteger(quantity)&&quantity>0,`Invalid recipe quantity for ${key} in ${enterprise}`);
 }
}assert.ok(a.produce(mill));assert.equal(mill.inventory.flour,12);assert.ok(a.tradeCommodity(s,mill,shop,'flour',2));assert.equal(mill.inventory.flour,10);assert.equal(shop.inventory.flour,22);const snapshot=JSON.stringify(s);assert.equal(a.tradeCommodity(s,mill,shop,'flour',999),false);assert.equal(JSON.stringify(s),snapshot);assert.equal(a.total(s),total);assert.ok(a.produce(shop));assert.equal(shop.inventory.bread,8);console.log('Economy tests passed');